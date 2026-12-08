/**
 * 抓酷狗 master 的原始响应，看 0.00MB 那个链接到底是什么。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const PLAT = process.argv[2] || 'kg';
const Q = process.argv[3] || 'master';
const INFO = { hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', songmid: '228908', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235, source: PLAT };

function load() {
  const code = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
  const handlers = []; let inited = null; let onInited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'raw' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited') { inited = d; if (onInited) onInited(d); } },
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

(async () => {
  const { handlers, ready } = load();
  const inited = await Promise.race([ready, new Promise((_, j) => setTimeout(() => j(new Error('未 inited')), 20000))]).catch(e => { console.error(e.message); return null; });
  if (!inited) process.exit(1);

  console.log = console.log;
  let url;
  try {
    url = await Promise.race([
      handlers[0]({ action: 'musicUrl', source: PLAT, info: { type: Q, musicInfo: INFO } }),
      new Promise((_, j) => setTimeout(() => j(new Error('取链超时')), 40000)),
    ]);
  } catch (e) { console.log('取链失败: ' + e.message); process.exit(1); }

  console.log('平台: ' + PLAT + ' | 档位: ' + Q);
  console.log('直链: ' + url);
  console.log('');

  // 带 Range 看响应头
  for (const [label, hdr] of [['Range 0-1', { range: 'bytes=0-1' }], ['无 Range', {}]]) {
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 10000);
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', ...hdr }, signal: ac.signal, redirect: 'manual' });
      clearTimeout(t);
      console.log('--- ' + label + ' ---');
      console.log('  状态: ' + r.status + ' ' + r.statusText);
      console.log('  类型: ' + (r.headers.get('content-type') || '-'));
      console.log('  长度: ' + (r.headers.get('content-length') || '-'));
      console.log('  区间: ' + (r.headers.get('content-range') || '-'));
      console.log('  跳转: ' + (r.headers.get('location') || '-'));
      const buf = Buffer.from(await r.arrayBuffer());
      console.log('  实收: ' + buf.length + ' 字节');
      console.log('  前64字节: ' + JSON.stringify(buf.slice(0, 64).toString('utf8')));
      console.log('');
    } catch (e) { console.log('--- ' + label + ' --- 请求异常: ' + e.message + '\n'); }
  }
  process.exit(0);
})();
