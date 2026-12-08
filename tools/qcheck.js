/**
 * 最小验证：单个子源、单首歌、3 个档位，看返回文件的真实大小。
 * 目的：确认「请求 master 时拿到的是不是 128k 文件」。
 *
 * 用法：node tools/qcheck.js <子源文件> [songmid]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILE = process.argv[2] || 'sources/xinglan.js';
const MID = process.argv[3] || '0039MnYb0qxYhV';
const DUR = 269; // 晴天时长（秒）

const TEST_Q = ['128k', '320k', 'flac', 'master'];

function loadSub(file) {
  const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const handlers = [];
  let inited = null;

  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop',
    version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'qcheck' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited') inited = d; },
    request(url, opts, cb) {
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const method = (o.method || 'GET').toUpperCase();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 10000);
      fetch(url, { method, headers: o.headers || {}, body: method === 'GET' ? undefined : o.body, signal: ac.signal })
        .then(async (res) => {
          clearTimeout(t);
          const body = await res.text();
          if (c) c(null, { statusCode: res.status, headers: Object.fromEntries(res.headers), body });
        })
        .catch(e => { clearTimeout(t); if (c) c(e, null); });
    },
    utils: {
      crypto: {
        md5: s => require('crypto').createHash('md5').update(s).digest('hex'),
        randomBytes: n => require('crypto').randomBytes(n).toString('hex'),
        aesEncrypt: b => b, rsaEncrypt: b => b,
      },
      buffer: { from: (b, e) => Buffer.from(b, e), bufToString: (b, e) => Buffer.from(b).toString(e || 'utf8') },
    },
  };

  new Function('globalThis', 'document', code)({ lx: fake }, undefined);
  return { handlers, inited };
}

async function sizeOf(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) return Number(m[1]); }
    const cl = r.headers.get('content-length');
    if (cl) return Number(cl);
    return -1;
  } catch { return -1; }
}

(async () => {
  const { handlers, inited } = loadSub(FILE);
  await new Promise(r => setTimeout(r, 1200));

  if (!inited) { console.log('子源未初始化'); return; }
  const tx = inited.sources && inited.sources.tx;
  console.log('子源: ' + path.basename(FILE));
  console.log('声明 tx 音质: ' + (tx ? (tx.qualitys || []).join(', ') : '无'));
  if (!handlers.length) { console.log('无处理器'); return; }
  console.log('');

  const info = { songmid: MID, name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: DUR, source: 'tx' };
  const seen = new Map();

  for (const q of TEST_Q) {
    const t0 = Date.now();
    let url = null, err = null;
    try {
      url = await Promise.race([
        handlers[0]({ action: 'musicUrl', source: 'tx', info: { type: q, musicInfo: info } }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('超时')), 15000)),
      ]);
    } catch (e) { err = (e && e.message) || String(e); }
    const ms = Date.now() - t0;

    if (err) { console.log(q.padEnd(10) + '失败  ' + err.slice(0, 50)); continue; }
    if (typeof url !== 'string') { console.log(q.padEnd(10) + '返回值非字符串: ' + typeof url); continue; }

    const bytes = await sizeOf(url);
    const kbps = bytes > 0 ? Math.round(bytes * 8 / 1024 / DUR) : 0;
    const host = url.replace(/^https?:\/\//, '').split('/')[0];
    console.log(
      q.padEnd(10) +
      (bytes > 0 ? (bytes / 1048576).toFixed(2) + 'MB' : '?').padEnd(10) +
      (kbps ? kbps + 'kbps' : '?').padEnd(10) +
      (ms + 'ms').padEnd(9) +
      host
    );
    if (bytes > 0) {
      if (!seen.has(bytes)) seen.set(bytes, []);
      seen.get(bytes).push(q);
    }
  }

  console.log('');
  if (seen.size === 1) {
    console.log('✗ 四个档位拿到同一个文件 → 该源不区分音质');
  } else {
    console.log('不同文件数: ' + seen.size);
    for (const [b, qs] of seen) console.log('  ' + (b / 1048576).toFixed(2) + 'MB ← ' + qs.join(', '));
  }
})();
