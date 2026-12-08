/**
 * 音质矩阵：5 平台 × 9 档，输出「档位 / 实际码率 / 判定」。
 * 子源日志全部静音，只看结论。用法：node tools/matrix2.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const PLATS = ['tx', 'wy', 'kg', 'kw', 'mg'];
const TIERS = ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'];
const MIN_KBPS = {
  '128k': 96, '192k': 144, '320k': 256, flac: 480, flac24bit: 720,
  hires: 880, atmos: 720, atmos_plus: 880, master: 2000,
};
const INFO = {
  songmid: '002E3MtF0IAMMY', hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', rid: '228908',
  name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235,
};

const L = console.log, E = console.error, W = console.warn;
function silence() { console.log = () => {}; console.error = () => {}; console.warn = () => {}; }
function unsilence() { console.log = L; console.error = E; console.warn = W; }

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let onInited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'mx' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited' && onInited) onInited(d); },
    request(url, opts, cb) {
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const m = (o.method || 'GET').toUpperCase();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 9000);
      fetch(url, { method: m, headers: o.headers || {}, body: m === 'GET' ? undefined : o.body, signal: ac.signal })
        .then(async r => { clearTimeout(t); const b = await r.text(); if (c) c(null, { statusCode: r.status, headers: Object.fromEntries(r.headers), body: b }); })
        .catch(e => { clearTimeout(t); if (c) c(e, null); });
    },
    utils: {
      crypto: { md5: s => require('crypto').createHash('md5').update(s).digest('hex'), randomBytes: n => require('crypto').randomBytes(n).toString('hex'), aesEncrypt: b => b, rsaEncrypt: b => b },
      buffer: { from: (b, e) => Buffer.from(b, e), bufToString: (b, e) => Buffer.from(b).toString(e || 'utf8') },
    },
  };
  const ready = new Promise(r => { onInited = r; });
  silence();
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); }
  finally { setTimeout(unsilence, 100); }
  return { handlers, ready };
}

async function kbpsOf(url, dur) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) {
      const cl = r.headers.get('content-length');
      if (cl) total = Number(cl);
    }
    return total ? Math.round(total * 8 / 1024 / dur) : 0;
  } catch { return 0; }
}

(async () => {
  const { handlers, ready } = load();
  const inited = await Promise.race([ready, new Promise((_, j) => setTimeout(() => j(new Error('未 inited')), 25000))]).catch(e => { L(e.message); return null; });
  if (!inited) process.exit(1);

  for (const plat of PLATS) {
    L('\n========== ' + plat.toUpperCase() + ' ==========');
    for (const tier of TIERS) {
      const info = Object.assign({}, INFO, { source: plat });
      silence();
      const t0 = Date.now();
      let url = null, err = null;
      try {
        url = await Promise.race([
          handlers[0]({ action: 'musicUrl', source: plat, info: { type: tier, musicInfo: info } }),
          new Promise((_, j) => setTimeout(() => j(new Error('外层超时')), 45000)),
        ]);
      } catch (e) { err = e.message || String(e); }
      unsilence();
      const ms = Date.now() - t0;

      if (err || typeof url !== 'string') {
        L('  ' + tier.padEnd(11) + '失败  ' + String(err || '非字符串').slice(0, 50));
        continue;
      }
      const kb = await kbpsOf(url, INFO.interval);
      const need = MIN_KBPS[tier] || 0;
      const mark = kb >= need ? '✓' : (kb > 0 ? '✗ 冒充' : '?');
      L('  ' + tier.padEnd(11) + (kb ? kb + 'kbps' : '?').padEnd(11) + (ms + 'ms').padEnd(9) + mark);
    }
  }
  process.exit(0);
})();
