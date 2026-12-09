/**
 * 对「0MB」的链接做真实下载验证：拉 2KB，看是否真音频数据。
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
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'z' },
    on(e, cb) { if (e === 'request') handlers.push(cb); },
    send(e, d) { if (e === 'inited') inited = d; },
    request(u, o, cb) {
      const oo = typeof o === 'function' ? {} : (o || {});
      const c = typeof o === 'function' ? o : cb;
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 9000);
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

function detect(buf) {
  if (buf.length === 0) return '空';
  const m = buf.slice(0, 4);
  if (m[0] === 0x49 && m[1] === 0x44 && m[2] === 0x33) return 'MP3(ID3)';
  if (m[0] === 0xFF && (m[1] & 0xE0) === 0xE0) return 'MP3';
  if (m.toString() === 'fLaC') return 'FLAC';
  if (m.toString() === 'OggS') return 'OGG';
  if (buf.slice(4, 8).toString() === 'ftyp') return 'M4A';
  if (m.slice(0, 2).toString() === 'RI') return 'WAV';
  const txt = buf.slice(0, 40).toString('utf8');
  if (/^[\x20-\x7E\r\n\t]+$/.test(txt)) return '文本:' + JSON.stringify(txt.slice(0, 30));
  return '未知(' + m.toString('hex') + ')';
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

  // 只测上次报 0MB 的那几个
  const targets = [['tx', '128k'], ['kw', '128k'], ['kw', '320k'], ['kw', 'master']];
  const out = [];
  for (const [plat, tier] of targets) {
    let url = null;
    try {
      url = await Promise.race([
        Promise.resolve(handlers[0]({ action: 'musicUrl', source: plat, info: { type: tier, musicInfo: Object.assign({}, SONGS[plat], { source: plat }) } })),
        new Promise((_, j) => setTimeout(() => j(new Error('取链超时')), 25000)),
      ]);
    } catch (e) { out.push({ plat, tier, err: e.message }); continue; }
    if (typeof url !== 'string') { out.push({ plat, tier, err: '非直链' }); continue; }

    // 真实下载 2KB
    let res = { plat, tier, url: url.slice(0, 80) };
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 15000);
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-2047' }, signal: ac.signal });
      clearTimeout(t);
      const buf = Buffer.from(await r.arrayBuffer());
      res.status = r.status;
      res.ctype = r.headers.get('content-type') || '-';
      res.cr = r.headers.get('content-range') || '-';
      res.cl = r.headers.get('content-length') || '-';
      res.got = buf.length;
      res.format = detect(buf);
    } catch (e) { res.err = e.message; }
    out.push(res);
  }
  fs.writeFileSync(path.join(ROOT, 'tools', '_zero.json'), JSON.stringify(out, null, 2));
  process.exit(0);
})();
