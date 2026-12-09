/**
 * 汇总测量结果，生成分层表。
 * 用法：node tools/rank.js [输入json] [输出json]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IN = process.argv[2] || path.join(ROOT, 'tools', '_measure.json');
const OUT = process.argv[3] || path.join(ROOT, 'tools', '_rank.json');

const r = JSON.parse(fs.readFileSync(IN, 'utf8'));
const subs = r.subs || {};

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, atmos_plus: 8, master: 9 };
const FLOOR = { '128k': 96, '192k': 144, '320k': 256, flac: 480, flac24bit: 720, hires: 880, atmos: 720, atmos_plus: 880, master: 2000 };

// ---- 按平台 × 档位汇总 ----
const table = {};   // table[plat][tier] = [{id, pass, tried, medianKbps, maxKbps}]
const deadSources = [];
const partialSources = [];

for (const [id, rec] of Object.entries(subs)) {
  if (rec.error) { deadSources.push({ id, why: rec.error }); continue; }
  let anyPass = 0;
  for (const [plat, v] of Object.entries(rec.platforms || {})) {
    for (const [tier, s] of Object.entries(v.tiers || {})) {
      if (s.passCount > 0) {
        anyPass += s.passCount;
        if (!table[plat]) table[plat] = {};
        if (!table[plat][tier]) table[plat][tier] = [];
        table[plat][tier].push({
          id, pass: s.passCount, tried: s.tried,
          medianKbps: s.medianKbps, maxKbps: s.maxKbps,
          needsCookie: !!s.needsCookie,
        });
      }
    }
  }
  if (anyPass === 0) deadSources.push({ id, why: '所有平台实测无产出' });
  else if (anyPass < 4) partialSources.push({ id, total: anyPass });
}

// 每个平台×档位内部排序：先按达标数，再按中位码率
const result = { generatedAt: new Date().toISOString(), source: path.basename(IN), platforms: {} };
for (const [plat, tiers] of Object.entries(table)) {
  result.platforms[plat] = {};
  for (const [tier, list] of Object.entries(tiers)) {
    list.sort((a, b) => (b.pass - a.pass) || (b.medianKbps - a.medianKbps));
    result.platforms[plat][tier] = list;
  }
}
result.deadSources = deadSources.map(x => x.id);
result.partialSources = partialSources.map(x => x.id);

fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');

// ---- 打印 ----
const L = console.log;
L('测量文件: ' + path.basename(IN));
L('总源数: ' + Object.keys(subs).length + '  死源: ' + deadSources.length + '  部分可用: ' + partialSources.length);
L('');

const PLAT_NAME = { tx: 'QQ音乐', wy: '网易云', kw: '酷我', kg: '酷狗', mg: '咪咕' };
for (const plat of ['tx', 'wy', 'kw', 'kg', 'mg']) {
  const t = result.platforms[plat];
  if (!t) { L('=== ' + (PLAT_NAME[plat] || plat) + ' === 无数据'); continue; }
  L('=== ' + (PLAT_NAME[plat] || plat) + ' ===');
  const tiers = Object.keys(t).sort((a, b) => RANK[b] - RANK[a]);
  for (const tier of tiers) {
    const list = t[tier];
    L('  ' + tier + ':');
    list.slice(0, 6).forEach((x, i) => {
      const flag = x.pass === x.tried ? '稳' : (x.pass >= x.tried / 2 ? '中' : '弱');
      L('    ' + (i + 1) + '. ' + x.id.padEnd(14) + '达标' + x.pass + '/' + x.tried +
        ' [' + flag + ']  中位' + String(x.medianKbps).padStart(5) + 'kbps  最高' + String(x.maxKbps).padStart(5) + 'kbps');
    });
    if (list.length > 6) L('    ... 另有 ' + (list.length - 6) + ' 个源可出此档');
  }
  L('');
}

L('=== 实测无产出的源（' + deadSources.length + ' 个，保留但排最后）===');
L('  ' + deadSources.map(x => x.id).join(', '));
L('');
L('分层表已写入: ' + OUT);
