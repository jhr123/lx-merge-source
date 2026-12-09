/**
 * 精确对比：同一首歌，不同子源的 flac 实际码率。
 * 用法：node tools/cmp.js <子源1> <子源2> ... -- <songmid> <时长>
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const args = process.argv.slice(2);
const sep = args.indexOf('--');
const files = sep >= 0 ? args.slice(0, sep) : args;
const MID = sep >= 0 ? args[sep + 1] : '002E3MtF0IAMMY';
const DUR = sep >= 0 ? Number(args[sep + 2]) : 235;
const TIERS = ['320k', 'flac', 'flac24bit'];

function load(file) {
  const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'cmp' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited') inited = d; },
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
  const L = console.log, E = console.error, W = console.warn;
  console.log = () => {}; console.error = () => {}; console.warn = () => {};
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); }
  catch (e) { }
  finally { setTimeout(() => { console.log = L; console.error = E; console.warn = W; }, 80); }
  return { handlers, getInited: () => inited };
}

async function sizeKbps(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) { const cl = r.headers.get('content-length'); if (cl) total = Number(cl); }
    return total ? Math.round(total * 8 / 1024 / DUR) : 0;
  } catch { return 0; }
}

(async () => {
  const OUT = [];
  for (const f of files) {
    const { handlers, getInited } = load(f);
    await new Promise(r => setTimeout(r, 1500));
    const inited = getInited();
    if (!inited || !handlers.length) { OUT.push({ file: f, err: '未初始化' }); continue; }
    const tx = inited.sources && inited.sources.tx;
    const row = { file: path.basename(f), declared: tx ? tx.qualitys.join(',') : '无', tiers: {} };
    for (const q of TIERS) {
      const info = { songmid: MID, name: '?', singer: '?', albumName: '?', interval: DUR, source: 'tx' };
      let url = null;
      try {
        url = await Promise.race([
          handlers[0]({ action: 'musicUrl', source: 'tx', info: { type: q, musicInfo: info } }),
          new Promise((_, j) => setTimeout(() => j(new Error('超时')), 20000)),
        ]);
      } catch (e) { row.tiers[q] = 'ERR'; continue; }
      if (typeof url !== 'string') { row.tiers[q] = '非直链'; continue; }
      row.tiers[q] = await sizeKbps(url);
    }
    OUT.push(row);
  }
  fs.writeFileSync(path.join(ROOT, 'tools', '_cmp.json'), JSON.stringify(OUT, null, 2));
  process.exit(0);
})();
