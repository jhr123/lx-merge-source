/**
 * 核实「0MB」的档位到底是真坏链还是测量误差。
 * 做法：拿到直链后真实下载前 2KB，看 magic bytes。
 * 用法：node tools/verify-zero.js <平台> <档位> [次数]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});
const L = console.log.bind(console);
console.log = () => {}; console.error = () => {}; console.warn = () => {};

const PLAT = process.argv[2] || 'wy';
const TIER = process.argv[3] || '128k';
const TIMES = Number(process.argv[4] || '3');

const SONGS = {
  tx: { songmid: '002E3MtF0IAMMY', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 236 },
  wy: { songmid: '449818741', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 236 },
  kw: { songmid: '228908', rid: '228908', name: '起风了', singer: '买辣椒也用券', albumName: '起风了', interval: 326 },
  kg: { hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', songmid: '228908', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 236 },
  mg: { songmid: '60084871688', rid: '60084871688', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 236 },
};

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'vz' },
    on(e, cb) { if (e === 'request') handlers.push(cb); },
    send(e, d) { if (e === 'inited') inited = d; },
    request(u, o, cb) {
      const oo = typeof o === 'function' ? {} : (o || {});
      const c = typeof o === 'function' ? o : cb;
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 12000);
      fetch(u, { method: (oo.method || 'GET').toUpperCase(), headers: oo.headers || {}, signal: ac.signal })
        .then(async r => {
          clearTimeout(t);
          const body = await r.text();
          const rr = { statusCode: r.status, headers: Object.fromEntries(r.headers), body };
          if (c) c(null, rr, body);
        })
        .catch(e => { clearTimeout(t); if (c) c(e, null, null); });
    },
    utils: {
      crypto: {
        md5: s => require('crypto').createHash('md5').update(s).digest('hex'),
        randomBytes: n => require('crypto').randomBytes(n).toString('hex'),
        aesEncrypt: (data, mode, key, iv) => {
          const m = mode === 'aes-128-cbc' ? 'aes-128-cbc' : 'aes-128-ecb';
          const ci = require('crypto').createCipheriv(m, Buffer.from(key, 'utf8'), iv ? Buffer.from(iv, 'utf8') : null);
          return Buffer.concat([ci.update(Buffer.from(String(data))), ci.final()]);
        },
        rsaEncrypt: (b) => b,
      },
      buffer: { from: (b, e) => Buffer.from(b, e), bufToString: (b, e) => Buffer.from(b).toString(e || 'utf8') },
    },
  };
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); } catch (e) {}
  return { handlers, getInited: () => inited };
}

function detect(buf) {
  if (!buf.length) return '空响应';
  const m = buf.slice(0, 4);
  if (m[0] === 0x49 && m[1] === 0x44 && m[2] === 0x33) return 'MP3(ID3)';
  if (m[0] === 0xFF && (m[1] & 0xE0) === 0xE0) return 'MP3';
  if (m.toString() === 'fLaC') return 'FLAC';
  if (m.toString() === 'OggS') return 'OGG';
  if (buf.slice(4, 8).toString() === 'ftyp') return 'M4A';
  if (m.slice(0, 2).toString() === 'RI') return 'WAV';
  const txt = buf.slice(0, 60).toString('utf8');
  if (/^[\x20-\x7E\r\n\t]+$/.test(txt)) return '文本:' + JSON.stringify(txt.slice(0, 40));
  return '未知(' + m.toString('hex') + ')';
}

(async () => {
  const { handlers, getInited } = load();
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 500)); if (getInited()) break; }
  if (!getInited()) { L('未初始化'); process.exit(1); }

  const out = [];
  for (let n = 1; n <= TIMES; n++) {
    const t0 = Date.now();
    let url = null, err = null;
    try {
      url = await Promise.race([
        Promise.resolve(handlers[0]({ action: 'musicUrl', source: PLAT, info: { type: TIER, musicInfo: Object.assign({}, SONGS[PLAT], { source: PLAT }) } })),
        new Promise((_, j) => setTimeout(() => j(new Error('取链超时25s')), 25000)),
      ]);
    } catch (e) { err = e.message; }
    const ms = Date.now() - t0;

    if (!url || typeof url !== 'string') {
      out.push({ n, ms, err: err || '非直链' });
      L('第' + n + '次: ' + ms + 'ms  取链失败: ' + (err || '非直链'));
      continue;
    }

    const host = url.replace(/^https?:\/\//, '').split('/')[0];
    // 真实下载 2KB
    let info = {};
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 15000);
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-2047' }, signal: ac.signal });
      clearTimeout(t);
      const buf = Buffer.from(await r.arrayBuffer());
      let total = 0;
      const cr = r.headers.get('content-range');
      if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
      if (!total && r.status === 200) { const cl = r.headers.get('content-length'); if (cl) total = Number(cl); }
      info = {
        status: r.status, ctype: r.headers.get('content-type') || '-',
        total, got: buf.length, fmt: detect(buf), cr: cr || '-',
      };
    } catch (e) { info = { fetchErr: e.message }; }

    out.push(Object.assign({ n, ms, host, url: url.slice(0, 90) }, info));
    L('第' + n + '次: ' + ms + 'ms  ' + host);
    L('   status=' + info.status + ' type=' + info.ctype);
    L('   总大小=' + (info.total ? (info.total / 1048576).toFixed(2) + 'MB' : '未知') +
      '  实收=' + info.got + 'B  格式=' + info.fmt);
    if (info.fetchErr) L('   下载失败: ' + info.fetchErr);
    await new Promise(r => setTimeout(r, 800));
  }

  fs.writeFileSync(path.join(ROOT, 'tools', '_verify-' + PLAT + '-' + TIER + '.json'), JSON.stringify(out, null, 2));
  process.exit(0);
})();
