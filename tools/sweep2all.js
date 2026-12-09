/**
 * 补测：在 QQ 上失败的源，看它们在网易/酷我/酷狗/咪咕上是否可用。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});
const L = console.log.bind(console);
console.log = () => {}; console.error = () => {}; console.warn = () => {};

const NAMES = ['xinghai', 'yuningxi', 'qdy', 'changqing', 'qingliang', 'feichangdao',
  'suyin', 'huanyin', 'huibq', 'flower'];

// 各平台通用样本
const INFO = {
  tx: { songmid: '002E3MtF0IAMMY', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  wy: { songmid: '186016', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  kw: { songmid: '228908', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  kg: { hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', songmid: '228908', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
  mg: { songmid: '60084871688', rid: '60084871688', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
};
const PLATS = ['wy', 'kw', 'kg', 'mg'];

function loadCode(code) {
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'sw2' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited') inited = d; },
    request(url, opts, cb) {
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const m = (o.method || 'GET').toUpperCase();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 7000);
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

async function kbpsOf(url, dur) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 7000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) { const cl = r.headers.get('content-length'); if (cl) total = Number(cl); }
    return total ? Math.round(total * 8 / 1024 / dur) : 0;
  } catch { return 0; }
}

(async () => {
  const rows = [];
  for (const n of NAMES) {
    const url = `https://raw.githubusercontent.com/pdone/lx-music-source/main/${n}/latest.js`;
    let code;
    try {
      const r = await fetch(url);
      if (!r.ok) { rows.push({ id: n, status: 'HTTP ' + r.status }); continue; }
      code = await r.text();
    } catch (e) { rows.push({ id: n, status: '下载失败' }); continue; }

    const { handlers, getInited } = loadCode(code);
    await new Promise(r => setTimeout(r, 1600));
    const inited = getInited();
    if (!inited || !handlers.length) { rows.push({ id: n, status: '未初始化' }); continue; }

    const row = { id: n, platforms: Object.keys(inited.sources || {}), hits: {} };
    for (const p of PLATS) {
      if (!inited.sources[p]) continue;
      let got = 0;
      for (const q of ['320k', 'flac']) {
        let u = null;
        try {
          u = await Promise.race([
            Promise.resolve(handlers[0]({ action: 'musicUrl', source: p, info: { type: q, musicInfo: Object.assign({}, INFO[p], { source: p }) } })),
            new Promise((_, j) => setTimeout(() => j(new Error('to')), 14000)),
          ]);
        } catch (e) { continue; }
        if (typeof u !== 'string') continue;
        const kb = await kbpsOf(u, 235);
        if (kb > got) got = kb;
      }
      if (got > 0) row.hits[p] = got;
    }
    row.status = Object.keys(row.hits).length ? 'ok' : '全平台失败';
    rows.push(row);
  }
  fs.writeFileSync(path.join(ROOT, 'tools', '_sweep2.json'), JSON.stringify(rows, null, 2));
  process.exit(0);
})();
