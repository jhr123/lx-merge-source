/**
 * 批量扫描 v2：worker_threads 隔离 + 硬超时，避免 execFile 在受限环境失效
 * 用法：node tools/sweep2.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Worker } = require('worker_threads');

const ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'sources');
const OUT = path.join(ROOT, 'candidates2');
const BASE = 'https://raw.githubusercontent.com/xzh767/lxmusic-source-all/main/';

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9 };

const FILES = [
  'aya音源v1.0.2（QQ无下载）.js', 'monster.js', 'nya.js', 'zhizun.js',
  '公众号音源2.js', '安妮独家音源 v5.js', '小熊猫v1.1.1.js', '废材公社 内部源.js',
  '念心音源 v1.0.2.js', '梓澄公益音源二代v1.2.3.4.5.js', '無名v0.0.3.js',
  '统一音乐源.js', '肥猫不肥.js', '野花音源.js', '野草音源.js',
  'lx-music-source V3.0.js', 'MusicDownloader.js', '稳定版音源 v1.0.3.js',
  '聚合API接口2.0.js', 'ikun音源（中国香港服务器）v1.0.1.js',
];

const sha = s => crypto.createHash('sha256').update(s).digest('hex');

// worker 线程：加载单个源，回报声明
const WORKER_SRC = `
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
try {
  const code = fs.readFileSync(workerData.file, 'utf8');
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request:'request', inited:'inited', updateAlert:'updateAlert' },
    env:'desktop', version:'2.0.0',
    utils:{ crypto:{ md5:s=>'x', aesEncrypt:()=>Buffer.from('') }, buffer:{ bufToString:()=>'' } },
    request:(u,o,cb)=>setTimeout(()=>cb(new Error('offline')),0),
    on:(ev,cb)=>{ if(ev==='request') handlers.push(cb); },
    send:(ev,d)=>{ if(ev==='inited') inited=d; },
  };
  new Function('globalThis','document', code)({ lx: fake }, undefined);
  setTimeout(() => {
    parentPort.postMessage({ ok: !!inited, inited, handlers: handlers.length });
  }, 800);
} catch (e) {
  parentPort.postMessage({ ok: false, err: e && e.message });
}
`;

function probe(file, ms = 6000) {
  return new Promise((resolve) => {
    let done = false;
    const w = new Worker(WORKER_SRC, { eval: true, workerData: { file }, resourceLimits: { maxOldGenerationSizeMb: 256 } });
    const timer = setTimeout(() => { if (!done) { done = true; w.terminate(); resolve({ ok: false, err: 'timeout' }); } }, ms);
    w.on('message', m => { if (!done) { done = true; clearTimeout(timer); w.terminate(); resolve(m); } });
    w.on('error', e => { if (!done) { done = true; clearTimeout(timer); resolve({ ok: false, err: String(e.message || e) }); } });
    w.on('exit', () => { if (!done) { done = true; clearTimeout(timer); resolve({ ok: false, err: 'exited' }); } });
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const known = new Set();
  for (const f of fs.readdirSync(SRC_DIR).filter(x => x.endsWith('.js')))
    known.add(sha(fs.readFileSync(path.join(SRC_DIR, f), 'utf8')));

  const rows = [];
  let dup = 0, dlfail = 0;
  for (const name of FILES) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 15000);
    let code;
    try {
      const r = await fetch(BASE + encodeURIComponent(name), { signal: ac.signal });
      clearTimeout(t);
      if (!r.ok) { dlfail++; console.log('  HTTP ' + r.status + '  ' + name); continue; }
      code = await r.text();
    } catch { clearTimeout(t); dlfail++; console.log('  下载失败 ' + name); continue; }

    const h = sha(code);
    if (known.has(h)) { dup++; console.log('  重复    ' + name); continue; }
    known.add(h);
    const fp = path.join(OUT, 'y_' + sha(name).slice(0, 8) + '.js');
    fs.writeFileSync(fp, code, 'utf8');

    const j = await probe(fp);
    const kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
    if (!j.ok) { console.log(`  ✗ ${String(kb).padStart(7)}KB ${name} (${String(j.err).slice(0, 30)})`); continue; }
    const srcs = j.inited.sources || {};
    const ps = Object.keys(srcs);
    const cov = ['tx', 'wy', 'kg', 'kw'].filter(p => ps.includes(p)).length;
    let maxQ = '-', maxR = 0;
    ps.forEach(p => (srcs[p].qualitys || []).forEach(q => { const r = RANK[q] || 0; if (r > maxR) { maxR = r; maxQ = q; } }));
    console.log(`  ✓ ${cov}/4 ${String(maxQ).padEnd(10)} ${String(kb).padStart(7)}KB ${name}`);
    rows.push({ name, file: fp, kb, covered: cov, maxQ });
  }

  console.log('\n===== 可用清单 =====');
  rows.sort((a, b) => b.covered - a.covered || (RANK[b.maxQ] || 0) - (RANK[a.maxQ] || 0) || a.kb - b.kb);
  rows.forEach(r => console.log(`  ${r.covered}/4  ${String(r.maxQ).padEnd(10)} ${String(r.kb).padStart(7)}KB  ${r.name}`));
  fs.writeFileSync(path.join(OUT, 'sweep.json'), JSON.stringify(rows, null, 2), 'utf8');
  console.log(`\n重复 ${dup} / 下载失败 ${dlfail} / 可用 ${rows.length}`);
  process.exit(0);
})();
