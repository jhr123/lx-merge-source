/**
 * 把 engine.js 和 sources/ 下的子源打成 dist/lx-merge.js
 *
 * 用法：
 *   node build.js                 拉最新子源 + 查健康状态 + 构建
 *   node build.js --no-fetch      只用本地已有的子源文件
 *   node build.js --all           不做健康过滤，全部打进去
 *   node build.js --only xinglan,xinghai
 *   node build.js --offline       完全不联网（不拉子源也不查健康状态）
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC_DIR = path.join(ROOT, 'sources');
const DIST_DIR = path.join(ROOT, 'dist');

const HEALTH_URL =
  'https://raw.githubusercontent.com/pdone/lx-music-source/health-status/health-state.json';

// 子源名册。id 必须和上游 health-state.json 的 sources 键名一致，
// 这样健康过滤才能对上；对不上（比如 q1010）就当作「未检测」保留。
const ROSTER = [
  { id: 'xinglan',    name: '星澜聚合',   file: 'xinglan.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/xinglan/latest.js' },
  { id: 'jiexiang',   name: '杰翔聚合',   file: 'jiexiang.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/jiexiang/latest.js' },
  { id: 'xinghai',    name: '星海音乐源', file: 'xinghai.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/xinghai/latest.js' },
  { id: 'q1010',      name: '1010音源',   file: 'q1010.js',
    url: 'https://raw.githubusercontent.com/Lingeng27/lx-music-1010-source/main/1010.js' },
  { id: 'yuningxi',   name: '玉宁熙-Pro', file: 'yuningxi.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/yuningxi/latest.js' },
  { id: 'qdy',        name: 'QDY音源',    file: 'qdy.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/qdy/latest.js' },
  { id: 'changqing',  name: '长青SVIP',   file: 'changqing.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/changqing/latest.js' },
  { id: 'qingliang',  name: '轻量音源',   file: 'qingliang.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/qingliang/latest.js' },
  { id: 'feichangdao',name: '非常刀',     file: 'feichangdao.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/feichangdao/latest.js' },
  { id: 'helloworld', name: 'HelloWorld', file: 'helloworld.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/helloworld/latest.js' },
  { id: 'suyin',      name: '溯音音源',   file: 'suyin.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/suyin/latest.js' },
  { id: 'huanyin',    name: '幻音音源',   file: 'huanyin.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/huanyin/latest.js' },
  { id: 'hyw',        name: 'HYWmusic',   file: 'hyw.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/hyw/latest.js' },
  { id: 'huibq',      name: 'Huibq',      file: 'huibq.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/huibq/latest.js' },

  // ---- 以下 7 个来自 lx-ikun-music-sources 的 A 级评测包（V261204）----
  // 该包路径含中文/emoji，raw 直链不稳定，所以只随仓库走本地文件，不参与每日拉取。
  // 想更新：用 tools/audit.js 重新拉取并覆盖 sources/ 下对应文件。
  { id: 'huibi',      name: '回避聚合',   file: 'huibi.js',   url: null },
  { id: 'kulao',      name: '裤佬SVIP',   file: 'kulao.js',   url: null },
  { id: 'doubao',     name: '豆包定制',   file: 'doubao.js',  url: null },
  { id: 'yuxi',       name: '屿溪终章',   file: 'yuxi.js',    url: null },
  { id: 'xigua',      name: '西瓜聚合',   file: 'xigua.js',   url: null },

  // ---- 以下 11 个来自另一个仓库 xzh767/lxmusic-source-all（489★）----
  // 与上面各源内容指纹均不同，体积小、独立后端，纯粹用于加厚兜底。
  { id: 'anne',       name: '安妮独家',   file: 'anne.js',    url: null },
  { id: 'nya',        name: 'nya',        file: 'nya.js',     url: null },
  { id: 'wuming',     name: '無名',       file: 'wuming.js',  url: null },
  { id: 'zhizun',     name: '至尊源',     file: 'zhizun.js',  url: null },
  { id: 'monster',    name: 'monster',    file: 'monster.js', url: null },
  { id: 'zicheng',    name: '梓澄公益',   file: 'zicheng.js', url: null },
  { id: 'ikunhk',     name: 'ikun香港',   file: 'ikunhk.js',  url: null },
  { id: 'feimao',     name: '肥猫不肥',   file: 'feimao.js',  url: null },
  { id: 'nianxin',    name: '念心',       file: 'nianxin.js', url: null },
  { id: 'aya',        name: 'aya',        file: 'aya.js',     url: null },
  { id: 'wending',    name: '稳定版',     file: 'wending.js', url: null },

  // ---- 以下 23 个来自 lx-ikun-music-sources 的 C 级小源（体积都在 1.5~11KB）----
  // 主要用来加厚兜底，其中 6 个是酷我专用，专门补 kw 的低音质档。
  { id: 'tf1',         name: 'TuneFlow VIP',  file: 'tf1.js',         url: null },
  { id: 'tf2',         name: 'TuneFlow Beta', file: 'tf2.js',         url: null },
  { id: 'badao',       name: '霸道总裁',      file: 'badao.js',       url: null },
  { id: 'xinlan',      name: '新澜公益',      file: 'xinlan.js',      url: null },
  { id: 'shoujijuhe',  name: '手机聚合API',   file: 'shoujijuhe.js',  url: null },
  { id: 'duopingtai',  name: '多平台聚合',    file: 'duopingtai.js',  url: null },
  { id: 'jisuwending', name: '极速稳定',      file: 'jisuwending.js', url: null },
  { id: 'tzb',         name: 'TZB独家',       file: 'tzb.js',         url: null },
  { id: 'tingyin',     name: '听音',          file: 'tingyin.js',     url: null },
  { id: 'xiyuan',      name: '惜缘',          file: 'xiyuan.js',      url: null },
  { id: 'yiyin',       name: '忆音',          file: 'yiyin.js',       url: null },
  { id: 'yibai4',      name: 'yibai酷我v4',   file: 'yibai4.js',      url: null },
  { id: 'yibai6',      name: 'yibai酷我v6',   file: 'yibai6.js',      url: null },
  { id: 'yueluo',      name: '月落',          file: 'yueluo.js',      url: null },
  { id: 'bimiao',      name: 'bimiao',        file: 'bimiao.js',      url: null },
  { id: 'ciallo',      name: 'Ciallo',        file: 'ciallo.js',      url: null },
  { id: 'xiguatang',   name: '西瓜糖',        file: 'xiguatang.js',   url: null },
  { id: 'kuwomobile',  name: '酷我手机版',    file: 'kuwomobile.js',  url: null },
  { id: 'kuwocar',     name: '酷我车机版',    file: 'kuwocar.js',     url: null },
  { id: 'mygo',        name: 'MyGO',          file: 'mygo.js',        url: null },
  { id: 'hywg',        name: 'HYW刚毅',       file: 'hywg.js',        url: null },

  // guoyue2010/lxmusic- V260907 里唯一两个「新后端」的源（其余都是已有源的同族马甲）
  { id: 'gdstudio',    name: 'gdstudio',      file: 'gdstudio.js',    url: null },
  { id: 'shouji2',     name: '收集聚合',      file: 'shouji2.js',     url: null },

  // ikun B 级里「族系去重」后剩下的 12 个新后端
  { id: 'hyw2',        name: 'HYW 0.50',      file: 'hyw2.js',        url: null },
  { id: 'jinji',       name: '紧急聚合',      file: 'jinji.js',       url: null },
  { id: 'mystery',     name: 'mystery',       file: 'mystery.js',     url: null },
  { id: 'kxh',         name: 'K×H',           file: 'kxh.js',         url: null },
  { id: 'luoxue',      name: '洛雪音乐源',    file: 'luoxue.js',      url: null },
  { id: 'hei',         name: 'Hei Music',     file: 'hei.js',         url: null },
  { id: 'duli',        name: '独家音源',      file: 'duli.js',        url: null },
  { id: 'fish2',       name: 'fish解密版',    file: 'fish2.js',       url: null },
  // fish 原版：pdone 仓库提供稳定 latest.js 路径，能自动跟进上游更新。
  // 实测 flac 能出 1609kbps（比星澜的 859kbps 高一倍），值得单独收进来。
  { id: 'fish',        name: 'fish_music',    file: 'fish.js',
    url: 'https://raw.githubusercontent.com/pdone/lx-music-source/main/fish/latest.js' },
  { id: 'juhe5',       name: '聚合v5融合',    file: 'juhe5.js',       url: null },
  { id: 'quandou',     name: '全豆要',        file: 'quandou.js',     url: null },

  // 这两个源原本内嵌第三方卡密。公开版用「脱敏版」(sources/ 下，密钥已置空)，
  // 私享版 (--private) 才用 sources-private/ 里的原版。
  { id: 'qixian',      name: '栖弦',          file: 'qixian.js',      url: null },
  { id: 'changqing2',  name: '长青核心',      file: 'changqing2.js',  url: null },
];



// 私享源：只进本地私享版，永不进公开仓库（含本人正版卡密，已替换第三方 key）
const PRIVATE = [
  { id: 'qixian',     name: '栖弦',     file: 'qixian.js',     url: null, dir: 'sources-private' },
  { id: 'changqing2', name: '长青核心', file: 'changqing2.js', url: null, dir: 'sources-private' },
];
function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
const has = (name) => process.argv.includes(name);

async function fetchText(url, label) {
  const res = await fetch(url, { headers: { 'user-agent': 'lx-merge-build' } });
  if (!res.ok) throw new Error(`${label} HTTP ${res.status}`);
  return res.text();
}

/** 拉健康状态；拿不到就返回 null，让构建继续（不能因为探测挂了就打不了包） */
async function loadHealth(offline) {
  if (offline) return null;
  try {
    const txt = await fetchText(HEALTH_URL, '健康状态');
    const j = JSON.parse(txt);
    return { sources: j.sources || {}, updatedAt: j.updated_at || '未知' };
  } catch (e) {
    console.warn('  ! 健康状态拉取失败，跳过过滤：' + e.message);
    return null;
  }
}

async function getSource(item, offline) {
  const dir = item.dir ? path.join(ROOT, item.dir) : SRC_DIR;
  const p = path.join(dir, item.file);
  const local = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
  // 没有 url 的条目只走本地（评测包里的源路径不稳定，不适合每次构建去拉）
  if (!item.url) {
    if (!local) throw new Error(`${item.id} 声明为本地源，但 ${p} 不存在`);
    return local;
  }
  if (offline) {
    if (!local) throw new Error(`${item.id} 本地不存在且指定了 --offline`);
    return local;
  }
  try {
    const text = await fetchText(item.url, item.id);
    fs.writeFileSync(p, text, 'utf8');
    return text;
  } catch (e) {
    if (local) {
      console.warn(`  ! ${item.id} 下载失败，用本地旧副本（${local.length}B）：${e.message}`);
      return local;
    }
    throw e;
  }
}

/**
 * 版本号：语义化 x.y.z。
 *
 * 关键改动：不再「每次构建无条件 +1」。
 * 之前 CI 每 6 小时跑一次，即使 65 个子源一行都没变，版本号照样 +1，
 * 结果洛雪每隔 6 小时弹一次「什么都没变」的更新提示，纯噪音。
 *
 * 现在改为「内容指纹驱动」：
 *   - 构建时先用占位符生成产物，算 sha256 指纹；
 *   - 指纹和线上 version.json 里的 contentHash 相同 → 复用旧版本号（不弹更新）；
 *   - 不同 → 才 patch +1 发新版本。
 * 这样只有真变化（子源更新、引擎修复）才会触发更新提示。
 */
const RAW_VERSION_URL = 'https://raw.githubusercontent.com/jhr123/lx-merge-source/build/version.json';

/** 取线上现有清单（拿不到返回 null，不阻断构建） */
async function fetchRemoteManifest(offline) {
  if (offline) return null;
  try {
    const r = await fetch(RAW_VERSION_URL + '?t=' + Date.now(), {
      headers: { 'user-agent': 'lx-merge-build' },
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}

function readLocalManifest() {
  try {
    const p = path.join(DIST_DIR, 'version.json');
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return null;
  }
}

/** 版本号自增（以上一次为基准，取远端和本地里更大的那个 +1） */
function bumpVersion(manifests) {
  let best = null;
  for (const m of manifests) {
    const v = m && m.version;
    const mm = /^(\d+)\.(\d+)\.(\d+)/.exec(v || '');
    if (!mm) continue;
    const patch = Number(mm[3]);
    if (patch >= 1000) continue; // 旧的长日期版本号，忽略
    const n = [Number(mm[1]), Number(mm[2]), patch];
    if (!best || n[0] > best[0] ||
        (n[0] === best[0] && n[1] > best[1]) ||
        (n[0] === best[0] && n[1] === best[1] && n[2] > best[2])) best = n;
  }
  if (!best) return '1.1.1';
  return `${best[0]}.${best[1]}.${best[2] + 1}`;
}

/** 内容指纹：把版本号和构建时间归一化后算 sha256，只反映「实质内容」 */
function contentHashOf(code) {
  const normalized = code
    .replace(/\d+\.\d+\.\d+/g, 'VER')                 // 版本号
    .replace(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\dZ/g, 'TS'); // 构建时间
  return require('crypto').createHash('sha256').update(normalized).digest('hex');
}

(async () => {
  const offline = has('--offline');
  const noFetch = has('--no-fetch');
  const includeAll = has('--all');
  const only = arg('--only');
  const isPrivate = has('--private');
  const reuseVersion = has('--reuse-version');

  // 默认用脱敏版（sources/）；--private 时这两个改用 sources-private/ 的原版（含卡密）
  const PRIV_IDS = { qixian: 1, changqing2: 1 };
  let base = ROSTER.map(s =>
    (isPrivate && PRIV_IDS[s.id]) ? Object.assign({}, s, { dir: 'sources-private' }) : s
  );
  let picked = only ? base.filter(s => only.split(',').includes(s.id)) : base.slice();
  if (!picked.length) throw new Error('--only 没有匹配到任何子源');

  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.mkdirSync(SRC_DIR, { recursive: true });

  // ---------- 健康过滤 ----------
  const health = await loadHealth(offline || noFetch);
  const healthLog = [];
  if (health && !includeAll) {
    const before = picked.length;
    picked = picked.filter(s => {
      const st = health.sources[s.id];
      if (st === '失效') { healthLog.push(`${s.id}: 失效 → 剔除`); return false; }
      if (st === '异常') { healthLog.push(`${s.id}: 异常 → 保留（运行时靠冷却兜底）`); return true; }
      if (!st) { healthLog.push(`${s.id}: 未检测 → 保留`); return true; }
      healthLog.push(`${s.id}: ${st} → 保留`);
      return true;
    });
    if (picked.length !== before) {
      console.log(`健康过滤：${before} → ${picked.length} 个`);
    }
  } else if (includeAll) {
    console.log('--all：跳过健康过滤');
  }

  // ---------- 拉子源 ----------
  console.log('拉取子源：');
  const blocks = [];
  const meta = [];
  for (const item of picked) {
    const code = await getSource(item, offline || noFetch);
    const bytes = Buffer.byteLength(code, 'utf8');
    blocks.push(
      `  {\n    id: ${JSON.stringify(item.id)},\n    name: ${JSON.stringify(item.name)},\n` +
      `    fn: function (globalThis, document) {\n` +
      `/* ===== BEGIN ${item.id} (${item.name}) ===== */\n` +
      code.replace(/\r\n/g, '\n') + `\n` +
      `/* ===== END ${item.id} ===== */\n` +
      `    },\n  }`
    );
    meta.push({ id: item.id, name: item.name, bytes });
    console.log(`  - ${item.id.padEnd(12)} ${item.name.padEnd(10)} ${(bytes / 1024).toFixed(1)} KB`);
  }

  // ---------- 组装 ----------
  const engine = fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8');
  if (!engine.includes('/*__SOURCES__*/')) throw new Error('engine.js 里找不到 /*__SOURCES__*/ 占位符');

  // --reuse-version：直接复用已有 dist/version.json 的版本号，不再自增
  // （用于本地想重打一次同版本产物，或同一次发布里产出多个变体）
  // ---------- 版本号：内容指纹驱动 ----------
  // 流程：先用占位符产出候选产物 → 算指纹 → 和线上比对 → 相同就复用版本号，不同才 +1。
  const payload = 'var SOURCES = [\n' + blocks.join(',\n') + '\n];';

  /** 用指定版本号生成最终产物 */
  function render(ver) {
    const builtAtStr = new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z';
    const stampVersion = engine.replace(/__BUILD_VERSION__/g, ver);
    const withMeta = stampVersion
      .replace("var BUILD_META = {};", `var BUILD_META = ${JSON.stringify({
        version: ver, builtAt: builtAtStr, sources: meta.map(m => m.id),
      })};`);
    let o = withMeta.replace('/*__SOURCES__*/', () => payload);
    if (isPrivate) o = o.replace('@name 青鸟 v', '@name 青鸟私享 v');
    return { code: o, builtAt: builtAtStr };
  }

  const remoteManifest = await fetchRemoteManifest(offline);
  const localManifest = readLocalManifest();

  // 候选产物用固定占位版本号，指纹只反映实质内容
  const probeCode = render('0.0.0').code;
  const contentHash = contentHashOf(probeCode);

  let version;
  let unchanged = false;

  if (reuseVersion) {
    const p = path.join(DIST_DIR, 'version.json');
    if (!fs.existsSync(p)) throw new Error('--reuse-version 需要先有一次全量构建（dist/version.json 不存在）');
    version = JSON.parse(fs.readFileSync(p, 'utf8')).version;
  } else if (has('--force-version')) {
    // 强制发新版本（改了引擎但想手动控号时用）
    version = bumpVersion([remoteManifest, localManifest]);
  } else {
    // 找一个「指纹相同」的既有清单：优先线上，其次本地。
    // 命中就复用它的版本号 —— 这样 CI 空转不会产生无意义的版本递增。
    const sameRemote = remoteManifest && remoteManifest.contentHash === contentHash && remoteManifest.version;
    const sameLocal = localManifest && localManifest.contentHash === contentHash && localManifest.version;
    if (sameRemote) {
      version = remoteManifest.version;
      unchanged = true;
    } else if (sameLocal) {
      version = localManifest.version;
      unchanged = true;
    } else {
      version = bumpVersion([remoteManifest, localManifest]);
    }
  }

  const { code: out, builtAt } = render(version);

  const distPath = path.join(DIST_DIR, isPrivate ? 'qingniao-private.js' : 'lx-merge.js');
  fs.writeFileSync(distPath, out, 'utf8');

  // ---------- 版本清单（在线更新提示用） ----------
  const manifest = {
    version,
    builtAt,
    contentHash,
    changed: !unchanged,
    sizeKB: +(Buffer.byteLength(out, 'utf8') / 1024).toFixed(1),
    sources: meta.map(m => ({ id: m.id, name: m.name, kb: +(m.bytes / 1024).toFixed(1) })),
    healthUpdatedAt: health ? health.updatedAt : null,
  };
  // 产物地址：CI 里用仓库变量拼，本地构建则用固定仓库地址。
  const repoSlug = process.env.GITHUB_REPOSITORY || 'jhr123/lx-merge-source';
  const rawBase = `https://raw.githubusercontent.com/${repoSlug}/build`;
  const jsdBase = `https://cdn.jsdelivr.net/gh/${repoSlug}@build`;
  // 主推 jsDelivr：固定地址，且每次发版可调 purge API 主动清缓存。
  // raw 作为国内备用地址（它的缓存没有清除接口，只能等几分钟自然过期）。
  // 更新地址用 raw：兼容性最好（部分修改版客户端拉不动 jsDelivr，会报「参数不合法」）
  manifest.updateUrl = `${rawBase}/lx-merge.js`;
  manifest.stableUrl = `${rawBase}/lx-merge.js`;
  manifest.rawUrl = `${rawBase}/lx-merge.js`;
  // 额外产出一个版本化地址，两条 CDN 都缓存时可用它强制拿最新
  manifest.versionedUrl = `${rawBase}/v${version}/lx-merge.js`;
  manifest.purgeUrls = [
    `https://purge.jsdelivr.net/gh/${repoSlug}@build/lx-merge.js`,
    `https://purge.jsdelivr.net/gh/${repoSlug}@build/version.json`,
  ];
  fs.writeFileSync(path.join(DIST_DIR, isPrivate ? 'qingniao-private.version.json' : 'version.json'), JSON.stringify(manifest, null, 2), 'utf8');

  // ---------- 汇报 ----------
  console.log('');
  console.log('构建完成 → ' + distPath);
  console.log('  版本：' + version + (unchanged ? '（内容与线上一致，复用版本号，不弹更新）' : '（内容有变化，发新版本）'));
  console.log('  指纹：' + contentHash.slice(0, 16) + '…');
  console.log('  体积：' + manifest.sizeKB + ' KB');
  console.log('  子源：' + meta.length + ' 个');
  if (healthLog.length) {
    console.log('  健康状态（探测于 ' + (health ? health.updatedAt : '-') + '）：');
    healthLog.forEach(l => console.log('    · ' + l));
  }
})().catch(e => { console.error('构建失败：', e.message); process.exit(1); });
