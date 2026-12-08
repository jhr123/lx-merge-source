/**
 * 批量扫描：下载候选源 → 与已有源做内容指纹去重 → 逐个独立进程实测
 * 用法：node tools/sweep.js <repo> <owner> [子目录]
 */
process.on('unhandledRejection', () => {});
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'sources');
const OUT = path.join(ROOT, 'candidates2');

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9 };

// xzh767/lxmusic-source-all 根目录下的 js（已从 GitHub 目录接口拿到）
const FILES = [
  'aya音源v1.0.2（QQ无下载）.js', 'monster.js', 'nya.js', 'zhizun.js',
  '公众号音源2.js', '安妮独家音源 v5.js', '小熊猫v1.1.1.js', '废材公社 内部源.js',
  '念心音源 v1.0.2.js', '梓澄公益音源二代v1.2.3.4.5.js', '無名v0.0.3.js',
  '统一音乐源.js', '肥猫不肥.js', '野花音源.js', '野草音源.js',
  'lx-music-source V3.0.js', 'MusicDownloader.js', '稳定版音源 v1.0.3.js',
  '聚合API接口2.0.js', 'ikun音源（中国香港服务器）v1.0.1.js', 'ikun_latest.js',
  'ikun公益音源备用.js',
];

const BASE = 'https://raw.githubusercontent.com/xzh767/lxmusic-source-all/main/';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function probe(file) {
  return new Promise((resolve) => {
    const rf = path.join(OUT, '_r_' + path.basename(file) + '.json');
    const p = execFile('node', [path.join(__dirname, 'probe-one.js'), file, rf], { timeout: 25000 }, () => {
      try {
        const j = JSON.parse(fs.readFileSync(rf, 'utf8'));
        fs.unlinkSync(rf);
        resolve(j);
      } catch { resolve({ ok: false, err: 'timeout/crash' }); }
    });
    p.on('error', () => resolve({ ok: false, err: 'spawn' }));
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  // 已有源指纹
  const known = new Set();
  for (const f of fs.readdirSync(SRC_DIR).filter(x => x.endsWith('.js'))) {
    known.add(sha(fs.readFileSync(path.join(SRC_DIR, f), 'utf8')));
  }
  console.log('已有源 ' + known.size + ' 个，指纹去重用\n');

  const rows = [];
  let dup = 0;

  for (const name of FILES) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 20000);
    let code;
    try {
      const r = await fetch(BASE + encodeURIComponent(name), { signal: ac.signal });
      clearTimeout(t);
      if (!r.ok) { console.log('  HTTP ' + r.status + '  ' + name); continue; }
      code = await r.text();
    } catch (e) { clearTimeout(t); console.log('  下载失败 ' + name); continue; }

    const h = sha(code);
    if (known.has(h)) { dup++; console.log('  重复    ' + name); continue; }
    known.add(h);

    const safe = 'x_' + sha(name).slice(0, 8) + '_' + name.replace(/[^\w.\-]/g, '_');
    const fp = path.join(OUT, safe);
    fs.writeFileSync(fp, code, 'utf8');

    const j = await probe(fp);
    const kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
    if (!j.ok) { console.log(`  ✗ 失败 ${String(kb).padStart(6)}KB ${name} (${String(j.err).slice(0, 40)})`); continue; }
    console.log(`  ✓ ${j.covered}/4 ${String(j.maxQ).padEnd(10)} ${String(kb).padStart(7)}KB ${name}`);
    rows.push({ name, file: safe, kb, covered: j.covered, maxQ: j.maxQ });
  }

  console.log('\n===== 可用清单（按平台覆盖 / 音质排序）=====');
  rows.sort((a, b) => b.covered - a.covered || (RANK[b.maxQ] || 0) - (RANK[a.maxQ] || 0) || a.kb - b.kb);
  rows.forEach(r => console.log(`  ${r.covered}/4  ${String(r.maxQ).padEnd(10)} ${String(r.kb).padStart(7)}KB  ${r.name}`));
  fs.writeFileSync(path.join(OUT, 'sweep.json'), JSON.stringify(rows, null, 2), 'utf8');
  console.log(`\n重复 ${dup} 个，可用 ${rows.length} 个`);
})();
