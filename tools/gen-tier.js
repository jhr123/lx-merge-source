/**
 * 从实测数据生成分层表，注入 engine.js。
 *
 * 数据来源：
 *   tools/_measure2.json   全量 67 源测量
 *   tools/_m-qixian.json   栖弦单独测量（它不在全量批次里）
 *
 * 输出：替换 engine.js 里的 /*__TIER_TABLE__*\/{} 占位符。
 * 只写入「实测有达标记录」的条目；没有记录的源不写，引擎里会按手写 order 兜底。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const files = ['_measure2.json', '_m-qixian.json'];
const merged = {};

for (const f of files) {
  const p = path.join(__dirname, f);
  if (!fs.existsSync(p)) { console.log('跳过（不存在）: ' + f); continue; }
  const r = JSON.parse(fs.readFileSync(p, 'utf8'));
  for (const [id, rec] of Object.entries(r.subs || {})) {
    if (rec.error) continue;
    for (const [plat, v] of Object.entries(rec.platforms || {})) {
      for (const [tier, s] of Object.entries(v.tiers || {})) {
        if (!s.passCount || s.passCount <= 0) continue;
        if (!merged[plat]) merged[plat] = {};
        if (!merged[plat][tier]) merged[plat][tier] = [];
        merged[plat][tier].push({
          id,
          pass: s.passCount,
          tried: s.tried,
          medianKbps: s.medianKbps || 0,
        });
      }
    }
  }
}

// 每个平台×档位内部排序：先达标数，再中位码率
// 注意：多个测量文件可能都含同一个源（例如 qixian 既在全量里也单独测过），
// 必须按 id 去重，取「达标次数更多」的那条，否则同一源会在表里出现两次。
const table = {};
let entries = 0;
for (const [plat, tiers] of Object.entries(merged)) {
  table[plat] = {};
  for (const [tier, list] of Object.entries(tiers)) {
    const byId = {};
    for (const x of list) {
      const old = byId[x.id];
      if (!old || x.pass > old.pass || (x.pass === old.pass && x.medianKbps > old.medianKbps)) {
        byId[x.id] = x;
      }
    }
    const uniq = Object.values(byId);
    uniq.sort((a, b) => (b.pass - a.pass) || (b.medianKbps - a.medianKbps));
    // 只保留精简字段，控制产物体积
    table[plat][tier] = uniq.map(x => ({ id: x.id, pass: x.pass, medianKbps: x.medianKbps }));
    entries += uniq.length;
  }
}

const json = JSON.stringify(table);
console.log('生成分层表：' + Object.keys(table).length + ' 个平台，' + entries + ' 条记录，' + json.length + ' 字节');

// 打印概览
const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, atmos_plus: 8, master: 9 };
const NAME = { tx: 'QQ', wy: '网易', kw: '酷我', kg: '酷狗', mg: '咪咕' };
for (const plat of ['tx', 'wy', 'kw', 'kg', 'mg']) {
  if (!table[plat]) continue;
  console.log('');
  console.log('[' + (NAME[plat] || plat) + ']');
  const tiers = Object.keys(table[plat]).sort((a, b) => (RANK[b] || 0) - (RANK[a] || 0));
  for (const t of tiers) {
    const top = table[plat][t].slice(0, 3)
      .map(x => x.id + '(' + x.pass + '次,' + x.medianKbps + 'k)').join(' → ');
    console.log('  ' + t.padEnd(11) + top + (table[plat][t].length > 3 ? ' …共' + table[plat][t].length + '个' : ''));
  }
}

// 注入 engine.js
const engPath = path.join(ROOT, 'engine.js');
let src = fs.readFileSync(engPath, 'utf8');
const marker = '/*__TIER_TABLE__*/{}';
if (src.indexOf(marker) < 0) {
  console.error('\n错误：engine.js 里找不到占位符 ' + marker);
  process.exit(1);
}
src = src.replace(marker, '/*__TIER_TABLE__*/' + json);
fs.writeFileSync(engPath, src, 'utf8');
console.log('\n已注入 engine.js（' + (src.length / 1024).toFixed(1) + 'KB）');
