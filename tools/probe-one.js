// 单个源探针：独立进程运行，由外部超时控制
process.on('unhandledRejection', () => {});
const fs = require('fs');

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9 };

const file = process.argv[2];
const code = fs.readFileSync(file, 'utf8');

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

setTimeout(() => {
  const kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
  if (!state.inited) {
    fs.writeFileSync(process.argv[3], JSON.stringify({ ok: false, kb, err: state.err || 'no-inited' }));
    process.exit(0);
  }
  const ps = Object.keys(state.inited.sources || {});
  const cov = ['tx', 'wy', 'kg', 'kw'].filter(p => ps.includes(p));
  let maxQ = '-', maxR = 0;
  ps.forEach(p => (state.inited.sources[p].qualitys || []).forEach(q => {
    const r = RANK[q] || 0; if (r > maxR) { maxR = r; maxQ = q; }
  }));
  fs.writeFileSync(process.argv[3], JSON.stringify({ ok: true, kb, platforms: ps, covered: cov.length, maxQ, handlers: handlers.length }));
  process.exit(0);
}, 1500);
