/**
 * 全量扫描：把所有已知 LX 音源仓库的源都探一遍，看哪些真能用。
 * 结果写 tools/_sweep-result.json
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// 候选：来自 GitHub 搜索的高星音源仓库，列出其 raw 直链
const CANDIDATES = [
  // pdone 全量 17 个（唯一有稳定 latest.js 的仓库）
  ...['xinglan', 'jiexiang', 'xinghai', 'yuningxi', 'qdy', 'changqing', 'qingliang',
    'feichangdao', 'helloworld', 'suyin', 'huanyin', 'hyw', 'huibq', 'fish',
    'flower', 'grass', 'juhe'].map(n => ({
      id: 'pd_' + n,
      url: `https://raw.githubusercontent.com/pdone/lx-music-source/main/${n}/latest.js`,
      auto: true,
    })),
  // 其他仓库：文件名固定、可以拉的（逐个实测）
  { id: 'hb_huibq', url: 'https://raw.githubusercontent.com/Huibq/keep-alive/master/source/huibq.js', auto: false },
  { id: 'jx_haonan', url: 'https://raw.githubusercontent.com/haonanren118/jiexiang-Music-Source/main/%E6%9D%B0%E7%BF%94%E9%9F%B3%E4%B9%90%E6%BA%90.js', auto: false },
  { id: 'gd_7878', url: 'https://raw.githubusercontent.com/7878gyc/gdstudio-lx-source/main/gdstudio.js', auto: false },
];

const INFO = { songmid: '002E3MtF0IAMMY', name: '光年之外', singer: 'G.E.M.邓紫棋', albumName: '光年之外', interval: 235, source: 'tx' };
const TEST_Q = ['128k', '320k', 'flac', 'master'];

// 子源里大量未捕获 rejection（它们的内部 Promise 全挂时直接抛），
// 必须全局兜住，否则整个扫描脚本会被拖崩。
process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});

const L = console.log.bind(console);
console.log = () => {}; console.error = () => {}; console.warn = () => {};

function loadCode(code) {
  const handlers = []; let inited = null; let err = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop', version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'sweep' },
    on(ev, cb) { if (ev === 'request') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited') inited = d; },
    request(url, opts, cb) {
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const m = (o.method || 'GET').toUpperCase();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 7000);
      fetch(url, { method: m, headers: o.headers || {}, body: m === 'GET' ? undefined : o.body, signal: ac.signal })
        .then(async r => { clearTimeout(t); const b = await r.text(); if (c) c(null, { statusCode: r.status, headers: Object.fromEntries(r.headers), body: b }); })
        .catch(e => { clearTimeout(t); if (c) c(e, null); });
    },
    utils: {
      crypto: { md5: s => require('crypto').createHash('md5').update(s).digest('hex'), randomBytes: n => require('crypto').randomBytes(n).toString('hex'), aesEncrypt: b => b, rsaEncrypt: b => b },
      buffer: { from: (b, e) => Buffer.from(b, e), bufToString: (b, e) => Buffer.from(b).toString(e || 'utf8') },
    },
  };
  try { new Function('globalThis', 'document', code)({ lx: fake }, undefined); }
  catch (e) { err = e.message; }
  return { handlers, getInited: () => inited, getErr: () => err };
}

async function kbpsOf(url, dur) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 7000);
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' }, signal: ac.signal });
    clearTimeout(t);
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) { const cl = r.headers.get('content-length'); if (cl) total = Number(cl); }
    return total ? Math.round(total * 8 / 1024 / dur) : 0;
  } catch { return 0; }
}

(async () => {
  const rows = [];
  for (const c of CANDIDATES) {
    const row = { id: c.id, auto: c.auto, url: c.url };
    let code = null;
    try {
      const r = await fetch(c.url);
      if (!r.ok) { row.status = 'HTTP ' + r.status; rows.push(row); continue; }
      code = await r.text();
    } catch (e) { row.status = '下载失败'; rows.push(row); continue; }

    row.kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
    const { handlers, getInited, getErr } = loadCode(code);
    await new Promise(r => setTimeout(r, 1500));
    const inited = getInited();
    if (!inited) { row.status = '未初始化' + (getErr() ? '：' + getErr().slice(0, 40) : ''); rows.push(row); continue; }
    if (!handlers.length) { row.status = '无处理器'; rows.push(row); continue; }

    const srcs = inited.sources || {};
    row.platforms = Object.keys(srcs);
    const tx = srcs.tx;
    row.txQualitys = tx ? (tx.qualitys || []) : null;
    if (!row.platforms.length) { row.status = '无平台'; rows.push(row); continue; }

    // 只在支持 tx 时测音质
    row.tiers = {};
    if (tx) {
      for (const q of TEST_Q) {
        let url = null;
        try {
          url = await Promise.race([
            Promise.resolve(handlers[0]({ action: 'musicUrl', source: 'tx', info: { type: q, musicInfo: Object.assign({}, INFO) } })),
            new Promise((_, j) => setTimeout(() => j(new Error('to')), 15000)),
          ]);
        } catch (e) { row.tiers[q] = 0; continue; }
        if (typeof url !== 'string') { row.tiers[q] = 0; continue; }
        row.tiers[q] = await kbpsOf(url, 235);
      }
      const vals = Object.values(row.tiers).filter(x => x > 0);
      row.status = vals.length ? 'ok' : '取链全失败';
      row.best = vals.length ? Math.max(...vals) : 0;
    } else {
      row.status = '不支持 tx';
    }
    rows.push(row);
  }

  fs.writeFileSync(path.join(ROOT, 'tools', '_sweep-result.json'), JSON.stringify(rows, null, 2));
  process.exit(0);
})();
