/**
 * 通用扫描 v3：node tools/sweep3.js <rawBase> <filesJson>
 * filesJson: { "文件名.js": "相对路径", ... }
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Worker } = require('worker_threads');

const ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'sources');
const OUT = path.join(ROOT, 'candidates3');

const RAW_BASE = process.argv[2];
const LIST = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9 };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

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
  setTimeout(() => parentPort.postMessage({ ok: !!inited, inited }), 700);
} catch (e) { parentPort.postMessage({ ok: false, err: e && e.message }); }
`;

function probe(file, ms = 5000) {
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
  let dup = 0, fail = 0;
  for (const [name, rel] of Object.entries(LIST)) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 15000);
    let code;
    try {
      const r = await fetch(RAW_BASE + rel.split('/').map(encodeURIComponent).join('/'), { signal: ac.signal });
      clearTimeout(t);
      if (!r.ok) { console.log('  HTTP ' + r.status + '  ' + name); continue; }
      code = await r.text();
    } catch { clearTimeout(t); console.log('  下载失败 ' + name); continue; }

    const h = sha(code);
    if (known.has(h)) { dup++; continue; }
    known.add(h);

    const fp = path.join(OUT, 'z_' + sha(name).slice(0, 8) + '.js');
    fs.writeFileSync(fp, code, 'utf8');
    const j = await probe(fp);
    const kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
    if (!j.ok) { fail++; console.log(`  ✗ ${String(kb).padStart(6)}KB ${name} (${String(j.err).slice(0, 28)})`); continue; }
    const srcs = j.inited.sources || {};
    const ps = Object.keys(srcs);
    const cov = ['tx', 'wy', 'kg', 'kw'].filter(p => ps.includes(p)).length;
    let maxQ = '-', maxR = 0;
    ps.forEach(p => (srcs[p].qualitys || []).forEach(q => { const r = RANK[q] || 0; if (r > maxR) { maxR = r; maxQ = q; } }));
    console.log(`  ✓ ${cov}/4 ${String(maxQ).padEnd(10)} ${String(kb).padStart(6)}KB ${name}`);
    rows.push({ name, file: fp, kb, covered: cov, maxQ, platforms: ps });
  }

  console.log('\n===== 可用清单 =====');
  rows.sort((a, b) => b.covered - a.covered || (RANK[b.maxQ] || 0) - (RANK[a.maxQ] || 0) || a.kb - b.kb);
  rows.forEach(r => console.log(`  ${r.covered}/4 ${String(r.maxQ).padEnd(10)} ${String(r.kb).padStart(6)}KB ${r.name}`));
  fs.writeFileSync(path.join(OUT, 'sweep.json'), JSON.stringify(rows, null, 2), 'utf8');
  console.log(`\n重复 ${dup} / 失败 ${fail} / 可用 ${rows.length}`);
  process.exit(0);
})();
