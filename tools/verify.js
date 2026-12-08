/**
 * 按「各平台实际声明的档位」逐档实测，模拟洛雪界面的检测结果。
 * 结果写入 JSON 文件（stdout 会被子源日志污染，所以不靠它）。
 *
 * 用法：node tools/verify.js <输出json> [平台...]
 * 例：  node tools/verify.js out.json tx wy
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const OUT_FILE = process.argv[2] || path.join(ROOT, 'tools', '_verify.json');
const ALL = ['tx', 'wy', 'kg', 'kw', 'mg'];
const PLATS = process.argv.slice(3).length ? process.argv.slice(3) : ALL;

const MIN_KBPS = {
  '128k': 96, '192k': 144, '320k': 256, flac: 480, flac24bit: 720,
  hires: 880, atmos: 720, atmos_plus: 880, master: 2000,
};
const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, atmos_plus: 8, master: 9 };
const INFO = {
  songmid: '002E3MtF0IAMMY', hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', rid: '228908',
  name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235,
};

// 抓住原始输出，然后永久静音 console（子源异步日志也一起吞掉）
const L = console.log.bind(console);
console.log = () => {};
console.error = () => {};
console.warn = () => {};
// 有些子源直接写 stdout，这里也一并压掉
const origWrite = process.stdout.write.bind(process.stdout);

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let onInited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'vf' },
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
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); }
  catch (e) { /* 忽略子源初始化异常 */ }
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
  const inited = await Promise.race([
    ready,
    new Promise((_, j) => setTimeout(() => j(new Error('未 inited')), 25000)),
  ]).catch(() => null);

  const rows = [];
  if (!inited) {
    fs.writeFileSync(OUT_FILE, JSON.stringify({ error: '未 inited' }, null, 2));
    process.exit(1);
  }

  for (const plat of PLATS) {
    const src = inited.sources[plat];
    if (!src) { rows.push({ plat, error: '未注册' }); continue; }
    const qs = (src.qualitys || []).slice().sort((a, b) => RANK[a] - RANK[b]);
    for (const tier of qs) {
      const info = Object.assign({}, INFO, { source: plat });
      const t0 = Date.now();
      let url = null, err = null;
      try {
        url = await Promise.race([
          handlers[0]({ action: 'musicUrl', source: plat, info: { type: tier, musicInfo: info } }),
          new Promise((_, j) => setTimeout(() => j(new Error('外层超时')), 45000)),
        ]);
      } catch (e) { err = e.message || String(e); }
      const ms = Date.now() - t0;

      if (err || typeof url !== 'string') {
        rows.push({ plat, tier, ms, verdict: 'fail', err: String(err || '非字符串').slice(0, 70) });
        continue;
      }
      const kb = await kbpsOf(url, INFO.interval);
      const need = MIN_KBPS[tier] || 0;
      const verdict = kb <= 0 ? 'unknown' : (kb >= need ? 'ok' : 'fake');
      rows.push({ plat, tier, kbps: kb, need, ms, verdict, host: url.replace(/^https?:\/\//, '').split('/')[0] });
    }
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(rows, null, 2));
  process.exit(0);
})();
