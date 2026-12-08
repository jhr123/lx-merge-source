/**
 * 找出每个平台「真能出该档位」的源有哪些。
 * 用法：node tools/capability.js [平台]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const PLAT = process.argv[2] || 'mg';
const INFO = { songmid: '002E3MtF0IAMMY', hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235, source: PLAT };
const TIERS = ['master', 'atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac'];
const MIN_KBPS = { master: 2000, atmos_plus: 880, atmos: 720, hires: 880, flac24bit: 720, flac: 480 };

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let onInited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'cap' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited' && onInited) onInited(d); },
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
  const ready = new Promise(r => { onInited = r; });
  const L = console.log, E = console.error, W = console.warn;
  console.log = () => {}; console.error = () => {}; console.warn = () => {};
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); }
  finally { setTimeout(() => { console.log = L; console.error = E; console.warn = W; }, 60); }
  return { handlers, ready };
}

async function sizeKbps(url, dur) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    const cr = r.headers.get('content-range');
    let total = 0;
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) {
      const cl = r.headers.get('content-length');
      if (cl) total = Number(cl);
    }
    if (!total) return 0;
    return Math.round(total * 8 / 1024 / dur);
  } catch { return 0; }
}

(async () => {
  const { handlers, ready } = load();
  const inited = await Promise.race([ready, new Promise((_, j) => setTimeout(() => j(new Error('未 inited')), 20000))]).catch(() => null);
  if (!inited) { console.error('加载失败'); process.exit(1); }

  const p = inited.sources[PLAT];
  console.log('平台: ' + PLAT + ' | 声明: ' + (p ? (p.qualitys || []).join(', ') : '无'));
  console.log('');

  for (const tier of TIERS) {
    let url;
    try {
      url = await Promise.race([
        handlers[0]({ action: 'musicUrl', source: PLAT, info: { type: tier, musicInfo: INFO } }),
        new Promise((_, j) => setTimeout(() => j(new Error('超时')), 35000)),
      ]);
    } catch (e) {
      console.log(tier.padEnd(12) + '失败 ' + e.message.slice(0, 40));
      continue;
    }
    if (typeof url !== 'string') { console.log(tier.padEnd(12) + '非字符串'); continue; }
    const kbps = await sizeKbps(url, 235);
    const host = url.replace(/^https?:\/\//, '').split('/')[0];
    const need = MIN_KBPS[tier] || 0;
    const verdict = kbps >= need ? '✓ 达标' : (kbps > 0 ? '✗ 冒充(需' + need + ')' : '? 大小未知');
    console.log(tier.padEnd(12) + (kbps ? kbps + 'kbps' : '?').padEnd(12) + verdict.padEnd(16) + host);
  }
  process.exit(0);
})();
