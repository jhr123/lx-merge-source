/**
 * 模拟洛雪客户端的「支持平台与音质」批量检测：
 * 单进程内按平台顺序、逐档位连续请求（就像截图里那样 29 次），
 * 统计每档成功率，并记录失败原因。
 *
 * 用法：node tools/simulate.js [输出json]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});

const OUT = process.argv[2] || path.join(ROOT, 'tools', '_sim.json');

// 洛雪会为每个平台各找一首歌，这里用真实 ID
const SONGS = {
  tx: { songmid: '002E3MtF0IAMMY', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  wy: { songmid: '186016', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  kw: { songmid: '228908', rid: '228908', name: '起风了', singer: '买辣椒也用券', albumName: '起风了', interval: 325 },
  kg: { hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', songmid: '228908', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  mg: { songmid: '60084871688', rid: '60084871688', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
};

const L = console.log.bind(console);
console.log = () => {}; console.error = () => {}; console.warn = () => {};

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'sim' },
    on(e, cb) { if (e === 'request') handlers.push(cb); },
    send(e, d) { if (e === 'inited') inited = d; },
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
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); } catch (e) {}
  return { handlers, getInited: () => inited };
}

async function sizeOf(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) { const cl = r.headers.get('content-length'); if (cl) total = Number(cl); }
    return total;
  } catch { return 0; }
}

(async () => {
  const { handlers, getInited } = load();
  // 等引擎初始化（它要等 66 个子源各自 init）
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 500));
    if (getInited()) break;
  }
  const inited = getInited();
  if (!inited) { fs.writeFileSync(OUT, JSON.stringify({ error: '未初始化' })); process.exit(1); }

  const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, atmos_plus: 8, master: 9 };
  const rows = [];

  for (const plat of ['tx', 'wy', 'kw', 'kg', 'mg']) {
    const src = inited.sources[plat];
    if (!src) { rows.push({ plat, error: '未注册' }); continue; }
    const tiers = (src.qualitys || []).slice().sort((a, b) => RANK[a] - RANK[b]);
    for (const tier of tiers) {
      const t0 = Date.now();
      let url = null, err = null;
      try {
        url = await Promise.race([
          Promise.resolve(handlers[0]({ action: 'musicUrl', source: plat, info: { type: tier, musicInfo: Object.assign({}, SONGS[plat], { source: plat }) } })),
          new Promise((_, j) => setTimeout(() => j(new Error('外层超时20s')), 20000)),
        ]);
      } catch (e) { err = (e && e.message) || String(e); }
      const ms = Date.now() - t0;
      let bytes = 0;
      if (typeof url === 'string') bytes = await sizeOf(url);
      rows.push({
        plat, tier, ms,
        ok: !err && typeof url === 'string',
        mb: bytes ? +(bytes / 1048576).toFixed(2) : 0,
        err: err ? String(err).slice(0, 90) : null,
        host: typeof url === 'string' ? url.replace(/^https?:\/\//, '').split('/')[0] : null,
      });
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 2));
  process.exit(0);
})();
