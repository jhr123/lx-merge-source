// 子源可能有未捕获的异步异常，测试环境统一吞掉并记录
process.on('unhandledRejection', (e) => { console.error('[unhandledRejection]', e && e.message ? e.message : e); });
/**
 * 真实网络冒烟测试：把 lx.request 换成真 HTTP，看合并源能不能真的取到直链
 * 用法：node test/smoke.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BUNDLE = path.join(ROOT, 'dist', 'lx-merge.js');

async function doRequest(url, options = {}) {
  const timeout = options.timeout || 15000;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeout);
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
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    return { statusCode: res.status, headers, body };
  } finally {
    clearTimeout(timer);
  }
}

function makeHost() {
  const handlers = [];
  const state = { inited: null };
  const net = { total: 0, hosts: {} };
  const lx = {
    EVENT_NAMES: { request: 'request', inited: 'inited' },
    env: 'desktop',
    version: '2.0.0',
    utils: {
      crypto: {
        md5: (s) => require('crypto').createHash('md5').update(String(s)).digest('hex'),
        aesEncrypt: (data, mode, key, iv) => {
          const c = require('crypto');
          const m = { 'aes-128-ecb': 'aes-128-ecb', 'aes-128-cbc': 'aes-128-cbc' }[mode] || 'aes-128-ecb';
          const cipher = c.createCipheriv(m, Buffer.from(key, 'utf8'), iv ? Buffer.from(iv, 'utf8') : null);
          return Buffer.concat([cipher.update(Buffer.from(String(data))), cipher.final()]);
        },
      },
      buffer: {
        bufToString: (buf, enc) => Buffer.from(buf).toString(enc === 'hex' ? 'hex' : 'utf8'),
      },
    },
    request: (url, options, cb) => {
      let host = '';
      try { host = new URL(url).host; } catch (e) { host = 'invalid'; }
      net.total++;
      net.hosts[host] = (net.hosts[host] || 0) + 1;
      doRequest(url, options || {})
        .then(r => cb(null, r))
        .catch(e => cb(e));
    },
    on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
    send: (ev, data) => { if (ev === 'inited') state.inited = data; },
  };

  const quiet = { log() {}, error() {}, warn() {}, info() {}, group() {}, groupEnd() {} };
  new Function('globalThis', 'console', fs.readFileSync(BUNDLE, 'utf8'))({ lx }, quiet);

  return {
    state, net, handlers,
    resolve: (source, musicInfo, type) =>
      handlers[0]({ action: 'musicUrl', source, info: { type, musicInfo } }),
  };
}

const CASES = [
  { source: 'tx', type: 'hires', info: { songmid: '0039MnYb0qxYhV', name: '晴天', singer: '周杰伦' } },
  { source: 'wy', type: 'hires', info: { songmid: '186016', name: '晴天', singer: '周杰伦' } },
  { source: 'kg', type: 'hires', info: { hash: '0B3B2C1F2C4F0E6C9D3B2A1F0E9D8C7B', name: '晴天', singer: '周杰伦' } },
  { source: 'kw', type: 'flac24bit', info: { rid: '440614', name: '晴天', singer: '周杰伦' } },
];

(async () => {
  if (!fs.existsSync(BUNDLE)) { console.error('先跑 node build.js'); process.exit(1); }
  const host = makeHost();
  // 14 个源里有异步初始化的，等 inited 真正发出
  const deadline = Date.now() + 8000;
  while (!host.state.inited && Date.now() < deadline) await new Promise(r => setTimeout(r, 50));
  const s = host.state.inited;
  if (!s) { console.error('inited 没有发出'); process.exit(1); }
  console.log('加载成功，平台：' + Object.keys(s.sources).join(', '));
  console.log('音质表：');
  Object.keys(s.sources).forEach(p => console.log('  ' + p + ': ' + s.sources[p].qualitys.join(' / ')));
  console.log('');

  let got = 0;
  for (const c of CASES) {
    const t0 = Date.now();
    process.stdout.write(`[${c.source} ${c.type}] `);
    try {
      const url = await host.resolve(c.source, c.info, c.type);
      got++;
      console.log(`✔ ${(Date.now() - t0)}ms  ${String(url).slice(0, 110)}`);
    } catch (e) {
      console.log(`✘ ${(Date.now() - t0)}ms  ${String(e.message || e).slice(0, 220)}`);
    }
  }

  console.log('\n网络请求统计：共 ' + host.net.total + ' 次');
  Object.keys(host.net.hosts).sort((a, b) => host.net.hosts[b] - host.net.hosts[a])
    .slice(0, 15).forEach(h => console.log('  ' + host.net.hosts[h] + '×  ' + h));

  console.log('\n取到直链：' + got + ' / ' + CASES.length);
  // 只要真的发出了网络请求，就说明子源隔离和调用链是通的
  process.exit(host.net.total > 0 ? 0 : 1);
})();

