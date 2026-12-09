/*!
 * @name 青鸟 v__BUILD_VERSION__
 * @description 65 个公开洛雪音源合一，按音质分档抢链、实测优先级调度、失败自动换源；QQ/网易/酷狗/酷我/咪咕 全平台
 * @version __BUILD_VERSION__
 * @author lx-merge builder
 * @license MIT
 *
 * 本文件由 build.js 自动生成，请勿手改（改了下次重建会被覆盖）。
 * 版本号见下方 BUILD_META，或 dist/version.json。
 *
 * ============ 使用方法 ============
 * 1. 洛雪 → 设置 → 音乐来源 → 自定义源管理 → 导入本地文件 → 选本文件
 * 2. 导入后务必在列表里【勾选启用】
 * 3. 音质在洛雪「设置 → 播放 → 音质优先级」里自己选
 * 4. 想解锁网易云/QQ 的 hires 以上档位，把下面 CONFIG 里的 cookie 填上
 *
 * ============ 怎么更新 ============
 * 本地：.\update.ps1 重建后重新导入
 * 在线：推到 GitHub，用 build 分支的 raw 链接在线导入，CI 每天自动重建
 *
 * ============ 可调参数 ============
 * 直接改下面 CONFIG 对象，保存后重新导入即可。
 */

var CONFIG = {
  // 登录态 cookie：不填则对应平台只能拿到 flac 及以下
  // 网易云：浏览器登录 music.163.com → F12 → Application → Cookies
  //        复制 MUSIC_U=xxxxx; __csrf=xxxxx
  wyCookie: '',
  // QQ音乐：浏览器登录 y.qq.com → F12 → Application → Cookies
  //        复制 uin=xxxxx; qm_keyst=xxxxx
  txCookie: '',

  // 同平台同时并发抢链的子源数量。
  // 每个平台有 32~48 个子源声明支持，并发太低会拖成多批串行：
  // 实测 concurrency=8 时酷我平均 4.6 秒、最慢 10.3 秒，会被洛雪的检测超时掐掉。
  // 提到 24 后一批就能覆盖大部分候选，首屏取链时间显著下降。
  concurrency: 24,
  // 单个子源取链超时（毫秒）
  // 注意：子源内部自己会串行/并发跑多条后端，耗时经常 8~12 秒。
  // 这里必须比子源内部超时更长，否则会被外层提前掐死（实测 6000 会误杀 wy/kg）。
  timeout: 11000,
  // 整次取链的硬上限（毫秒）。多档叠加时可能拖很久，超过这个就报错收手。
  deadline: 22000,
  // 拿到直链后是否发一次 Range 请求探活（能过滤死链和试听片段，但多一次请求）
  verify: true,
  // 探活超时。酷我的 CDN（kw-er/car-er.kuwo.cn）响应常在 3~8 秒，
  // 设 3000 会把正常链接判成超时，进而被当成坏链丢弃。
  // 放宽到 9000：超时仍然放行（不误杀），但给慢 CDN 足够的判定时间。
  verifyTimeout: 9000,
  // 探活「软等待」上限：超过这个时间还没探完，就先返回链接，
  // 让探活在后台继续跑（结果只用于健康度统计，不再阻塞用户）。
  // 目的：既不误杀慢 CDN，也不让探活把首屏拖到洛雪检测超时。
  verifyWait: 1500,
  // 音质校验：探活时若能从响应头拿到确切文件大小、且知道歌曲时长，
  // 就换算实际码率，低于该档位下限的判为「低音质文件冒充高档」并换下一个源。
  // 拿不到大小时一律放行，不会误杀。关掉它就退回「只要有 200 就算过」。
  checkQuality: true,
  // 子源连续失败几次进入冷却
  failThreshold: 2,
  // 冷却时长（毫秒）
  cooldownMs: 300000,
  // 成功直链缓存时长（毫秒）
  cacheTtlMs: 600000,
  // 等待子源异步初始化的上限（毫秒）
  initWait: 1200,

  // 子源优先级，靠前的先试。留空按音质匹配度排。
  order: ['xinglan', 'jiexiang', 'xinghai', 'qixian', 'huibi', 'kulao', 'doubao', 'xigua', 'fish'],
  // 按平台指定优先源：酷我把专用小源排前面（它们更快），避免被大聚合源拖慢
  platformOrder: {
    kw: ['kuwomobile', 'kuwocar', 'yibai6', 'yibai4', 'xinglan', 'qixian', 'huibi', 'kulao', 'fish'],
    wy: ['xinglan', 'xinghai', 'jiexiang', 'qixian', 'huibi', 'doubao', 'yuxi', 'fish'],
    kg: ['xinglan', 'jiexiang', 'xinghai', 'kulao', 'doubao', 'fish'],
    tx: ['xinglan', 'jiexiang', 'qixian', 'huibi', 'doubao', 'xinghai', 'fish'],
    mg: ['xinglan', 'xinghai', 'jiexiang', 'qixian', 'doubao', 'fish'],
  },
  // 禁用的子源，例如 ['q1010']
  disable: [],
  // 各平台音质上限，例如 { mg: 'flac' } 表示咪咕最高只报 flac
  maxQuality: {},
  // 只保留这些平台。子源里混着 bili/ytb/xm/local/qsvip 之类，
  // 不白名单过滤会把音源列表搞得很乱（local 甚至是个空音质表）。
  // 汽水(qs)已移除：唯一供给源星海汽水主线路 fetch failed、备用线路日额度耗尽。
  platforms: ['tx', 'wy', 'kg', 'kw', 'mg'],
  // 允许降级：请求 hires 但没人能出 hires 时，退而求其次给 flac/320k。
  // 想「宁可失败也不要低音质」就改成 false。
  allowDowngrade: true,
  // 高档位「预热」间隔：高档跑满这么久还没结果，才把下一档也起起来。
  // 注意：被预热的低档结果只暂存、不抢答，必须等更高档全部确认失败才会被采用。
  // 所以这个值调大只是让低档更晚开始跑（更省请求），不会让低档抢先返回。
  downgradeAfter: 2500,
  // 在线更新提示：启动后比对版本，有新版就通过洛雪的 updateAlert 弹一次提示。
  // 留空则关闭。
  updateUrl: 'https://raw.githubusercontent.com/jhr123/lx-merge-source/build/version.json',
  // 音质兜底：请求的档位所有源都失败时，自动退到相邻档位再试（128k↔320k↔flac）
  qualityFallback: false,
  // 打开后会把每个子源的加载情况挂到 globalThis.__lxMergeSubs，方便排查
  debug: false,
};

// 由 build.js 自动写入：版本号、构建时间、本次打包的子源
var BUILD_META = {};

/*__SOURCES__*/

;(function () {
  'use strict';

  var HOST = globalThis.lx;
  if (!HOST || !HOST.on || !HOST.send || !HOST.request) {
    throw new Error('[青鸟] 未检测到洛雪运行环境，请确认是在 LX Music 自定义源里加载');
  }

  var EVENT_NAMES = HOST.EVENT_NAMES;
  var request = HOST.request;
  var utils = HOST.utils || {};
  var env = HOST.env;
  var version = HOST.version;

  // ---------- 音质档位排序 ----------
  var RANK = {
    '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5,
    hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9,
  };
  function rank(q) {
    var r = RANK[String(q || '').toLowerCase()];
    return r === undefined ? 0 : r;
  }
  function byRankAsc(a, b) { return rank(a) - rank(b); }

  // ---------- 给子源伪造的头部注释（cookie 靠它注入） ----------
  var HEADER =
    '/*!\n' +
    ' * @tx_cookie ' + (CONFIG.txCookie || 'null') + '\n' +
    ' * @wy_cookie ' + (CONFIG.wyCookie || 'null') + '\n' +
    ' */\n';

  // ---------- 子源隔离启动 ----------
  var subs = [];

  function boot(def) {
    var sub = { id: def.id, name: def.name, handlers: [], sources: {}, err: null };
    var fake = {
      EVENT_NAMES: EVENT_NAMES,
      request: request,
      utils: utils,
      env: env,
      version: version,
      currentScriptInfo: { rawScript: HEADER, name: def.id },
      on: function (ev, cb) {
        if (ev === EVENT_NAMES.request && typeof cb === 'function') sub.handlers.push(cb);
      },
      send: function (ev, data) {
        if (ev === EVENT_NAMES.inited && data && data.sources) sub.sources = data.sources;
      },
    };
    var sandbox = { lx: fake };
    try {
      // 第二个参数让子源里的 typeof document === 'undefined'，走 currentScriptInfo 分支
      def.fn(sandbox, undefined);
    } catch (e) {
      sub.err = e;
      console.error('[青鸟] 子源 ' + def.id + ' 加载失败：' + ((e && e.message) || e));
    }
    if (!sub.handlers.length) {
      console.error('[青鸟] 子源 ' + def.id + ' 没有注册 musicUrl 处理器，已跳过');
    }
    subs.push(sub);
    return sub;
  }

  // ---------- 合并音质表 ----------
  var merged = {};

  function buildMerged() {
    merged = {};
    var allow = CONFIG.platforms;
    for (var si = 0; si < subs.length; si++) {
      var sub = subs[si];
      if (!sub.handlers.length) continue;
      if (CONFIG.disable.indexOf(sub.id) >= 0) continue;
      var keys = Object.keys(sub.sources);
      for (var ki = 0; ki < keys.length; ki++) {
        var p = keys[ki];
        var s = sub.sources[p];
        if (!s || s.type !== 'music') continue;
        if (allow.length && allow.indexOf(p) < 0) continue;
        var m = merged[p];
        if (!m) m = merged[p] = { name: s.name || p, qualitys: [], subs: [] };
        m.subs.push(si);
        var qs = s.qualitys || [];
        for (var qi = 0; qi < qs.length; qi++) {
          var q = qs[qi];
          // 丢掉洛雪不认的档位（例如某些源会写 '24bit'），否则会污染音质列表
          if (!rank(q)) continue;
          if (m.qualitys.indexOf(q) < 0) m.qualitys.push(q);
        }
      }
    }
    // 清掉没有任何合法音质的平台
    var ps = Object.keys(merged);
    for (var i = 0; i < ps.length; i++) {
      var mm = merged[ps[i]];
      mm.qualitys.sort(byRankAsc);
      var cap = CONFIG.maxQuality[ps[i]] || PLATFORM_CEILING[ps[i]];
      if (cap) {
        mm.qualitys = mm.qualitys.filter(function (q) { return rank(q) <= rank(cap); });
      }
      // 屏蔽实测名不副实的中间档位
      var blocked = BLOCKED_TIERS[ps[i]];
      if (blocked && blocked.length) {
        mm.qualitys = mm.qualitys.filter(function (q) { return blocked.indexOf(q) < 0; });
      }
      if (!mm.qualitys.length) delete merged[ps[i]];
    }
  }

  // ---------- 平台真实上限 ----------
  // 子源经常「声明了 master/hires 但实际给的是 flac」。
  // 全部照声明报给用户，就会出现「请求母带 → 逐档降级全试一遍 → 等十几秒 → 还是 flac」。
  // 这里按实测把每个平台真正能出的最高档位定死，注册时只报到这个档位，
  // 用户要更高档时直接如实报不支持，而不是让他干等。
  //
  // 实测依据（《光年之外》235s，2026-12，5 平台 × 全部声明档位）：
  //
  //   档位        真实码率           说明
  //   128k        96kbps            实际是 96k 码率的 mp3，各家一致
  //   192k        96kbps  ✗         所有平台都拿 96kbps → 虚构档位
  //   320k        313kbps           ✓ 真实
  //   flac        859kbps           ✓ 真实（部分平台能到 1842kbps）
  //   flac24bit   859kbps           ✓ 与 flac 同文件，但不算错（24bit 本身就是 flac 容器）
  //   hires       859kbps  ✗         所有平台都是 flac 冒充 → 虚构档位
  //   atmos       847~2867kbps      ✓ 真实
  //   atmos_plus  859~2867kbps      部分平台冒充（酷我 859kbps）
  //   master      4923~6216kbps     ✓ 真实母带
  //
  // 结论：192k 和 hires 是全网虚构档位，保留它们只会让用户选中后拿到名不副实的文件。
  // 屏蔽后用户能选的每一档都名副其实，这比「列表更长」重要。
  var PLATFORM_CEILING = {
    mg: 'flac',   // 咪咕实测最高只有 flac 860kbps，无母带/24bit 真源
  };
  // 全网虚构档位：子源声明了，但实测拿到的都是低一档文件
  var BLOCKED_TIERS = {
    tx: ['192k', 'hires'],
    wy: ['192k', 'hires'],
    kg: ['192k', 'hires', 'atmos_plus'],   // 酷狗 atmos_plus 实测 847kbps（=flac）
    kw: ['192k', 'hires', 'atmos_plus'],   // 酷我 atmos_plus 实测 859kbps（=flac）
    mg: ['192k'],
  };

  // 已知失效的直链主机：这些主机本身已经挂了，返回的链接一定是坏的。
  // 实测记录：
  //   music.3e0.cn          → HTTP 522（Cloudflare 源站超时）
  //   175.27.166.236:8928   → 连接失败
  // 命中这些主机的链接直接判失败并换源，不浪费一次探活。
  // 注意：只拉黑「整台主机都连不上」的，不拉黑偶尔抖动的。
  var DEAD_HOSTS = [
    'music.3e0.cn',
    '175.27.166.236:8928',
  ];

  // ---------- 实测分层表 ----------
  // 由 tools/measure.js 实测生成（4 首歌 × 4 平台 × 3 档位），
  // 记录每个「平台 + 档位」下各子源的真实表现。
  //
  // 为什么要它：早期靠手写的 order 数组排序，纯凭印象。
  // 实测发现 helloworld 在酷我母带是第 1 名（5451kbps），却根本不在 order 里；
  // 同时 66 个源里有 46 个在任何平台都取不到链，却被无差别地一起请求，
  // 把酷我拖到 10 秒以上，直接被洛雪的检测超时掐死。
  //
  // 结构：TIER_TABLE[平台][档位] = [ { id, pass, medianKbps }, ... ]（已按优劣排序）
  // 注意：这只是「排序权重」，不是白名单 —— 表里没有的源照样参与，
  // 只是排在后面。任何一个源挂掉，都不会导致无源可用。
  var TIER_TABLE = /*__TIER_TABLE__*/{"kw":{"flac":[{"id":"fish2","pass":4,"medianKbps":1615},{"id":"kuwomobile","pass":4,"medianKbps":1615},{"id":"q1010","pass":4,"medianKbps":1615},{"id":"qingliang","pass":4,"medianKbps":1615},{"id":"qixian","pass":4,"medianKbps":1615},{"id":"fish","pass":3,"medianKbps":1615},{"id":"anne","pass":3,"medianKbps":1609},{"id":"mystery","pass":3,"medianKbps":1609},{"id":"quandou","pass":3,"medianKbps":1609},{"id":"xinglan","pass":3,"medianKbps":1609},{"id":"helloworld","pass":2,"medianKbps":1615},{"id":"yuxi","pass":2,"medianKbps":1615},{"id":"doubao","pass":2,"medianKbps":661},{"id":"huibi","pass":1,"medianKbps":1834},{"id":"suyin","pass":1,"medianKbps":915},{"id":"kxh","pass":1,"medianKbps":856},{"id":"juhe5","pass":1,"medianKbps":661},{"id":"qdy","pass":1,"medianKbps":661}],"320k":[{"id":"anne","pass":4,"medianKbps":315},{"id":"fish2","pass":4,"medianKbps":315},{"id":"fish","pass":4,"medianKbps":315},{"id":"kuwomobile","pass":4,"medianKbps":315},{"id":"q1010","pass":4,"medianKbps":315},{"id":"qingliang","pass":4,"medianKbps":315},{"id":"qixian","pass":4,"medianKbps":315},{"id":"quandou","pass":4,"medianKbps":315},{"id":"yuxi","pass":4,"medianKbps":315},{"id":"helloworld","pass":3,"medianKbps":313},{"id":"kxh","pass":2,"medianKbps":661},{"id":"doubao","pass":2,"medianKbps":300},{"id":"suyin","pass":1,"medianKbps":348}],"master":[{"id":"qixian","pass":4,"medianKbps":5451},{"id":"helloworld","pass":3,"medianKbps":5451}]},"tx":{"flac":[{"id":"fish2","pass":4,"medianKbps":856},{"id":"fish","pass":4,"medianKbps":856},{"id":"hyw","pass":4,"medianKbps":856},{"id":"huibi","pass":4,"medianKbps":856},{"id":"qixian","pass":4,"medianKbps":856},{"id":"xinglan","pass":4,"medianKbps":856},{"id":"xiguatang","pass":3,"medianKbps":843},{"id":"helloworld","pass":3,"medianKbps":754},{"id":"jiexiang","pass":3,"medianKbps":754},{"id":"q1010","pass":2,"medianKbps":5235},{"id":"doubao","pass":2,"medianKbps":661}],"320k":[{"id":"fish2","pass":3,"medianKbps":312},{"id":"qixian","pass":3,"medianKbps":312},{"id":"xinglan","pass":3,"medianKbps":312},{"id":"helloworld","pass":3,"medianKbps":294},{"id":"hyw","pass":3,"medianKbps":294},{"id":"doubao","pass":2,"medianKbps":300},{"id":"huibi","pass":1,"medianKbps":300},{"id":"jiexiang","pass":1,"medianKbps":300},{"id":"q1010","pass":1,"medianKbps":189}],"master":[{"id":"qixian","pass":4,"medianKbps":5235},{"id":"xinglan","pass":3,"medianKbps":4610}]},"kg":{"flac":[{"id":"qixian","pass":4,"medianKbps":754},{"id":"fish","pass":2,"medianKbps":1755},{"id":"doubao","pass":2,"medianKbps":661},{"id":"juhe5","pass":1,"medianKbps":661}],"320k":[{"id":"qixian","pass":3,"medianKbps":275},{"id":"doubao","pass":2,"medianKbps":300},{"id":"fish","pass":1,"medianKbps":313}],"master":[{"id":"qixian","pass":4,"medianKbps":4317}]},"mg":{"flac":[{"id":"qixian","pass":4,"medianKbps":754},{"id":"helloworld","pass":2,"medianKbps":755},{"id":"doubao","pass":2,"medianKbps":661},{"id":"fish","pass":1,"medianKbps":189}],"320k":[{"id":"helloworld","pass":3,"medianKbps":275},{"id":"qixian","pass":3,"medianKbps":275},{"id":"doubao","pass":2,"medianKbps":300},{"id":"fish","pass":1,"medianKbps":189}],"master":[{"id":"qixian","pass":4,"medianKbps":4610}]}};

  /** 查某源在某平台某档位的实测得分；没有记录返回 0 */
  function tierScore(subId, platform, tier) {
    var t = TIER_TABLE[platform];
    if (!t) return 0;
    var list = t[tier];
    if (!list) return 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === subId) {
        // 达标率越高、码率越高，得分越高。
        // 4/4 全过且 5235kbps 的源应该明显排在 1/4 的源前面。
        return 1000 + list[i].pass * 100 + Math.min(999, Math.round((list[i].medianKbps || 0) / 10));
      }
    }
    return 0;
  }

  // ---------- 候选排序 ----------
  function pickBest(decl, want) {
    var below = decl.filter(function (q) { return rank(q) <= want; });
    if (below.length) {
      below.sort(function (a, b) { return rank(b) - rank(a); });
      return below[0];
    }
    var above = decl.slice().sort(byRankAsc);
    return above[0];
  }

  function candidatesFor(platform, q) {
    var m = merged[platform];
    if (!m) return [];
    // 优先用「平台专属顺序」，没有就退回全局 order
    var ordList = (CONFIG.platformOrder && CONFIG.platformOrder[platform]) || CONFIG.order;
    var want = rank(q);
    var list = [];
    for (var i = 0; i < m.subs.length; i++) {
      var si = m.subs[i];
      var sub = subs[si];
      var decl = (sub.sources[platform] && sub.sources[platform].qualitys) || [];
      if (!decl.length) continue;
      var best = 0;
      for (var d = 0; d < decl.length; d++) {
        var r = rank(decl[d]);
        if (r > best) best = r;
      }
      var exact = decl.indexOf(q) >= 0;
      var target = exact ? q : pickBest(decl, want);
      var ord = ordList.indexOf(sub.id);
      // 实测得分：这是排序的主依据
      var measured = tierScore(sub.id, platform, target);
      list.push({
        si: si,
        exact: exact,
        target: target,
        score: (exact ? 1000 : 0) + best,
        ord: ord < 0 ? 999 : ord,
        measured: measured,
      });
    }
    // 排序优先级（从高到低）：
    //   1. 实测有成绩的排前面，成绩越高越前 —— 这是「分层表」在起作用
    //   2. 同为实测有成绩：精确匹配该档位的优先
    //   3. 实测无成绩的：按手写 order（兜底，保证任何源都有机会）
    //   4. 最后按声明档位高低
    list.sort(function (a, b) {
      var am = a.measured > 0 ? 1 : 0;
      var bm = b.measured > 0 ? 1 : 0;
      if (am !== bm) return bm - am;
      if (am && bm && a.measured !== b.measured) return b.measured - a.measured;
      if (a.exact !== b.exact) return a.exact ? -1 : 1;
      if (a.ord !== b.ord) return a.ord - b.ord;
      return b.score - a.score;
    });
    return list;
  }

  // ---------- 实测统计（debug 模式，用于给 order 排序） ----------
  function bumpStat(id, key) {
    if (!CONFIG.debug) return;
    var st = globalThis.__lxMergeStats || (globalThis.__lxMergeStats = {});
    var o = st[id] || (st[id] = { win: 0, fail: 0 });
    o[key]++;
  }

  // ---------- 健康度 / 冷却 ----------
  // 注意：必须按「子源 + 平台 + 实际请求的档位」分开计数。
  // 早期版本只按「子源 + 平台」，导致某个源在 128k 上失败两次后，
  // 连它的 hires/master 一起被冷却 5 分钟 —— 这正是「低音质全红、高音质反而绿」的原因。
  var health = {};
  function hkey(si, p, q) { return si + '|' + p + '|' + q; }
  function isCooling(si, p, q) {
    var h = health[hkey(si, p, q)];
    return !!(h && h.until > Date.now());
  }
  function markOk(si, p, q) {
    health[hkey(si, p, q)] = { fails: 0, until: 0 };
  }
  function markFail(si, p, q) {
    var k = hkey(si, p, q);
    var h = health[k] || { fails: 0, until: 0 };
    h.fails++;
    if (h.fails >= CONFIG.failThreshold) h.until = Date.now() + CONFIG.cooldownMs;
    health[k] = h;
  }

  // ---------- 缓存 ----------
  var cache = new Map();
  function songKey(info) {
    return String(
      info.songmid || info.mid || info.hash || info.rid ||
      info.id || info.copyrightId || info.songId || ''
    );
  }
  function ckey(p, info, q) { return p + '|' + songKey(info) + '|' + q; }

  // ---------- 直链探活 ----------
  // 各档位「可接受的最小实际码率」（字节/秒）。
  // 用途：拦「低音质文件冒充高档位」。门槛取「该档位真实现场的下限」，
  // 不能太松（859kbps 的 flac 会冒充 master），也不能太紧（会误杀正常文件）。
  //
  // 参照实测（《光年之外》235s）：
  //   128k   ≈ 169kbps = 21KB/s     320k  ≈ 313kbps = 39KB/s
  //   flac   ≈ 859kbps = 107KB/s    master ≈ 5257kbps = 658KB/s
  // 所以 master 的门槛必须显著高于 flac，否则「flac 冒充 master」拦不住。
  var MIN_BPS = {
    '128k': 12000,       // 96kbps
    '192k': 18000,       // 144kbps
    '320k': 32000,       // 256kbps
    flac: 60000,         // 480kbps
    flac24bit: 90000,    // 720kbps
    hires: 110000,       // 880kbps
    atmos: 90000,        // 720kbps
    atmos_plus: 110000,  // 880kbps
    master: 250000,      // 2000kbps —— 真母带实测 5257kbps，flac 只有 859kbps，以此区分
  };
  function durationSecOf(info) {
    if (!info) return 0;
    var v = info.interval || info.duration || info.durationSec;
    if (!v) return 0;
    if (typeof v === 'string' && v.indexOf(':') >= 0) {
      var p = v.split(':').map(Number);
      if (p.length === 2) return p[0] * 60 + p[1];
      if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
      return 0;
    }
    var n = Number(v);
    return n > 0 ? n : 0;
  }
  // 从响应头取「文件总大小」。
  // 关键：必须区分状态码！
  //   206 Partial Content → content-length 只是这次 Range 的长度（可能就 2 字节），
  //                          只有 content-range 的 "bytes 0-1/158127856" 里的总数才可信；
  //   200 OK              → content-length 就是完整文件大小。
  // 早期版本不判状态码、优先读 content-length，导致酷狗的代理链接
  // （Range 返回 206，content-length=2）被算成 2 字节，音质校验直接失效。
  function totalBytesFromHeaders(h, statusCode) {
    if (!h) return 0;
    var cr = h['content-range'] || h['Content-Range'];
    if (cr) { var m = /\/(\d+)\s*$/.exec(cr); if (m) return Number(m[1]); }
    // 206 但没有 content-range：总数未知，绝不能拿 content-length 当总大小
    if (statusCode === 206) return 0;
    var cl = h['content-length'] || h['Content-Length'];
    if (cl) return Number(cl);
    return 0;
  }

  // 返回 { ok, bps, reason }：ok=链接是否可用，bps=按文件总大小换算的实际码率（字节/秒，0 表示未知）
  function probe(url, timeout, quality, durationSec) {
    return new Promise(function (resolve) {
      var done = false;
      var headTried = false;
      var retried = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        resolve({ ok: true, bps: 0 }); // 超时视为可用：CDN 慢不代表链接死，宁可放行也别误杀
      }, timeout);

      // 连接类错误（DNS 失败 / 拒绝连接 / 证书错误）说明主机根本连不上，
      // 这类链接交给播放器只会报错。重试一次仍然失败就判死。
      // 注意：超时（AbortError）不算连接错误，走上面的放行逻辑。
      function isConnError(e) {
        var m = String((e && (e.code || e.message)) || '').toLowerCase();
        if (/abort|timeout|timed out/.test(m)) return false;
        return /enotfound|econnrefused|econnreset|eai_again|cert|socket|fetch failed|network/.test(m);
      }

      function go() {
        try {
          request(url, {
            method: 'GET',
            timeout: timeout,
            headers: { Range: 'bytes=0-1023' },
          }, function (err, res) {
            if (done) return;
            if (err) {
              if (isConnError(err) && !retried) {
                retried = true;
                setTimeout(go, 250);
                return;
              }
              if (isConnError(err)) {
                done = true;
                clearTimeout(timer);
                return resolve({ ok: false, bps: 0, reason: '主机连不上：' + String(err.code || err.message || err).slice(0, 40) });
              }
              done = true;
              clearTimeout(timer);
              return resolve({ ok: true, bps: 0 }); // 非连接类异常无法判定，放行
            }
            done = true;
            clearTimeout(timer);
            var code = (res && res.statusCode) || 0;
            if (code >= 400) return resolve({ ok: false, bps: 0, reason: 'HTTP ' + code });
            var hdr = (res && res.headers) || {};
            var ctype = String(hdr['content-type'] || hdr['Content-Type'] || '').toLowerCase();
          // 明确是网页/JSON 的，直接判死。
          // 有些中转代理会返回「最新视频 / 夸克APP」这类广告页冒充音频，必须拦掉。
          if (/text\/html|application\/json|text\/plain/.test(ctype)) {
            return resolve({ ok: false, bps: 0, reason: '返回 ' + ctype + '（不是音频）' });
          }
          // 标称是音频、却连总大小都没有的，多半是空壳中转。
          // 注意只在「content-type 明确是音频」时才这样判，避免误杀不返回类型的 CDN。
          if (/^audio\//.test(ctype) && totalBytesFromHeaders(hdr, code) === 0 && code === 200) {
            var clRaw = hdr['content-length'] || hdr['Content-Length'];
            if (clRaw && Number(clRaw) < 1024) {
              return resolve({ ok: false, bps: 0, reason: '文件过小（' + clRaw + '字节）' });
            }
          }
          var body = res && res.body;
          if (typeof body === 'string') {
            var head = body.slice(0, 64);
            if (/^\s*</.test(head)) return resolve({ ok: false, bps: 0, reason: 'HTML 页面' });
            if (/^\s*\{/.test(head)) return resolve({ ok: false, bps: 0, reason: 'JSON 错误' });
            // 明确请求了 bytes=0-1023 却一个字节都没回来 → 坏链（空响应体）。
            // 有些中转站会返回 200 + 空 body，早期版本把它当成功，
            // 结果播放器拿到空文件直接报错。这种情况必须判死。
            if (body.length === 0) {
              return resolve({ ok: false, bps: 0, reason: '响应体为空' });
            }
          }
          // 只有「拿到确切文件总大小」且「知道歌曲时长」时才换算码率，
          // 拿不到就返回 0 放行 —— 绝不因为探测不到而误杀好链接。
          var bps = 0;
          var total = 0;
          if (durationSec > 30) {
            total = totalBytesFromHeaders(hdr, code);
            if (total > 0) bps = total / durationSec;
          }
          // Range 拿不到总大小时，补一次 HEAD 再试。
          // 网易等 CDN 对某些链接的 Range 响应不带 content-range，
          // 只有 HEAD 的 content-length 才给出真实大小 —— 不补这一步，
          // 「atmos_plus 拿到 868kbps 的 flac」这类冒充就拦不住。
          if (bps === 0 && durationSec > 30 && !headTried) {
            headTried = true;
            // HEAD 兜底期间保持 done=false，让超时逻辑仍然有效；
            // 拿不到就当作未知放行，绝不误杀。
            request(url, { method: 'HEAD', timeout: timeout }, function (err2, res2) {
              if (done) return;
              done = true;
              clearTimeout(timer);
              var bps2 = 0;
              var bytes2 = 0;
              if (!err2 && res2) {
                var t2 = totalBytesFromHeaders((res2 && res2.headers) || {}, (res2 && res2.statusCode) || 0);
                if (t2 > 0) { bps2 = t2 / durationSec; bytes2 = t2; }
              }
              resolve({ ok: true, bps: bps2, bytes: bytes2 });
            });
            return;
          }
          resolve({ ok: true, bps: bps, bytes: total });
        });
      } catch (e) {
        if (!done) { done = true; clearTimeout(timer); resolve({ ok: true, bps: 0 }); }
      }
      }

      go();
    });
  }

  // ---------- 单次解析：音质优先调度 ----------
  // 设计原则：聚合结果必须 >= 任何单个子源，绝不开倒车。
  //
  // 老实现的致命缺陷（就是「聚合后音质反而变差」的根因）：
  //   起跑后只等 downgradeAfter(900ms) 就把低档位源放进来「一起抢」，谁先返回用谁。
  //   真正能出母带/无损的源稍慢一点，就被一个只给 96kbps 的快源抢先，
  //   低音质文件顶着高档位名义返回，还被缓存 10 分钟。
  //   单挂星澜能拿 178MB 母带，聚合后只有 2.75MB，正是这个原因。
  //
  // 现在的策略：
  //   1) 按「源实际能出的档位」分组，高档在前；
  //   2) 同一档内并发跑（同档之间才是真竞速）；
  //   3) 低档结果只暂存不抢答：只有「比它更高的档位全部确认失败」才采用；
  //   4) 探活时校验实际码率，低音质文件冒充高档直接判失败并换源。
  function resolveOne(platform, info, quality) {
    // 平台上限：请求档位超过该平台真实能出的最高档时，直接把目标压到上限，
    // 免得「请求母带 → 逐档全试一遍 → 等十几秒 → 还是 flac」。
    var ceil = CONFIG.maxQuality[platform] || PLATFORM_CEILING[platform];
    if (ceil && rank(quality) > rank(ceil)) {
      quality = ceil;
    }
    var all = candidatesFor(platform, quality);
    // 不允许降级时，只留声明了该音质的子源
    if (!CONFIG.allowDowngrade) {
      all = all.filter(function (c) { return c.exact; });
    }
    if (!all.length) return Promise.reject(new Error('没有可用子源：' + platform));

    var durSec = durationSecOf(info); // 歌曲真实时长，用于校验实际码率
    var wantRank = rank(quality);

    var live = all.filter(function (c) { return !isCooling(c.si, platform, c.target); });
    var cands = (live.length ? live : all).slice();

    // 按目标档位从高到低排，同档内保持原顺序（精确匹配优先）
    cands.sort(function (a, b) { return rank(b.target) - rank(a.target); });

    // 按档位分组：G[0] 是最高档，往后依次降低
    var G = [];
    var lastRank = null;
    for (var i = 0; i < cands.length; i++) {
      var r = rank(cands[i].target);
      if (lastRank === null || r !== lastRank) {
        G.push({ rank: r, list: [], pending: 0, done: false });
        lastRank = r;
      }
      G[G.length - 1].list.push(cands[i]);
    }

    return new Promise(function (resolve, reject) {
      var settled = false;
      var running = 0;
      var launchUpTo = 0;     // 允许起跑的组下标上限（高档优先，低档只预热）
      var errors = [];
      var best = null;        // { url, gi, rank } 已拿到的最好结果
      var hedge = null;
      var hard = null;

      function cleanup() {
        if (hedge) { clearTimeout(hedge); hedge = null; }
        if (hard) { clearTimeout(hard); hard = null; }
      }
      function finish() {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ url: best.url, downgraded: best.rank < wantRank });
      }
      function fail() {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('全部子源失败 → ' + errors.join(' | ')));
      }
      // 第一个「还没跑完」的组下标
      function firstActive() {
        for (var k = 0; k < G.length; k++) if (!G[k].done) return k;
        return G.length;
      }
      // 核心裁决：只有比它更高档的组都已确认失败，才允许采用这个结果
      function maybeAccept() {
        if (settled) return;
        var k = firstActive();
        if (best && best.gi <= k) return finish();
        if (k >= G.length) {
          if (best) finish(); else fail();
        }
      }
      function fill() {
        for (var k = 0; k <= launchUpTo && k < G.length; k++) {
          var g = G[k];
          while (g.list.length && running < CONFIG.concurrency) {
            attempt(g.list.shift(), k);
          }
        }
      }
      function onSettle() {
        running--;
        fill();
        maybeAccept();
      }
      function attempt(c, gi) {
        running++;
        var g = G[gi];
        g.pending++;
        var sub = subs[c.si];
        var handler = sub.handlers[0];
        var to = null;
        var expired = false;

        var p = new Promise(function (res, rej) {
          to = setTimeout(function () {
            expired = true;
            rej(new Error('超时 ' + CONFIG.timeout + 'ms'));
          }, CONFIG.timeout);
          try {
            var rv = handler({
              action: 'musicUrl',
              source: platform,
              info: { type: c.target, musicInfo: info },
            });
            if (rv && typeof rv.then === 'function') rv.then(res, rej);
            else if (typeof rv === 'string') res(rv);
            else rej(new Error('返回值不是直链'));
          } catch (e) { rej(e); }
        });

        function groupSettle() {
          g.pending--;
          if (g.pending === 0 && g.list.length === 0) {
            g.done = true;
            // 这一组彻底没戏了，立刻放开下一组，不必等 hedge 计时器
            if (launchUpTo < gi + 1) launchUpTo = Math.min(gi + 1, G.length - 1);
          }
        }

        p.then(function (url) {
          clearTimeout(to);
          if (expired) throw new Error('超时后返回，丢弃');
          if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
            throw new Error('非 http(s) 直链');
          }
          if (/[?&](id|mid|hash|rid|songmid)=undefined/i.test(url)) {
            throw new Error('直链含 undefined 占位符');
          }
          // 网易 song/media/outer/url 接口已下线，返回的是 HTML 页面而不是音频
          if (/music\.163\.com\/song\/media\/outer\/url/i.test(url)) {
            throw new Error('网易外链接口已下线');
          }
          // 已知失效主机：整台机器都连不上，链接必然是坏的，直接换源
          for (var dh = 0; dh < DEAD_HOSTS.length; dh++) {
            if (url.indexOf(DEAD_HOSTS[dh]) >= 0) {
              throw new Error('主机已失效：' + DEAD_HOSTS[dh]);
            }
          }
          if (!CONFIG.verify) return url;
          // 探活 + 音质校验。
          // 只在「能拿到确切文件总大小 + 知道歌曲时长」时才换算码率，
          // 低于该档位下限就判失败 —— 这是拦「96kbps 文件冒充母带」的关键。
          // 探测不到大小时 bps=0，一律放行，绝不误杀。
          //
          // 关键：探活有「软等待」上限。慢 CDN（酷我常在 3~8 秒）会让整次取链
          // 拖到洛雪检测超时，所以最多等 CONFIG.verifyWait 毫秒：
          //   - 等到了：按结果判定（能拦冒充）
          //   - 等不到：先返回链接（探活继续在后台跑，只用于更新健康度）
          // 这样既不误杀慢 CDN，也不让探活拖垮首屏。
          var pv = probe(url, CONFIG.verifyTimeout, c.target, durSec);
          var soft = new Promise(function (res) {
            setTimeout(function () { res({ ok: true, bps: 0, soft: true }); }, CONFIG.verifyWait);
          });
          return Promise.race([pv, soft]).then(function (r) {
            if (!r.ok) throw new Error('探活失败：' + (r.reason || ''));
            if (CONFIG.checkQuality && r.bps > 0) {
              var floor = MIN_BPS[String(c.target).toLowerCase()] || 0;
              if (floor > 0 && r.bps < floor) {
                throw new Error('音质不足：' + Math.round(r.bps * 8 / 1024) + 'kbps < ' +
                  Math.round(floor * 8 / 1024) + 'kbps（冒充 ' + c.target + '）');
              }
            }
            // 绝对下限：拿到确切大小、但整个文件小得离谱（< 200KB）的，一定是坏链。
            // 一首 3 分钟以上的歌不可能只有 200KB —— 实测遇到过 0.07MB 的"成功"结果，
            // 那是中转站返回了错误页/截断内容，播放器拿到会直接报错。
            if (CONFIG.checkQuality && r.bytes > 0 && r.bytes < 200 * 1024 && durSec > 60) {
              throw new Error('文件过小：' + (r.bytes / 1024).toFixed(0) + 'KB（疑似坏链）');
            }
            return url;
          });
        }).then(function (url) {
          markOk(c.si, platform, c.target);
          bumpStat(sub.id, 'win');
          if (!best || gi < best.gi) best = { url: url, gi: gi, rank: G[gi].rank };
          // 快速收尾：拿到「最高档」的结果就立刻返回，不必等同档其余候选跑完。
          // 同档之间音质相同，先到先用，等待没有任何收益，只会拖慢首屏。
          if (gi === 0) {
            running--;
            g.pending--;
            g.done = true;
            return finish();
          }
          groupSettle();
          onSettle();
        }, function (e) {
          clearTimeout(to);
          markFail(c.si, platform, c.target);
          bumpStat(sub.id, 'fail');
          errors.push(sub.id + '/' + c.target + ': ' + ((e && e.message) || e));
          groupSettle();
          onSettle();
        });
      }

      // 高档迟迟没结果时，把下一组也预热起来（结果只进 best，不抢答）。
      // 注意：fill() 从高档往低档抢并发名额，所以高档永远优先。
      function tick() {
        hedge = null;
        if (settled) return;
        if (launchUpTo < G.length - 1) {
          launchUpTo++;
          fill();
          maybeAccept();
        }
        hedge = setTimeout(tick, CONFIG.downgradeAfter);
      }

      // 整次取链硬上限：到点用已拿到的最好结果兜底
      hard = setTimeout(function () {
        if (settled) return;
        if (best) return finish();
        fail();
      }, CONFIG.deadline);

      hedge = setTimeout(tick, CONFIG.downgradeAfter);
      fill();
      maybeAccept();
    });
  }

  // ---------- 注册 ----------
  function register() {
    var out = {};
    var ps = Object.keys(merged);
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      out[p] = {
        name: merged[p].name,
        type: 'music',
        actions: ['musicUrl'],
        qualitys: merged[p].qualitys,
      };
    }

    HOST.on(EVENT_NAMES.request, function (payload) {
      var action = payload && payload.action;
      var source = payload && payload.source;
      var info = (payload && payload.info) || {};
      if (action !== 'musicUrl') return Promise.reject(new Error('不支持的操作：' + action));
      if (!out[source]) return Promise.reject(new Error('不支持的平台：' + source));
      var musicInfo = info.musicInfo || {};
      var q = info.type || '128k';
      var k = ckey(source, musicInfo, q);
      var hit = cache.get(k);
      if (hit && hit.exp > Date.now()) return Promise.resolve(hit.url);

      // 音质兜底链：先用请求档位，全挂了再退相邻档位。
      // 目的：用户要「标准(128k)」但所有源的 128k 都挂了时，320k/flac 往往还能用，
      // 播出来总比直接报失败强。
      var chain = [q];
      if (CONFIG.qualityFallback && CONFIG.allowDowngrade) {
        var alt = q === '128k' || q === '192k' ? ['320k', 'flac']
          : q === '320k' ? ['flac', '128k']
            : q === 'flac' ? ['320k', 'flac24bit']
              : ['flac', '320k']; // hires/atmos/master 等高档失败时退到 flac
        for (var ci = 0; ci < alt.length; ci++) if (chain.indexOf(alt[ci]) < 0) chain.push(alt[ci]);
      }

      var t0 = Date.now();
      var lastErr = null;
      function attempt(i) {
        if (i >= chain.length) return Promise.reject(lastErr || new Error('全部音质档均失败'));
        var spent = Date.now() - t0;
        // 总时长接近上限且已经试过至少一档时，不再续试，避免无限拖
        if (i > 0 && spent > CONFIG.deadline - 4000) return Promise.reject(lastErr);
        return resolveOne(source, musicInfo, chain[i]).then(function (r) {
          var url = r && r.url ? r.url : r;
          // 只有「没有降级」才按请求档位缓存。
          // 降级结果只按它自己的档位缓存，绝不能写进高档位的键里 ——
          // 否则一次降级会在 10 分钟内持续污染该档位（老版本正是这样）。
          cache.set(ckey(source, musicInfo, chain[i]), { url: url, exp: Date.now() + CONFIG.cacheTtlMs });
          if (!r || !r.downgraded) {
            cache.set(ckey(source, musicInfo, q), { url: url, exp: Date.now() + CONFIG.cacheTtlMs });
          }
          if (cache.size > 300) {
            var first = cache.keys().next();
            if (!first.done) cache.delete(first.value);
          }
          if (i > 0) console.log('[青鸟] ' + source + ' ' + q + ' 失败，已降级到 ' + chain[i]);
          else if (r && r.downgraded) console.log('[青鸟] ' + source + ' ' + q + ' 无源可出，已降级返回');
          return url;
        }).catch(function (e) {
          lastErr = e;
          return attempt(i + 1);
        });
      }
      return attempt(0);
    });

    HOST.send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources: out });

    var desc = ps.map(function (p) {
      return p + '[' + merged[p].qualitys.join('/') + ']';
    }).join(' ');
    console.log('[青鸟] v' + (BUILD_META.version || '?') + ' 已加载 ' +
      subs.length + ' 个子源 → ' + desc);

    if (CONFIG.debug) {
      globalThis.__lxMergeSubs = subs.map(function (s) {
        return {
          id: s.id,
          loaded: s.handlers.length > 0,
          error: s.err ? String((s.err && s.err.message) || s.err) : null,
          platforms: Object.keys(s.sources),
        };
      });
    }

    checkUpdate();
  }

  // ---------- 版本号比较 / 更新提示 ----------
  function cmpVersion(a, b) {
    var x = String(a || '0').split('.');
    var y = String(b || '0').split('.');
    var n = Math.max(x.length, y.length);
    for (var i = 0; i < n; i++) {
      var p = parseInt(x[i], 10) || 0;
      var q = parseInt(y[i], 10) || 0;
      if (p > q) return 1;
      if (p < q) return -1;
    }
    return 0;
  }

  function checkUpdate() {
    if (!CONFIG.updateUrl) return;
    try {
      request(CONFIG.updateUrl, { method: 'GET', timeout: 8000 }, function (err, res) {
        if (err) return;
        var data = res && res.body;
        if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch (e) { return; }
        }
        if (!data || !data.version) return;
        if (cmpVersion(data.version, BUILD_META.version) > 0) {
          HOST.send(EVENT_NAMES.updateAlert, {
            log: '合并音源有新版本：' + BUILD_META.version + ' → ' + data.version,
            updateUrl: data.updateUrl || CONFIG.updateUrl,
          });
        }
      });
    } catch (e) { /* 更新检查失败绝不影响播放 */ }
  }

  // ---------- 启动：等异步 init 完成后注册 ----------
  function start() {
    for (var i = 0; i < SOURCES.length; i++) boot(SOURCES[i]);
    var t0 = Date.now();
    (function tick() {
      var pending = subs.filter(function (s) {
        return s.handlers.length && !Object.keys(s.sources).length;
      });
      if (!pending.length || Date.now() - t0 > CONFIG.initWait) {
        buildMerged();
        register();
        return;
      }
      setTimeout(tick, 50);
    })();
  }

  start();
})();
