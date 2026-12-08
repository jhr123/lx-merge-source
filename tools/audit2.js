process.on('unhandledRejection', () => {});
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'candidates');
const BASE = 'https://raw.githubusercontent.com/Macrohard0001/lx-ikun-music-sources/main/V261204/';

const REST = [
  'A级/009_[A]𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ_261107.js',
  'A级/010_[A]屿溪-终章（修复版）_0.1.0.js',
  'A级/012_[A]西瓜聚合源_v1.40.js',
];

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9 };

function encPath(p) { return p.split('/').map(s => encodeURIComponent(s)).join('/'); }

function probe(code) {
  const handlers = [];
  const state = { inited: null, err: null };
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.0.0',
    utils: {
      crypto: { md5: s => require('crypto').createHash('md5').update(String(s)).digest('hex'), aesEncrypt: () => Buffer.from('') },
      buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
    },
    request: (u, o, cb) => setTimeout(() => cb(new Error('offline')), 0),
    on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
    send: (ev, d) => { if (ev === 'inited') state.inited = d; },
  };
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); }
  catch (e) { state.err = (e && e.message) || String(e); }
  return { handlers, state };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const rel of REST) {
    const name = path.basename(rel).replace(/\.js$/, '');
    process.stdout.write('下载 ' + name.slice(0, 30).padEnd(32));
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 20000);
    let code;
    try {
      const r = await fetch(BASE + encPath(rel), { signal: ac.signal });
      clearTimeout(t);
      if (!r.ok) { console.log('HTTP ' + r.status); continue; }
      code = await r.text();
      fs.writeFileSync(path.join(OUT, name + '.js'), code, 'utf8');
    } catch (e) {
      clearTimeout(t);
      console.log('失败 ' + e.name + ' ' + e.message);
      continue;
    }
    const { handlers, state } = probe(code);
    await new Promise(r => setTimeout(r, 1000));
    const kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
    if (!state.inited) { console.log(`加载失败 ${kb}KB ${state.err || '无 inited'}`); continue; }
    const ps = Object.keys(state.inited.sources || {});
    const cov = ['tx', 'wy', 'kg', 'kw'].filter(p => ps.includes(p)).length;
    let maxQ = '-', maxR = 0;
    ps.forEach(p => (state.inited.sources[p].qualitys || []).forEach(q => {
      const r = RANK[q] || 0; if (r > maxR) { maxR = r; maxQ = q; }
    }));
    console.log(`${String(kb).padStart(6)}KB ${cov}/4 最高=${maxQ} handler=${handlers.length}`);
  }
})();
