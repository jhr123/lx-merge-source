process.on('unhandledRejection', () => {});
const fs = require('fs');
const BUNDLE = process.argv[2];
const LABEL = process.argv[3] || 'bundle';

async function doRequest(url, o = {}) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), o.timeout || 14000);
  try {
    const r = await fetch(url, { method: o.method || 'GET', headers: o.headers || {}, body: o.body, redirect: 'follow', signal: ac.signal });
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    const body = /json|text|javascript|xml|html/.test(ct) ? await r.text() : Buffer.from(await r.arrayBuffer());
    const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
    return { statusCode: r.status, headers: h, body };
  } finally { clearTimeout(t); }
}

const handlers = []; const state = { inited: null };
const lx = {
  EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
  env: 'desktop', version: '2.0.0',
  utils: {
    crypto: { md5: s => require('crypto').createHash('md5').update(String(s)).digest('hex'), aesEncrypt: () => Buffer.from('') },
    buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
  },
  request: (u, o, cb) => { doRequest(u, o || {}).then(r => cb(null, r)).catch(e => cb(e)); },
  on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
  send: (ev, d) => { if (ev === 'inited') state.inited = d; },
};
const sandbox = { lx };
new Function('globalThis', 'console', fs.readFileSync(BUNDLE, 'utf8'))(sandbox, { log(){}, error(){}, warn(){}, info(){}, group(){}, groupEnd(){} });

setTimeout(async () => {
  if (!state.inited) { console.log('[' + LABEL + '] init 失败'); process.exit(1); }
  const S = {
    tx: { songmid: '0039MnYb0qxYhV', name: '晴天', singer: '周杰伦', interval: 269 },
    wy: { songmid: '186016', name: '晴天', singer: '周杰伦', interval: 269 },
    kw: { rid: '440614', name: '晴天', singer: '周杰伦', interval: 269 },
    mg: { copyrightId: '60084600000', name: '晴天', singer: '周杰伦', interval: 269 },
  };
  const tiers = ['128k', '320k', 'flac', 'hires', 'master'];
  let ok = 0, tot = 0;
  console.log('\n[' + LABEL + '] 源数=' + (Object.keys(state.inited.sources).length));
  for (const p of ['tx', 'wy', 'kw', 'mg']) {
    let line = '  ' + p + ': ';
    for (const q of tiers) {
      tot++;
      try { await handlers[0]({ action: 'musicUrl', source: p, info: { type: q, musicInfo: S[p] } }); ok++; line += '✓'; }
      catch (e) { line += '✗'; }
    }
    console.log(line);
  }
  console.log('  合计 ' + ok + '/' + tot);
  const stats = sandbox.__lxMergeStats;
  process.exit(0);
}, 1500);
