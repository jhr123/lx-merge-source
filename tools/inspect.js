/**
 * 验证 0MB 的链接到底是坏链还是测量误差：
 * 实际下载前 2KB，看是不是真音频数据。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});
const L = console.log.bind(console);
console.log = () => {}; console.error = () => {}; console.warn = () => {};

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'v' },
    on(e, cb) { if (e === 'request') handlers.push(cb); },
    send(e, d) { if (e === 'inited') inited = d; },
    request(u, o, cb) {
      const oo = typeof o === 'function' ? {} : (o || {});
      const c = typeof o === 'function' ? o : cb;
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 8000);
      fetch(u, { method: (oo.method || 'GET').toUpperCase(), headers: oo.headers || {}, signal: ac.signal })
        .then(async r => { clearTimeout(t); if (c) c(null, { statusCode: r.status, headers: Object.fromEntries(r.headers), body: await r.text() }); })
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

/** 真下载前 2KB，判断是不是音频 */
async function inspect(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 10000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-2047' }, signal: ac.signal });
    clearTimeout(t);
    const buf = Buffer.from(await r.arrayBuffer());
    const magic = buf.slice(0, 4);
    let kind = '未知';
    if (magic[0] === 0x49 && magic[1] === 0x44 && magic[2] === 0x33) kind = 'MP3(ID3)';
    else if (magic[0] === 0xFF && (magic[1] & 0xE0) === 0xE0) kind = 'MP3';
    else if (magic.toString() === 'fLaC') kind = 'FLAC';
    else if (magic.toString() === 'OggS') kind = 'OGG';
    else if (buf.slice(4, 8).toString() === 'ftyp') kind = 'MP4/M4A';
    else if (buf.slice(0, 2).toString() === 'RI') kind = 'WAV';
    const text = buf.slice(0, 64).toString('utf8');
    const isText = /^[\x20-\x7E\r\n\t]*$/.test(text) && text.length > 0;
    return {
      status: r.status, bytes: buf.length, kind, isText,
      ctype: r.headers.get('content-type') || '-',
      cr: r.headers.get('content-range') || '-',
      head: isText ? JSON.stringify(text.slice(0, 50)) : magic.toString('hex'),
    };
  } catch (e) { return { err: e.message }; }
}

(async () => {
  const { handlers, getInited } = load();
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 500)); if (getInited()) break; }
  const inited = getInited();
  if (!inited) process.exit(1);

  const SONGS = {
    tx: { songmid: '002E3MtF0IAMMY', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235 },
    kw: { songmid: '228908', rid: '228908', name: '起风了', singer: '买辣椒也用券', albumName: '起风了', interval: 325 },
  };

  const targets = [['tx', '128k'], ['tx', '320k'], ['kw', '128k'], ['kw', '320k'], ['kw', 'flac']];
  const out = [];
  for (const [plat, tier] of targets) {
    let url = null;
    try {
      url = await Promise.race([
        Promise.resolve(handlers[0]({ action: 'musicUrl', source: plat, info: { type: tier, musicInfo: Object.assign({}, SONGS[plat], { source: plat }) } })),
        new Promise((_, j) => setTimeout(() => j(new Error('超时')), 20000)),
      ]);
    } catch (e) { out.push({ plat, tier, err: e.message }); continue; }
    if (typeof url !== 'string') { out.push({ plat, tier, err: '非直链' }); continue; }
    const info = await inspect(url);
    out.push(Object.assign({ plat, tier, url: url.slice(0, 70) }, info));
  }
  fs.writeFileSync(path.join(ROOT, 'tools', '_inspect.json'), JSON.stringify(out, null, 2));
  process.exit(0);
})();
