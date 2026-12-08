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

  // 同平台同时并发抢链的子源数量
  concurrency: 8,
  // 单个子源取链超时（毫秒）
  // 注意：子源内部自己会串行/并发跑多条后端，耗时经常 8~12 秒。
  // 这里必须比子源内部超时更长，否则会被外层提前掐死（实测 6000 会误杀 wy/kg）。
  timeout: 11000,
  // 整次取链的硬上限（毫秒）。多档叠加时可能拖很久，超过这个就报错收手。
  deadline: 22000,
  // 拿到直链后是否发一次 Range 请求探活（能过滤死链和试听片段，但多一次请求）
  verify: true,
  verifyTimeout: 3000,
  // 子源连续失败几次进入冷却
  failThreshold: 2,
  // 冷却时长（毫秒）
  cooldownMs: 300000,
  // 成功直链缓存时长（毫秒）
  cacheTtlMs: 600000,
  // 等待子源异步初始化的上限（毫秒）
  initWait: 1200,

  // 子源优先级，靠前的先试。留空按音质匹配度排。
  order: ['xinglan', 'jiexiang', 'xinghai', 'qixian', 'huibi', 'kulao', 'doubao', 'xigua'],
  // 按平台指定优先源：酷我把专用小源排前面（它们更快），避免被大聚合源拖慢
  platformOrder: {
    kw: ['kuwomobile', 'kuwocar', 'yibai6', 'yibai4', 'xinglan', 'qixian', 'huibi', 'kulao'],
    wy: ['xinglan', 'xinghai', 'jiexiang', 'qixian', 'huibi', 'doubao', 'yuxi'],
    kg: ['xinglan', 'jiexiang', 'xinghai', 'kulao', 'doubao', 'xinglan'],
    tx: ['xinglan', 'jiexiang', 'qixian', 'huibi', 'doubao', 'xinghai'],
    mg: ['xinglan', 'xinghai', 'jiexiang', 'qixian', 'doubao'],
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
  // 降级宽限：高音质档起跑后等多久还没结果，才放低音质档一起抢（毫秒）。
  // 设太小会让「快但只有 128k」的源抢在「慢但能出 flac」的源前面。
  downgradeAfter: 900,
  // 在线更新提示：启动后比对版本，有新版就通过洛雪的 updateAlert 弹一次提示。
  // 留空则关闭。
  updateUrl: 'https://raw.githubusercontent.com/jhr123/lx-merge-source/build/version.json',
  // 试听片段过滤：估算时长低于这么多秒就判为不可用（很多源拿不到正片会给 30~60 秒片段）
  minSeconds: 60,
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
      var cap = CONFIG.maxQuality[ps[i]];
      if (cap) {
        mm.qualitys = mm.qualitys.filter(function (q) { return rank(q) <= rank(cap); });
      }
      if (!mm.qualitys.length) delete merged[ps[i]];
    }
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
      var ord = ordList.indexOf(sub.id);
      list.push({
        si: si,
        exact: exact,
        target: exact ? q : pickBest(decl, want),
        score: (exact ? 1000 : 0) + best,
        ord: ord < 0 ? 999 : ord,
      });
    }
    var useOrder = ordList.length > 0;
    list.sort(function (a, b) {
      if (useOrder && a.ord !== b.ord) return a.ord - b.ord;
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
  // 各档位「可接受的最小实际码率」（字节/秒）。低于它说明是降级文件在冒充高档。
  var MIN_BPS = {
    '128k': 12000, '192k': 18000, '320k': 30000, flac: 60000,
    flac24bit: 90000, hires: 90000, atmos: 90000, atmos_plus: 90000, master: 90000,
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
  // 各音质的大致码率（字节/秒），用来把「文件总大小」换算成时长
  var BYTES_PER_SEC = {
    '128k': 16000, '192k': 24000, '320k': 40000, flac: 110000,
    flac24bit: 160000, hires: 160000, atmos: 160000, atmos_plus: 160000, master: 160000,
  };
  function totalBytesFromHeaders(h) {
    if (!h) return 0;
    var cr = h['content-range'] || h['Content-Range'];
    if (cr) { var m = /\/(\d+)\s*$/.exec(cr); if (m) return Number(m[1]); }
    var cl = h['content-length'] || h['Content-Length'];
    if (cl) return Number(cl);
    return 0;
  }

  function probe(url, timeout, quality, durationSec) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        resolve(true); // 超时视为可用：CDN 慢不代表链接死，宁可放行也别误杀
      }, timeout);
      try {
        request(url, {
          method: 'GET',
          timeout: timeout,
          headers: { Range: 'bytes=0-1023' },
        }, function (err, res) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (err) return resolve(true); // 网络异常无法判定，放行
          var code = (res && res.statusCode) || 0;
          if (code >= 400) return resolve(false);
          var body = res && res.body;
          if (typeof body === 'string') {
            var head = body.slice(0, 64);
            if (/^\s*</.test(head)) return resolve(false);   // HTML 错误页
            if (/^\s*\{/.test(head)) return resolve(false);  // JSON 错误
          }
          var total = totalBytesFromHeaders(res && res.headers);
          // ① 时长下限：用请求档位的码率反推，挡「试听片段」
          if (CONFIG.minSeconds > 0 && quality) {
            var bps = BYTES_PER_SEC[String(quality).toLowerCase()];
            if (total > 0 && bps && total / bps < CONFIG.minSeconds) return resolve(false);
          }
          // ② 实际码率下限：用「文件总字节 ÷ 歌曲真实时长」反推实际码率。
          //    关键：QQ 的 Hi-Res 曾被某源用 128k 文件冒充（2.75MB ÷ 269s ≈ 10KB/s），
          //    只看时长会被绕过（128k 的 2.75MB 恰好是正常时长），必须比码率。
          if (quality && durationSec > 2 && total > 0) {
            var actualBps = total / durationSec;
            var minBps = MIN_BPS[String(quality).toLowerCase()] || 0;
            if (minBps && actualBps < minBps) return resolve(false);
          }
          resolve(true);
        });
      } catch (e) {
        if (!done) { done = true; clearTimeout(timer); resolve(true); }
      }
    });
  }

  // ---------- 单次解析：按音质分档起跑 ----------
  // 关键点：不能「谁先返回用谁」，否则一个只给 128k 的快源会抢掉能出 flac 的慢源。
  // 做法是按候选实际能拿到的档位分档，高档先跑；高档全挂、或等满 downgradeAfter
  // 还没结果，才放下一档进来一起抢。
  function resolveOne(platform, info, quality) {
    var all = candidatesFor(platform, quality);
    // 不允许降级时，只留声明了该音质的子源
    if (!CONFIG.allowDowngrade) {
      all = all.filter(function (c) { return c.exact; });
    }
    if (!all.length) return Promise.reject(new Error('没有可用子源：' + platform));

    var durSec = durationSecOf(info); // 歌曲真实时长，用于校验实际码率

    var live = all.filter(function (c) { return !isCooling(c.si, platform, c.target); });
    var cands = (live.length ? live : all).slice();

    // 按目标档位从高到低排，同档内保持原顺序（精确匹配优先）
    cands.sort(function (a, b) { return rank(b.target) - rank(a.target); });

    // 每档的累计边界，例如 [2, 5, 6] 表示：第一档 0~1、第二档 2~4、第三档 5
    var bounds = [];
    var lastRank = null;
    var acc = 0;
    for (var i = 0; i < cands.length; i++) {
      var r = rank(cands[i].target);
      if (lastRank !== null && r !== lastRank) bounds.push(acc);
      lastRank = r;
      acc++;
    }
    bounds.push(acc);

    return new Promise(function (resolve, reject) {
      var settled = false;
      var ptr = 0;
      var running = 0;
      var level = 0;
      var allowedUpTo = bounds[0];
      var errors = [];
      var hedge = null;
      var hard = null;

      function cleanup() {
        if (hedge) { clearTimeout(hedge); hedge = null; }
        if (hard) { clearTimeout(hard); hard = null; }
      }
      function finish(url) {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(url);
      }
      function maybeAdvance() {
        if (settled) return;
        if (ptr < allowedUpTo) return;
        if (running > 0) return;
        if (level < bounds.length - 1) {
          level++;
          allowedUpTo = bounds[level];
          pump();
          return;
        }
        settled = true;
        cleanup();
        reject(new Error('全部子源失败 → ' + errors.join(' | ')));
      }
      function pump() {
        while (!settled && running < CONFIG.concurrency && ptr < allowedUpTo) {
          attempt(cands[ptr++]);
        }
        maybeAdvance();
      }
      function attempt(c) {
        running++;
        var sub = subs[c.si];
        var handler = sub.handlers[0];
        var timer = null;
        var expired = false;

        var p = new Promise(function (res, rej) {
          timer = setTimeout(function () {
            expired = true;
            rej(new Error('超时 ' + CONFIG.timeout + 'ms'));
          }, CONFIG.timeout);
          try {
            var r = handler({
              action: 'musicUrl',
              source: platform,
              info: { type: c.target, musicInfo: info },
            });
            if (r && typeof r.then === 'function') r.then(res, rej);
            else if (typeof r === 'string') res(r);
            else rej(new Error('返回值不是直链'));
          } catch (e) { rej(e); }
        });

        p.then(function (url) {
          clearTimeout(timer);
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
          if (!CONFIG.verify) return url;
          // 只在「明确失败」时才拒绝：HTTP>=400、返回 HTML、返回 JSON 错误。
          // 超时 / 网络异常一律放行——QQ、酷我 CDN 对 Range 请求经常慢或不支持，
          // 若把超时当失败会把好链接误杀（实测比单挂星澜还差就是这个原因）。
          return probe(url, CONFIG.verifyTimeout, c.target, durSec).then(function (ok) {
            if (!ok) throw new Error('探活失败');
            return url;
          });
        }).then(function (url) {
          running--;
          markOk(c.si, platform, c.target);
          bumpStat(sub.id, 'win');
          finish(url);
        }, function (e) {
          running--;
          clearTimeout(timer);
          markFail(c.si, platform, c.target);
          bumpStat(sub.id, 'fail');
          errors.push(sub.id + '/' + c.target + ': ' + ((e && e.message) || e));
          pump();
        });
      }

      // 高档迟迟没结果时，逐档放开。
      // 注意：这里只动 hedge 自己，不能调 cleanup()，否则会把整次取链的硬上限一起清掉。
      function startHedge() {
        hedge = setTimeout(function () {
          hedge = null;
          if (settled) return;
          if (level >= bounds.length - 1) return;
          level++;
          allowedUpTo = bounds[level];
          pump();
          startHedge();
        }, CONFIG.downgradeAfter);
      }

      // 整次取链硬上限
      hard = setTimeout(function () {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('取链超时（' + CONFIG.deadline + 'ms）' +
          (errors.length ? ' → ' + errors.join(' | ') : '')));
      }, CONFIG.deadline);

      startHedge();
      pump();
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
        return resolveOne(source, musicInfo, chain[i]).then(function (url) {
          cache.set(ckey(source, musicInfo, q), { url: url, exp: Date.now() + CONFIG.cacheTtlMs });
          cache.set(ckey(source, musicInfo, chain[i]), { url: url, exp: Date.now() + CONFIG.cacheTtlMs });
          if (cache.size > 300) {
            var first = cache.keys().next();
            if (!first.done) cache.delete(first.value);
          }
          if (i > 0) console.log('[青鸟] ' + source + ' ' + q + ' 失败，已降级到 ' + chain[i]);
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
