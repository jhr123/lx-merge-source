// 子源可能有未捕获的异步异常，测试环境统一吞掉并记录
process.on('unhandledRejection', (e) => { console.error('[unhandledRejection]', e && e.message ? e.message : e); });
/**
 * 调试：单独跑一个子源取 wy，拿到原始直链后分别用不同请求头探活，
 * 判断是「链接本身死了」还是「我们的探活头不对，把好链接误杀了」
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const PLATFORM = process.argv[2] || 'wy';
const SUB = process.argv[3] || 'jiexiang';
const TIMEOUT = Number(process.argv[4] || 15000);

const raw = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
const patched = raw
  .replace('verify: true,', 'verify: false,')
  .replace('timeout: 15000,', `timeout: ${TIMEOUT},`)
  .replace("order: [],", `order: ['${SUB}'],`)
  .replace("disable: [],", `disable: ${JSON.stringify(['xinglan', 'jiexiang', 'q1010'].filter(x => x !== SUB))},`);

const tmp = path.join(__dirname, 'debug-bundle.js');
fs.writeFileSync(tmp, patched, 'utf8');

async function doRequest(url, options = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), options.timeout || 20000);
  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
      body: options.body,
      redirect: 'follow',
      signal: ac.signal,
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    let body;
    if (/json|text|javascript|xml|html/.test(ct)) body = await res.text();
    else body = Buffer.from(await res.arrayBuffer());
    const headers = {}; res.headers.forEach((v, k) => { headers[k] = v; });
    return { statusCode: res.status, headers, body };
  } finally { clearTimeout(timer); }
}

const handlers = [];
const state = { inited: null };
const lx = {
  EVENT_NAMES: { request: 'request', inited: 'inited' },
  env: 'desktop', version: '2.0.0',
  utils: {
    crypto: {
      md5: (s) => require('crypto').createHash('md5').update(String(s)).digest('hex'),
      aesEncrypt: (data, mode, key, iv) => {
        const c = require('crypto');
        const m = mode === 'aes-128-cbc' ? 'aes-128-cbc' : 'aes-128-ecb';
        const cipher = c.createCipheriv(m, Buffer.from(key, 'utf8'), iv ? Buffer.from(iv, 'utf8') : null);
        return Buffer.concat([cipher.update(Buffer.from(String(data))), cipher.final()]);
      },
    },
    buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
  },
  request: (url, options, cb) => { doRequest(url, options || {}).then(r => cb(null, r)).catch(e => cb(e)); },
  on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
  send: (ev, data) => { if (ev === 'inited') state.inited = data; },
};
new Function('globalThis', 'console', fs.readFileSync(tmp, 'utf8'))({ lx }, { log() {}, error() {}, warn() {}, info() {}, group() {}, groupEnd() {} });

(async () => {
  const info = { songmid: '186016', name: '晴天', singer: '周杰伦' };
  console.log(`子源=${SUB} 平台=${PLATFORM} 声明音质=${JSON.stringify(state.inited.sources[PLATFORM])}`);
  const t0 = Date.now();
  let url;
  try {
    url = await handlers[0]({ action: 'musicUrl', source: PLATFORM, info: { type: 'flac', musicInfo: info } });
  } catch (e) {
    console.log(`取链失败 ${Date.now() - t0}ms: ${e.message}`);
    process.exit(0);
  }
  console.log(`取到直链 ${Date.now() - t0}ms:\n  ${url}\n`);

  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
  const variants = [
    ['裸请求（引擎当前行为：只有 Range）', { Range: 'bytes=0-1023' }],
    ['Range + UA', { Range: 'bytes=0-1023', 'User-Agent': UA }],
    ['Range + UA + Referer', { Range: 'bytes=0-1023', 'User-Agent': UA, Referer: 'https://music.163.com/' }],
    ['纯 GET 无头', {}],
  ];
  for (const [name, headers] of variants) {
    try {
      const r = await doRequest(url, { headers, timeout: 8000 });
      const ct = r.headers['content-type'] || '';
      const len = typeof r.body === 'string' ? r.body.length : r.body.length;
      const sniff = typeof r.body === 'string' ? r.body.slice(0, 60).replace(/\s+/g, ' ') : '[' + r.body.slice(0, 4).toString('hex') + ']';
      console.log(`  ${name.padEnd(36)} → ${r.statusCode}  ${ct}  ${len}B  ${sniff}`);
    } catch (e) {
      console.log(`  ${name.padEnd(36)} → ERR ${e.message}`);
    }
  }
})();

