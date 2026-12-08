/**
 * 测打包后的 dist bundle：单个档位，看返回文件大小。
 * 用法：node tools/bcheck.js [平台] [档位...]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PLAT = process.argv[2] || 'tx';
const QS = process.argv.slice(3).length ? process.argv.slice(3) : ['master'];
const MID = process.env.MID || '002E3MtF0IAMMY';
const DUR = Number(process.env.DUR || 235);
const INFO = { songmid: MID, name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: DUR, source: PLAT };

function loadBundle() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = [];
  let inited = null;
  let onInited = null;

  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop',
    version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'bcheck' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) {
      if (ev === 'inited') { inited = d; if (onInited) onInited(d); }
    },
    request(url, opts, cb) {
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const method = (o.method || 'GET').toUpperCase();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 9000);
      fetch(url, { method, headers: o.headers || {}, body: method === 'GET' ? undefined : o.body, signal: ac.signal })
        .then(async (res) => {
          clearTimeout(t);
          const body = await res.text();
          if (c) c(null, { statusCode: res.status, headers: Object.fromEntries(res.headers), body });
        })
        .catch(e => { clearTimeout(t); if (c) c(e, null); });
    },
    utils: {
      crypto: {
        md5: s => require('crypto').createHash('md5').update(s).digest('hex'),
        randomBytes: n => require('crypto').randomBytes(n).toString('hex'),
        aesEncrypt: b => b, rsaEncrypt: b => b,
      },
      buffer: { from: (b, e) => Buffer.from(b, e), bufToString: (b, e) => Buffer.from(b).toString(e || 'utf8') },
    },
  };

  const ready = new Promise(res => { onInited = res; });

  // 屏蔽子源噪音，只看结论
  const origLog = console.log, origErr = console.error, origWarn = console.warn;
  console.log = () => {};
  console.error = () => {};
  console.warn = () => {};
  try {
    new Function('globalThis', 'document', code)({ lx: fake }, undefined);
  } finally {
    setTimeout(() => { console.log = origLog; console.error = origErr; console.warn = origWarn; }, 50);
  }

  return { handlers, ready };
}

async function sizeOf(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) return Number(m[1]); }
    const cl = r.headers.get('content-length');
    if (cl) return Number(cl);
    return -1;
  } catch { return -1; }
}

(async () => {
  const { handlers, ready } = loadBundle();

  // 等引擎真正 inited（最多 20 秒）
  const inited = await Promise.race([
    ready,
    new Promise((_, rej) => setTimeout(() => rej(new Error('20s 内未 inited')), 20000)),
  ]).catch(e => { console.error(e.message); return null; });

  if (!inited) process.exit(1);
  const p = inited.sources && inited.sources[PLAT];
  console.log('bundle 声明 ' + PLAT + ' 音质: ' + (p ? (p.qualitys || []).join(', ') : '无'));
  console.log('');

  for (const q of QS) {
    const t0 = Date.now();
    let url = null, err = null;
    try {
      url = await Promise.race([
        handlers[0]({ action: 'musicUrl', source: PLAT, info: { type: q, musicInfo: INFO } }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('外层超时 40s')), 40000)),
      ]);
    } catch (e) { err = (e && e.message) || String(e); }
    const ms = Date.now() - t0;

    if (err) { console.log(q.padEnd(12) + '失败  ' + err.slice(0, 90)); continue; }
    if (typeof url !== 'string') { console.log(q.padEnd(12) + '非字符串: ' + typeof url); continue; }

    const bytes = await sizeOf(url);
    const kbps = bytes > 0 ? Math.round(bytes * 8 / 1024 / DUR) : 0;
    const host = url.replace(/^https?:\/\//, '').split('/')[0];
    console.log(
      q.padEnd(12) +
      (bytes > 0 ? (bytes / 1048576).toFixed(2) + 'MB' : '?').padEnd(11) +
      (kbps ? kbps + 'kbps' : '?').padEnd(11) +
      (ms + 'ms').padEnd(10) + host
    );
  }
  process.exit(0);
})();
