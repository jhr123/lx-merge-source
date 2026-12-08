/**
 * 1) 逐个读每个源声明的 (平台,音质) 覆盖
 * 2) 用「贪心集合覆盖 + 冗余≥2」挑出最小但完整的子集
 * 3) 输出 lite-ids.json
 */
process.on('unhandledRejection', () => {});
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'sources');
const REDUNDANCY = Number(process.argv[2] || 3);
const RANK = { '128k':1,'192k':2,'320k':3,flac:4,flac24bit:5,hires:6,atmos:7,spatial:7,atmos_plus:8,master:9 };

// 读 build.js 名册里实际在用的 id->file
const bj = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8');
const roster = [];
const re = /id:\s*'([^']+)'[^}]*?file:\s*'([^']+)'/g; let m;
while ((m = re.exec(bj))) roster.push({ id: m[1], file: m[2] });

function loadOne(code) {
  const handlers = []; let inited = null;
  const fake = {
    EVENT_NAMES: { request:'request', inited:'inited', updateAlert:'updateAlert' },
    env:'desktop', version:'2.0.0',
    utils:{ crypto:{ md5:s=>'x', aesEncrypt:()=>Buffer.from('') }, buffer:{ bufToString:()=>'' } },
    request:(u,o,cb)=>setTimeout(()=>cb(new Error('offline')),0),
    on:(ev,cb)=>{ if(ev==='request') handlers.push(cb); },
    send:(ev,d)=>{ if(ev==='inited') inited=d; },
  };
  try { new Function('globalThis','document', code)({ lx: fake }, undefined); } catch(e){}
  return { handlers, inited };
}

(async () => {
  const bench = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname,'bench.json'),'utf8')); } catch { return []; } })();
  const winOf = {}; bench.forEach(b => { winOf[b.id] = b.win || 0; });

  const sources = [];
  for (const r of roster) {
    const fp = path.join(SRC, r.file);
    if (!fs.existsSync(fp)) continue;
    const { inited } = loadOne(fs.readFileSync(fp, 'utf8'));
    await new Promise(res => setTimeout(res, 350));
    if (!inited || !inited.sources) { console.log('  ! 加载失败，跳过:', r.id); continue; }
    const cells = new Set();
    for (const p of Object.keys(inited.sources)) {
      for (const q of (inited.sources[p].qualitys || [])) {
        if (RANK[q]) cells.add(p + '|' + q);
      }
    }
    sources.push({ id: r.id, cells, win: winOf[r.id] || 0 });
  }

  // 全部覆盖目标
  const target = new Set();
  sources.forEach(s => s.cells.forEach(c => target.add(c)));
  console.log('\n总源数:', sources.length, '| 需覆盖 (平台|音质) 单元:', target.size);

  // 每个单元被多少源覆盖
  const cellProviders = {};
  for (const c of target) cellProviders[c] = 0;
  sources.forEach(s => s.cells.forEach(c => { if (c in cellProviders) cellProviders[c]++; }));
  const rare = Object.entries(cellProviders).filter(([,n]) => n <= 2);
  console.log('覆盖数 ≤2 的稀有单元:', rare.length, '(这些必须保)');

  // 贪心：优先覆盖稀有单元 + 高分源；每单元目标冗余 2
  const chosen = [];
  const count = {}; for (const c of target) count[c] = 0;
  function gain(s) {
    let g = 0;
    s.cells.forEach(c => {
      if (!(c in count)) return;
      const n = count[c];
      const w = cellProviders[c] <= 2 ? 100 : 10;   // 稀有单元权重高
      if (n === 0) g += w * 3;
      else if (n === 1) g += w;                      // 补到 2 层冗余
    });
    return g + s.win * 0.5;
  }
  // 预置：bench 里有胜场的源直接纳入（实测能打的优先保）
  for (const s of sources) { if (s.win > 0 && !chosen.includes(s.id)) { chosen.push(s.id); s.cells.forEach(c => { if (c in count) count[c]++; }); } }
  // 阶段1：至少覆盖 1 遍
  for (let guard = 0; guard < 200; guard++) {
    const uncovered = [...target].filter(c => count[c] === 0);
    if (!uncovered.length) break;
    let best = null, bestG = -1;
    for (const s of sources) { if (chosen.includes(s.id)) continue; const g = gain(s); if (g > bestG) { bestG = g; best = s; } }
    if (!best) break;
    chosen.push(best.id); best.cells.forEach(c => { if (c in count) count[c]++; });
  }
  // 阶段2：补冗余到 REDUNDANCY 层
  for (let guard = 0; guard < 200; guard++) {
    const thin = [...target].filter(c => count[c] < REDUNDANCY);
    if (!thin.length) break;
    let best = null, bestG = -1;
    for (const s of sources) { if (chosen.includes(s.id)) continue; const g = gain(s); if (g > bestG) { bestG = g; best = s; } }
    if (!best || bestG <= 0) break;
    chosen.push(best.id); best.cells.forEach(c => { if (c in count) count[c]++; });
  }

  // 结果校验
  const finalCount = {}; for (const c of target) finalCount[c] = 0;
  sources.filter(s => chosen.includes(s.id)).forEach(s => s.cells.forEach(c => { if (c in finalCount) finalCount[c]++; }));
  const missed = [...target].filter(c => finalCount[c] === 0);
  const single = [...target].filter(c => finalCount[c] === 1);

  console.log('\n精简后源数:', chosen.length, '/', sources.length);
  console.log('完全未覆盖的单元:', missed.length, missed.length ? missed : '');
  console.log('仅 1 个源覆盖的单元:', single.length, single.length <= 10 ? single : '(略)');
  console.log('\n保留的源:', chosen.join(', '));

  fs.writeFileSync(path.join(__dirname, 'lite-ids.json'), JSON.stringify(chosen, null, 2), 'utf8');
  console.log('\n已写 tools/lite-ids.json');
  process.exit(0);
})();
