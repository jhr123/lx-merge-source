/*!
 * @name 青鸟精简 v1.1.43
 * @description 65 个公开洛雪音源合一，按音质分档抢链、实测优先级调度、失败自动换源；QQ/网易/酷狗/酷我/咪咕 全平台
 * @version 1.1.43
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
var BUILD_META = {"version":"1.1.43","builtAt":"2026-12-08 11:02:01Z","sources":["xinglan","jiexiang","xinghai","qdy","helloworld","huanyin","hyw","huibi","doubao","duopingtai","hyw2","kxh","qixian"]};

var SOURCES = [
  {
    id: "xinglan",
    name: "星澜聚合",
    fn: function (globalThis, document) {
/* ===== BEGIN xinglan (星澜聚合) ===== */
/*!
 * @name 星澜聚合音源 (StellarWave)
 * @description 星澜 v4.0.2 与墨澜 v2.3.6 融合版：落月 QQ 主线路 + 云记（海堂）/HYWmusic/星海/念心等备用后端，支持母带/全景声/汽水音乐
 * @version v4.0.2
 * @author 星澜团队
 * @homepage https://github.com/your-repo/StellarWave
 * @license MIT
 * @update 2026-11-06
 * @changelog
 *   - v4.0.2 (2026-11-06)
 *     · QQ 音乐主线路改为「落月」API（api.vkeys.cn），v2 geturl 失败自动降级到 v3 song/link
 *     · 落月音质映射：6=128k 8=320k 10=flac 11=hires 13=atmos 16=atmos_plus 14=master
 *     · 修复 HYWmusic 后端：卡密 6C1F-53W0-GRKI-EVFG，完整 musicInfo 参数（对齐 HYWmusic v1.2.0）
 *     · QQ / 酷狗后端池 HYWmusic 提升到可用位置
 *     · QQ 官方后端从 Cookie 提取真实 uin，检测试听片段（freeTrialInfo / RS0），避免只播放几秒
 *     · 各平台 HYWmusic 后端统一 getHYWMusicUrl 实现，按平台做音质降级映射
 *     · 白姬KG 卡密同步更新为 6C1F-53W0-GRKI-EVFG
 *   - v4.0.1 (2026-11-05) 修复与合并版本
 *     · 融合墨澜 v2.3.5：QQ / 咪咕 / 酷狗采用云记（海堂）resolve-url 为主线路
 *     · 新增汽水音乐 (qs) 音源（星海汽水双线路）
 *     · 咪咕：云记主线路 + 音质路径改写与降级探测
 *     · 网易云官方 enhance/player/url/v1：ids 改为 "[id]" 字符串，immerseType 仅 sky 携带
 *     · QQ 官方文件前缀：臻品母带 AI00、臻品音质 Q000、全景声 Q001/Q003
 *     · 移除 QQ 越权后端；URL 缓存 20 分钟；并发合并；滑动窗口限流
 *     · 请求 body 统一序列化为 JSON，全部请求增加超时兜底
 *     · 酷我：高音质走流媒体直链，普通音质跳过流媒体直链
 */

const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx

// ==================== URL 解码函数 ====================
const _u = (str) => str.split('').map(c => String.fromCharCode(c.charCodeAt(0) + 5)).join('');

// ==================== 解析头部注解（支持 Cookie） ====================
const currentScript = currentScriptInfo
  ? currentScriptInfo.rawScript
  : (typeof document !== 'undefined' ? document.currentScript?.textContent || '' : '')

const parseHeader = (str) => {
  const comment = /^\/\*!(?:.|\n)+?\*\//.exec(str)?.[0]
  if (!comment) return {}
  const result = {}
  const pairs = [
    { key: 'tx_cookie', regex: /\*\s*@tx_cookie\s+(.+)/ },
    { key: 'wy_cookie', regex: /\*\s*@wy_cookie\s+(.+)/ },
  ]
  for (const { key, regex } of pairs) {
    const match = regex.exec(comment)
    const val = match?.[1]?.trim()
    result[key] = (!val || val === 'null') ? '' : val
  }
  return result
}

const config = parseHeader(currentScript)
const TX_COOKIE = config.tx_cookie
const WY_COOKIE = config.wy_cookie
const HAS_TX_COOKIE = !!TX_COOKIE
const HAS_WY_COOKIE = !!WY_COOKIE

// ==================== 音质列表（每平台独立） ====================
const MUSIC_QUALITY = {
  tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
  wy: HAS_WY_COOKIE
    ? ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master']
    : ['128k', '320k', 'flac'],
  kw: ['128k', '192k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '320k', 'flac', 'hires', 'atmos', 'master'],
  mg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
  qs: ['128k', '320k', 'flac', 'spatial', 'hires'],
}

const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

// ==================== 工具函数 ====================
const isBufferLike = (obj) => obj && typeof obj === 'object' && (
  (typeof Buffer !== 'undefined' && typeof Buffer.isBuffer === 'function' && Buffer.isBuffer(obj)) ||
  (typeof obj.constructor === 'function' && obj.constructor.name === 'Buffer')
)

const parseBody = (body) => {
  if (body == null) return body
  const tryJson = (str) => {
    if (typeof str !== 'string') return str
    const trimmed = str.trim()
    if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
      try { return JSON.parse(trimmed) } catch (e) {}
    }
    return str
  }
  if (typeof body === 'string') return tryJson(body)
  if (isBufferLike(body)) {
    try {
      const text = globalThis.lx?.utils?.buffer?.bufToString
        ? globalThis.lx.utils.buffer.bufToString(body, 'utf-8')
        : (typeof Buffer !== 'undefined' ? Buffer.from(body).toString('utf-8') : String(body))
      return tryJson(text)
    } catch (e) {
      return body
    }
  }
  return body
}

const normalizeOptions = (options) => {
  const opts = { ...options }
  if (opts.body != null && typeof opts.body === 'object' && !isBufferLike(opts.body)) {
    opts.body = JSON.stringify(opts.body)
    opts.headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  }
  return opts
}

const httpFetch = (url, options = { method: 'GET' }) => new Promise((resolve, reject) => {
  const timeout = options.timeout || 15000
  let settled = false
  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    reject(new Error('请求超时 ' + timeout + 'ms'))
  }, timeout)
  request(url, { ...normalizeOptions(options), timeout }, (err, resp) => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    if (err) return reject(err)
    resolve({ body: parseBody(resp.body), statusCode: resp.statusCode, headers: resp.headers || {} })
  })
})

const md5 = (str) => utils.crypto.md5(str)

const randomGuid = () => {
  const hex = '0123456789abcdef'
  let guid = ''
  for (let i = 0; i < 32; i++) guid += hex[Math.floor(Math.random() * 16)]
  return guid
}

const aesEncrypt = (data, key, iv, mode) => {
  if (!version) mode = mode.split('-').pop()
  return utils.crypto.aesEncrypt(data, mode, key, iv)
}

const buf2hex = (buffer) => {
  return version
    ? utils.buffer.bufToString(buffer, 'hex')
    : [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('')
}

const wyEapi = (url, object) => {
  const eapiKey = 'e82ckenh8dichen8'
  const text = typeof object === 'object' ? JSON.stringify(object) : object
  const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt')
  const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest
  return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() }
}

const objToForm = (obj) => Object.keys(obj).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])).join('&')

const extractUrl = (obj, paths) => {
  const candidates = []
  for (const path of paths) {
    let val = obj
    for (const key of path) {
      if (val == null) { val = undefined; break }
      val = val[key]
    }
    if (Array.isArray(val)) candidates.push(...val)
    else if (val != null) candidates.push(val)
  }
  for (const val of candidates) {
    if (typeof val !== 'string') continue
    if (val.startsWith('http://') || val.startsWith('https://')) return val
    if (val.startsWith('//')) return 'https:' + val
  }
  return ''
}

const cleanUrl = (url) => {
  if (!url) return ''
  const s = String(url).replace(/\\?u0026/gi, '&').replace(/\\&/g, '&').replace(/\$/g, '&')
  const idx = s.indexOf('?')
  return idx > 0 ? s.substring(0, idx) : s
}

const qualityToLevel = (quality) => {
  const map = {
    '128k': 'standard', '192k': 'standard', '320k': 'exhigh',
    'flac': 'lossless', 'flac24bit': 'lossless', 'hires': 'lossless',
    'atmos': 'lossless', 'atmos_plus': 'lossless', 'master': 'lossless',
  }
  return map[quality] || 'standard'
}

// ==================== SHA256 工具 ====================
const sha256 = (function () {
  const HEX_CHARS = '0123456789abcdef'.split('');
  function Sha256() {
    this.blocks = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    this.h0 = 0x6a09e667; this.h1 = 0xbb67ae85; this.h2 = 0x3c6ef372; this.h3 = 0xa54ff53a;
    this.h4 = 0x510e527f; this.h5 = 0x9b05688c; this.h6 = 0x1f83d9ab; this.h7 = 0x5be0cd19;
    this.block = this.start = this.bytes = this.hBytes = 0;
    this.finalized = this.hashed = false; this.first = true;
  }
  Sha256.prototype.update = function (message) {
    if (this.finalized) return;
    const notString = typeof message !== 'string';
    const blocks = this.blocks;
    for (let i = 0; i < message.length; i++) {
      if (this.hashed) {
        this.hashed = false; blocks[0] = this.block;
        blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
      }
      const code = notString ? message[i] : message.charCodeAt(i);
      blocks[this.start >> 2] |= code << (24 - (this.start % 4) * 8);
      this.start++;
      if (this.start === 64) {
        this.block = blocks[16]; this.start = 0; this.hash(); this.hashed = true;
      }
    }
    this.bytes += message.length;
    if (this.bytes > 4294967295) { this.hBytes += this.bytes / 4294967296 << 0; this.bytes = this.bytes % 4294967296; }
    return this;
  };
  Sha256.prototype.finalize = function () {
    if (this.finalized) return;
    this.finalized = true;
    const blocks = this.blocks;
    let i = this.start;
    blocks[16] = this.block;
    blocks[i >> 2] |= 0x80 << (24 - (i % 4) * 8);
    this.block = blocks[16];
    if (i >= 56) {
      if (!this.hashed) this.hash();
      blocks[0] = this.block;
      blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
    }
    blocks[14] = this.hBytes << 3 | this.bytes >>> 29;
    blocks[15] = this.bytes << 3;
    this.hash();
  };
  Sha256.prototype.hash = function () {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let a = this.h0, b = this.h1, c = this.h2, d = this.h3, e = this.h4, f = this.h5, g = this.h6, h = this.h7;
    const blocks = this.blocks;
    for (let j = 0; j < 64; j++) {
      if (j >= 16) {
        const w0 = blocks[j - 15], w1 = blocks[j - 2];
        const s0 = ((w0 >>> 7) | (w0 << 25)) ^ ((w0 >>> 18) | (w0 << 14)) ^ (w0 >>> 3);
        const s1 = ((w1 >>> 17) | (w1 << 15)) ^ ((w1 >>> 19) | (w1 << 13)) ^ (w1 >>> 10);
        blocks[j] = blocks[j - 16] + s0 + blocks[j - 7] + s1;
      }
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = h + S1 + ch + K[j] + (blocks[j] >>> 0);
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = S0 + maj;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    this.h0 = (this.h0 + a) >>> 0; this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0; this.h3 = (this.h3 + d) >>> 0;
    this.h4 = (this.h4 + e) >>> 0; this.h5 = (this.h5 + f) >>> 0;
    this.h6 = (this.h6 + g) >>> 0; this.h7 = (this.h7 + h) >>> 0;
  };
  Sha256.prototype.hex = function () {
    this.finalize();
    const { h0, h1, h2, h3, h4, h5, h6, h7 } = this;
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(x =>
      HEX_CHARS[(x >> 28) & 0x0F] + HEX_CHARS[(x >> 24) & 0x0F] + HEX_CHARS[(x >> 20) & 0x0F] + HEX_CHARS[(x >> 16) & 0x0F] +
      HEX_CHARS[(x >> 12) & 0x0F] + HEX_CHARS[(x >> 8) & 0x0F] + HEX_CHARS[(x >> 4) & 0x0F] + HEX_CHARS[x & 0x0F]
    ).join('');
  };
  return function (message) { return new Sha256().update(message).hex(); };
})();

const HELLO_WORLD_SECRET_KEY = 'JaJ?a7Nwk_Fgj?2o:znAkst';
const HELLO_WORLD_SCRIPT_MD5 = '1888f9865338afe6d5534b35171c61a4';
const HYW_API_BASE = 'https://103.79.184.97'
const HYW_CARD_KEY = '6C1F-53W0-GRKI-EVFG'

// ==================== HYWmusic 通用参数收集 & 请求（对齐 HYWmusic v1.2.0） ====================

const collectMusicInfoParams = (musicInfo, platform) => {
  if (!musicInfo) return {}
  const params = {}
  const songId = musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash
    || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid || ''
  if (songId) params.songId = songId
  if (musicInfo.songmid) params.songmid = musicInfo.songmid
  if (musicInfo.hash) params.hash = musicInfo.hash

  const fields = ['albumAudioId', 'strMediaMid', 'mediaMid', 'copyrightId', 'rid', 'musicId',
    'albumId', 'albumName', 'albumMid', 'songname', 'songName', 'name', 'singer', 'singers', 'artist']
  for (const f of fields) {
    if (musicInfo[f] !== undefined && musicInfo[f] !== null && musicInfo[f] !== '') params[f] = musicInfo[f]
    if (musicInfo.meta && musicInfo.meta[f] !== undefined && musicInfo.meta[f] !== null && musicInfo.meta[f] !== '') params[f] = musicInfo.meta[f]
  }
  params.platform = platform
  params.source = platform
  return params
}

const HYW_QUALITY_MAP = {
  tx: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'flac24bit', atmos: 'flac24bit', atmos_plus: 'flac24bit', master: 'flac24bit' },
  kg: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'flac24bit', atmos: 'flac24bit', atmos_plus: 'flac24bit', master: 'flac24bit' },
  wy: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'flac24bit', atmos: 'flac24bit', master: 'flac24bit' },
  kw: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' },
  mg: { '128k': '128k', '320k': '320k' },
}

const getHYWMusicUrl = async (source, songmid, quality, musicInfo) => {
  const params = collectMusicInfoParams(musicInfo, source)
  if (!params.songId && songmid) params.songId = songmid
  if (quality) {
    const map = HYW_QUALITY_MAP[source]
    params.quality = (map && map[quality]) ? map[quality] : quality
  }
  if (HYW_CARD_KEY) params.key = HYW_CARD_KEY

  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
    .join('&')
  const url = HYW_API_BASE + '/api/music/url' + (query ? '?' + query : '')

  const res = await httpFetch(url, {
    method: 'GET', timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
  })
  const d = res.body
  if (!d || typeof d !== 'object') throw new Error('HYWmusic: 空响应')
  if (d.code === 200) {
    if (d.url) return d.url
    if (d.data && d.data.url) return d.data.url
    if (typeof d.data === 'string' && d.data.startsWith('http')) return d.data
  }
  if (d.code === 401 || d.code === 403) throw new Error('HYWmusic: 鉴权失败')
  if (d.code === 429) throw new Error('HYWmusic: 请求过速')
  throw new Error('HYWmusic: ' + (d.message || d.msg || ('code=' + d.code)))
}

const extractUinFromCookie = (cookie) => {
  if (!cookie) return '0'
  const match = /(?:^|;\s*)uin=o?(\d+)/.exec(cookie)
  return match ? match[1] : '0'
}

// ==================== 音质映射表 ====================
const TX_FILE_CONFIG = {
  '128k': { s: 'M500', e: '.mp3' }, '320k': { s: 'M800', e: '.mp3' },
  flac: { s: 'F000', e: '.flac' }, flac24bit: { s: 'Q000', e: '.flac' },
  hires: { s: 'Q000', e: '.flac' }, atmos: { s: 'Q001', e: '.flac' },
  atmos_plus: { s: 'Q003', e: '.flac' }, master: { s: 'AI00', e: '.flac' },
}
const WY_LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: 'sky', master: 'jymaster' }
const KW_LEVEL_MAP = { '128k': '128k', '192k': '128k', '320k': '320k', flac: 'lossless', flac24bit: 'lossless' }
const KG_LEVEL_MAP = { '128k': 'standard', '192k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: 'atmos', atmos_plus: 'atmos', master: 'clear' }
const KW_STREAM_LEVEL_MAP = { '128k': '128k', '192k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'hires', atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' }

// 落月 QQ 音质 → 落月 quality 参数
const LUOYUE_TX_QUALITY = {
  '128k': 6,
  '320k': 8,
  flac: 10,
  flac24bit: 10,
  hires: 11,
  atmos: 13,
  atmos_plus: 16,
  master: 14,
}

// ==================== 运行参数（缓存 / 限流） ====================

const CACHE_TTL = 1200000
const CACHE_MAX_ENTRIES = 500
const RATE_LIMIT_MAX = 3
const RATE_LIMIT_WINDOW = 1000
const RATE_LIMIT_MAX_WAIT = 1500
const LOG_DEBUG = false

const DEBUGLog = (...args) => {
  if (LOG_DEBUG) console.log('[星澜-DEBUG]', ...args)
}

// ==================== baimusic QQ 加密工具（备用后端） ====================

const _u8 = (arr) => {
  const bytes = new Uint8Array(arr.length)
  for (let i = 0; i < arr.length; i++) bytes[i] = arr[i]
  return bytes
}

const _utf8Encode = (str) => {
  const bytes = []
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00)
        i++
      }
    }
    if (code < 0x80) bytes.push(code)
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63))
    else if (code < 0x10000) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
    else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
  }
  return _u8(bytes)
}

const _base64Encode = (bytes) => {
  const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0
    out += b64[b0 >> 2]
    out += b64[((b0 & 3) << 4) | (b1 >> 4)]
    out += i + 1 < bytes.length ? b64[((b1 & 15) << 2) | (b2 >> 6)] : '='
    out += i + 2 < bytes.length ? b64[b2 & 63] : '='
  }
  return out
}

const _base64Decode = (str) => {
  const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const map = {}
  for (let i = 0; i < b64.length; i++) map[b64[i]] = i
  str = str.replace(/=+$/, '')
  const out = []
  let buffer = 0, bits = 0
  for (let i = 0; i < str.length; i++) {
    buffer = (buffer << 6) | map[str[i]]
    bits += 6
    if (bits >= 8) { bits -= 8; out.push((buffer >> bits) & 0xff) }
  }
  return _u8(out)
}

const _hexDecode = (hex) => {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16)
  return out
}

const _sha256 = (bytes) => {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]
  const l = bytes.length
  const bitLen = l * 8
  const padded = new Uint8Array(((l + 8) >> 6 << 6) + 64)
  padded.set(bytes)
  padded[l] = 0x80
  const dv = new DataView(padded.buffer)
  dv.setUint32(padded.length - 4, bitLen >>> 0, false)
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false)
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19
  const w = new Array(64)
  const rotr = (x, n) => (x >>> n) | (x << (32 - n))
  for (let i = 0; i < padded.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false)
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) | 0
      h = g; g = f; f = e; e = (d + temp1) | 0
      d = c; c = b; b = a; a = (temp1 + temp2) | 0
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0
  }
  const toHex = (x) => ('00000000' + (x >>> 0).toString(16)).slice(-8)
  return toHex(h0) + toHex(h1) + toHex(h2) + toHex(h3) + toHex(h4) + toHex(h5) + toHex(h6) + toHex(h7)
}

const _hmacSha256Hex = (key, msg) => {
  const k = key.length > 64 ? _hexDecode(_sha256(key)) : key
  const ipad = new Uint8Array(64)
  const opad = new Uint8Array(64)
  for (let i = 0; i < 64; i++) ipad[i] = 0x36
  for (let i = 0; i < 64; i++) opad[i] = 0x5c
  for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i] }
  const inner = new Uint8Array(ipad.length + msg.length)
  inner.set(ipad); inner.set(msg, ipad.length)
  const outer = new Uint8Array(opad.length + 32)
  outer.set(opad); outer.set(_hexDecode(_sha256(inner)), opad.length)
  return _sha256(outer)
}

const _SBOX = [
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]

const _buildMagicSbox = () => {
  const s = _SBOX.slice()
  const swaps = [[0, 99], [82, 120], [160, 224], [27, 212]]
  for (const [a, b] of swaps) { const t = s[a]; s[a] = s[b]; s[b] = t }
  return s
}

const _REQ_KEY = _u8([0x4b, 0x72, 0x9a, 0xf3, 0x1d, 0x88, 0xc5, 0x07, 0xbe, 0x34, 0x61, 0xaa, 0x09, 0x55, 0xe2, 0x7c])
const _REQ_IV = _u8([0x3f, 0x91, 0x6d, 0x04, 0xba, 0x27, 0xcc, 0x58, 0x14, 0xf9, 0x8b, 0xe0, 0x72, 0x4a, 0xd6, 0x01])
const _RESP_KEY = _u8([0x9c, 0x4e, 0x71, 0xb2, 0xda, 0x38, 0x06, 0xf5, 0x83, 0xcc, 0x1a, 0x47, 0x29, 0xe8, 0x5d, 0xbf])
const _HMAC_KEY = _u8([0x5a, 0x1f, 0x8e, 0x3c, 0xb7, 0x92, 0x64, 0x0d, 0xfa, 0x48, 0x15, 0x7b, 0xe3, 0xc9, 0x2a, 0x86])

const _magicAesEncrypt = (plaintext) => {
  const bytes = _utf8Encode(plaintext)
  const padLen = 16 - (bytes.length % 16)
  const padByte = padLen ^ 90
  const padded = new Uint8Array(bytes.length + padLen)
  padded.set(bytes)
  for (let i = bytes.length; i < padded.length; i++) padded[i] = padByte
  const sbox = _buildMagicSbox()
  const key = _REQ_KEY
  const iv = _REQ_IV.slice()
  const out = new Uint8Array(padded.length)
  for (let i = 0; i < padded.length; i += 16) {
    const block = new Array(16)
    for (let j = 0; j < 16; j++) block[j] = (padded[i + j] & 0xff) ^ iv[j]
    for (let j = 0; j < 16; j++) block[j] = sbox[block[j]]
    for (let j = 0; j < 16; j++) block[j] = block[j] ^ key[j]
    const shifted = new Array(16)
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) shifted[r * 4 + c] = block[r * 4 + ((c + r) % 4)]
    for (let j = 0; j < 16; j++) { out[i + j] = shifted[j]; iv[j] = shifted[j] }
  }
  return _base64Encode(out)
}

const _rc4Decrypt = (b64) => {
  const data = _base64Decode(b64)
  const key = _RESP_KEY
  const s = new Array(256)
  for (let i = 0; i < 256; i++) s[i] = i
  let j = 0
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 0xff
    const t = s[i]; s[i] = s[j]; s[j] = t
  }
  const out = new Uint8Array(data.length)
  let i = 0; j = 0
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff
    j = (j + s[i]) & 0xff
    const t = s[i]; s[i] = s[j]; s[j] = t
    out[k] = data[k] ^ s[(s[i] + s[j]) & 0xff]
  }
  let result = ''
  for (let ci = 0; ci < out.length;) {
    const b = out[ci]
    if (b < 0x80) { result += String.fromCharCode(b); ci++ }
    else if (b >= 0xc0 && b < 0xe0) { result += String.fromCharCode(((b & 31) << 6) | (out[ci + 1] & 63)); ci += 2 }
    else if (b >= 0xe0 && b < 0xf0) { result += String.fromCharCode(((b & 15) << 12) | ((out[ci + 1] & 63) << 6) | (out[ci + 2] & 63)); ci += 3 }
    else { const cp = ((b & 7) << 18) | ((out[ci + 1] & 63) << 12) | ((out[ci + 2] & 63) << 6) | (out[ci + 3] & 63); result += String.fromCharCode(0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 1023)); ci += 4 }
  }
  return result
}

// ==================== 云记（海堂）通用接口 ====================

const HTS_API_HOSTS = [
  'https://musicserver.haitangw.cc/v1/',
  'https://qt.haitangw.net/v1/',
]

const HTS_UA = 'Mozilla/5.0 (Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'

const genRequestId = () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let suffix = ''
  for (let i = 0; i < 10; i++) suffix += chars[Math.floor(Math.random() * chars.length)]
  return 'qm-muwat0on-' + suffix
}

const HTS_TX_LEVEL = {
  '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires',
  hires: 'hires', atmos: 'hires', atmos_plus: 'sur', master: 'jymaster',
}

const htsResolveUrl = async (source, rid, level) => {
  const errors = []
  for (const host of HTS_API_HOSTS) {
    try {
      const res = await httpFetch(host + 'music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': HTS_UA,
          'x-request-id': genRequestId(),
        },
        body: { source: source, rid: String(rid), level: level },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      errors.push(host + ' -> ' + ((d && (d.message || d.msg)) || ('HTTP ' + res.statusCode)))
    } catch (e) {
      errors.push(host + ' -> ' + e.message)
    }
  }
  throw new Error(errors.join(' | ') || '无可用播放链接')
}

// ==================== 咪咕音质路径重写（取自云记） ====================
const MG_PATH_DEFAULT = '标清高清/MP3_128_16_Stero'

const MG_QUALITY_PATH = {
  '128k': { dir: MG_PATH_DEFAULT, ext: '.mp3' },
  '320k': { dir: '标清高清/MP3_320_16_Stero', ext: '.mp3' },
  flac: { dir: '歌曲下载/flac', ext: '.flac' },
  flac24bit: { dir: '歌曲下载/flac_24bit', ext: '.flac' },
  hires: { dir: '歌曲下载/flac_24bit', ext: '.flac' },
  atmos: { dir: '歌曲下载/wav_3d', ext: '.wav' },
  master: { dir: '歌曲下载/wav_32bit', ext: '.wav' },
}

const rewriteMiguUrl = (rawUrl, quality) => {
  if (typeof rawUrl !== 'string' || !rawUrl) return rawUrl
  const target = MG_QUALITY_PATH[quality]
  if (!target) return rawUrl
  try {
    let u = decodeURIComponent(rawUrl).split('?')[0]
    const before = u
    u = u.replace(MG_PATH_DEFAULT, target.dir)
    u = u.replace(/\.mp3$/, target.ext)
    if (u === before && quality !== '128k') {
      console.log('[mg] 云记咪咕: 链接未命中音质路径，返回原始链接（可能仍为 128k）')
    }
    return encodeURI(u)
  } catch (e) {
    DEBUGLog('[mg] URL 重写失败，返回原始链接', e.message)
    return rawUrl
  }
}

const MG_QUALITY_CHAIN = {
  master: ['master', 'flac', '320k', '128k'],
  atmos: ['atmos', 'flac', '320k', '128k'],
  hires: ['hires', 'flac', '320k', '128k'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
  flac: ['flac', '320k', '128k'],
  '320k': ['320k', '128k'],
  '128k': ['128k'],
}

const probePlayable = async (url) => {
  try {
    const res = await httpFetch(url, {
      method: 'HEAD', timeout: 5000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36' },
    })
    return res.statusCode >= 200 && res.statusCode < 400
  } catch (e) { return true }
}

const resolveMiguUrl = async (rawUrl, quality) => {
  if (typeof rawUrl !== 'string' || !rawUrl) return rawUrl
  const chain = MG_QUALITY_CHAIN[quality] || [quality]
  let lastUrl = rawUrl
  for (let i = 0; i < chain.length; i++) {
    const url = rewriteMiguUrl(rawUrl, chain[i])
    if (!url) continue
    if (url === lastUrl && i > 0) continue
    lastUrl = url
    if (url === rawUrl) return url
    if (i === chain.length - 1) return url
    if (await probePlayable(url)) return url
    DEBUGLog('[mg] 档位不可用，降级重试:', chain[i], '->', chain[i + 1])
  }
  return lastUrl
}

// ==================== Fish API ====================
const FISH_DOMAIN = 'music.gdstudio.xyz'
const FISH_VERSION = '20260510'
const fishSign = async (secret) => {
  const timeRes = await httpFetch(_u('cookn5**') + FISH_DOMAIN + '/time', { method: 'GET', timeout: 10000 })
  const timeStr = String(Number(timeRes.body) || Date.now()).slice(0, 9)
  const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret
  return md5(signInput).slice(-8).toUpperCase()
}
const fishPost = async (params, secret) => {
  const sign = await fishSign(secret)
  params.s = sign
  const body = objToForm(params)
  const res = await httpFetch(_u('cookn5**') + FISH_DOMAIN + '/api.php', {
    method: 'POST', timeout: 15000,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: _u('cookn5**') + FISH_DOMAIN,
      Referer: _u('cookn5**') + FISH_DOMAIN + '/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body,
  })
  return res.body
}

// -------- ygking QQ --------
const getYgkingTx = async (songId, quality, musicInfo) => {
  const mid = musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songId
  if (!mid) throw new Error('ygking: 缺少 mid')
  const qMap = { '128k':'128','192k':'320','320k':'320','flac':'flac','flac24bit':'hires','hires':'hires','master':'master','atmos':'master','atmos_plus':'master' }
  const q = qMap[quality] || '320'
  const url = _u('cookn5**\\kd)tbfdib)^i*\\kd*njib*pmg:hd_8') + encodeURIComponent(mid) + _u('!lp\\gdot8') + q
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 0 && d?.data?.[mid]) return d.data[mid]
  throw new Error('ygking 失败')
}

// -------- 残像 WY --------
const getCanxiang = async (songId, quality, musicInfo) => {
  const id = musicInfo?.songId || musicInfo?.id || songId
  const name = musicInfo?.songName || musicInfo?.name || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128k','192k':'320k','320k':'320k','flac':'flac','flac24bit':'hires','hires':'hires','master':'jymaster','atmos':'jymaster','atmos_plus':'jymaster' }
  const type = qMap[quality] || '320k'
  const token = 'canxiang_token_2026'
  const params = { token, type }
  if (id) params.id = String(id)
  else if (name) { params.msg = name + (singer ? ' ' + singer : ''); params.n = 1 }
  else throw new Error('残像: 缺少 id 或歌名')
  const query = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&')
  const url = _u('cookn5**\\kd)^\\isd\\ib)^i*\\kd*rtthpnd^:') + query
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.url) return d.data.url
  throw new Error('残像 失败')
}

// -------- 星海聚合（通用） --------
const getXinghai = async (platform, songId, quality, musicInfo) => {
  const sourceMap = { kw: 'kw', kg: 'kg', mg: 'migu' }
  const source = sourceMap[platform]
  if (!source) throw new Error('星海聚合: 不支持平台 ' + platform)
  const id = platform === 'kg' ? (musicInfo?.hash || songId) : (musicInfo?.songmid || musicInfo?.rid || songId)
  if (!id) throw new Error('星海聚合: 缺少 id')
  const name = musicInfo?.name || musicInfo?.songName || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'flac','flac24bit':'hires','hires':'hires','master':'flac','atmos':'flac','atmos_plus':'flac' }
  const qualityParam = qMap[quality] || '320kmp3'
  const url = _u('cookn5**\\kd)sdibc\\d)^jh*gs*\\kd*:njpm^`8') + source + _u('!i\\h`8') + encodeURIComponent(name + ' ' + singer) + _u('!njibhd_8') + encodeURIComponent(id) + _u('!lp\\gdot8') + qualityParam
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  throw new Error('星海聚合 失败')
}
const getXinghaiKw = (s, q, m) => getXinghai('kw', s, q, m)
const getXinghaiKg = (s, q, m) => getXinghai('kg', s, q, m)
const getXinghaiMg = (s, q, m) => getXinghai('mg', s, q, m)

// -------- yunmge 酷我 --------
const getYunmgeKw = async (songId, quality, musicInfo) => {
  const id = musicInfo?.rid || musicInfo?.songmid || songId
  if (!id) throw new Error('yunmge: 缺少 id')
  const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 }
  const wantBr = brMap[quality] || 320
  const url = _u('cookn5**\\kd)tpihb`)^jh*fprj:f`t8tpihb`Zf`t!ojf`i8tpihb`Zojf`i!d_8') + encodeURIComponent(id)
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.all_bitrates) {
    const list = d.data.all_bitrates
    for (const br of [4000, 2000, 320, 192, 128]) {
      if (br < wantBr) continue
      const item = list.find(b => b.bitrate === br || String(b.bitrate) === String(br))
      if (item && item.play_url) return item.play_url
    }
    const fallback = list.find(b => b.play_url)
    if (fallback) return fallback.play_url
  }
  throw new Error('yunmge 失败')
}

// -------- 念心酷狗 --------
const getNianxinKg = async (songId, quality, musicInfo) => {
  const hash = musicInfo?.hash || musicInfo?.songmid || songId
  if (!hash) throw new Error('念心: 缺少 hash')
  const levelMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'2000kflac','flac24bit':'4000kflac','hires':'hires','master':'4000kflac','atmos':'4000kflac','atmos_plus':'4000kflac' }
  const level = levelMap[quality] || '320kmp3'
  const url = _u('cookn5**h^k)id\\isdisu)^jh*fbll*fb)kck:d_8') + encodeURIComponent(hash) + _u('!g`q`g8') + level + _u('!otk`8hk.')
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  if (typeof d === 'string' && d.startsWith('http')) return d
  throw new Error('念心 失败')
}

// ==================== FFAPI 通用 ====================
const extractFFURL = (d) => {
  if (!d || typeof d !== 'object') return ''
  if (typeof d.url === 'string' && d.url.startsWith('http')) return d.url
  if (d.data) {
    if (typeof d.data === 'string' && d.data.startsWith('http')) return d.data
    if (typeof d.data.url === 'string' && d.data.url.startsWith('http')) return d.data.url
    if (typeof d.data.play_url === 'string' && d.data.play_url.startsWith('http')) return d.data.play_url
    if (d.data.vipmusic && typeof d.data.vipmusic.url === 'string' && d.data.vipmusic.url.startsWith('http')) return d.data.vipmusic.url
    if (Array.isArray(d.data) && d.data[0]) {
      if (typeof d.data[0].url === 'string' && d.data[0].url.startsWith('http')) return d.data[0].url
      if (typeof d.data[0] === 'string' && d.data[0].startsWith('http')) return d.data[0]
    }
  }
  return ''
}
const getFFAPI = async (songmid, quality, musicInfo) => {
  const src = (musicInfo && musicInfo.source) || ''
  const id = songmid || ''
  if (!id) return ''
  let page = ''
  if (src === 'tx') page = 'https://y.qq.com/n/ryqq/songDetail/' + id
  else if (src === 'wy') page = 'https://music.163.com/song?id=' + id
  else if (src === 'kw') page = 'https://www.kuwo.cn/play_detail/' + id
  else if (src === 'kg') page = 'https://www.kugou.com/song/#hash=' + id
  else if (src === 'mg') page = 'https://music.migu.cn/v3/music/song/' + id
  else return ''
  const res = await httpFetch('https://ffapi.cn/int/v2/songurl?url=' + encodeURIComponent(page), { method: 'GET', timeout: 10000 })
  const d = res && res.body
  if (typeof d === 'string') {
    try { return extractFFURL(JSON.parse(d)) } catch (e) { return '' }
  }
  return extractFFURL(d)
}

// ==================== QQ 音乐后端池（v4.0.2 落月主线路） ====================
const TX_BACKENDS = [
  // === 主接口: 落月 QQ（api.vkeys.cn，v4.0.2 重写） ===
  {
    name: '落月QQ',
    fetch: async (songmid, quality, musicInfo) => {
      const mid = String(musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songmid || '')
      if (!mid) throw new Error('落月QQ: 缺少歌曲 mid')
      const q = LUOYUE_TX_QUALITY[quality]
      if (!q) throw new Error('落月QQ: 不支持音质 ' + quality)
      // 线路1: v2 geturl
      try {
        const res = await httpFetch(`https://api.vkeys.cn/v2/music/tencent/geturl?mid=${encodeURIComponent(mid)}&quality=${q}`, {
          method: 'GET', timeout: 10000,
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        })
        const d = res.body
        const url = d?.data?.url || (typeof d?.data === 'string' && d.data.startsWith('http') ? d.data : '')
        if (url && isHttpUrl(url)) return url
      } catch (e) {
        DEBUGLog('[落月QQ] v2 geturl 失败:', e.message)
      }
      // 线路2: v3 song/link
      try {
        const res = await httpFetch(`https://api.vkeys.cn/music/tencent/song/link?mid=${encodeURIComponent(mid)}&quality=${q}`, {
          method: 'GET', timeout: 10000,
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        })
        const d = res.body
        const url = d?.data?.url || (typeof d?.data === 'string' && d.data.startsWith('http') ? d.data : '')
        if (url && isHttpUrl(url)) return url
      } catch (e) {
        DEBUGLog('[落月QQ] v3 song/link 失败:', e.message)
      }
      throw new Error('落月QQ: 两线路均未返回有效 URL')
    },
  },

  // === 备用接口: 云记（海堂） ===
  {
    name: '云记QQ(海堂)',
    fetch: async (songmid, quality, musicInfo) => {
      const mid = String(musicInfo?.songmid || musicInfo?.id || songmid || '')
      if (!mid) throw new Error('云记QQ: 缺少歌曲ID')
      const level = HTS_TX_LEVEL[quality]
      if (!level) throw new Error('云记QQ: 不支持音质 ' + quality)
      return await htsResolveUrl('tx', mid, level)
    },
  },

  // === 备用接口: HYWmusic QQ ===
  {
    name: 'HYWmusic QQ',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('tx', songmid, quality, musicInfo)
    },
  },

  // === 备用接口: baimusic QQ ===
  {
    name: 'baimusic QQ',
    fetch: async (songmid, quality, musicInfo) => {
      const mid = String(musicInfo?.songmid ?? '')
      if (!mid) throw new Error('baimusic QQ: 缺少歌曲ID')
      const q = quality === 'hires' ? 'flac24bit' : quality
      const plain = JSON.stringify({ mid: mid, quality: q })
      const enc = _magicAesEncrypt(plain)
      const sig = _hmacSha256Hex(_HMAC_KEY, _utf8Encode(enc))
      const res = await httpFetch('http://106.55.0.102/baimusic/qqhoturl.php', {
        method: 'POST', timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 15; V2453A Build/AP3A.240905.015.A2_V000L1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.7390.5 Mobile Safari/537.36',
          Accept: '*/*',
          'Accept-Language': 'zh-CN,zh;q=0.9',
          'Content-Type': 'application/octet-stream',
          'X-Sig': sig,
        },
        body: enc,
      })
      const d = res.body
      if (!d || typeof d !== 'object' || !d.d) {
        throw new Error('baimusic QQ: 响应缺少d字段' + (d?.error ? ': ' + d.error : ''))
      }
      const dec = JSON.parse(_rc4Decrypt(d.d))
      if (!dec.url) throw new Error('baimusic QQ: ' + (dec.error || '获取URL失败'))
      return dec.url
    },
  },

  {
    name: 'QQ官方',
    fetch: async (songmid, quality) => {
      const fileInfo = TX_FILE_CONFIG[quality]
      if (!fileInfo) throw new Error('不支持的音质')
      const guid = randomGuid()
      const file = fileInfo.s + songmid + fileInfo.e
      const uin = HAS_TX_COOKIE ? extractUinFromCookie(TX_COOKIE) : '0'
      const reqData = {
        req_0: {
          module: 'vkey.GetVkeyServer', method: 'CgiGetVkey',
          param: { filename: [file], guid, songmid: [songmid], songtype: [0], uin, loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20' },
        },
        loginUin: uin,
        comm: { uin, format: 'json', ct: 24, cv: 0 },
      }
      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: _u('cookn5**t)ll)^jh*') }
      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE
      const res = await httpFetch(_u('cookn5**p)t)ll)^jh*^bd(]di*hpnd^p)a^b'), { method: 'POST', headers, body: JSON.stringify(reqData) })
      const d = res.body
      const info = d?.req_0?.data?.midurlinfo?.[0]
      if (info?.purl) {
        if (info.freeTrialInfo || /RS0/i.test(info.purl)) {
          throw new Error('QQ官方: 仅返回试听片段（VIP歌曲需在头部配置 @tx_cookie）')
        }
        const sip = d.req_0.data.sip || [_u('cookn5**dnpm`)nom`\\h)llhpnd^)ll)^jh*')]
        return sip[Math.floor(Math.random() * sip.length)] + info.purl
      }
      throw new Error('QQ官方: 无数据')
    },
  },
  {
    name: '星海主后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8ll!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: 'HelloWorld QQ',
    fetch: async (songmid, quality, musicInfo) => {
      const keyword = encodeURIComponent(musicInfo?.name || musicInfo?.songName || '')
      if (!keyword) throw new Error('HelloWorld QQ: 缺少歌曲名')
      const qMap = { '128k': '0', '320k': '1', flac: '4', master: '5' }
      const type = qMap[quality] || '1'
      const url = _u('cookn5**\\)\\\\)^\\]*ll)hpnd^:hnb8') + keyword + _u('!i8,!otk`8') + type
      const res = await httpFetch(url, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } })
      const d = res.body
      if (d?.data?.music?.startsWith?.('http')) return d.data.music
      if (d?.playUrl?.startsWith?.('http')) return d.playUrl
      if (d?.url?.startsWith?.('http')) return d.url
      if (d?.data?.url?.startsWith?.('http')) return d.data.url
      throw new Error('HelloWorld QQ: 无有效链接')
    },
  },
  {
    name: 'vkeys',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys 不支持的音质')
      const res = await httpFetch(_u('cookn5**\\kd)qf`tn)^i*q-*hpnd^*o`i^`io*b`opmg:hd_8') + songmid + '&quality=' + q, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
      const d = res.body
      if (d?.data?.url) return d.data.url
      if (d?.url) return d.url
      throw new Error('vkeys: 无数据')
    },
  },
  {
    name: '317ak',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7', hires: '9', atmos: '10', atmos_plus: '10', master: '10' }
      const br = brMap[quality] || '5'
      const res = await httpFetch(_u('cookn5**\\kd).,2\\f)^i*\\kd*tditp`*lltditp`:^f`t8UF21LE>DC0KKD>EJJSPC!d8') + songmid + '&br=' + br + '&type=json&lrc=1', { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
      const url = extractUrl(res.body, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('317ak: 无数据')
    },
  },
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*os)kck:d_8') + songmid + '&level=' + quality + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      if (d?.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI 不支持的音质')
      const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: 无数据')
    },
  },
  { name: 'ygking QQ', fetch: getYgkingTx },
  { name: 'FFAPI', fetch: getFFAPI },
]

// ==================== 网易云后端池 ====================
const WY_BACKENDS = [
  {
    name: '网易云官方',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const targetUrl = _u('cookn5**dio`ma\\^`.)hpnd^),1.)^jh*`\\kd*njib*`ic\\i^`*kg\\t`m*pmg*q,')
      const eapiUrl = '/api/song/enhance/player/url/v1'
      const payload = { ids: '[' + String(songmid) + ']', level, encodeType: 'flac' }
      if (level === 'sky') payload.immerseType = 'c51'
      const encrypted = wyEapi(eapiUrl, payload)
      let cookieValue = 'os=pc; appver=2.10.2.200154; osver=; deviceId=pyncm!'
      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue
      const res = await httpFetch(targetUrl, {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
          Referer: _u('cookn5**hpnd^),1.)^jh*'),
          Cookie: cookieValue,
        },
        body: 'params=' + encrypted.params,
      })
      const d = res.body
      if (d?.data?.[0]?.url && !d.data[0].freeTrialInfo) return d.data[0].url
      if (d?.data?.[0]?.freeTrialInfo) throw new Error('VIP歌曲仅试听（配置Cookie后可用完整版）')
      if (d?.code && d.code !== 200) throw new Error('网易云官方: code ' + d.code + ' ' + (d.message || ''))
      throw new Error('网易云官方: 无数据')
    },
  },
  {
    name: 'ikun网易云',
    fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash ?? songmid
      const res = await httpFetch(_u('cookn5**^)rrrr`])ojk*hpnd^*pmg'), {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-music-request/2.9.0', 'X-Api-Key': '' },
        body: JSON.stringify({ source: 'wy', musicId: songId, quality }),
        follow_max: 5,
      })
      const d = res.body
      if (!d || isNaN(Number(d.code))) throw new Error('ikun网易云: 未知错误')
      if (d.code === 200 && d.url) return d.url
      if (d.code === 403) throw new Error('ikun网易云: 鉴权失败')
      if (d.code === 429) throw new Error('ikun网易云: 请求过速')
      throw new Error('ikun网易云: ' + (d.message || '获取URL失败'))
    },
  },
  {
    name: '笒鬼鬼',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch(_u('cookn5**\\kd)^`ibpdbpd)^i*\\kd*i`o`\\n`*hpnd^Zq,)kck:d_8') + songmid + '&type=json&level=' + level, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
      const d = res.body
      if (d?.data?.url) return d.data.url
      if (d?.url) return d.url
      throw new Error('笒鬼鬼: 无数据')
    },
  },
  {
    name: '星海主后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8i`o`\\n`!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cook5**hpnd^)isdisu)^jh*rt)kck:d_8') + songmid + '&level=' + quality + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      if (d?.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI 不支持的音质')
      const result = await fishPost({ types: 'url', id: songmid, source: 'netease', br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: 无数据')
    },
  },
  {
    name: 'HYWmusic WY',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('wy', songmid, quality, musicInfo)
    },
  },
  { name: '残像 WY', fetch: (songmid, quality) => getCanxiang(songmid, quality, { songId: songmid, songName: '', singer: '' }) },
  { name: 'FFAPI', fetch: getFFAPI },
]

// ==================== 酷我后端池 ====================
const KW_BACKENDS = [
  {
    name: '酷我流媒体',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KW_STREAM_LEVEL_MAP[quality] || 'master'
      const songIdTmp = musicInfo?.songmid || musicInfo?.id || musicInfo?.hash || musicInfo?.songId || musicInfo?.musicId || songmid
      if (!songIdTmp) throw new Error('酷我流媒体: 找不到歌曲ID')
      const songId = String(songIdTmp).trim()
      return _u('cook5**,20)-2),11)-.1534-3*frnom`\\h:d_8') + encodeURIComponent(songId) + '&level=' + level + '&stream=1'
    },
  },
  {
    name: '星海主后端',
    fetch: async (songmid, quality, musicInfo) => {
      const name = musicInfo?.name || '', singer = musicInfo?.singer || '', interval = musicInfo?.interval || '', albumName = musicInfo?.albumName || musicInfo?.album || ''
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8fr!i\\h`8') + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: 'HelloWorld KW 主API',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || musicInfo?.songmid || musicInfo?.rid || musicInfo?.id || songmid
      if (!hash) throw new Error('HelloWorld KW 主API: 找不到歌曲ID')
      const levelMap = { atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' }
      const level = levelMap[quality]
      if (!level) throw new Error('HelloWorld KW 主API: 不支持音质')
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'kw', rid: hash, level: level },
      })
      const d = res.body
      if (d?.data?.url) return d.data.url
      throw new Error('HelloWorld KW 主API: 无数据')
    },
  },
  {
    name: 'HelloWorld KW 备用API',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || musicInfo?.songmid || musicInfo?.rid || musicInfo?.id || songmid
      if (!hash) throw new Error('HelloWorld KW 备用API: 找不到歌曲ID')
      const qMap = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires' }
      const q = qMap[quality]
      if (!q) throw new Error('HelloWorld KW 备用API: 不支持音质')
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'lx-music-desktop/2.10.1',
          'X-Api-Key': '',
        },
        body: { source: 'kw', musicId: hash, quality: q },
        follow_max: 5,
      })
      const d = res.body
      if (!d || isNaN(Number(d.code))) throw new Error('HelloWorld KW 备用API: 未知错误')
      if (d.code === 200 && d.url) return d.url
      if (d.code === 403) throw new Error('HelloWorld KW 备用API: 鉴权失败')
      if (d.code === 429) throw new Error('HelloWorld KW 备用API: 请求过速')
      throw new Error('HelloWorld KW 备用API: ' + (d.message || '获取URL失败'))
    },
  },
  {
    name: '酷我官方',
    fetch: async (songmid, quality, musicInfo) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('酷我官方 不支持的音质')
      let rid = musicInfo?.rid || ''
      if (!rid && musicInfo?.musicrid) rid = String(musicInfo.musicrid).replace(/^MUSIC_/, '')
      if (!rid) rid = songmid
      const res = await httpFetch(_u('cookn5**hj]d)fprj)^i*hj]d)n:a8r`]!md_8') + rid + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Mobile Safari/537.36' } })
      const d = res.body
      if (d?.code === 200 && d?.data?.surl) return d.data.surl
      if (d?.code === 200 && d?.data?.url) return d.data.url
      throw new Error('酷我官方: 无数据')
    },
  },
  {
    name: '酷我手机版',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('酷我手机版 不支持的音质')
      const res = await httpFetch(_u('cookn5**ihj]d)fprj)^i*hj]d)n:a8r`]!pn`m8+!njpm^`8frkg\\t`mc_Z\\mZ/).)+)3Zod\\i]\\jZO,<Zldmpd)\\kf!otk`8^jiq`moZpmgZrdocZndbi!md_8') + songmid + '&br=' + br, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' } })
      const d = res.body
      if (d?.code === 200 && d?.data?.url) return d.data.url
      if (d?.code === 200 && d?.data?.surl) return d.data.surl
      throw new Error('酷我手机版: 无数据')
    },
  },
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*fr)kck:d_8') + songmid + '&level=' + level + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      if (d?.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },
  {
    name: 'HYWmusic KW',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('kw', songmid, quality, musicInfo)
    },
  },
  { name: 'yunmge酷我', fetch: getYunmgeKw },
  { name: '星海酷我', fetch: getXinghaiKw },
  { name: 'FFAPI', fetch: getFFAPI },
]

// ==================== 酷狗后端池 ====================
const KG_BACKENDS = [
  {
    name: '海堂KG',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!hash) throw new Error('海堂KG: 找不到歌曲ID')
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', hires: 'hires', atmos: 'atmos', master: 'clear' }
      const level = levelMap[quality]
      if (!level) throw new Error('海堂KG: 不支持音质')
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'kg', rid: hash, level: level },
      })
      const d = res.body
      if (d?.data?.url) return d.data.url
      throw new Error('海堂KG: 无数据')
    },
  },
  {
    name: 'HYWmusic KG',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('kg', songmid, quality, musicInfo)
    },
  },
  {
    name: '白姬KG',
    fetch: async (songmid, quality, musicInfo) => {
      const id = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!id) throw new Error('白姬KG: 找不到歌曲ID')
      const qMap = { '128k': '128k', '320k': '320k', flac: 'flac' }
      const q = qMap[quality]
      if (!q) throw new Error('白姬KG: 不支持音质')
      const url = 'https://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG'
        .replace('{id}', encodeURIComponent(id))
        .replace('{quality}', encodeURIComponent(q))
      const res = await httpFetch(url, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('白姬KG: 无数据')
    },
  },
  {
    name: '星海KG',
    fetch: async (songmid, quality, musicInfo) => {
      const id = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!id) throw new Error('星海KG: 找不到歌曲ID')
      const qMap = { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires', atmos: 'atmos', master: 'master' }
      const q = qMap[quality]
      if (!q) throw new Error('星海KG: 不支持音质')
      const url = 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}'
        .replace('{id}', encodeURIComponent(id))
        .replace('{quality}', encodeURIComponent(q))
      const res = await httpFetch(url, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.url) return d.url
      throw new Error('星海KG: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: '星海主后端',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const albumId = musicInfo?.albumId || ''
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8fb!lp\\gdot8') + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + hash + '&hash=' + hash, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: '长青海棠',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      const res = await httpFetch(_u('cookn5**hpnd^n`mq`m)c\\do\\ibr)^^*q,*hpnd^*m`njgq`(pmg'), { method: 'POST', timeout: 10000, headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: JSON.stringify({ source: 'kg', rid: hash, level }) })
      const d = res.body
      if (d?.code === 0 && d?.data?.url) return d.data.url
      throw new Error('长青海棠: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: '酷狗官方',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || songmid
      const albumId = musicInfo?.albumId || ''
      const res = await httpFetch(_u('cookn5**rrr\\kd)fpbjp)^jh*tt*di_`s)kck:m8kg\\t*b`o_\\o\\!c\\nc8') + hash + '&platid=4&album_id=' + albumId + '&mid=00000000000000000000000000000000', { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Referer: _u('cookn5**rrr)fpbjp)^jh*') } })
      const d = res.body
      if (d?.status === 1 && d?.data?.play_backup_url) return d.data.play_backup_url
      if (d?.status === 1 && d?.data?.play_url) return d.data.play_url
      throw new Error('酷狗官方: 无数据')
    },
  },
  {
    name: '念心KG',
    fetch: async (songmid, quality) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*fb)kck:d_8') + songmid + '&level=' + level + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      throw new Error('念心KG: 无数据')
    },
  },
  { name: '星海酷狗', fetch: getXinghaiKg },
  { name: '念心酷狗', fetch: getNianxinKg },
  { name: 'FFAPI', fetch: getFFAPI },
]

// ==================== 咪咕后端池 ====================
const MG_BACKENDS = [
  {
    name: '云记咪咕(海堂)',
    fetch: async (songmid, quality, musicInfo) => {
      const rid = String(musicInfo?.songmid || musicInfo?.id || songmid || '')
      if (!rid) throw new Error('云记咪咕: 缺少歌曲ID')
      const rawUrl = await htsResolveUrl('mg', rid, 'standard')
      return await resolveMiguUrl(rawUrl, quality)
    },
  },
  {
    name: '星海主后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8hdbp!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },
  {
    name: 'Migu直接源',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch(_u('cookn5**hpnd^)hdbp)^i*q.*\\kd*hpnd^*\\p_djKg\\t`m*b`oKg\\tDiaj:^jktmdbcoD_8') + encodeURIComponent(String(songmid)) + '&level=' + level, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Referer: _u('cookn5**hpnd^)hdbp)^i*') } })
      const d = res.body
      if (d?.data?.playUrl) return d.data.playUrl
      if (d?.url) return d.url
      if (d?.playUrl) return d.playUrl
      throw new Error('Migu直接源: 无数据')
    },
  },
  {
    name: 'Migu API',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }
      const level = levelMap[quality] || 'HQ'
      const res = await httpFetch(_u('cookn5**\\kk)^)ia)hdbp)^i*HDBPH-)+*nom\\o`bt*gdno`i(pmg*q-)-:^jktmdbcoD_8') + encodeURIComponent(String(songmid)) + '&quality=' + level, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', Referer: _u('cookn5**\\kk)^)ia)hdbp)^i*') } })
      const d = res.body
      if (d?.data?.url) return d.data.url
      if (d?.url) return d.url
      if (d?.data?.playUrl) return d.data.playUrl
      throw new Error('Migu API: 无数据')
    },
  },
  {
    name: 'HYWmusic MG',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('mg', songmid, quality, musicInfo)
    },
  },
  { name: '星海咪咕', fetch: getXinghaiMg },
  { name: 'FFAPI', fetch: getFFAPI },
]

// ==================== 汽水音乐(qs) 后端接口列表 ====================
const createXinghaiQsBackend = (name, host) => ({
  name: name,
  fetch: async (songmid, quality, musicInfo) => {
    const id = String(musicInfo?.songmid || musicInfo?.id || songmid || '')
    if (!id) throw new Error(name + ': 缺少歌曲ID')
    const params = {
      source: 'qs',
      name: musicInfo?.name || '',
      singer: musicInfo?.singer || '',
      songmid: id,
      interval: musicInfo?.interval || '',
      albumName: musicInfo?.albumName || musicInfo?.album || '',
      quality: quality || '',
    }
    const query = Object.keys(params)
      .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
      .join('&')
    const res = await httpFetch('https://' + host + '/lx/api/?' + query, {
      method: 'GET', timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0', 'X-Client': 'XingHaiMusicSource' },
    })
    const d = res.body
    if (!d || Number(d.code) !== 200) {
      throw new Error(name + ': ' + ((d && d.msg) || '接口无数据'))
    }
    const data = d.data || {}
    let streamUrl = data.url || ''
    if (streamUrl && data.key && !/[?&]key=/.test(streamUrl)) {
      streamUrl += (streamUrl.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(data.key)
    }
    if (!streamUrl) streamUrl = data.source_url || ''
    if (!streamUrl) throw new Error(name + ': 未返回流媒体链接')
    return streamUrl
  },
})

const QS_BACKENDS = [
  createXinghaiQsBackend('星海汽水主线路', 'yy.zddyr.top'),
  createXinghaiQsBackend('星海汽水备用线路', 'zrcdy.dpdns.org'),
]

// ==================== URL 缓存 + 限流 ====================

const URL_CACHE = new Map()
const INFLIGHT = new Map()
const requestTimeList = []

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const acquireRateSlot = async () => {
  const deadline = Date.now() + RATE_LIMIT_MAX_WAIT
  for (;;) {
    const now = Date.now()
    while (requestTimeList.length > 0 && now - requestTimeList[0] >= RATE_LIMIT_WINDOW) {
      requestTimeList.shift()
    }
    if (requestTimeList.length < RATE_LIMIT_MAX) {
      requestTimeList.push(now)
      return
    }
    const wait = RATE_LIMIT_WINDOW - (now - requestTimeList[0]) + 10
    if (Date.now() + wait > deadline) {
      throw new Error('请求过于频繁，限制' + RATE_LIMIT_MAX + '次/' + (RATE_LIMIT_WINDOW / 1000) + '秒，请稍后重试')
    }
    DEBUGLog('[限流] 窗口已满，等待', wait, 'ms')
    await sleep(wait)
  }
}

const pruneCache = () => {
  const now = Date.now()
  for (const [key, val] of URL_CACHE) {
    if (val.expire <= now) URL_CACHE.delete(key)
  }
  while (URL_CACHE.size > CACHE_MAX_ENTRIES) {
    const oldest = URL_CACHE.keys().next()
    if (oldest.done) break
    URL_CACHE.delete(oldest.value)
  }
}

const withUrlCache = async (cacheKey, loader) => {
  const now = Date.now()
  const cached = URL_CACHE.get(cacheKey)
  if (cached) {
    if (cached.expire > now) return cached.url
    URL_CACHE.delete(cacheKey)
  }
  const pending = INFLIGHT.get(cacheKey)
  if (pending) return pending
  const task = (async () => {
    await acquireRateSlot()
    const url = await loader()
    URL_CACHE.set(cacheKey, { url: url, expire: Date.now() + CACHE_TTL })
    if (URL_CACHE.size > CACHE_MAX_ENTRIES) pruneCache()
    return url
  })()
  INFLIGHT.set(cacheKey, task)
  try { return await task }
  finally { INFLIGHT.delete(cacheKey) }
}

// ==================== 后端池与选择 ====================

const BACKEND_POOLS = { tx: TX_BACKENDS, wy: WY_BACKENDS, kw: KW_BACKENDS, kg: KG_BACKENDS, mg: MG_BACKENDS, qs: QS_BACKENDS }
const KW_HIGH_QUALITY = ['atmos', 'atmos_plus', 'master']
const KW_STREAM_BACKEND = '酷我流媒体'

const isHttpUrl = (u) => typeof u === 'string' && (u.startsWith('http://') || u.startsWith('https://'))

const pickBackends = (source, quality, backends) => {
  if (source !== 'kw') return backends
  if (KW_HIGH_QUALITY.includes(quality)) return backends.filter((b) => b.name === KW_STREAM_BACKEND)
  return backends.filter((b) => b.name !== KW_STREAM_BACKEND)
}

const resolveFromBackends = async (backends, songId, quality, musicInfo) => {
  if (!backends.length) throw new Error('无可用后端')
  const errors = []
  const head = backends.slice(0, 3)
  const tail = backends.slice(3)

  if (head.length) {
    try {
      return await Promise.any(head.map(async (backend) => {
        try {
          const url = await backend.fetch(songId, quality, musicInfo)
          if (isHttpUrl(url)) return url
          throw new Error('返回无效URL')
        } catch (e) {
          throw new Error(backend.name + ': ' + e.message)
        }
      }))
    } catch (err) {
      if (err && err.errors) err.errors.forEach((e) => errors.push(e.message))
      else errors.push(err.message)
    }
  }

  for (const backend of tail) {
    try {
      const url = await backend.fetch(songId, quality, musicInfo)
      if (isHttpUrl(url)) return url
      errors.push(backend.name + ': 返回无效URL')
    } catch (e) {
      errors.push(backend.name + ': ' + e.message)
    }
  }

  throw new Error('所有后端均失败（共 ' + backends.length + ' 个）\n' + errors.join('\n'))
}

// ==================== 获取音乐URL ====================

const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const songId = musicInfo?.hash ?? musicInfo?.songmid ?? musicInfo?.id
  if (!songId) throw new Error('无法获取歌曲ID')

  const pool = BACKEND_POOLS[source]
  if (!pool) throw new Error('未知音源: ' + source)

  const supported = MUSIC_QUALITY[source] || ['128k']
  const targetQuality = supported.includes(quality) ? quality : (supported[supported.length - 1] || '128k')

  const cacheKey = source + '-' + songId + '-' + targetQuality
  return withUrlCache(cacheKey, () =>
    resolveFromBackends(pickBackends(source, targetQuality, pool), String(songId), targetQuality, musicInfo)
  )
}

// ==================== 注册请求事件 ====================

on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
    default:
      return Promise.reject('action not support: ' + action)
  }
})

// ==================== 初始化音源 ====================

const SOURCE_NAMES = { tx: 'QQ音乐', wy: '网易云音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐', qs: '汽水音乐' }
const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  musicSources[item] = {
    name: SOURCE_NAMES[item] || item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources: musicSources })

console.log('[星澜] v4.0.2 聚合音源已加载完成')
console.log('[星澜] 平台: ' + MUSIC_SOURCE.join(', '))
console.log('[星澜] QQ 主线路: 落月（api.vkeys.cn）；备用: 云记 / HYWmusic / baimusic / 官方 / 星海 / vkeys 等')
console.log('[星澜] 后端数 QQ:' + TX_BACKENDS.length + ' 网易:' + WY_BACKENDS.length + ' 酷我:' + KW_BACKENDS.length + ' 酷狗:' + KG_BACKENDS.length + ' 咪咕:' + MG_BACKENDS.length + ' 汽水:' + QS_BACKENDS.length)
console.log('[星澜] QQ Cookie: ' + (HAS_TX_COOKIE ? '已配置' : '未配置') + ' | 网易 Cookie: ' + (HAS_WY_COOKIE ? '已配置' : '未配置'))
console.log('[星澜] 缓存 ' + (CACHE_TTL / 60000) + ' 分钟 | 限流 ' + RATE_LIMIT_MAX + ' 次/' + (RATE_LIMIT_WINDOW / 1000) + ' 秒')
/* ===== END xinglan ===== */
    },
  },
  {
    id: "jiexiang",
    name: "杰翔聚合",
    fn: function (globalThis, document) {
/* ===== BEGIN jiexiang (杰翔聚合) ===== */
/*!
 * @name 杰翔聚合音源
 * @description 全平台支持flac，wy，qq，kw，kg支持母带
 * @version 2.3.0
 * @author https://qm.qq.com/cgi-bin/qm/qr?k=dEBGYbmu1lIRp7bAgHFim0W1uDsYl9v5&jump_from=webapi&authKey=fmTG96MhfqDQ5KARA/OvnuWAigCAloClvYhtSiEQd0jQneXmGons54BwlAh1+bUi
 * @homepage https://github.com/haonanren118/jiexiang-Music-Source
 * @license MIT
 * @update 2026-09-13
 * @changelog
    1.修复wy音源
    2.新增QQ越权
 */


const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx

// ==================== 解析头部注解 ====================

const currentScript = currentScriptInfo
  ? currentScriptInfo.rawScript
  : (typeof document !== 'undefined' ? document.currentScript?.textContent || '' : '')

const parseHeader = (str) => {
  const comment = /^\/\*!(?:.|\n)+?\*\//.exec(str)?.[0]
  if (!comment) return {}
  const result = {}
  const pairs = [
    { key: 'tx_cookie', regex: /\*\s*@tx_cookie\s+(.+)/ },
    { key: 'wy_cookie', regex: /\*\s*@wy_cookie\s+(.+)/ },
  ]
  for (const { key, regex } of pairs) {
    const match = regex.exec(comment)
    const val = match?.[1]?.trim()
    result[key] = (!val || val === 'null') ? '' : val
  }
  return result
}

const config = parseHeader(currentScript)
const TX_COOKIE = config.tx_cookie
const WY_COOKIE = config.wy_cookie
const HAS_TX_COOKIE = !!TX_COOKIE
const HAS_WY_COOKIE = !!WY_COOKIE

// ==================== 音质列表（参照ikun音源格式） ====================

const MUSIC_QUALITY = JSON.parse(HAS_TX_COOKIE && HAS_WY_COOKIE
  ? '{"tx":["128k","320k","flac","flac24bit","hires","atmos","atmos_plus","master"],"wy":["128k","320k","flac","flac24bit","hires","atmos","master"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
  : HAS_TX_COOKIE
    ? '{"tx":["128k","320k","flac","flac24bit","hires","atmos","atmos_plus","master"],"wy":["128k","320k","flac"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
    : HAS_WY_COOKIE
      ? '{"tx":["128k","320k","flac"],"wy":["128k","320k","flac","flac24bit","hires","atmos","master"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
      : '{"tx":["128k","320k","flac"],"wy":["128k","320k","flac"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
)

const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

// ==================== 工具函数 ====================

const httpFetch = (url, options = { method: 'GET' }) => new Promise((resolve, reject) => {
  request(url, options, (err, resp) => {
    if (err) return reject(err)
    let body = resp.body
    if (typeof body === 'string') {
      const trimmed = body.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
        try { body = JSON.parse(trimmed) } catch (e) {}
      }
    }
    resolve({ body, statusCode: resp.statusCode, headers: resp.headers || {} })
  })
})

const md5 = (str) => utils.crypto.md5(str)

const randomGuid = () => {
  const hex = '0123456789abcdef'
  let guid = ''
  for (let i = 0; i < 32; i++) guid += hex[Math.floor(Math.random() * 16)]
  return guid
}

const aesEncrypt = (data, key, iv, mode) => {
  if (!version) mode = mode.split('-').pop()
  return utils.crypto.aesEncrypt(data, mode, key, iv)
}

const buf2hex = (buffer) => {
  return version
    ? utils.buffer.bufToString(buffer, 'hex')
    : [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('')
}

const wyEapi = (url, object) => {
  const eapiKey = 'e82ckenh8dichen8'
  const text = typeof object === 'object' ? JSON.stringify(object) : object
  const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt')
  const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest
  return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() }
}

const objToForm = (obj) => Object.keys(obj).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])).join('&')

const extractUrl = (obj, paths) => {
  for (const path of paths) {
    let val = obj
    for (const key of path) {
      if (val == null) { val = undefined; break }
      val = val[key]
    }
    if (Array.isArray(val)) val = val[0]
    if (typeof val === 'string' && (val.startsWith('http://') || val.startsWith('https://'))) return val
    if (typeof val === 'string' && val.startsWith('//')) return 'https:' + val
  }
  return ''
}

const cleanUrl = (url) => {
  if (!url) return ''
  const s = String(url).replace(/\\?u0026/gi, '&').replace(/\\&/g, '&').replace(/\$/g, '&')
  const idx = s.indexOf('?')
  return idx > 0 ? s.substring(0, idx) : s
}

// ==================== 通用音质转Level工具 ====================

const qualityToLevel = (quality) => {
  const map = {
    '128k': 'standard',
    '192k': 'standard',
    '320k': 'exhigh',
    'flac': 'lossless',
    'flac24bit': 'lossless',
    'hires': 'lossless',
    'atmos': 'lossless',
    'atmos_plus': 'lossless',
    'master': 'lossless',
  }
  return map[quality] || 'standard'
}

// ==================== SHA256 工具（用于 Hello World API 签名） ====================

const sha256 = (function() {
  var HEX_CHARS = '0123456789abcdef'.split('');
  function Sha256() {
    this.blocks = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    this.h0 = 0x6a09e667;
    this.h1 = 0xbb67ae85;
    this.h2 = 0x3c6ef372;
    this.h3 = 0xa54ff53a;
    this.h4 = 0x510e527f;
    this.h5 = 0x9b05688c;
    this.h6 = 0x1f83d9ab;
    this.h7 = 0x5be0cd19;
    this.block = this.start = this.bytes = this.hBytes = 0;
    this.finalized = this.hashed = false;
    this.first = true;
  }
  Sha256.prototype.update = function(message) {
    if (this.finalized) return;
    var notString = typeof message !== 'string';
    var blocks = this.blocks;
    for (var i = 0; i < message.length; i++) {
      if (this.hashed) {
        this.hashed = false;
        blocks[0] = this.block;
        blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
      }
      var code = notString ? message[i] : message.charCodeAt(i);
      blocks[this.start >> 2] |= code << (24 - (this.start % 4) * 8);
      this.start++;
      if (this.start === 64) {
        this.block = blocks[16];
        this.start = 0;
        this.hash();
        this.hashed = true;
      }
    }
    this.bytes += message.length;
    if (this.bytes > 4294967295) {
      this.hBytes += this.bytes / 4294967296 << 0;
      this.bytes = this.bytes % 4294967296;
    }
    return this;
  };
  Sha256.prototype.finalize = function() {
    if (this.finalized) return;
    this.finalized = true;
    var blocks = this.blocks;
    var i = this.start;
    blocks[16] = this.block;
    blocks[i >> 2] |= 0x80 << (24 - (i % 4) * 8);
    this.block = blocks[16];
    if (i >= 56) {
      if (!this.hashed) this.hash();
      blocks[0] = this.block;
      blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
    }
    blocks[14] = this.hBytes << 3 | this.bytes >>> 29;
    blocks[15] = this.bytes << 3;
    this.hash();
  };
  Sha256.prototype.hash = function() {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var a = this.h0, b = this.h1, c = this.h2, d = this.h3, e = this.h4, f = this.h5, g = this.h6, h = this.h7, blocks = this.blocks;
    for (var j = 0; j < 64; j++) {
      if (j >= 16) {
        var w0 = blocks[j - 15];
        var w1 = blocks[j - 2];
        var s0 = ((w0 >>> 7) | (w0 << 25)) ^ ((w0 >>> 18) | (w0 << 14)) ^ (w0 >>> 3);
        var s1 = ((w1 >>> 17) | (w1 << 15)) ^ ((w1 >>> 19) | (w1 << 13)) ^ (w1 >>> 10);
        blocks[j] = blocks[j - 16] + s0 + blocks[j - 7] + s1;
      }
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var ch = (e & f) ^ ((~e) & g);
      var temp1 = h + S1 + ch + K[j] + (blocks[j] >>> 0);
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var temp2 = S0 + maj;
      h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    this.h0 = (this.h0 + a) >>> 0;
    this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0;
    this.h3 = (this.h3 + d) >>> 0;
    this.h4 = (this.h4 + e) >>> 0;
    this.h5 = (this.h5 + f) >>> 0;
    this.h6 = (this.h6 + g) >>> 0;
    this.h7 = (this.h7 + h) >>> 0;
  };
  Sha256.prototype.hex = function() {
    this.finalize();
    var h0 = this.h0, h1 = this.h1, h2 = this.h2, h3 = this.h3, h4 = this.h4, h5 = this.h5, h6 = this.h6, h7 = this.h7;
    return HEX_CHARS[(h0 >> 28) & 0x0F] + HEX_CHARS[(h0 >> 24) & 0x0F] + HEX_CHARS[(h0 >> 20) & 0x0F] + HEX_CHARS[(h0 >> 16) & 0x0F] + HEX_CHARS[(h0 >> 12) & 0x0F] + HEX_CHARS[(h0 >> 8) & 0x0F] + HEX_CHARS[(h0 >> 4) & 0x0F] + HEX_CHARS[h0 & 0x0F] + HEX_CHARS[(h1 >> 28) & 0x0F] + HEX_CHARS[(h1 >> 24) & 0x0F] + HEX_CHARS[(h1 >> 20) & 0x0F] + HEX_CHARS[(h1 >> 16) & 0x0F] + HEX_CHARS[(h1 >> 12) & 0x0F] + HEX_CHARS[(h1 >> 8) & 0x0F] + HEX_CHARS[(h1 >> 4) & 0x0F] + HEX_CHARS[h1 & 0x0F] + HEX_CHARS[(h2 >> 28) & 0x0F] + HEX_CHARS[(h2 >> 24) & 0x0F] + HEX_CHARS[(h2 >> 20) & 0x0F] + HEX_CHARS[(h2 >> 16) & 0x0F] + HEX_CHARS[(h2 >> 12) & 0x0F] + HEX_CHARS[(h2 >> 8) & 0x0F] + HEX_CHARS[(h2 >> 4) & 0x0F] + HEX_CHARS[h2 & 0x0F] + HEX_CHARS[(h3 >> 28) & 0x0F] + HEX_CHARS[(h3 >> 24) & 0x0F] + HEX_CHARS[(h3 >> 20) & 0x0F] + HEX_CHARS[(h3 >> 16) & 0x0F] + HEX_CHARS[(h3 >> 12) & 0x0F] + HEX_CHARS[(h3 >> 8) & 0x0F] + HEX_CHARS[(h3 >> 4) & 0x0F] + HEX_CHARS[h3 & 0x0F] + HEX_CHARS[(h4 >> 28) & 0x0F] + HEX_CHARS[(h4 >> 24) & 0x0F] + HEX_CHARS[(h4 >> 20) & 0x0F] + HEX_CHARS[(h4 >> 16) & 0x0F] + HEX_CHARS[(h4 >> 12) & 0x0F] + HEX_CHARS[(h4 >> 8) & 0x0F] + HEX_CHARS[(h4 >> 4) & 0x0F] + HEX_CHARS[h4 & 0x0F] + HEX_CHARS[(h5 >> 28) & 0x0F] + HEX_CHARS[(h5 >> 24) & 0x0F] + HEX_CHARS[(h5 >> 20) & 0x0F] + HEX_CHARS[(h5 >> 16) & 0x0F] + HEX_CHARS[(h5 >> 12) & 0x0F] + HEX_CHARS[(h5 >> 8) & 0x0F] + HEX_CHARS[(h5 >> 4) & 0x0F] + HEX_CHARS[h5 & 0x0F] + HEX_CHARS[(h6 >> 28) & 0x0F] + HEX_CHARS[(h6 >> 24) & 0x0F] + HEX_CHARS[(h6 >> 20) & 0x0F] + HEX_CHARS[(h6 >> 16) & 0x0F] + HEX_CHARS[(h6 >> 12) & 0x0F] + HEX_CHARS[(h6 >> 8) & 0x0F] + HEX_CHARS[(h6 >> 4) & 0x0F] + HEX_CHARS[h6 & 0x0F] + HEX_CHARS[(h7 >> 28) & 0x0F] + HEX_CHARS[(h7 >> 24) & 0x0F] + HEX_CHARS[(h7 >> 20) & 0x0F] + HEX_CHARS[(h7 >> 16) & 0x0F] + HEX_CHARS[(h7 >> 12) & 0x0F] + HEX_CHARS[(h7 >> 8) & 0x0F] + HEX_CHARS[(h7 >> 4) & 0x0F] + HEX_CHARS[h7 & 0x0F];
  };
  return function(message) {
    return new Sha256().update(message).hex();
  };
})();

const HELLO_WORLD_API_KEY = 'lxmusic';
const HELLO_WORLD_SECRET_KEY = 'JaJ?a7Nwk_Fgj?2o:znAkst';
const HELLO_WORLD_SCRIPT_MD5 = '1888f9865338afe6d5534b35171c61a4';
const HELLO_WORLD_API_URL = 'https://88.lxmusic.xn--fiqs8s';

const helloWorldSign = (requestPath) => sha256(requestPath + HELLO_WORLD_SCRIPT_MD5 + HELLO_WORLD_SECRET_KEY);

const HYW_API_BASE = 'http://103.79.184.97';
const HYW_CARD_KEY = 'MOLAN-BAIJI';

// ==================== QQ 音乐音质文件映射 ====================

const TX_FILE_CONFIG = {
  '128k': { s: 'M500', e: '.mp3', br: '128k' },
  '320k': { s: 'M800', e: '.mp3', br: '320k' },
  flac: { s: 'F000', e: '.flac', br: 'flac' },
  flac24bit: { s: 'AI00', e: '.flac', br: 'flac24bit' },
  hires: { s: 'AI00', e: '.flac', br: 'hires' },
  atmos: { s: 'AI00', e: '.flac', br: 'atmos' },
  atmos_plus: { s: 'AI00', e: '.flac', br: 'atmos' },
  master: { s: 'AI00', e: '.flac', br: 'master' },
}

// ==================== 网易云音质映射 ====================

const WY_LEVEL_MAP = {
  '128k': 'standard',
  '320k': 'exhigh',
  flac: 'lossless',
  flac24bit: 'hires',
  hires: 'hires',
  atmos: 'sky',
  master: 'jymaster',
}

const WY_BR_MAP = {
  '128k': 128000,
  '320k': 320000,
  flac: 999000,
  flac24bit: 999000,
  hires: 999001,
  atmos: 999002,
  master: 999003,
}

// ==================== 酷我音质Level映射（笒鬼鬼等专用） ====================

const KW_LEVEL_MAP = {
  '128k': '128k',
  '192k': '128k',
  '320k': '320k',
  flac: 'lossless',
  flac24bit: 'lossless',
}

// ==================== 酷狗音质Level映射（长青SVIP音源二改版专用） ====================

const KG_LEVEL_MAP = {
  '128k': 'standard',
  '192k': 'standard',
  '320k': 'exhigh',
  flac: 'lossless',
  flac24bit: 'hires',
  hires: 'hires',
  atmos: 'atmos',
  atmos_plus: 'atmos',
  master: 'clear',
}

// ==================== 酷我流媒体音质Level映射（175.27.166.236:8928 专用） ====================

const KW_STREAM_LEVEL_MAP = {
  '128k': '128k',
  '192k': '128k',
  '320k': '320k',
  flac: 'flac',
  flac24bit: 'flac',
  hires: 'hires',
  atmos: 'atmos',
  atmos_plus: 'atmos_plus',
  master: 'master',
}

// ==================== Fish API 签名工具 ====================

const FISH_DOMAIN = 'music.gdstudio.xyz'
const FISH_VERSION = '20260510'

const fishSign = async (secret) => {
  const timeRes = await httpFetch('https://' + FISH_DOMAIN + '/time', { method: 'GET', timeout: 10000 })
  const timeStr = String(Number(timeRes.body) || Date.now()).slice(0, 9)
  const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret
  return md5(signInput).slice(-8).toUpperCase()
}

const fishPost = async (params, secret) => {
  const sign = await fishSign(secret)
  params.s = sign
  const body = objToForm(params)
  const res = await httpFetch('https://' + FISH_DOMAIN + '/api.php', {
    method: 'POST',
    timeout: 15000,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: 'https://' + FISH_DOMAIN,
      Referer: 'https://' + FISH_DOMAIN + '/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: body,
  })
  return res.body
}

// ==================== 新增后端函数（取自星澜聚合音源 v3.1.1.1） ====================

// -------- QQ越权（3重策略） --------
const getQQExploit = async (songId, quality, musicInfo) => {
  const songmid = songId || musicInfo?.songmid || musicInfo?.id
  if (!songmid) throw new Error('QQ越权: 缺少 songmid')
  const mediaMid = musicInfo?.mediaMid || musicInfo?.strMediaMid || musicInfo?.media_mid || ''
  const prefixMap = { '128k':'M500','192k':'M800','320k':'M800','flac':'F000','flac24bit':'RS01','hires':'RS01','atmos':'atmosphere','atmos_plus':'atmosphere','master':'AIM00' }
  const prefix = prefixMap[quality] || 'M800'
  const extMap = { 'M500':'mp3','M800':'mp3','F000':'flac','RS01':'flac','AIM00':'mflac','atmosphere':'flac' }
  const ext = extMap[prefix] || 'mp3'
  const midForFile = mediaMid || songmid
  const qqKey = '1984LZXvCR'
  const qqUin = '1234567890'
  const pgv_pvid = Math.floor(Math.random() * 10000000000).toString()
  const qqCookie = `qm_keyst=${qqKey}; uin=o${qqUin}; pgv_pvid=${pgv_pvid}; qqmusic_key=${qqKey}; qqmusic_uin=o${qqUin}; psrf_qqaccess_token=${qqKey}; ts_uid=${pgv_pvid}; psi=${pgv_pvid}`

  // 策略A: ut.y.qq.com GetEVkey
  const filename = `${prefix}${midForFile}.${ext}`
  const bodyA = {
    comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
    hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } },
    ekey: { method: 'GetEkey', module: 'music.vkey.GetEVkey', param: { finfo: [{ filename, mid: midForFile || '0' }] } }
  }
  try {
    const resp = await httpFetch('https://ut.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST', timeout: 8000,
      headers: { 'Content-Type': 'application/json', 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie },
      body: JSON.stringify(bodyA)
    })
    const d = resp.body
    if (d?.hot?.data?.urls?.[0]?.purl) {
      return 'https://dl.stream.qqmusic.qq.com/' + d.hot.data.urls[0].purl
    }
  } catch (e) {}

  // 策略B: u.y.qq.com platform=23
  const variants = [
    { name: '双songmid', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
    { name: '单songmid', filename: `${prefix}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
    { name: '双空uin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: '', loginflag: 1 },
    { name: '单空uin', filename: `${prefix}${songmid}.${ext}`, uin: '', loginflag: 1 }
  ]
  for (const v of variants) {
    try {
      const param = { filename: [v.filename], songmid: [songmid], songtype: [0], uin: v.uin, loginflag: v.loginflag, platform: '23', firstlogin: 1, newver: 1, nohash: 0, cms: 0 }
      const apiData = JSON.stringify({
        comm: { uin: v.uin ? parseInt(v.uin) : 0, format: 'json', ct: 23, cv: 0, ...(v.uin ? { qq: v.uin } : {}) },
        req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param }
      })
      const url = `https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data=${encodeURIComponent(apiData)}`
      const resp = await httpFetch(url, {
        method: 'GET', timeout: 8000,
        headers: { 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie }
      })
      const d = resp.body
      if (d?.code === 0 && d?.req_0?.data?.midurlinfo?.[0]?.purl) {
        const sip = d.req_0.data.sip?.[0] || 'https://dl.stream.qqmusic.qq.com/'
        return sip + d.req_0.data.midurlinfo[0].purl
      }
    } catch (e) {}
  }

  // 策略C: ut+key 增强
  try {
    const bodyC = {
      comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
      hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } }
    }
    const resp = await httpFetch('https://ut.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST', timeout: 8000,
      headers: { 'Content-Type': 'application/json', 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 QQMusic/2201', 'Cookie': qqCookie },
      body: JSON.stringify(bodyC)
    })
    const d = resp.body
    if (d?.hot?.data?.urls?.[0]?.purl) {
      return 'https://dl.stream.qqmusic.qq.com/' + d.hot.data.urls[0].purl
    }
  } catch (e) {}

  throw new Error('QQ越权全部失败')
}

// -------- ygking QQ（全音质） --------
const getYgkingTx = async (songId, quality, musicInfo) => {
  const mid = musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songId
  if (!mid) throw new Error('ygking: 缺少 mid')
  const qMap = { '128k':'128','192k':'320','320k':'320','flac':'flac','flac24bit':'hires','hires':'hires','master':'master','atmos':'master','atmos_plus':'master' }
  const q = qMap[quality] || '320'
  const url = `https://api.ygking.cn/api/song/url?mid=${encodeURIComponent(mid)}&quality=${q}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 0 && d?.data?.[mid]) {
    return d.data[mid]
  }
  throw new Error('ygking 失败')
}

// -------- 残像 WY（母带） --------
const getCanxiang = async (songId, quality, musicInfo) => {
  const id = musicInfo?.songId || musicInfo?.id || songId
  const name = musicInfo?.songName || musicInfo?.name || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128k','192k':'320k','320k':'320k','flac':'flac','flac24bit':'hires','hires':'hires','master':'jymaster','atmos':'jymaster','atmos_plus':'jymaster' }
  const type = qMap[quality] || '320k'
  const token = 'canxiang_token_2026'
  let params = { token, type }
  if (id) params.id = String(id)
  else if (name) { params.msg = name + (singer ? ' ' + singer : ''); params.n = 1 }
  else throw new Error('残像: 缺少 id 或歌名')
  const query = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&')
  const url = `https://api.canxiang.cn/api/wyymusic?${query}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.url) {
    return d.data.url
  }
  throw new Error('残像 失败')
}

// -------- 星海聚合（通用） --------
const getXinghai = async (platform, songId, quality, musicInfo) => {
  const sourceMap = { kw: 'kw', kg: 'kg', mg: 'migu' }
  const source = sourceMap[platform]
  if (!source) throw new Error('星海聚合: 不支持平台 ' + platform)
  const id = platform === 'kg' ? (musicInfo?.hash || songId) : (musicInfo?.songmid || musicInfo?.rid || songId)
  if (!id) throw new Error('星海聚合: 缺少 id')
  const name = musicInfo?.name || musicInfo?.songName || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'flac','flac24bit':'hires','hires':'hires','master':'flac','atmos':'flac','atmos_plus':'flac' }
  const qualityParam = qMap[quality] || '320kmp3'
  const url = `https://api.xinghai.com/lx/api/?source=${source}&name=${encodeURIComponent(name + ' ' + singer)}&songmid=${encodeURIComponent(id)}&quality=${qualityParam}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  throw new Error('星海聚合 失败')
}
const getXinghaiKw = (songId, quality, musicInfo) => getXinghai('kw', songId, quality, musicInfo)
const getXinghaiKg = (songId, quality, musicInfo) => getXinghai('kg', songId, quality, musicInfo)
const getXinghaiMg = (songId, quality, musicInfo) => getXinghai('mg', songId, quality, musicInfo)

// -------- yunmge 酷我 --------
const getYunmgeKw = async (songId, quality, musicInfo) => {
  const id = musicInfo?.rid || musicInfo?.songmid || songId
  if (!id) throw new Error('yunmge: 缺少 id')
  const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 }
  const wantBr = brMap[quality] || 320
  const url = `https://api.yunmge.com/kuwo?key=yunmge_key&token=yunmge_token&id=${encodeURIComponent(id)}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.all_bitrates) {
    const list = d.data.all_bitrates
    const brOrder = [4000, 2000, 320, 192, 128]
    for (const br of brOrder) {
      if (br < wantBr) continue
      const item = list.find(b => b.bitrate === br || String(b.bitrate) === String(br))
      if (item && item.play_url) return item.play_url
    }
    const fallback = list.find(b => b.play_url)
    if (fallback) return fallback.play_url
  }
  throw new Error('yunmge 失败')
}

// -------- 念心酷狗 --------
const getNianxinKg = async (songId, quality, musicInfo) => {
  const hash = musicInfo?.hash || musicInfo?.songmid || songId
  if (!hash) throw new Error('念心: 缺少 hash')
  const levelMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'2000kflac','flac24bit':'4000kflac','hires':'hires','master':'4000kflac','atmos':'4000kflac','atmos_plus':'4000kflac' }
  const level = levelMap[quality] || '320kmp3'
  const url = `https://mcp.nianxinxz.com/kgqq/kg.php?id=${encodeURIComponent(hash)}&level=${level}&type=mp3`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  if (typeof d === 'string' && d.startsWith('http')) return d
  throw new Error('念心 失败')
}

// ==================== QQ音乐 后端接口列表（按优先级排列） ====================

const TX_BACKENDS = [

  // === 后端1: QQ官方接口（带Cookie可解锁VIP） ===
  {
    name: 'QQ官方',
    fetch: async (songmid, quality) => {
      const fileInfo = TX_FILE_CONFIG[quality]
      if (!fileInfo) throw new Error('不支持的音质')
      const guid = randomGuid()
      const file = fileInfo.s + songmid + fileInfo.e
      const reqData = {
        req_0: {
          module: 'vkey.GetVkeyServer',
          method: 'CgiGetVkey',
          param: { filename: [file], guid, songmid: [songmid], songtype: [0], uin: '0', loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20' },
        },
        loginUin: '0',
        comm: { uin: '0', format: 'json', ct: 24, cv: 0 },
      }
      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/' }
      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE
      const res = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', { method: 'POST', headers, body: JSON.stringify(reqData) })
      const d = res.body
      if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {
        const sip = d.req_0.data.sip || ['https://isure.stream.qqmusic.qq.com/']
        return sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl
      }
      throw new Error('QQ官方: 无数据')
    },
  },

  // === 后端2: 星海音乐源主后端（yy.zddyr.top） ===
  {
    name: '星海主后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=qq&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端3: 星海音乐源备用后端（zrcdy） ===
  {
    name: '星海备后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=qq&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海备后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端4: 溯音API（oiapi.net） ===
  {
    name: '溯音QQ',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '7', '320k': '5', flac: '4', flac24bit: '1', hires: '1', atmos: '1', master: '1' }
      const br = brMap[quality] || '7'
      const res = await httpFetch('https://oiapi.net/api/QQ_Music?key=oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575&type=json&br=' + br + '&n=1&mid=' + songmid, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']])
      if (url) return url
      throw new Error('溯音QQ: 无数据')
    },
  },

  // === 后端5: xcvts API（fish源主用） ===
  {
    name: 'xcvts',
    fetch: async (songmid, quality) => {
      const apiKeys = ['78993344b9bf1105655599009cdba3d2', 'ce778eb0d1858edfb4b2071a115f1edf']
      const qualityMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const q = qualityMap[quality] || 'standard'
      const errors = []
      for (const key of apiKeys) {
        try {
          const res = await httpFetch('https://api.xcvts.cn/api/music/qq?apiKey=' + key + '&mid=' + songmid + '&type=' + q, {
            method: 'GET', timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          })
          const d = res.body
          const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']])
          if (url) return url
        } catch (e) { errors.push(e.message) }
      }
      throw new Error('xcvts: ' + errors.join(' | '))
    },
  },

  // === 后端6: vkeys API ===
  {
    name: 'vkeys',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys 不支持的音质')
      const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?mid=' + songmid + '&quality=' + q, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('vkeys: 无数据')
    },
  },

  // === 后端7: vkeys 旧版API ===
  {
    name: 'vkeys旧版',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys旧版 不支持的音质')
      const res = await httpFetch('https://api.vkeys.cn/music/tencent/song/link?mid=' + songmid + '&quality=' + q, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'url'], ['url']])
      if (url) return url
      throw new Error('vkeys旧版: 无数据')
    },
  },

  // === 后端8: 柳云API（liuyunidc） ===
  {
    name: '柳云API',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'master', hires: 'atmos', atmos: 'atmos', atmos_plus: 'atmos', master: 'master' }
      const q = qualityMap[quality] || '128k'
      // 先获取card密钥
      let card = ''
      try {
        const cardRes = await httpFetch('https://github.com/CharlesPikachu/musicdl/releases/download/keys/baimusic.txt', { method: 'GET', timeout: 5000 })
        card = String(cardRes.body || '').trim()
      } catch (e) {}
      const res = await httpFetch('https://api.liuyunidc.cn/baimusic/musicurl.php?source=tx&musicId=' + songmid + '&quality=' + q + (card ? '&card=' + encodeURIComponent(card) : ''), {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'http://api.liuyunidc.cn/baimusic/' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('柳云API: 无数据')
    },
  },

  // === 后端9: 317ak API ===
  {
    name: '317ak',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7', hires: '9', atmos: '10', atmos_plus: '10', master: '10' }
      const br = brMap[quality] || '5'
      const res = await httpFetch('https://api.317ak.cn/api/yinyue/qqyinyue?ckey=ZK76QJCIH5PPICJOOXUH&i=' + songmid + '&br=' + br + '&type=json&lrc=1', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('317ak: 无数据')
    },
  },

  // === 后端10: nki.pw API（flac用） ===
  {
    name: 'nki',
    fetch: async (songmid, quality) => {
      if (quality !== 'flac') throw new Error('nki仅支持flac')
      const apiKeys = ['28fece925439b052792a97989c870ced3803a71c6b534f71e5a5338b2d31ef8', 'c4c4f5fc36bad4cacb98839e14fea40277b35ea2eb1babdad7bbde128400f3b1']
      const errors = []
      for (const key of apiKeys) {
        try {
          const res = await httpFetch('https://api.nki.pw/API/music_open_api.php?mid=' + songmid + '&apikey=' + key, {
            method: 'GET', timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          })
          const d = res.body
          const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])
          if (url) return url
        } catch (e) { errors.push(e.message) }
      }
      throw new Error('nki: ' + errors.join(' | '))
    },
  },

  // === 后端11: tang.api.s01s.cn（flac用） ===
  {
    name: 'tang',
    fetch: async (songmid, quality) => {
      if (quality !== 'flac') throw new Error('tang仅支持flac')
      const res = await httpFetch('https://tang.api.s01s.cn/music_open_api.php?mid=' + songmid, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])
      if (url) return url
      throw new Error('tang: 无数据')
    },
  },

  // === 后端12: 玉宁熙API ===
  {
    name: '玉宁熙',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '标准', '320k': 'HQ', flac: 'SQ', flac24bit: '母带', hires: '母带', atmos: '母带', master: '母带' }
      const q = qualityMap[quality] || '标准'
      const res = await httpFetch('https://api-v2.yuafeng.cn/API/qqmusic.php?type=' + encodeURIComponent(q) + '&mid=' + songmid + '&apikey=3ff23523e47465224a3f48579acf41f241540ce04b6cc0b94164f37a5b6299d5', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.music) return d.data.music
      throw new Error('玉宁熙: 无数据')
    },
  },

  // === 后端13: 收集の聚合接口（cyapi） ===
  {
    name: '收集聚合',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://cyapi.top/API/qq_music.php?apikey=1ffdf5733f5d538760e63d7e46ba17438d9f7b9dfc18c51be1109386fd74c3a1&type=json&mid=' + songmid, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('收集聚合: 无数据')
    },
  },

  // === 后端14: 88.lxmusic（独家音源v3/v4） ===
  {
    name: 'lxmusic88',
    fetch: async (songmid, quality) => {
      try {
        const res = await httpFetch('https://88.lxmusic.xn--fiqs8s/lxmusicv4/url/tx/' + songmid + '/' + quality, {
          method: 'GET', timeout: 8000,
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'x-request-key': 'lxmusic' },
        })
        const d = res.body
        if (d && (d.code === 0 || d.code === 200) && d.data) return d.data
        if (d && d.url) return d.url
      } catch (e) {}
      // 降级到v3
      const res = await httpFetch('https://88.lxmusic.xn--fiqs8s/lxmusicv3/url/tx/' + songmid + '/' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data) return d.data
      throw new Error('lxmusic88: 无数据')
    },
  },

  // === 后端15: 长青SVIP 海棠直链 ===
  {
    name: '长青直链',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://175.27.166.236/kgqq1/qq.php?type=mp3&id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('长青直链: 无数据')
    },
  },

  // === 后端16: nxinxz 念心直链 ===
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://music.nxinxz.com/kgqq/tx.php?id=' + songmid + '&level=' + quality + '&type=mp3', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },

  // === 后端17: 妖狐API ===
  {
    name: '妖狐',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/qq_plus?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('妖狐: 无数据')
    },
  },

  // === 后端18: GD Studio API ===
  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=qq&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: 无数据')
    },
  },

  // === 后端19: ChKsZ 聚合API ===
  {
    name: 'ChKsZ',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.chksz.top/api', {
        method: 'POST', timeout: 8000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'qq', songmid, quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('ChKsZ: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端20: Huibq API ===
  {
    name: 'Huibq',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://lxmusicapi.onrender.com/url/tx/' + songmid + '/' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Request-Key': 'share-v3' },
      })
      const d = res.body
      if (d && d.code === 0) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('Huibq: 无数据')
    },
  },

  // === 后端21: 聚合API（lerd.dpdns.org） ===
  {
    name: '聚合API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/tx', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('聚合API: 无数据')
    },
  },

  // === 后端22: Fish API（gdstudio POST） ===
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI 不支持的音质')
      const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br: br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: 无数据')
    },
  },

  // === 后端23: 汽水VIP API ===
  {
    name: '汽水VIP',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const level = levelMap[quality] || 'standard'
      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'data', 0, 'url'], ['data', 'data', 'url'], ['data', 'url'], ['url']])
      if (url) return url
      throw new Error('汽水VIP: 无数据')
    },
  },

  // === 后端24: HYWmusic API（白姬专用，103.79.184.97） ===
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=tx&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: 无数据')
    },
  },

  // === 后端xx: QQ越权（3重策略，取自星澜） ===
  { name: 'QQ越权', fetch: getQQExploit },

  // === 后端xx: ygking QQ（全音质，取自星澜） ===
  { name: 'ygking QQ', fetch: getYgkingTx },
]

// ==================== 网易云音乐 后端接口列表（按优先级排列） ====================

const WY_BACKENDS = [

  // === 前端1: ikun音源API（c.wwwweb.top，取自ikun音源v26） ===
  { name: 'ikun网易云', fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash ?? songmid
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'lx-music-request/2.9.0',
          'X-Api-Key': '',
        },
        body: { source: 'wy', musicId: songId, quality: quality },
        follow_max: 5,
      })
      const d = res.body
      if (!d || isNaN(Number(d.code))) throw new Error('ikun网易云: 未知错误')
      if (d.code === 200 && d.url) return d.url
      if (d.code === 403) throw new Error('ikun网易云: 鉴权失败')
      if (d.code === 429) throw new Error('ikun网易云: 请求过速')
      throw new Error('ikun网易云: ' + (d.message || '获取URL失败'))
    },
  },

  // === 后端1: 网易云eapi官方接口（带Cookie可解锁VIP） ===
  {
    name: '网易云官方',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const targetUrl = 'https://interface3.music.163.com/eapi/song/enhance/player/url/v1'
      const eapiUrl = '/api/song/enhance/player/url/v1'
      const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' }
      const encrypted = wyEapi(eapiUrl, payload)
      let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!'
      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue
      const res = await httpFetch(targetUrl, {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
          Referer: 'https://music.163.com/',
          Cookie: cookieValue,
        },
        form: encrypted,
      })
      const d = res.body
      if (d && d.data && d.data[0] && d.data[0].url && !d.data[0].freeTrialInfo) return d.data[0].url
      if (d && d.data && d.data[0] && d.data[0].freeTrialInfo) throw new Error('VIP歌曲仅试听（配置Cookie后可用完整版）')
      throw new Error('网易云官方: 无数据')
    },
  },

  // === 后端2: 星海音乐源VIP接口（ChKsZ） ===
  {
    name: 'ChKsZ-VIP',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.chksz.top/api/163_music?id=' + songmid + '&level=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'https://cp.chksz.top/' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('ChKsZ-VIP: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端3: 笒鬼鬼API（cenguigui） ===
  {
    name: '笒鬼鬼',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.cenguigui.cn/api/netease/music_v1.php?id=' + songmid + '&type=json&level=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('笒鬼鬼: 无数据')
    },
  },

  // === 后端4: 溯音API（oiapi） ===
  {
    name: '溯音163',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://oiapi.net/api/Music_163?id=' + songmid + '&type=json', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('溯音163: 无数据')
    },
  },

  // === 后端5: wyapi.toubiec.cn（洛雪音乐源用） ===
  {
    name: 'toubiec',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://wyapi.toubiec.cn/api/music/url', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
          Origin: 'https://wyapi.toubiec.cn',
          Referer: 'https://wyapi.toubiec.cn/',
        },
        body: JSON.stringify({ id: songmid, level }),
      })
      const d = res.body
      if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url
      if (d && d.url) return d.url
      throw new Error('toubiec: 无数据')
    },
  },

  // === 后端6: GD Studio API ===
  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light&types=url&source=netease&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: 无数据')
    },
  },

  // === 后端7: 星海音乐源主后端（yy.zddyr.top） ===
  {
    name: '星海主后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=netease&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端8: 星海音乐源备用后端（zrcdy） ===
  {
    name: '星海备后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=netease&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海备后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端9: api.bugpk.com（多平台聚合音源） ===
  {
    name: 'bugpk',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.bugpk.com/api/163_music?type=json&ids=' + songmid + '&level=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url'], ['data', 0, 'url']])
      if (url) return url
      throw new Error('bugpk: 无数据')
    },
  },

  // === 后端10: nxinxz 念心直链 ===
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://music.nxinxz.com/wy.php?id=' + songmid + '&level=' + quality + '&type=mp3', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },

  // === 后端11: 长青SVIP 直链 ===
  {
    name: '长青直链',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://175.27.166.236/wy1/wy.php?type=mp3&id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('长青直链: 无数据')
    },
  },

  // === 后端12: 妖狐API ===
  {
    name: '妖狐',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/wyvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('妖狐: 无数据')
    },
  },

  // === 后端13: 88.lxmusic（独家音源v4） ===
  {
    name: 'lxmusic88',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://88.lxmusic.xn--fiqs8s/lxmusicv4/url/wy/' + songmid + '/' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'x-request-key': 'lxmusic' },
      })
      const d = res.body
      if (d && (d.code === 0 || d.code === 200)) {
        if (d.data) return d.data
        if (d.url) return d.url
      }
      throw new Error('lxmusic88: 无数据')
    },
  },

  // === 后端14: Fish API（gdstudio POST） ===
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI 不支持的音质')
      const result = await fishPost({ types: 'url', id: songmid, source: 'netease', br: br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: 无数据')
    },
  },

  // === 后端15: Huibq API ===
  {
    name: 'Huibq',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://lxmusicapi.onrender.com/url/wy/' + songmid + '/' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Request-Key': 'share-v3' },
      })
      const d = res.body
      if (d && d.code === 0) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('Huibq: 无数据')
    },
  },

  // === 后端16: 聚合API（lerd.dpdns.org） ===
  {
    name: '聚合API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/wy', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('聚合API: 无数据')
    },
  },

  // === 后端17: 汽水VIP API ===
  {
    name: '汽水VIP',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const level = levelMap[quality] || 'standard'
      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'data', 0, 'url'], ['data', 'data', 'url'], ['data', 'url'], ['url']])
      if (url) return url
      throw new Error('汽水VIP: 无数据')
    },
  },

  // === 后端18: HYWmusic API（白姬专用，103.79.184.97） ===
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=wy&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: 无数据')
    },
  },

  // === 后端xx: 残像 WY（母带支持，取自星澜） ===
  { name: '残像 WY', fetch: async (songmid, quality) => {
      const info = { songId: songmid, songName: '', singer: '' }
      return getCanxiang(songmid, quality, info)
    }
  },
]

// ==================== 酷我音乐(kw) 后端接口列表（按优先级排列） ====================

const KW_BACKENDS = [

  // === 后端1: 酷我流媒体直链（175.27.166.236:8928，返回二进制音频流，取自酷我流媒体音源） ===
  // 注：该服务器atmos/atmos_plus/master返回200，其他音质返回400，但URL本身即为可播放地址，无需验证
  {
    name: '酷我流媒体',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KW_STREAM_LEVEL_MAP[quality] || 'master'
      const songIdTmp = musicInfo?.songmid || musicInfo?.id || musicInfo?.hash || musicInfo?.songId || musicInfo?.musicId || songmid
      if (!songIdTmp) throw new Error('酷我流媒体: 找不到歌曲ID')
      const songId = String(songIdTmp).trim()
      // 该URL返回二进制音频流，URL本身即为可播放地址，直接返回无需验证
      return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(songId) + '&level=' + level + '&stream=1'
    },
  },

  // === 后端2: 星海音乐源主后端（yy.zddyr.top，带完整歌曲信息） ===
  {
    name: '星海主后端',
    fetch: async (songmid, quality, musicInfo) => {
      const name = musicInfo?.name || ''
      const singer = musicInfo?.singer || ''
      const interval = musicInfo?.interval || ''
      const albumName = musicInfo?.albumName || musicInfo?.album || ''
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kw&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端2: 星海音乐源备用后端（zrcdy，带完整歌曲信息） ===
  {
    name: '星海备后端',
    fetch: async (songmid, quality, musicInfo) => {
      const name = musicInfo?.name || ''
      const singer = musicInfo?.singer || ''
      const interval = musicInfo?.interval || ''
      const albumName = musicInfo?.albumName || musicInfo?.album || ''
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=kw&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海备后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端3: 笒鬼鬼API（cenguigui） ===
  {
    name: '笒鬼鬼',
    fetch: async (songmid, quality) => {
      const level = KW_LEVEL_MAP[quality] || '128k'
      const res = await httpFetch('https://api.cenguigui.cn/api/kuwo/music_v1.php?id=' + songmid + '&type=song&format=json&level=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'url'], ['url']])
      if (url) return url
      throw new Error('笒鬼鬼: 无数据')
    },
  },

  // === 后端4: 聚合API（lerd.dpdns.org） ===
  {
    name: '聚合API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/kw', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('聚合API: 无数据')
    },
  },

  // === 后端5: 妖狐API ===
  {
    name: '妖狐',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/kwvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('妖狐: 无数据')
    },
  },

  // === 后端6: 长青直链 ===
  {
    name: '长青直链',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('http://175.27.166.236/kgqq1/kw.php?type=mp3&id=' + songmid + '&level=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('长青直链: 无数据')
    },
  },

  // === 后端7: 念心直链 ===
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://music.nxinxz.com/kgqq/kw.php?id=' + songmid + '&level=' + level + '&type=mp3', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },

  // === 后端8: 酷我官方接口（KuwoDES格式，surl=1） ===
  {
    name: '酷我官方',
    fetch: async (songmid, quality, musicInfo) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('酷我官方 不支持的音质')
      let rid = musicInfo?.rid || ''
      if (!rid && musicInfo?.musicrid) rid = String(musicInfo.musicrid).replace(/^MUSIC_/, '')
      if (!rid) rid = songmid
      // 使用KuwoDES格式，surl=1让服务器返回surl字段
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + rid + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Mobile Safari/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('酷我官方: 无数据')
    },
  },

  // === 后端9: 酷我手机版（不同source标识） ===
  {
    name: '酷我手机版',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('酷我手机版 不支持的音质')
      const res = await httpFetch('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('酷我手机版: 无数据')
    },
  },

  // === 后端10: 酷我车机版（不同source标识） ===
  {
    name: '酷我车机版',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('酷我车机版 不支持的音质')
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk&type=convert_url_with_sign&br=' + br + '&sig=0&rid=' + songmid, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('酷我车机版: 无数据')
    },
  },

  // === 后端11: 聆澜API ===
  {
    name: '聆澜',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('聆澜: 无数据')
    },
  },

  // === 后端12: HYWmusic API（白姬专用，103.79.184.97） ===
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: 无数据')
    },
  },

  // === 后端13: 溯音酷我（oiapi.net，搜索式API，不依赖songmid） ===
  {
    name: '溯音酷我',
    fetch: async (songmid, quality, musicInfo) => {
      const brMap = { '128k': '7', '192k': '5', '320k': '5', flac: '1', flac24bit: '1' }
      const br = brMap[quality] || '7'
      const name = musicInfo?.name || ''
      const singer = musicInfo?.singer || ''
      const keyword = name + (singer ? ' ' + singer : '')
      if (!keyword) throw new Error('溯音酷我: 缺少歌曲名')
      const res = await httpFetch('https://oiapi.net/api/Kuwo?msg=' + encodeURIComponent(keyword) + '&n=1&br=' + br, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('溯音酷我: 无数据')
    },
  },

  // === 后端14: Hello World KW API（lxmusic.xn--fiqs8s，带SHA256签名） ===
  {
    name: 'HelloWorld',
    fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.rid || musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!songId) throw new Error('HelloWorld: 找不到歌曲ID')
      const requestPath = '/lxmusicv4/url/kw/' + songId + '/' + quality
      const sign = helloWorldSign(requestPath)
      const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign
      const res = await httpFetch(url, {
        method: 'GET', timeout: 10000,
        headers: {
          'accept': 'application/json',
          'x-request-key': HELLO_WORLD_API_KEY,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      })
      const d = res.body
      if (d && (d.code === 0 || d.code === 200)) {
        const musicUrl = d.data || d.url
        if (musicUrl) return musicUrl
      }
      throw new Error('HelloWorld: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端xx: yunmge酷我（多码率选择，取自星澜） ===
  { name: 'yunmge酷我', fetch: getYunmgeKw },

  // === 后端xx: 星海酷我（通用聚合，取自星澜） ===
  { name: '星海酷我', fetch: getXinghaiKw },
]

// ==================== 酷狗音乐(kg) 后端接口列表（按优先级排列） ====================

const KG_BACKENDS = [

  // === 后端1: 长青海棠主后端（musicserver.haitangw.cc，取自长青SVIP音源二改版主API） ===
  {
    name: '长青海棠',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', rid: hash, level: level }),
      })
      const d = res.body
      // 响应格式: {code: 0, data: {url: "..."}}
      if (d && d.code === 0 && d.data && d.data.url) return d.data.url
      throw new Error('长青海棠: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端2: 长青SVIP直链（取自Hei Music，直接构造URL，不发起HTTP请求） ===
  {
    name: '长青SVIP直链',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      // 直接构造URL，该URL本身即为有效直链
      const url = 'https://music.haitangw.cc/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level
      const res = await httpFetch(url, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('长青SVIP直链: 无数据')
    },
  },

  // === 后端3: 长青直链（175.27.166.236，备用） ===
  {
    name: '长青直链',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || songmid
      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('长青直链: 无数据')
    },
  },

  // === 后端4: 长青POST（175.27.166.236 POST接口） ===
  {
    name: '长青POST',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || songmid
      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', id: hash, level: level }),
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('长青POST: 无数据')
    },
  },

  // === 后端5: 星海音乐源主后端（yy.zddyr.top） ===
  {
    name: '星海主后端',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const albumId = musicInfo?.albumId || ''
      const mainHash = hash
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kg&quality=' + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + mainHash + '&hash=' + hash, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端6: 星海音乐源备用后端（zrcdy） ===
  {
    name: '星海备后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=kg&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海备后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端7: 聚合API（lerd.dpdns.org） ===
  {
    name: '聚合API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/kg', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('聚合API: 无数据')
    },
  },

  // === 后端8: Hello World KG API（lxmusic.xn--fiqs8s，带SHA256签名） ===
  {
    name: 'HelloWorld',
    fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!songId) throw new Error('HelloWorld: 找不到歌曲ID')
      const requestPath = '/lxmusicv4/url/kg/' + songId + '/' + quality
      const sign = helloWorldSign(requestPath)
      const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign
      const res = await httpFetch(url, {
        method: 'GET', timeout: 10000,
        headers: {
          'accept': 'application/json',
          'x-request-key': HELLO_WORLD_API_KEY,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      })
      const d = res.body
      if (d && (d.code === 0 || d.code === 200)) {
        const musicUrl = d.data || d.url
        if (musicUrl) return musicUrl
      }
      throw new Error('HelloWorld: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端9: 妖狐API ===
  {
    name: '妖狐',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/kgvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('妖狐: 无数据')
    },
  },

  // === 后端10: 念心KG ===
  {
    name: '念心KG',
    fetch: async (songmid, quality) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://music.nxinxz.com/kgqq/kg.php?id=' + songmid + '&level=' + level + '&type=mp3', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      throw new Error('念心KG: 无数据')
    },
  },

  // === 后端11: ChKsZ 聚合API ===
  {
    name: 'ChKsZ',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.chksz.top/api', {
        method: 'POST', timeout: 8000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', songmid, quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('ChKsZ: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端12: 海棠API（使用KG_LEVEL_MAP修正master音质） ===
  {
    name: '海棠API',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const res = await httpFetch('https://musicapi.haitangw.net/kgqq/kg.php?type=json&id=' + hash + '&level=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('海棠API: 无数据')
    },
  },

  // === 后端13: 酷狗官方API（直接调用酷狗官方接口） ===
  {
    name: '酷狗官方',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || songmid
      const albumId = musicInfo?.albumId || ''
      const res = await httpFetch('https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + hash + '&platid=4&album_id=' + albumId + '&mid=00000000000000000000000000000000', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/' },
      })
      const d = res.body
      if (d && d.status === 1 && d.data && d.data.play_backup_url) return d.data.play_backup_url
      if (d && d.status === 1 && d.data && d.data.play_url) return d.data.play_url
      throw new Error('酷狗官方: 无数据')
    },
  },

  // === 后端14: 聆澜API ===
  {
    name: '聆澜',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('聆澜: 无数据')
    },
  },

  // === 后端15: HYWmusic API（白姬专用，103.79.184.97） ===
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: 无数据')
    },
  },

  // === 后端16: GD Studio API ===
  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=kg&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: 无数据')
    },
  },

  // === 后端xx: 星海酷狗（通用聚合，取自星澜） ===
  { name: '星海酷狗', fetch: getXinghaiKg },

  // === 后端xx: 念心酷狗（多码率，取自星澜） ===
  { name: '念心酷狗', fetch: getNianxinKg },
]

// ==================== 咪咕音乐(mg) 后端接口列表（按优先级排列） ====================

const MG_BACKENDS = [

  // === 后端1: 星海音乐源主后端（yy.zddyr.top） ===
  {
    name: '星海主后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=migu&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海主后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端2: 星海音乐源备用后端（zrcdy） ===
  {
    name: '星海备后端',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=migu&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('星海备后端: ' + (d?.msg || '无数据'))
    },
  },

  // === 后端3: 聚合API（lerd.dpdns.org） ===
  {
    name: '聚合API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/mg', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('聚合API: 无数据')
    },
  },

  // === 后端4: GD Studio API ===
  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '1000' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=migu&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: 无数据')
    },
  },

  // === 后端5: Migu直接源（Hei Music） ===
  {
    name: 'Migu直接源',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(String(songmid)) + '&level=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Referer: 'https://music.migu.cn/' },
      })
      const d = res.body
      if (d && d.data && d.data.playUrl) return d.data.playUrl
      if (d && d.url) return d.url
      if (d && d.playUrl) return d.playUrl
      throw new Error('Migu直接源: 无数据')
    },
  },

  // === 后端6: Migu API（Hei Music） ===
  {
    name: 'Migu API',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }
      const level = levelMap[quality] || 'HQ'
      const res = await httpFetch('https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2?copyrightId=' + encodeURIComponent(String(songmid)) + '&quality=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', Referer: 'https://app.c.nf.migu.cn/' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      if (d && d.data && d.data.playUrl) return d.data.playUrl
      throw new Error('Migu API: 无数据')
    },
  },

  // === 后端7: 星海后端（Hei Music xhbackend） ===
  {
    name: '星海后端',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://api.xinghai-backend.cn/migu?id=' + encodeURIComponent(String(songmid)) + '&quality=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('星海后端: 无数据')
    },
  },

  // === 后端8: 长青直链（haitangw） ===
  {
    name: '长青直链',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://music.haitangw.cc/musicapi/mg.php?type=mp3&id=' + encodeURIComponent(String(songmid)) + '&level=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('长青直链: 无数据')
    },
  },

  // === 后端9: 念心直链 ===
  {
    name: '念心直链',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('http://music.nxinxz.com/mg.php?id=' + encodeURIComponent(String(songmid)) + '&level=' + level + '&type=mp3', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('念心直链: 无数据')
    },
  },

  // === 后端10: 聆澜API ===
  {
    name: '聆澜',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('聆澜: 无数据')
    },
  },

  // === 后端11: HYWmusic API（白姬专用，103.79.184.97） ===
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: 无数据')
    },
  },

  // === 后端xx: 星海咪咕（通用聚合，取自星澜） ===
  { name: '星海咪咕', fetch: getXinghaiMg },
]

// ==================== 获取音乐URL（优先级窗口并发，语义与原串行一致） ====================

// 杰翔安全加速：把后端按「优先级窗口」并发请求，但只采纳「最小索引(最高优先级)成功者」。
// 这样最终返回的 URL 与「串行按优先级逐个尝试」在数学上完全一致（不会让快但失效的低优先级后端抢先），
// 仅把「逐个等」变成「每窗口并行等」，大幅缩短等待；不改变洛雪对 musicUrl 的校验语义。
// 纪律：单个后端的 fetch/签名逻辑原样调用 —— 不并发竞速(firstSuccess)、不拦 4xx、不硬拒 URL、不动 KW 索引选择。
const CONCURRENCY = 4 // 单窗口同时发起的后端数；本窗口全军覆没才降级到下一窗口，避免无效等待
const isPlayableUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()) // 仅做「像不像直链」的兜底，不替代洛雪自身的可达性探测

const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id
  if (!songId) throw new Error('无法获取歌曲ID')

  let backends = {
    tx: TX_BACKENDS,
    wy: WY_BACKENDS,
    kw: KW_BACKENDS,
    kg: KG_BACKENDS,
    mg: MG_BACKENDS,
  }[source]

  if (!backends) throw new Error('未知音源: ' + source)

  // 酷我音乐：高音质（atmos/atmos_plus/master）走流媒体直链，普通音质走星海等其他后端（保持原版索引逻辑不变）
  if (source === 'kw') {
    const highQuality = ['atmos', 'atmos_plus', 'master']
    if (highQuality.includes(quality)) {
      backends = [backends[0]]
    } else {
      backends = backends.filter((_, i) => i !== 0)
    }
  }

  const errors = []
  const B = backends.length

  // 优先级竞价窗口：每窗口最多 CONCURRENCY 个后端并发请求，但一旦「最高优先级(最小索引)成功者」可确定就立即返回，
  // 不再等同窗口内排在它后面的慢后端——这正是此前比原版慢的根因（Promise.allSettled 会傻等窗口里最慢的那个）。
  // 返回结果与「串行按优先级逐个尝试」完全一致：只有 backends[0..i-1] 全失败且 backends[i] 成功才采用 i，不改变洛雪对 musicUrl 的校验语义。
  const raceWindow = (indices) => new Promise((resolve) => {
    const outcomes = {} // i -> url(成功) | null(失败/非直链)
    const decide = () => {
      for (const i of indices) {
        if (!(i in outcomes)) return        // 更低优先级的后端还没结果，不能下结论，继续等
        if (outcomes[i]) {                   // 当前最低优先级已成功 -> 采用它（更高优先级无需再等）
          console.log('[' + source + '] ' + backends[i].name + ' 成功')
          resolve(outcomes[i])
          return
        }
        // 当前最低优先级失败 -> 看下一个更高优先级
      }
      resolve(null) // 本窗口全部失败
    }
    indices.forEach((i) => {
      backends[i].fetch(songId, quality, musicInfo).then(
        (url) => {
          const u = isPlayableUrl(url) ? url : null
          if (!u) { errors.push(backends[i].name + ': 返回非直链'); console.log('[' + source + '] ' + backends[i].name + ' 返回非直链') }
          outcomes[i] = u
          decide()
        },
        (e) => {
          const msg = e && e.message ? e.message : String(e)
          errors.push(backends[i].name + ': ' + msg)
          console.log('[' + source + '] ' + backends[i].name + ' 失败: ' + msg)
          outcomes[i] = null
          decide()
        }
      )
    })
  })

  for (let start = 0; start < B; start += CONCURRENCY) {
    const end = Math.min(start + CONCURRENCY, B)
    const indices = []
    for (let i = start; i < end; i++) indices.push(i)
    const win = await raceWindow(indices) // 本窗口内有成功则立即返回；全失败才降级下一窗口
    if (win) return win
  }

  throw new Error('所有后端均失败（共' + B + '个）\n' + errors.join('\n'))
}

// ==================== 注册请求事件 ====================

on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then((data) => Promise.resolve(data))
        .catch((err) => Promise.reject(err))
    default:
      return Promise.reject('action not support: ' + action)
  }
})

// ==================== 初始化音源 ====================

const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  const nameMap = {
    tx: 'QQ音乐',
    wy: '网易云音乐',
    kw: '酷我音乐',
    kg: '酷狗音乐',
    mg: '咪咕音乐',
  }
  musicSources[item] = {
    name: nameMap[item] || item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

send(EVENT_NAMES.inited, {
  status: true,
  openDevTools: false,
  sources: musicSources,
})

console.log('[QQ音乐+网易云音乐+酷我+酷狗+咪咕聚合音源 v4.4.1] 已加载完成')
console.log('[QQ音乐] 后端数: ' + TX_BACKENDS.length + ' Cookie: ' + (HAS_TX_COOKIE ? '已配置' : '未配置'))
console.log('[网易云音乐] 后端数: ' + WY_BACKENDS.length + ' Cookie: ' + (HAS_WY_COOKIE ? '已配置' : '未配置'))
console.log('[酷我音乐] 后端数: ' + KW_BACKENDS.length)
console.log('[酷狗音乐] 后端数: ' + KG_BACKENDS.length + ' 主API: 长青海棠')
console.log('[咪咕音乐] 后端数: ' + MG_BACKENDS.length)

/* ===== END jiexiang ===== */
    },
  },
  {
    id: "xinghai",
    name: "星海音乐源",
    fn: function (globalThis, document) {
/* ===== BEGIN xinghai (星海音乐源) ===== */
/*!
 * @name         星海音乐源
 * @description  GDAPI | 聚合 | ChKSz API | 全平台支持 24bit FLAC；QQ 音源部分时段不可用（会尽量维持）｜建议与反馈：https://yy1.zddyr.top/survey.php?k=192ee708d4721bc9077f8f1738296c1b
 * @version      v3.2.22
 * @author       万去了了 / 科学大魔王
 * @homepage     https://zddyr.top/
 * @see          http://gc.kxwa.top/
 * @lastUpdate   2026-11-27
 * @update       提高使用稳定性；若还有问题可加 QQ 群 1137764231
 * @qqgroup      1137764231（星海音乐 & 科网技术交流群）
 * @license      仅供学习交流，请支持正版
 */

const { EVENT_NAMES, request, on, send, env } = globalThis.lx;

// ==================== 用户配置区域 ====================
const KW_DECRYPT_PROXY = {
    url: '',
    allowEncryptedLossless: false,
    urlParamName: 'url',
    ekeyParamName: 'ekey',
};

const CHKSZ_CONFIG = {
    apikey: '',
    enableNetease: true,
    enableQQ: true,
};

// 卡密：预留（暂不启用）
const LICENSE_CONFIG = {
    code: '',
};
// ====================================================

const URL_CONFIG = {
    domains: {
        primary: 'yy1.zddyr.top',      // 一级：主 API
        middle:  'zrcdy.dpdns.org',    // 二级：中间层（内部转发到主站 API）
        backup:  'yy.zddyr.top',       // 三级：老域名兜底
        gdStudio: 'music-api.gdstudio.xyz',
        chkszNew: 'api.chksz.com'
    },
    paths: {
        backend: '/lx/api/',
        version: '/lx/versionh2.php',
        update: '/lx/vers.php',
        ip: '/ip.php',
        gdApi: '/api.php',
        chkszNetease: '/api/163_music',
        chkszQQ: '/api/qq_music'
    },
    gdParams: 'use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light'
};

const buildUrl = (domainKey, pathKey, extraQuery = '') => {
    const domain = URL_CONFIG.domains[domainKey];
    const path = URL_CONFIG.paths[pathKey];
    if (!domain || !path) throw new Error(`URL配置错误: ${domainKey} / ${pathKey}`);
    let url = `https://${domain}${path}`;
    if (extraQuery) {
        if (extraQuery.startsWith('&') && !path.includes('?')) {
            url += '?' + extraQuery.substring(1);
        } else {
            url += extraQuery;
        }
    }
    return url;
};

// 主域名在部分地区会被 DNS 污染/拦截：网络失败或 5xx 时自动切到备用域名重试一次。
// 只作用于主 API 域名的请求，第三方接口（GD / ChkSz）不受影响。
// 自有 API 域名三级回退：yy1 → zrcdy（中间层）→ yy
// 触发条件：网络错误 / 无响应 / 5xx；第三方接口（GD / ChkSz）不参与。
const API_HOSTS = [
    URL_CONFIG.domains.primary,
    URL_CONFIG.domains.middle,
    URL_CONFIG.domains.backup,
];

/** 按 URL 当前所在级别，生成「本级 + 后面所有兜底级别」的尝试序列 */
const fallbackChain = (url) => {
    const idx = API_HOSTS.findIndex((h) => h && url.includes(h));
    if (idx < 0) return [url];
    const host = API_HOSTS[idx];
    return API_HOSTS.slice(idx).map((h) => url.replace(host, h));
};

const requestWithFallback = (url, options, callback) => {
    const chain = [...new Set(fallbackChain(url))].filter(Boolean);
    if (chain.length <= 1) return request(url, options, callback);
    const tryAt = (i) => {
        request(chain[i], options, (err, resp) => {
            const failed = !!err || !resp ||
                (typeof resp.statusCode === 'number' && resp.statusCode >= 500);
            if (!failed || i + 1 >= chain.length) return callback(err, resp);
            tryAt(i + 1);
        });
    };
    tryAt(0);
};

const SCRIPT_VERSION = 'v3.2.22';
const SCRIPT_NAME = 'XingHaiMusicSource';
const SOURCE_MAP = { tx: 'qq', mg: 'migu', kw: 'kw', kg: 'kg', qs: 'qs' };
const PLATFORM_NAMES = { wy: '网易云音乐', tx: 'QQ音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐', qs: '汽水音乐' };
const MUSIC_QUALITIES = {
    wy: ['128k','320k','flac','hires','atmos','master'],
    tx: ['128k','192k','320k','flac','hires','atmos','atmos_plus','master'],
    // 上游没有真母带：master / hires 与 flac 拿到的是同一个文件（16bit/44.1kHz），
    // 有全景声资源的曲子还会给 4 声道有损 Ogg，兼容性反而更差。最高只留无损。
    kw: ['128k','320k','flac'],
    kg: ['128k','320k','flac','hires','atmos','master'],
    mg: ['128k','320k','flac'],
    qs: ['128k','320k','flac','spatial','hires']
};

const CHKSZ_NETEASE_LEVEL_MAP = {
    '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless',
    'hires': 'hires', 'atmos': 'jymaster', 'master': 'jymaster'
};

const CHKSZ_QQ_SIZE_MAP = {
    '128k': '128k', '192k': '320k', '320k': '320k',
    'flac': 'flac', 'hires': 'hires',
    'atmos': 'master', 'atmos_plus': 'master', 'master': 'master'
};

const GD_BR_MAP = { '128k':'128', '320k':'320', 'flac':'740', 'hires':'999' };
const GD_SUPPORTED_QUALITIES = new Set(['128k','320k','flac','hires']);

const TOKEN_TTL = 4 * 60 * 1000;   // 服务端有效期 5 分钟，本地提前 1 分钟换新，避开边界过期

let userIp = null;
let userToken = '';
let tokenTimestamp = 0;
let clientHeader = '';
let deviceId = '';
let availablePlatforms = [];
const extraCache = new Map();

// -------------------- 工具函数 --------------------
function isBuffer(obj) {
    return obj && typeof obj === 'object' &&
        ((typeof Buffer !== 'undefined' && Buffer.isBuffer(obj)) ||
        (typeof obj.constructor === 'function' && obj.constructor.name === 'Buffer'));
}

function safeParseBody(body) {
    if (typeof body === 'string') {
        const trimmed = body.trim();
        if (/^[{["]/.test(trimmed)) { try { return JSON.parse(trimmed); } catch (e) {} }
        return body;
    }
    if (typeof body === 'object' && body !== null) {
        try { if (typeof body.toString === 'function' && body.toString() !== '[object Object]') body = body.toString('utf-8'); } catch (e) {}
        if (typeof body === 'object' && !isBuffer(body)) return body;
    }
    try {
        if (isBuffer(body)) {
            if (globalThis.lx?.utils?.buffer?.bufToString) body = globalThis.lx.utils.buffer.bufToString(body, 'utf-8');
            else if (typeof Buffer !== 'undefined') body = Buffer.from(body).toString('utf-8');
            else body = String(body);
        }
    } catch (e) {}
    if (typeof body === 'string') {
        const trimmed = body.trim();
        if (/^[{["]/.test(trimmed)) { try { return JSON.parse(trimmed); } catch (e) {} }
    }
    return body;
}

function safeBase64Encode(str) {
    try {
        if (globalThis.lx?.utils?.buffer?.from) {
            const buf = globalThis.lx.utils.buffer.from(str, 'utf-8');
            return globalThis.lx.utils.buffer.bufToString(buf, 'base64');
        }
        if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf-8').toString('base64');
        return btoa(unescape(encodeURIComponent(str)));
    } catch (e) {
        return str;
    }
}

function simpleGetQueryParam(url, key) {
    if (typeof url !== 'string' || !url) return null;
    const qIdx = url.indexOf('?');
    if (qIdx < 0) return null;
    let query = url.substring(qIdx + 1);
    const hashIdx = query.indexOf('#');
    if (hashIdx >= 0) query = query.substring(0, hashIdx);
    const pairs = query.split('&');
    for (const p of pairs) {
        const eq = p.indexOf('=');
        if (eq < 0) continue;
        if (p.substring(0, eq) === key) {
            try { return decodeURIComponent(p.substring(eq + 1)); } catch (e) { return p.substring(eq + 1); }
        }
    }
    return null;
}

function generateDeviceId() {
    return 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
}

function buildClientHeader() {
    let deviceType = 'unknown';
    try {
        const p = (env?.platform || '').toLowerCase();
        if (p.includes('android')) deviceType = 'Android';
        else if (p.includes('ios')) deviceType = 'iOS';
        else if (p.includes('win')) deviceType = 'Windows';
        else if (p.includes('mac')) deviceType = 'macOS';
        else if (p.includes('linux')) deviceType = 'Linux';
    } catch (e) {}
    return `${SCRIPT_NAME}/${SCRIPT_VERSION} (${deviceType})`;
}

// 令牌只能由服务器签发（/lx/api/token.php）。
// 以前是本地拼一段 base64 就当令牌，服务端从 2026-11 起不再承认这种自签令牌，
// 必须拿服务器用私有密钥签出的 xh3. 令牌，否则一律 403。
let tokenPromise = null;

function fetchServerToken() {
    if (!deviceId) deviceId = generateDeviceId();
    const url = `${buildUrl('primary', 'backend')}token.php?device_id=${encodeURIComponent(deviceId)}`;
    return new Promise((resolve) => {
        requestWithFallback(url, {
            method: 'GET',
            timeout: 6000,
            headers: { 'User-Agent': 'lx-music', 'X-Client': clientHeader || 'LX-Music-Mobile' }
        }, (err, resp) => {
            if (err) return resolve('');
            try {
                const b = safeParseBody(resp.body);
                const tk = b && b.data && b.data.token;
                resolve(typeof tk === 'string' ? tk : '');
            } catch (e) { resolve(''); }
        });
    });
}

async function ensureTokenFresh(force = false) {
    if (!force && userToken && (Date.now() - tokenTimestamp) <= TOKEN_TTL) return;
    if (!tokenPromise) tokenPromise = fetchServerToken();
    let tk = '';
    try { tk = await tokenPromise; } catch (e) { tk = ''; }
    tokenPromise = null;
    if (tk) {
        userToken = tk;
        tokenTimestamp = Date.now();
    }
}

// 服务端判定令牌不可用（过期 / 换网导致 IP 不符 / 非服务器签发）时刷新一次重试
function needRefreshToken(resp) {
    const a = resp && resp.body && resp.body.auth;
    if (!a) return false;
    if (a.tk_mismatch === true) return true;
    if (a.device_id === 'untrusted-token' || a.tk_error) return true;
    return false;
}

// 所有请求都必须带服务器签发的令牌。
// 拿不到令牌就不发请求 —— 没有令牌的请求服务端一律按未授权处理，
// 与其发出去被拒，不如把原因直接抛给上层。
const httpFetch = async (url, options = {}, retried = false) => {
    await ensureTokenFresh();
    if (!userToken) throw new Error('获取服务器令牌失败，请检查网络后重试');
    const headers = { ...(options.headers || {}) };
    headers['X-Token'] = userToken;
    if (clientHeader) headers['X-Client'] = clientHeader;
    const code = (LICENSE_CONFIG.code || '').trim();
    if (code) headers['X-License'] = code;
    if (!headers['User-Agent']) headers['User-Agent'] = 'lx-music';
    const out = await new Promise((resolve, reject) => {
        requestWithFallback(url, { ...options, headers }, (err, resp) => {
            if (err) return reject(err);
            resolve({ body: safeParseBody(resp.body), statusCode: resp.statusCode, headers: resp.headers || {} });
        });
    });
    if (!retried && needRefreshToken(out)) {
        userToken = '';
        tokenTimestamp = 0;
        tokenPromise = null;
        await ensureTokenFresh(true);
        return httpFetch(url, options, true);
    }
    return out;
};

function mapQuality(target, avail) {
    const pm = {
        '臻品母带': 'jymaster', '臻品音质2.0': 'sky', '臻品音质AI': 'jyeffect',
        '臻品音质': 'jyeffect', 'Hires 无损24-Bit': 'hires', 'Hi-Res': 'hires',
        'FLAC': 'flac', '320k': '320k', '192k': '192k', '128k': '128k',
        '空间音频': 'spatial', 'Spatial': 'spatial'
    };
    if (avail.includes(target)) return target;
    const m = pm[target]; if (m && avail.includes(m)) return m;
    const order = ['jymaster', 'sky', 'jyeffect', 'hires', 'flac24bit', 'spatial', 'master', 'flac', '320k', '192k', '128k'];
    for (const q of order) if (avail.includes(q)) return q;
    return avail[0] || '128k';
}

// -------------------- 酷我加密链接处理 --------------------
function processKwEncryptedUrl(data, source) {
    if (source !== 'kw' || !KW_DECRYPT_PROXY.allowEncryptedLossless) {
        return data?.url || '';
    }
    let ekey = null;
    if (data?.ekey) {
        ekey = typeof data.ekey === 'string' ? data.ekey.trim() : String(data.ekey).trim();
    }
    if (!ekey && data?.url && typeof data.url === 'string') {
        ekey = simpleGetQueryParam(data.url, 'ekey');
    }
    if (!ekey || !KW_DECRYPT_PROXY.url) {
        return data?.url || '';
    }
    const rawUrl = typeof data.url === 'string' ? data.url : String(data.url);
    try {
        return `${KW_DECRYPT_PROXY.url}?${KW_DECRYPT_PROXY.urlParamName}=${encodeURIComponent(rawUrl)}&${KW_DECRYPT_PROXY.ekeyParamName}=${encodeURIComponent(ekey)}`;
    } catch (e) {
        return rawUrl;
    }
}

// -------------------- 网络接口 --------------------
async function fetchIp() {
    try {
        const r = await httpFetch(buildUrl('primary', 'ip'), { timeout: 3000 });
        if (r.body?.ip) {
            userIp = r.body.ip;
        }
    } catch (e) {}
}

async function getWyChkszUrl(id, quality) {
    const level = CHKSZ_NETEASE_LEVEL_MAP[quality];
    if (!level) throw new Error('chksz不支持该品质');
    const url = `https://${URL_CONFIG.domains.chkszNew}${URL_CONFIG.paths.chkszNetease}?id=${id}&level=${level}&apikey=${encodeURIComponent(CHKSZ_CONFIG.apikey)}`;
    const resp = await httpFetch(url, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });
    if (resp.statusCode !== 200 || resp.body.code !== 200 || !resp.body.data?.url) {
        throw new Error(`chksz网易失败(${resp.statusCode}): ${resp.body?.msg || '未返回url'}`);
    }
    return { url: resp.body.data.url, lyric: null, cover: resp.body.data.picUrl || null };
}

async function getTxChkszUrl(musicInfo, quality) {
    const size = CHKSZ_QQ_SIZE_MAP[quality];
    if (!size) throw new Error('chksz不支持该品质');
    const mid = musicInfo.songmid || musicInfo.id;
    if (!mid) throw new Error('缺少QQ mid');
    const url = `https://${URL_CONFIG.domains.chkszNew}${URL_CONFIG.paths.chkszQQ}?mid=${mid}&size=${size}&type=json&apikey=${encodeURIComponent(CHKSZ_CONFIG.apikey)}`;
    const resp = await httpFetch(url, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });
    if (resp.statusCode !== 200 || resp.body.code !== 200 || !resp.body.url) {
        throw new Error(`chksz QQ失败(${resp.statusCode}): ${resp.body?.msg || '未返回url'}`);
    }
    return { url: resp.body.url, lyric: resp.body.lrc || null, cover: resp.body.cover || null };
}

async function getWyGDUrl(id, q) {
    const br = GD_BR_MAP[q] || '320';
    const url = buildUrl('gdStudio', 'gdApi', `&${URL_CONFIG.gdParams}&types=url&source=netease&id=${id}&br=${br}`);
    let resp = await httpFetch(url, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });
    if (q === 'hires' && (resp.statusCode !== 200 || !resp.body.url)) {
        const fallbackUrl = buildUrl('gdStudio', 'gdApi', `&${URL_CONFIG.gdParams}&types=url&source=netease&id=${id}&br=740`);
        resp = await httpFetch(fallbackUrl, { headers: { 'User-Agent': 'LX-Music-Mobile' }, timeout: 8000 });
    }
    if (resp.statusCode !== 200 || !resp.body.url) {
        throw new Error(`GD接口状态${resp.statusCode}，未返回音频`);
    }
    return { url: resp.body.url, lyric: null, cover: null };
}

// 自建后端接口（通用）
async function getUrlFromBackend(source, musicInfo, quality) {
    const backendSource = SOURCE_MAP[source] || source;
    const baseUrl = buildUrl('primary', 'backend');
    const params = {};
    if (backendSource === 'kg') {
        const types = musicInfo._types || {};
        params.source = 'kg';
        params.quality = quality || '';
        params.songmid = musicInfo.songmid || musicInfo.id || '';
        params.albumId = musicInfo.albumId || '';
        params.mainHash = musicInfo.hash || '';
        if (types[quality]?.hash) params.hash = types[quality].hash;
    } else {
        params.source = backendSource;
        params.name = musicInfo.name || '';
        params.singer = musicInfo.singer || '';
        params.songmid = musicInfo.songmid || musicInfo.id || '';
        params.interval = musicInfo.interval || '';
        params.albumName = musicInfo.albumName || musicInfo.album || '';
        params.quality = quality || '';
    }
    const query = Object.keys(params).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');
    const url = `${baseUrl}?${query}`;
    const resp = await httpFetch(url, { method: 'GET', timeout: 8000 });

    if (resp.statusCode !== 200) throw new Error(`后端接口状态${resp.statusCode}`);

    const data = resp.body;
    if (data.code !== 200) throw new Error(data.msg || '后端无可用链接');

    // 汽水音乐专用分支 —— 抖音加密流
    if (backendSource === 'qs') {
        const d = data.data || {};
        let streamUrl = d.url || '';

        if (streamUrl && d.key && !/[?&]key=/.test(streamUrl)) {
            streamUrl += (streamUrl.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(d.key);
        }

        if (!streamUrl) streamUrl = d.source_url || '';
        if (!streamUrl) throw new Error('汽水后端未返回流媒体链接');

        return {
            url: streamUrl,
            lyric: d.lyric || d.lrc || null,
            cover: d.cover || d.picture || d.album_pic || null,
        };
    }

    if (!data.url) throw new Error(data.msg || '后端无可用链接');
    const finalUrl = processKwEncryptedUrl(data, backendSource);
    return { url: finalUrl, lyric: data.lrc || null, cover: data.picture || null };
}

// -------------------- 核心：获取音乐URL --------------------
async function fetchMusicUrl(source, musicInfo, quality) {
    const id = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id;
    if (!id) throw new Error('缺少 songId');
    let actualQuality = mapQuality(quality, MUSIC_QUALITIES[source] || ['128k','320k','flac']);

    if (source === 'kw' && !KW_DECRYPT_PROXY.allowEncryptedLossless) {
        actualQuality = mapQuality(quality, ['128k','320k','flac']);
    }

    let result = { url: '', lyric: null, cover: null };
    let lastError = '';
    const chkszEnabled = !!(CHKSZ_CONFIG.apikey && CHKSZ_CONFIG.apikey.trim());

    // --- 酷我音乐 ---
    if (source === 'kw') {
        // 统一走本站取链：音质兜底、短链签名、加密解密都在服务端完成，
        // 插件里不再直连酷我，避免本地链路失效时整首放不出来。
        try {
            result = await getUrlFromBackend('kw', musicInfo, actualQuality);
        } catch (e) {
            lastError = `酷我取链失败: ${e.message}`;
        }
    }
    // --- 网易云音乐 ---
    else if (source === 'wy') {
        if (chkszEnabled && CHKSZ_CONFIG.enableNetease) {
            try {
                result = await getWyChkszUrl(id, actualQuality);
            } catch (e) {
                lastError = `chksz网易失败: ${e.message}`;
            }
        }

        if (!result.url) {
            try {
                result = await getUrlFromBackend('wy', musicInfo, actualQuality);
            } catch (e) {
                lastError = `后端聚合失败: ${e.message}`;
            }
        }

        if (!result.url && GD_SUPPORTED_QUALITIES.has(actualQuality)) {
            try {
                result = await getWyGDUrl(id, actualQuality);
            } catch (e) {
                lastError = `GD接口失败: ${e.message}`;
            }
        }
    }
    // --- QQ 音乐 ---
    else if (source === 'tx') {
        if (chkszEnabled && CHKSZ_CONFIG.enableQQ) {
            try {
                result = await getTxChkszUrl(musicInfo, actualQuality);
            } catch (e) { lastError = `chksz QQ失败: ${e.message}`; }
        }

        if (!result.url) {
            try {
                result = await getUrlFromBackend(source, musicInfo, actualQuality);
            } catch (e) { lastError = `后端失败: ${e.message}`; }
        }

        if (!result.url) {
            lastError = 'QQ 音乐音源部分时段不可用（上游接口收紧），会尽量维持；'
                + '建议优先使用网易云 / 酷狗 / 酷我 / 咪咕'
                + (lastError ? `｜${lastError}` : '');
        }
    }
    // --- 汽水音乐 ---
    else if (source === 'qs') {
        try {
            result = await getUrlFromBackend('qs', musicInfo, actualQuality);
        } catch (e) {
            lastError = `汽水后端失败: ${e.message}`;
        }
    }
    // --- 其他平台 ---
    else {
        try {
            result = await getUrlFromBackend(source, musicInfo, actualQuality);
        } catch (e) { lastError = `后端失败: ${e.message}`; }
    }

    extraCache.set(id, { lyric: result.lyric, cover: result.cover });

    const trimmedUrl = typeof result.url === 'string' ? result.url.trim() : '';
    if (typeof result.url !== 'string' || trimmedUrl.length < 1 || !trimmedUrl.match(/^https?:\/\//i)) {
        throw new Error(lastError || '获取播放链接失败');
    }

    return trimmedUrl;
}

// -------------------- 更新检查 --------------------
async function checkUpdate() {
    // 连不上更新服务时给用户一个明确提示，避免静默失败让人误以为已是最新。
    const manualUpdateUrl = 'https://' + URL_CONFIG.domains.primary + URL_CONFIG.paths.update;
    const alertManual = () => {
        try {
            send(EVENT_NAMES.updateAlert, {
                log: '无法连接到服务器，请手动查看更新',
                updateUrl: manualUpdateUrl
            });
        } catch (_) {}
    };
    try {
        const resp = await httpFetch(
            buildUrl('primary', 'version') + '?ver=' + encodeURIComponent(SCRIPT_VERSION),
            { timeout: 5000 }
        );
        if (resp.statusCode === 200 && resp.body && resp.body.update_url) {
            send(EVENT_NAMES.updateAlert, {
                log: resp.body.changelog || resp.body.message || `发现新版本 ${resp.body.version || ''}`,
                updateUrl: resp.body.update_url
            });
        } else if (resp.statusCode !== 200) {
            // 服务返回异常状态（5xx 等），同样视为更新服务不可用
            alertManual();
        }
    } catch (e) {
        // 网络层连不上（DNS / 超时 / 拿不到令牌）时提示手动查看更新
        alertManual();
    }
}

// -------------------- 启动连通性自检 --------------------
// 启动时并行探测配置里的所有域名，把状态/耗时直接打到日志，方便排查 DNS 与网络问题。
// 用裸 request（不带令牌），只测连通性；成功失败都不影响插件初始化。
async function probeDomains() {
    const entries = Object.keys(URL_CONFIG.domains).map((key) => [key, URL_CONFIG.domains[key]]);
    const tasks = entries.map(([key, host]) => new Promise((resolve) => {
        const url = `https://${host}/`;
        const t0 = Date.now();
        let done = false;
        let timer = null;
        const finish = (line) => {
            if (done) return;
            done = true;
            if (timer) { try { clearTimeout(timer); } catch (e) {} }
            try { console.log(line); } catch (e) {}
            resolve(line);
        };
        try { timer = setTimeout(() => finish(`[星海连通性] ${key}(${host}): 超时(>3.5s)`), 3500); } catch (e) {}
        request(url, { method: 'GET', timeout: 3000, headers: { 'User-Agent': 'lx-music' } }, (err, resp) => {
            const ms = Date.now() - t0;
            if (err) return finish(`[星海连通性] ${key}(${host}): 失败 - ${err.message || err} (${ms}ms)`);
            finish(`[星海连通性] ${key}(${host}): HTTP ${resp && resp.statusCode} (${ms}ms)`);
        });
    }));
    try { await Promise.all(tasks); } catch (e) {}
}

// -------------------- 事件处理 --------------------
on(EVENT_NAMES.request, async ({ action, source, info }) => {
    if (!source || !MUSIC_QUALITIES[source]) throw new Error(`不支持的音乐源: ${source}`);

    if (action === 'musicUrl') {
        if (!info?.musicInfo || !info.type) throw new Error('参数不完整');
        return fetchMusicUrl(source, info.musicInfo, info.type);
    }

    const id = info?.musicInfo?.hash ?? info?.musicInfo?.songmid ?? info?.musicInfo?.id;
    const cached = extraCache.get(id);
    if (action === 'lyric') return cached?.lyric ? { lyric: cached.lyric, tlyric: '' } : null;
    if (action === 'pic') return cached?.cover || null;
    throw new Error(`不支持的操作: ${action}`);
});

// -------------------- 启动 --------------------
(async () => {
    deviceId = generateDeviceId();
    clientHeader = buildClientHeader();
    ensureTokenFresh();
    availablePlatforms = ['wy', 'tx', 'kg', 'kw', 'mg', 'qs'];
    const sources = {};
    availablePlatforms.forEach(p => { sources[p] = { name: PLATFORM_NAMES[p], type: 'music', actions: ['musicUrl', 'lyric', 'pic'], qualitys: MUSIC_QUALITIES[p] }; });
    send(EVENT_NAMES.inited, { openDevMode: false, status: true, sources });
    probeDomains();
    fetchIp();
    checkUpdate();
})();
/* ===== END xinghai ===== */
    },
  },
  {
    id: "qdy",
    name: "QDY音源",
    fn: function (globalThis, document) {
/* ===== BEGIN qdy (QDY音源) ===== */
/*!
 * @name 全豆要[聚合音源]
 * @description 迭代9.3版本，聚合 星海/溯音/念心/长青/歌一刀专属汽水音乐，多链路自动回退
 * @version 9.3 93特供版 DeepSeek优化
 * @author 全豆要 and Gemini优化 Toskysun去混淆 TZB679兼容性处理
 * @contribution DeepSeek优化
 */

// --- 常量定义 ---
const CACHE_TTL_MS = 21600000;        // 6小时
const CACHE_MAX_SIZE = 500;
const HTTP_URL_REGEX = /^https?:\/\//i;

// API 端点
const XINGHAI_MAIN_API = "https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light";
const XINGHAI_BACKUP_API = "https://music-dl.sayqz.com/api/";
const SUYIN_QQ_API = "https://oiapi.net/api/QQ_Music";
const SUYIN_QQ_KEY = "oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575";
const SUYIN_163_API = "https://oiapi.net/api/Music_163";
const SUYIN_KUWO_API = "https://oiapi.net/api/Kuwo";
const SUYIN_MIGU_API = "https://api.xcvts.cn/api/music/migu";

// Huibq / 聆川 API（需自行配置有效地址与密钥）
const HUIBQ_API = "https://api.huibq.com/api";           // 请替换为实际地址
const HUIBQ_REQUEST_KEY = "your_key_here";               // 请替换为实际密钥
const LINGCHUAN_API = "https://api.lingchuan.com/v1";    // 请替换为实际地址

// 长青SVIP URL模板
const CHANGQING_URL_TEMPLATES = {
  tx: "http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}",
  wy: "http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}",
  kw: "https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}",
  kg: "https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}",
  mg: "https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}"
};

// 念心SVIP URL模板
const NIANXIN_URL_TEMPLATES = {
  tx: "https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3",
  wy: "http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3",
  kw: "http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3",
  kg: "https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3",
  mg: "http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3"
};

// 汽水VIP
const QISHUI_SOURCE_ID = "qsvip";
const QISHUI_SOURCE_NAME = "汽水VIP";
const QISHUI_API_HTTPS = "https://api.vsaa.cn/api/music.qishui.vip";
const QISHUI_API_HTTP = "http://api.vsaa.cn/api/music.qishui.vip";
const QISHUI_PROXY_API = "https://proxy.qishui.vsaa.cn/qishui/proxy";

// 各平台支持的音质列表
const PLATFORM_QUALITIES = {
  wy: ["24bit", "flac", "320k", "192k", "128k"],
  tx: ["24bit", "flac", "320k", "192k", "128k"],
  kw: ["24bit", "flac", "320k", "192k", "128k"],
  kg: ["24bit", "flac", "320k", "192k", "128k"],
  mg: ["24bit", "flac", "320k", "192k", "128k"]
};

// 平台ID映射到星海主API名称
const PLATFORM_TO_XINGHAI = {
  wy: "netease",
  tx: "tencent",
  kw: "kuwo",
  kg: "kugou",
  mg: "migu"
};

// 音质到星海主API码率参数
const QUALITY_TO_BR = {
  "128k": "128",
  "192k": "192",
  "320k": "320",
  flac: "740",
  flac24bit: "999",
  "24bit": "999"
};

// 平台ID映射到星海备API名称
const PLATFORM_TO_XINGHAI_BACKUP = {
  wy: "netease",
  tx: "qq",
  kw: "kuwo"
};

// 音质到溯音QQ码率参数
const QUALITY_TO_SUYIN_QQ_BR = {
  "128k": 7,
  "320k": 5,
  flac: 4,
  hires: 3,
  atmos: 2,
  master: 1,
  "24bit": 1
};

// 音质到溯音酷我码率参数
const QUALITY_TO_KUWO_BR = {
  flac: 1,
  "320k": 5,
  "128k": 7,
  "24bit": 1
};

// 高品质音质集合
const HIRES_QUALITY_SET = new Set(["24bit", "flac", "flac24bit", "hires", "master", "atmos"]);

// 音质优先级（用于选择最接近请求质量的可用音质）
const QUALITY_PRIORITY = ["flac24bit", "flac", "320k", "192k", "128k"];

// URL缓存（简单的Map，按写入顺序淘汰最早条目）
const urlCache = new Map();

const { EVENT_NAMES, request, on, send } = globalThis.lx;

// --- 辅助函数 ---

/**
 * 发起HTTP请求，返回 Promise<{statusCode, headers, body}>
 */
function httpRequest(url, options = { method: "GET" }) {
  return new Promise((resolve, reject) => {
    request(url, { timeout: 2000, ...options }, (err, res) => {
      if (err) return reject(new Error(`请求错误: ${err.message}`));
      let body = res?.body;
      if (typeof body === "string") {
        const trimmed = body.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith('"')) {
          try {
            body = JSON.parse(trimmed);
          } catch (e) { /* 保持原始字符串 */ }
        }
      }
      resolve({
        statusCode: res?.statusCode ?? 0,
        headers: res?.headers || {},
        body
      });
    });
  });
}

/**
 * GET请求，自动拼接查询参数，返回响应body（已解析）
 */
async function httpGet(url, params = {}) {
  const queryStr = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  const fullUrl = url + (queryStr ? (url.includes("?") ? "&" : "?") + queryStr : "");
  const res = await httpRequest(fullUrl, { method: "GET", timeout: 2000 });
  if (res.statusCode >= 400) throw new Error(`HTTP错误: ${res.statusCode}`);
  return res.body;
}

/**
 * POST请求，body为JSON，返回响应body
 */
async function httpPost(url, body = {}, timeout = 5000) {
  const res = await httpRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    timeout
  });
  if (res.statusCode >= 400) throw new Error(`HTTP错误: ${res.statusCode}`);
  return res.body;
}

/**
 * 带fallback的GET请求（汽水VIP自动尝试https/http）
 */
async function httpGetWithFallback(url, params = {}, timeout = 5000) {
  const urls = url === QISHUI_API_HTTPS ? [QISHUI_API_HTTPS, QISHUI_API_HTTP] : [url];
  let lastError = null;
  for (const u of urls) {
    try {
      const fullUrl = u + buildQueryString(params);
      const res = await httpRequest(fullUrl, { method: "GET", timeout });
      if (res.statusCode >= 400) throw new Error(`HTTP ${res.statusCode}`);
      return res.body;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("汽水VIP请求失败");
}

/**
 * 构建查询字符串（不带问号，仅参数部分）
 */
function buildQueryString(params = {}) {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? "?" + parts.join("&") : "";
}

/**
 * 标准化音质字符串（低/标准/无损）
 */
function normalizeQuality(quality) {
  const q = String(quality || "").toLowerCase();
  if (q === "128k") return "low";
  if (q === "320k") return "standard";
  if (q === "flac" || q === "flac24bit") return "lossless";
  return "128k";
}

/**
 * 从支持的音质列表中选择最接近请求音质的实际可用音质
 */
function selectQuality(requestedQuality, supportedQualities) {
  if (requestedQuality === "24bit") return "24bit"; 
  const requested = String(requestedQuality || "128k").toLowerCase();
  if (supportedQualities.includes(requested)) return requested;
  const idx = QUALITY_PRIORITY.indexOf(requested);
  const start = idx >= 0 ? idx : QUALITY_PRIORITY.length - 1;
  for (let i = start; i < QUALITY_PRIORITY.length; i++) {
    if (supportedQualities.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  }
  for (let i = QUALITY_PRIORITY.length - 1; i >= 0; i--) {
    if (supportedQualities.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  }
  return supportedQualities[0] || "128k";
}

/**
 * 将音质转换为网易云/长青/念心所需的level格式
 */
function qualityToNetease(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac" || q === "flac24bit" || q === "hires" || q === "master" || q === "atmos") return "lossless";
  if (q === "320k" || q === "192k") return "exhigh";
  return "standard";
}

/**
 * 将音质转换为溯音QQ码率参数
 */
function qualityToSuyinQQ(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac24bit") return "hires";
  if (q === "192k") return "320k";
  return QUALITY_TO_SUYIN_QQ_BR[q] ? q : "128k";
}

/**
 * 获取移动端User-Agent
 */
function getMobileUserAgent() {
  return "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
}

/**
 * 从歌曲信息中提取各种可能的ID
 */
function getSongId(songInfo) {
  return (songInfo?.id || songInfo?.songmid || songInfo?.songId || songInfo?.hash || songInfo?.rid || songInfo?.mid || songInfo?.strMediaMid || songInfo?.mediaId || "").toString();
}

/**
 * 获取歌曲的hash或mid（优先hash）
 */
function getHashOrMid(songInfo) {
  return songInfo?.hash ?? songInfo?.songmid ?? songInfo?.id ?? null;
}

/**
 * 获取QQ音乐歌曲ID（区分mid和songid）
 */
function getQQSongId(songInfo) {
  const mid = songInfo?.meta?.qq?.mid || songInfo?.meta?.mid || songInfo?.songmid ||
    (typeof songInfo?.id === "string" && !/^\d+$/.test(songInfo.id) ? songInfo.id : null);
  if (mid) return { type: "mid", value: mid };
  const songid = songInfo?.meta?.qq?.songid || songInfo?.meta?.songid ||
    (typeof songInfo?.id === "number" ? songInfo.id :
      (typeof songInfo?.id === "string" && /^\d+$/.test(songInfo.id) ? Number(songInfo.id) : null));
  if (songid) return { type: "songid", value: songid };
  return null;
}

/**
 * 标准化歌曲信息（供汽水VIP搜索使用）
 */
function normalizeSongInfo(raw) {
  const id = raw?.id || raw?.vid ? String(raw.id || raw.vid) : "";
  return {
    id,
    songmid: id,
    hash: id,
    name: raw?.name ? String(raw.name) : "未知歌曲",
    singer: raw?.artists ? String(raw.artists) : "未知歌手",
    albumName: raw?.album ? String(raw.album) : "",
    duration: raw?.duration ? Math.floor(Number(raw.duration) / 1000) : 0,
    pic: raw?.cover || raw?.pic ? String(raw.cover || raw.pic) : "",
    _raw: raw || {}
  };
}

/**
 * 获取响应数据中的第一条记录
 */
function getFirstData(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data[0] || null;
  if (data && typeof data === "object" && data[0]) return data[0];
  return null;
}

/**
 * 标准化关键词（去除括号、空格、特殊字符，转小写）
 */
function normalizeKeyword(keyword) {
  if (!keyword) return "";
  return String(keyword)
    .replace(/\(\s*Live\s*\)/gi, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, "")
    .replace(/[^\w\u4e00-\u9fa5]/g, "")
    .trim()
    .toLowerCase();
}

/**
 * 标题模糊匹配（双向包含）
 */
function titleMatch(a, b) {
  const na = normalizeKeyword(a);
  const nb = normalizeKeyword(b);
  if (!na || !nb) return true;
  return na.includes(nb) || nb.includes(na);
}

/**
 * 构建搜索关键词列表（标题+专辑、标题+歌手、仅标题）
 */
function buildSearchKeywords(songInfo) {
  const keywords = [];
  const name = songInfo?.name || "";
  const album = songInfo?.albumName || songInfo?.album || "";
  const singer = songInfo?.singer || "";
  if (name && album) {
    const kw = normalizeKeyword(name + album);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name && singer) {
    const kw = normalizeKeyword(name + singer);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name) {
    const kw = normalizeKeyword(name);
    if (kw) keywords.push({ keyword: kw, strict: false });
  }
  return keywords;
}

/**
 * 歌曲信息匹配（用于溯音酷我）
 */
function songInfoMatch(responseData, songInfo) {
  const song = responseData?.song || responseData?.data?.song || "";
  const singer = responseData?.singer || responseData?.data?.singer || "";
  const album = responseData?.album || responseData?.data?.album || "";
  if (!titleMatch(song, songInfo?.name || "")) return false;
  if (songInfo?.singer && singer && !titleMatch(singer, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && album && !titleMatch(album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

/**
 * 歌曲标题匹配（用于溯音咪咕）
 */
function songTitleMatch(responseData, songInfo) {
  if (!titleMatch(responseData?.title || "", songInfo?.name || "")) return false;
  if (songInfo?.singer && responseData?.artist && !titleMatch(responseData.artist, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && responseData?.album && !titleMatch(responseData.album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

/**
 * 从消息文本中解析歌曲信息（歌名/歌手/专辑）
 */
function parseMessageSongInfo(message) {
  if (!message) return null;
  const result = {};
  const lines = String(message).split("\n");
  for (const line of lines) {
    if (line.startsWith("歌名：")) result.song = line.replace("歌名：", "").trim();
    if (line.startsWith("歌手：")) result.singer = line.replace("歌手：", "").trim();
    if (line.startsWith("专辑：")) result.album = line.replace("专辑：", "").trim();
  }
  return result.song ? result : null;
}

/**
 * 验证URL合法性
 */
function validateUrl(url, sourceName) {
  if (!url || typeof url !== "string") throw new Error(`${sourceName}返回空URL`);
  if (!HTTP_URL_REGEX.test(url.trim())) throw new Error(`${sourceName}非法URL格式`);
  return url;
}

// --- 缓存相关 ---
function buildCacheKey(prefix, songInfo, quality = "") {
  const name = songInfo?.name || "";
  const singer = songInfo?.singer || "";
  const album = songInfo?.albumName || songInfo?.album || "";
  // 简单拼接，Map大小有限，无需哈希
  return `${prefix}_${name}_${singer}_${album}_${quality}`;
}

function getCachedUrl(cacheKey) {
  const entry = urlCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.timestamp >= CACHE_TTL_MS) {
    urlCache.delete(cacheKey);
    return null;
  }
  return entry.url;
}

function setCachedUrl(cacheKey, url) {
  urlCache.set(cacheKey, { url, timestamp: Date.now() });
  if (urlCache.size > CACHE_MAX_SIZE) {
    const oldestKey = urlCache.keys().next().value;
    if (oldestKey !== undefined) urlCache.delete(oldestKey);
  }
}

// --- 各音源获取URL的具体实现 ---

/* 星海主 */
async function xinghaiMainGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI[platform];
  if (!source) throw new Error("星海主API不支持该平台");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("缺少songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  const br = QUALITY_TO_BR[selectedQuality];
  if (!br) throw new Error("星海主API音质映射失败");
  const url = `${XINGHAI_MAIN_API}&types=url&source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}&br=${br}`;
  const res = await httpRequest(url, { method: "GET", headers: { "User-Agent": "LX-Music-Mobile", Accept: "application/json" } });
  const body = res.body;
  if (!body || typeof body !== "object" || !body.url) throw new Error(body?.message || "星海主API未返回可用URL");
  return body.url;
}

/* 星海备 */
async function xinghaiBackupGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI_BACKUP[platform];
  if (!source) throw new Error("星海备API不支持该平台");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("缺少songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  return `${XINGHAI_BACKUP_API}?source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}&type=url&br=${encodeURIComponent(selectedQuality)}`;
}

/* Huibq */
async function huibqGetUrl(platform, songId, quality, songInfo) {
  if (!HUIBQ_API || !HUIBQ_REQUEST_KEY) throw new Error("Huibq未配置");
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error("Huibq缺少hash/songmid");
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = `${HUIBQ_API}/url/${platform}/${encodeURIComponent(hashOrMid)}/${encodeURIComponent(selectedQuality)}`;
  const res = await httpRequest(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent(), "X-Request-Key": HUIBQ_REQUEST_KEY }
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error("Huibq返回无效");
  switch (Number(body.code)) {
    case 0:
      if (!body.url) throw new Error("Huibq返回空URL");
      return body.url;
    case 1: throw new Error("Huibq block ip");
    case 2: throw new Error("Huibq get music url failed");
    case 4: throw new Error("Huibq too many requests");
    case 5: throw new Error("Huibq param error");
    case 6: throw new Error("Huibq internal server error");
    default: throw new Error(body.message || "Huibq unknown error");
  }
}

/* 聆川 */
async function lingchuanGetUrl(platform, songId, quality, songInfo) {
  if (!LINGCHUAN_API) throw new Error("聆川未配置");
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error("聆川缺少hash/songmid");
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = `${LINGCHUAN_API}/url?source=${encodeURIComponent(platform)}&songId=${encodeURIComponent(hashOrMid)}&quality=${encodeURIComponent(selectedQuality)}`;
  const res = await httpRequest(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent() },
    follow_max: 5
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error("聆川返回无效");
  switch (Number(body.code)) {
    case 200:
      if (!body.url) throw new Error("聆川返回空URL");
      return body.url;
    case 403: throw new Error("聆川403 forbidden");
    case 429: throw new Error("聆川429 rate limit");
    case 500: throw new Error(`聆川500 ${body.message || "server error"}`);
    default: throw new Error(body.message || "聆川未知错误");
  }
}

/* 溯音QQ */
async function suyinQQGetUrl(songInfo, quality) {
  const qqId = getQQSongId(songInfo);
  if (!qqId) throw new Error("溯音QQ缺少songmid/id");
  const normalizedQuality = qualityToSuyinQQ(quality);
  const startBr = QUALITY_TO_SUYIN_QQ_BR[normalizedQuality] || QUALITY_TO_SUYIN_QQ_BR["128k"];
  const brList = [startBr, 4, 5, 7]
    .filter((val, idx, arr) => arr.indexOf(val) === idx && val >= startBr)
    .sort((a, b) => a - b);
  let lastError = null;
  for (const br of brList) {
    try {
      const reqParams = { key: SUYIN_QQ_KEY, type: "json", br, n: 1 };
      if (qqId.type === "mid") reqParams.mid = qqId.value;
      else reqParams.songid = qqId.value;
      const res = await httpGet(SUYIN_QQ_API, reqParams);
      if (res?.music) return res.music;
      if (res?.url) return res.url;
      if (res?.message) {
        const match = String(res.message).match(/音频链接[：:](.+?)(?:\n|$)/);
        if (match && match[1]) return match[1].trim();
      }
      throw new Error("溯音QQ未找到音频链接");
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`溯音QQ全部音质尝试失败: ${lastError?.message || "unknown"}`);
}

/* 溯音163 */
async function suyin163GetUrl(songInfo) {
  const id = songInfo?.songmid || songInfo?.id;
  if (!id) throw new Error("溯音163缺少songmid/id");
  const res = await httpGet(SUYIN_163_API, { id });
  if (res?.code === 0 && res?.data) {
    const item = Array.isArray(res.data) ? res.data[0] : res.data;
    if (item?.url) return item.url;
  }
  throw new Error("溯音163获取失败");
}

/* 溯音酷我（搜索） */
async function suyinKuwoSearch(keyword, br, songInfo = null) {
  const res = await httpGet(SUYIN_KUWO_API, { msg: keyword, n: 1, br });
  if (res?.data?.url) {
    if (songInfo && !songInfoMatch(res, songInfo)) throw new Error("溯音酷我歌曲信息不匹配");
    return res.data.url;
  }
  if (res?.message) {
    const match = String(res.message).match(/音乐链接[：:](\S+)/);
    if (match && match[1]) {
      if (songInfo) {
        const parsed = parseMessageSongInfo(res.message);
        if (parsed && !songInfoMatch(parsed, songInfo)) throw new Error("溯音酷我歌曲信息不匹配");
      }
      return match[1];
    }
  }
  throw new Error("溯音酷我未找到链接");
}

async function suyinKuwoGetUrl(songInfo, quality) {
  if (!songInfo?.name) throw new Error("溯音酷我需要歌曲名");
  const cacheKey = buildCacheKey("kw", songInfo, quality);
  const cached = getCachedUrl(cacheKey);
  if (cached) return cached;
  const selectedQuality = selectQuality(quality, ["flac", "320k", "128k"]);
  const br = QUALITY_TO_KUWO_BR[selectedQuality] || 1;
  const keywords = buildSearchKeywords(songInfo);
  let lastError = null;
  for (const item of keywords) {
    try {
      const url = await suyinKuwoSearch(item.keyword, br, item.strict ? songInfo : null);
      if (url) {
        setCachedUrl(cacheKey, url);
        return url;
      }
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`溯音酷我失败: ${lastError?.message || "unknown"}`);
}

/* 溯音咪咕 */
async function suyinMiguGetUrl(songInfo) {
  if (!songInfo?.name) throw new Error("溯音咪咕需要歌曲名");
  const cacheKey = buildCacheKey("mg", songInfo);
  const cached = getCachedUrl(cacheKey);
  if (cached) return cached;
  const keywords = buildSearchKeywords(songInfo);
  let lastError = null;
  for (const item of keywords) {
    try {
      const res = await httpGet(SUYIN_MIGU_API, { gm: item.keyword, n: 1, num: 1, type: "json" });
      if (res?.code === 200 && res?.musicInfo) {
        if (item.strict && !songTitleMatch(res, songInfo)) throw new Error("溯音咪咕歌曲信息不匹配");
        setCachedUrl(cacheKey, res.musicInfo);
        return res.musicInfo;
      }
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`溯音咪咕失败: ${lastError?.message || "unknown"}`);
}

/* 溯音统一入口 */
async function suyinGetUrl(platform, songId, quality, songInfo) {
  switch (platform) {
    case "tx": return suyinQQGetUrl(songInfo, quality);
    case "wy": return suyin163GetUrl(songInfo);
    case "kw": return suyinKuwoGetUrl(songInfo, quality);
    case "mg": return suyinMiguGetUrl(songInfo);
    default: throw new Error("溯音不支持该平台");
  }
}

/* 长青SVIP */
async function changqingGetUrl(platform, songId, quality, songInfo) {
  const template = CHANGQING_URL_TEMPLATES[platform];
  if (!template) throw new Error("长青SVIP不支持该平台");
  const id = getPlatformSongId(platform, songInfo);
  if (!id) throw new Error("长青SVIP缺少songId");
  const level = qualityToNetease(quality);
  return template.replace("{id}", encodeURIComponent(String(id))).replace("{level}", encodeURIComponent(level));
}

/* 念心SVIP */
async function nianxinGetUrl(platform, songId, quality, songInfo) {
  const template = NIANXIN_URL_TEMPLATES[platform];
  if (!template) throw new Error("念心SVIP不支持该平台");
  const id = getPlatformSongId(platform, songInfo);
  if (!id) throw new Error("念心SVIP缺少songId");
  const level = qualityToNetease(quality);
  return template.replace("{id}", encodeURIComponent(String(id))).replace("{level}", encodeURIComponent(level));
}

/* 汽水VIP */
async function qishuiSearch(keyword, page = 1, pageSize = 30) {
  if (!keyword) return { isEnd: true, list: [] };
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, {
    act: "search", keywords: keyword, page, pagesize: pageSize, type: "music"
  }, 15000);
  const list = Array.isArray(res?.data?.lists) ? res.data.lists : [];
  const total = res?.data?.total ? Number(res.data.total) : list.length;
  return {
    isEnd: list.length < pageSize,
    list: list.map(normalizeSongInfo),
    total
  };
}

async function qishuiGetUrl(songInfo, quality) {
  const songId = getSongId(songInfo);
  if (!songId) throw new Error("汽水VIP缺少歌曲ID");
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, {
    act: "song", id: songId, quality: normalizeQuality(quality)
  }, 20000);
  const data = getFirstData(res);
  if (!data?.url) throw new Error("汽水VIP未返回可用URL");
  if (data.ekey) {
    const proxyRes = await httpPost(QISHUI_PROXY_API, {
      url: data.url, key: data.ekey, filename: data.filename || "KMusic", ext: data.fileExtension || "aac"
    }, 60000);
    if (Number(proxyRes?.code) === 200 && proxyRes?.url) return String(proxyRes.url);
    throw new Error("汽水VIP代理解密失败");
  }
  return String(data.url);
}

async function qishuiGetLyric(songInfo) {
  const songId = getSongId(songInfo);
  if (!songId) return { lyric: "" };
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, { act: "song", id: songId }, 15000);
  const data = getFirstData(res);
  return { lyric: data?.lyric ? String(data.lyric) : "" };
}

async function qishuiHandler(action, params = {}) {
  if (action === "musicSearch" || action === "search") {
    const keyword = params?.keyword ? String(params.keyword) : "";
    const page = params?.page ? Number(params.page) : 1;
    const pageSize = params?.pagesize ? Number(params.pagesize) : 30;
    return qishuiSearch(keyword, page, pageSize);
  }
  if (action === "musicUrl") {
    if (!params?.musicInfo) throw new Error("请求参数不完整");
    const url = await qishuiGetUrl(params.musicInfo, params.type);
    return validateUrl(url, "汽水VIP");
  }
  if (action === "lyric") return qishuiGetLyric(params?.musicInfo || {});
  throw new Error("action not support");
}

// --- 工具函数：获取平台对应的歌曲ID ---
function getPlatformSongId(platform, songInfo) {
  if (platform === "kg") return songInfo?.hash || songInfo?.songmid || songInfo?.id || songInfo?.rid || songInfo?.mid || null;
  if (platform === "tx") {
    const qqId = getQQSongId(songInfo);
    if (qqId?.value) return qqId.value;
  }
  return songInfo?.songmid || songInfo?.id || songInfo?.songId || songInfo?.rid || songInfo?.hash || null;
}

// --- 音源处理器注册表 ---
const SOURCE_HANDLERS = {
  xinghai: { name: "星海主", fn: xinghaiMainGetUrl },
  xinghaiBackup: { name: "星海备", fn: xinghaiBackupGetUrl },
  huibq: { name: "Huibq", fn: huibqGetUrl },
  lingchuan: { name: "聆川", fn: lingchuanGetUrl },
  suyinQQ: { name: "溯音QQ", fn: (platform, songId, quality, songInfo) => suyinGetUrl("tx", songId, quality, songInfo) },
  suyin163: { name: "溯音163", fn: (platform, songId, quality, songInfo) => suyinGetUrl("wy", songId, quality, songInfo) },
  suyinSearch: { name: "溯音搜索", fn: (platform, songId, quality, songInfo) => suyinGetUrl("kw", songId, quality, songInfo) },
  suyinMigu: { name: "溯音咪咕", fn: (platform, songId, quality, songInfo) => suyinGetUrl("mg", songId, quality, songInfo) },
  changqingVip: { name: "长青SVIP", fn: changqingGetUrl },
  nianxinVip: { name: "念心SVIP", fn: nianxinGetUrl }
};

// --- 构建音源链（按平台和是否高品质排序）---
function buildSourceChain(platform, isHires, quality) {
  const chain = [];
  // 基础链：星海主、Huibq、溯音各平台、聆川、长青、念心
  if (SOURCE_HANDLERS.xinghai) chain.push(SOURCE_HANDLERS.xinghai);
  if (SOURCE_HANDLERS.huibq) chain.push(SOURCE_HANDLERS.huibq);
  if (platform === "wy" && SOURCE_HANDLERS.suyin163) chain.push(SOURCE_HANDLERS.suyin163);
  if (platform === "tx" && SOURCE_HANDLERS.suyinQQ) chain.push(SOURCE_HANDLERS.suyinQQ);
  if (platform === "kw" && SOURCE_HANDLERS.suyinSearch) chain.push(SOURCE_HANDLERS.suyinSearch);
  if (platform === "mg" && SOURCE_HANDLERS.suyinMigu) chain.push(SOURCE_HANDLERS.suyinMigu);
  if (SOURCE_HANDLERS.lingchuan) chain.push(SOURCE_HANDLERS.lingchuan);
  if (SOURCE_HANDLERS.changqingVip) chain.push(SOURCE_HANDLERS.changqingVip);
  if (SOURCE_HANDLERS.nianxinVip) chain.push(SOURCE_HANDLERS.nianxinVip);
  return chain;
}

// --- 带fallback获取URL（并发前3个，失败后顺序剩余）---
async function getUrlWithFallback(platform, songInfo, quality) {
  if (!platform || typeof platform !== "string" || !PLATFORM_QUALITIES[platform]) {
    throw new Error("无效的平台参数");
  }
  if (!songInfo || typeof songInfo !== "object") {
    throw new Error("无效的歌曲信息");
  }
  const resolvedQuality = quality || "128k";
  const selectedQuality = selectQuality(resolvedQuality, PLATFORM_QUALITIES[platform]);
  const songId = getHashOrMid(songInfo);
  const isHires = HIRES_QUALITY_SET.has(resolvedQuality.toLowerCase());
  const chain = buildSourceChain(platform, isHires, selectedQuality);
  if (!chain.length) throw new Error("未找到可用fallback链");

  const errors = [];
  // 并发尝试前3个源
  const firstBatch = chain.slice(0, 3);
  if (firstBatch.length) {
    const results = await Promise.allSettled(firstBatch.map(handler =>
      handler.fn(platform, songId, selectedQuality, songInfo).then(url => validateUrl(url, handler.name))
    ));
    for (const result of results) {
      if (result.status === "fulfilled") return result.value;
      errors.push(result.reason?.message || "unknown");
    }
  }
  // 顺序尝试剩余源
  for (const handler of chain.slice(3)) {
    try {
      const url = await handler.fn(platform, songId, selectedQuality, songInfo);
      return validateUrl(url, handler.name);
    } catch (e) {
      errors.push(`${handler.name}: ${e.message}`);
    }
  }
  throw new Error(`所有源均失败: ${errors.join("; ")}`);
}

// --- 音源配置与注册 ---
const sourceConfig = {};
const PLATFORM_NAMES = {
  wy: "网易云音乐", tx: "QQ音乐", kw: "酷我音乐", kg: "酷狗音乐", mg: "咪咕音乐"
};
Object.keys(PLATFORM_QUALITIES).forEach(platform => {
  sourceConfig[platform] = {
    name: PLATFORM_NAMES[platform],
    type: "music",
    actions: ["musicUrl"],
    qualitys: PLATFORM_QUALITIES[platform]
  };
});
sourceConfig[QISHUI_SOURCE_ID] = {
  name: QISHUI_SOURCE_NAME,
  type: "music",
  actions: ["musicSearch", "musicUrl", "lyric"],
  qualitys: ["128k", "320k", "flac", "flac24bit"]
};

// --- 事件监听 ---
on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (source === QISHUI_SOURCE_ID) {
    return qishuiHandler(action, info);
  }
  if (action !== "musicUrl") {
    return Promise.reject(new Error("action not support"));
  }
  if (!info?.musicInfo) {
    return Promise.reject(new Error("请求参数不完整"));
  }
  return getUrlWithFallback(source, info.musicInfo, info.type || "128k")
    .then(url => Promise.resolve(url))
    .catch(err => Promise.reject(err));
});

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: sourceConfig
});

// 简单日志，供调试
console.log("全豆要聚合音源 v9.3 已加载");
/* ===== END qdy ===== */
    },
  },
  {
    id: "helloworld",
    name: "HelloWorld",
    fn: function (globalThis, document) {
/* ===== BEGIN helloworld (HelloWorld) ===== */
/*!
 * @name 𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ
 * @author hello world
 * @version 260925
 * @description 每天都要开心哦,无论如何...
 * 1004342496←有bug就说(应该没有🤓)或者催更
 */

const ENABLE_CACHE = true;
const CACHE_TTL = 20 * 60 * 1000;
const TIMEOUT = 10000;
const RACE_APIS = false;
const CONFIG = {
  kw: {
    name: '酷我音乐',
    apis: [
      {
        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
        idField: ['hash', 'songmid', 'rid', 'id'],
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0'
        },
        body: { source: 'kw', rid: '{id}', level: '{quality}' },
        urlField: ['data.url'],
        quality: {
          atmos: 'atmos',
          atmos_plus: 'atmos_plus',
          master: 'master'
        }
      },
{
  api: 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid={id}&br={quality}',
  idField: ['rid', 'hash', 'songId', 'id', 'songmid'],
  urlField: ['data.url'],
  quality: {
    '128k': '128kmp3',
    '320k': '320kmp3',
    flac: '2000kflac',
    flac24bit: '4000kflac',
    hires: '4000kflac',
    atmos: '20201kmflac',
    atmos_plus: '20501kmflac',
    master: '20900kmflac'
  },
  headers: {
    'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36'
        }
      }
    ]
  },
  kg: {
    name: '酷狗音乐',
    apis: [
      {
        api: 'http://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
        idField: ['hash', 'songmid', 'id', 'rid'],
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'X-Card-Key': '6C1F-53W0-GRKI-EVFG'
        },
        urlField: ['url', 'data.url'],
        quality: {
          '128k': '128k',
          '320k': '320k',
          flac: 'flac'
        }
      },
      {
        api: 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}',
        idField: ['hash', 'songmid', 'id', 'rid'],
        urlField: ['url'],
        quality: {
          '128k': '128k',
          '320k': '320k',
          flac: 'flac',
          hires: 'hires'
        },
        before: (() => {
          let deviceId = '', token = '', tokenTs = 0;
          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
          return (params) => {
            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
              try {
                if (globalThis.lx?.utils?.buffer?.from) {
                  const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                  token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');
                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
              } catch (e) { token = ''; }
              tokenTs = Date.now();
            }
            params.headers = params.headers || {};
            params.headers['X-Token'] = token;
            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
            return params;
          };
        })()
      },
      {
        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
        idField: ['hash', 'songmid', 'id', 'rid'],
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'kg', rid: '{id}', level: '{quality}' },
        urlField: ['data.url'],
        quality: {
          '128k': 'standard',
          '320k': 'exhigh',
          flac: 'lossless',
          hires: 'hires',
          atmos: 'atmos',
          master: 'clear'
        }
      }
    ]
  },
  tx: {
    name: 'QQ音乐',
    apis: [
      {
        api: 'http://103.79.184.97/api/music/url?source=tx&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
        idField: ['songmid', 'id', 'hash'],
        headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' },
        urlField: ['url', 'data.url'],
        quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' }
      },
      {
        api: 'https://yy.zddyr.top/lx/api/?source=tx&songmid={id}&quality={quality}',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['url'],
        quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
        before: (() => {
          let deviceId = '', token = '', tokenTs = 0;
          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
          return (params) => {
            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
              try {
                if (globalThis.lx?.utils?.buffer?.from) {
                  const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                  token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');
                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
              } catch (e) { token = ''; }
              tokenTs = Date.now();
            }
            params.headers = params.headers || {};
            params.headers['X-Token'] = token;
            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
            return params;
          };
        })()
      },
{
  api: 'https://tang.api.s01s.cn/music_open_api.php?mid={id}',
  idField: ['songmid', 'id', 'hash'],
  urlField: ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'],
  quality: {
    '128k': 'song_play_url_standard',
    '320k': 'song_play_url_hq',
    flac: 'song_play_url_sq',
    flac24bit: 'song_play_url_pq',
    atmos: 'song_play_url_pq'
  },
  after: (data) => {
    if (!data) throw new Error('tang 无响应');
    const fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'];
    for (const f of fields) {
      if (typeof data[f] === 'string' && data[f].trim()) return data[f].trim();
    }
    throw new Error('tang 无链接');
  }
},
      {
        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
        idField: ['songmid', 'id', 'hash'],
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'tx', rid: '{id}', level: '{quality}' },
        urlField: ['data.url'],
        quality: {
          '128k': 'standard',
          '320k': 'exhigh',
          flac: 'lossless',
          flac24bit: 'hires',
          hires: 'hires',
          atmos: '1999',
          atmos_plus: '2999',
          master: 'jymaster'
          }
        },
      {
        api: 'https://a.aa.cab/qq.music?msg={keyword}&n=1&type={quality}',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['data.music', 'playUrl', 'url', 'data.url'],
        quality: { '128k': '0', '320k': '1', flac: '4', master: '5' }
      }
    ]
  },
wy: {
  name: '网易云音乐',
  apis: [
    {
      api: 'https://c.wwwweb.top/music/url',
      idField: ['hash', 'songmid'],
      urlField: ['url'],
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'lx-music-desktop/2.10.1'
      },
      body: { source: 'wy', musicId: '{id}', quality: '{quality}' },
      quality: {
        '128k': '128k',
        '320k': '320k',
        flac: 'flac',
        flac24bit: 'flac24bit',
        hires: 'hires',
        atmos: 'atmos',
        master: 'master'
      },
      after: (data) => {
        if (data.code === 200 && data.url) return data.url;
        throw new Error(data.message || '无数据');
        }
      },
    {
  api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
  idField: ['songmid', 'id', 'hash'],
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
  body: { source: 'wy', rid: '{id}', level: '{quality}' },
  urlField: ['data.url'],
  quality: {
    '128k': 'standard',
    '320k': 'exhigh',
    flac: 'lossless',
    flac24bit: 'hires',
    hires: 'hires',
    atmos: 'jyeffect',
    master: 'jymaster'
        }
      },
    {
      api: 'https://yy.zddyr.top/lx/api/?source=wy&songmid={id}&quality={quality}',
      idField: ['hash', 'songmid', 'id'],
      urlField: ['url', 'data.url'],
      quality: {
        '128k': '128k',
        '320k': '320k',
        flac: 'flac',
        hires: 'hires'
      },
      before: (() => {
        let deviceId = '', token = '', tokenTs = 0;
        const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
        return (params) => {
          if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
          if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
            const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
            try {
              if (globalThis.lx?.utils?.buffer?.from) {
                const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');
              } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
            } catch (e) { token = ''; }
            tokenTs = Date.now();
          }
          params.headers = params.headers || {};
          params.headers['X-Token'] = token;
          params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
          return params;
        };
      })()
    },
    {
      api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}',
      idField: ['hash', 'songmid', 'id'],
      urlField: ['url'],
      quality: {
        '128k': 'standard',
        '320k': 'exhigh',
        flac: 'lossless',
        flac24bit: 'hires',
        hires: 'hires',
        master: 'jymaster',
        atmos: 'jyeffect'
      },
      after: (data) => {
        if (data.code === 200 && data.url) return data.url;
        throw new Error(data.message || 'mcp 无数据');
      }
    },
   {
  api: 'http://103.79.184.97/api/music/url?platform=wy&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
  idField: ['songmid', 'songId', 'id', 'hash'],
  urlField: ['url', 'data.url', 'data'],
  quality: {
    '128k': '128k',
    '320k': '320k',
    flac: 'flac',
    flac24bit: 'flac24bit',
    hires: 'hires'
  },
  headers: {
    'User-Agent': 'lx-music-mobile/2.0.0',
    'X-Card-Key': '6C1F-53W0-GRKI-EVFG'
  }
}
  ]
},
  mg: {
    name: '咪咕音乐',
    apis: [
      {
        api: 'https://yy.zddyr.top/lx/api/?source=migu&songmid={id}&quality={quality}',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['url', 'data.url'],
        quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
        before: (() => {
          let deviceId = '', token = '', tokenTs = 0;
          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
          return (params) => {
            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
              try {
                if (globalThis.lx?.utils?.buffer?.from) {
                  const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                  token = globalThis.lx.utils.buffer.bufToString(buf, 'base64');
                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
              } catch (e) { token = ''; }
              tokenTs = Date.now();
            }
            params.headers = params.headers || {};
            params.headers['X-Token'] = token;
            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
            return params;
          };
        })()
      },
      {
        api: 'https://oiapi.net/api/MiGu_Music?msg={keyword}&br={quality}&n=1',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['data.url', 'url'],
        quality: { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', hires: 'SQ' }
      }
    ]
  }
}
const { EVENT_NAMES, request, on, send } = globalThis.lx;
const cache = Object.create(null);
const sourceKeys = Object.keys(CONFIG);

const getCache = k => ENABLE_CACHE && cache[k]?.expire > Date.now() ? cache[k].data : (delete cache[k], null);
const setCache = (k, d) => ENABLE_CACHE && (cache[k] = { data: d, expire: Date.now() + CACHE_TTL });

const httpRequest = (url, options = {}) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('请求超时')), options.timeout || TIMEOUT);
  request(url, {
    method: options.method || 'GET',
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', ...options.headers },
    ...(options.body !== undefined ? { body: options.body } : {})
  }, (err, resp) => {
    clearTimeout(timer);
    if (err) return reject(err instanceof Error ? err : new Error(String(err)));
    if (!resp) return reject(new Error('空响应'));
    resolve({ body: resp.body, statusCode: resp.statusCode || resp.status || 200, url: resp.url });
  });
});

const getField = (obj, path) => path.split('.').reduce((val, p) => val == null ? undefined
  : Array.isArray(val) ? (/^\d+$/.test(p) ? val[+p] : val.map(v => v?.[p]).find(v => v != null && v !== ''))
  : val[p], obj);

const asUrl = v => typeof v === 'string' && /^(https?:)?\/\//.test(v.trim())
  ? (v.trim().startsWith('//') ? 'https:' + v.trim() : v.trim())
  : null;

const findUrl = (data, fields) => data == null ? null : asUrl(data) || fields.map(f => asUrl(getField(data, f))).find(Boolean) || null;

const getSongId = (info, fields) => fields.map(f => getField(info, f)).find(v => v !== undefined && v !== null && v !== '')?.toString() ?? '';

const qualitys = Object.create(null);
const sources = Object.create(null);
const idFieldsBySource = Object.create(null);
sourceKeys.forEach(s => {
  const apiList = CONFIG[s].apis || [];
  const qs = [...new Set(apiList.flatMap(a => Object.keys(a.quality || {})))];
  qualitys[s] = qs.reduce((acc, q) => (acc[q] = q, acc), {});
  sources[s] = { name: CONFIG[s].name, type: 'music', actions: ['musicUrl'], qualitys: qs };
  idFieldsBySource[s] = [...new Set(apiList.flatMap(a => a.idField || []))];
});
qualitys.local = {};
sources.local = { name: '本地音乐', type: 'music', actions: ['musicUrl', 'lyric', 'pic'], qualitys: [] };

const FALLBACK = {
  master: ['master', 'atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  atmos_plus: ['atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  atmos: ['atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  hires: ['hires', 'flac24bit', 'flac', '320k', '128k'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
  flac: ['flac', '320k', '128k'],
  '320k': ['320k', '128k'],
  '128k': ['128k'],
};

const substitute = (val, map) => typeof val === 'string'
  ? val.replace(/\{(id|quality|keyword)\}/g, (_, k) => map[k] ?? '')
  : Array.isArray(val) ? val.map(v => substitute(v, map))
  : val && typeof val === 'object' ? Object.fromEntries(Object.entries(val).map(([k, v]) => [k, substitute(v, map)]))
  : val;

const hasPlaceholder = (api, name) => [api.api, api.body, api.headers].some(v => v && JSON.stringify(v).includes(`{${name}}`));

const resolveRedirectUrl = (resp, baseUrl) => resp.url
  ? asUrl(resp.url) || (() => { try { return new URL(resp.url, baseUrl).href; } catch { return null; } })()
  : null;

const buildParams = (api, info, quality, keyword) => {
  const needsId = hasPlaceholder(api, 'id');
  const needsKeyword = hasPlaceholder(api, 'keyword');
  const id = needsId ? getSongId(info, api.idField) : '';
  if (needsId && !id) throw new Error('缺少id字段');
  if (needsKeyword && !keyword) throw new Error('缺少歌曲名');

  const map = { id, keyword, quality: api.quality ? api.quality[quality] : quality };
  let params = {
    url: substitute(api.api, map),
    headers: api.headers ? substitute(api.headers, map) : undefined,
    body: api.body ? substitute(api.body, map) : undefined
  };
  if (typeof api.before === 'function') params = api.before(params) || params;
  if (!params.url || /\{[^}]*\}/.test(params.url)) throw new Error('URL模板未配置');
  return params;
};

const runRaw = async (api, params) => {
  if (api.followRedirect === false) return params.url;
  const tryMethod = async method => {
    const r = await httpRequest(params.url, { method, headers: params.headers, timeout: api.timeout });
    if (r.statusCode >= 400) { const err = new Error(`状态码${r.statusCode}`); err.statusCode = r.statusCode; throw err; }
    return r;
  };
  const firstMethod = api.method || 'HEAD';
  let resp;
  try { resp = await tryMethod(firstMethod); }
  catch (e) { if (firstMethod === 'GET' || e.statusCode !== 405) throw e; resp = await tryMethod('GET'); }
  if ([301, 302, 303, 307, 308].includes(resp.statusCode)) {
    const abs = resolveRedirectUrl(resp, params.url);
    if (abs) return abs;
  }
  return params.url;
};

const runStandard = async (api, params) => {
  const resp = await httpRequest(params.url, {
    method: api.method || 'GET',
    headers: params.headers,
    body: params.body,
    timeout: api.timeout
  });
  if (api.followRedirect !== false && [301, 302, 303, 307, 308].includes(resp.statusCode)) {
    const abs = resolveRedirectUrl(resp, params.url);
    if (abs) return abs;
  }
  const direct = asUrl(resp.body);
  if (direct) return direct;
  const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body;
  const parsed = typeof api.after === 'function' ? api.after(data) : data;
  if (typeof parsed === 'string') { const u = asUrl(parsed); if (u) return u; }
  const result = findUrl(parsed, api.urlField || ['url', 'data.url', 'playUrl']);
  if (result) return result;
  throw new Error('响应中未找到有效链接');
};

const tryApi = async (s, info, quality) => {
  const apiList = CONFIG[s].apis;
  if (!apiList?.length) throw new Error('无API配置');
  const keyword = encodeURIComponent(info.name || info.songname || '');

  const run = async api => {
    const tag = api.api.split('?')[0].split('/').pop() || 'api';
    if (api.quality && !api.quality[quality]) throw new Error(`${tag}:不支持${quality}`);
    try {
      const params = buildParams(api, info, quality, keyword);
      return await (api.raw ? runRaw(api, params) : runStandard(api, params));
    } catch (e) {
      throw new Error(`${tag}:${e.message}`);
    }
  };

  if (RACE_APIS) {
    try { return await Promise.any(apiList.map(run)); }
    catch (agg) { throw new Error(`所有API均失败(${quality}) [${(agg.errors || [agg]).map(e => e.message || String(e)).join(' | ')}]`); }
  }

  const fails = [];
  for (const api of apiList) {
    try { return await run(api); } catch (e) { fails.push(e.message || String(e)); }
  }
  throw new Error(`所有API均失败(${quality}) [${fails.join(' | ')}]`);
};

const inflight = Object.create(null);

const apis = sourceKeys.reduce((acc, s) => {
  acc[s] = {
    async musicUrl(info, quality) {
      if (!info) throw new Error('缺少musicInfo');
      const identity = getSongId(info, idFieldsBySource[s]) || [info.name, info.singer || info.artist].filter(Boolean).join('-');
      const key = `${s}_${identity || `anon${Math.random().toString(36).slice(2)}`}_${quality}`;
      const cached = getCache(key);
      if (cached) return cached;
      if (inflight[key]) return inflight[key];

      const run = (async () => {
        const fails = [];
        for (const q of FALLBACK[quality] || [quality]) {
          if (!qualitys[s].hasOwnProperty(q)) continue;
          try {
            const result = await tryApi(s, info, q);
            if (result) { setCache(key, result); return result; }
          } catch (e) { fails.push(e.message || String(e)); }
        }
        throw new Error(fails.length ? fails.join(' || ') : '所有音质均失败');
      })();

      inflight[key] = run;
      try { return await run; } finally { delete inflight[key]; }
    }
  };
  return acc;
}, {});

on(EVENT_NAMES.request, ({ source, action, info } = {}) => {
  if (!apis[source] || action !== 'musicUrl') return Promise.reject('不支持');
  if (!qualitys[source]?.[info?.type]) return Promise.reject(`不支持的音质: ${info?.type}`);
  return apis[source].musicUrl(info.musicInfo, info.type).catch(e => Promise.reject(e.message));
});

send(EVENT_NAMES.inited, { openDevTools: false, sources });
/* ===== END helloworld ===== */
    },
  },
  {
    id: "huanyin",
    name: "幻音音源",
    fn: function (globalThis, document) {
/* ===== BEGIN huanyin (幻音音源) ===== */
/*!
 * @name 幻音音源
 * @version v3
 * @author 竹佀
 */

const { EVENT_NAMES, request, on, send } = globalThis.lx

const cache = new Map()

on(EVENT_NAMES.request, ({ source, action, info }) => {
  if (action === 'musicUrl') {
    return getMusicUrl(source, info)
  }
  
  if (action === 'search' && source === 'mg') {
    return searchMiguMusic(info)
  }
  
  return Promise.reject(new Error('不支持'))
})

async function getMusicUrl(source, info) {
  const quality = info.type || '128k'
  const musicInfo = info.musicInfo
  
  try {
    if (source === 'mg') {
      return await getMiguUrl(musicInfo)
    }
    
    const platformMap = {
      'tx': 'qq',
      'kw': 'kuwo', 
      'wy': 'netease'
    }
    
    const platform = platformMap[source]
    if (!platform) {
      throw new Error(`不支持`)
    }
    
    const songId = musicInfo.songmid || musicInfo.id || musicInfo.mid
    if (!songId) {
      throw new Error('没ID')
    }
    
    const qualityMap = {
      '128k': '128k',
      '320k': '320k',
      'flac': 'flac',
      'flac24bit': 'flac24bit'
    }
    
    const br = qualityMap[quality] || '128k'
    return `https://music-dl.sayqz.com/api/?source=${platform}&id=${songId}&type=url&br=${br}`
    
  } catch (err) {
    console.error(`[幻音] 出错:`, err.message)
    throw new Error(`${err.message}`)
  }
}

async function getMiguUrl(musicInfo) {
  if (!musicInfo.name) {
    throw new Error('要歌名')
  }
  
  const cacheKey = `${musicInfo.name}|${musicInfo.albumName || musicInfo.album || ''}|${musicInfo.singer || ''}`
  
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)
  }
  
  const songName = musicInfo.name
  const singer = musicInfo.singer || ''
  const album = musicInfo.albumName || musicInfo.album || ''
  
  // 先按优先级匹配
  const matches = []
  
  // 1. 歌名+专辑名
  if (album) {
    matches.push({
      keyword: clean(songName + album),
      strict: true
    })
  }
  
  // 2. 歌名+歌手
  if (singer) {
    matches.push({
      keyword: clean(songName + singer),
      strict: true
    })
  }
  
  // 3. 仅歌名
  matches.push({
    keyword: clean(songName),
    strict: false
  })
  
  for (const match of matches) {
    try {
      const url = await fetchMiguUrl(match.keyword, match.strict ? musicInfo : null)
      if (url) {
        cache.set(cacheKey, url)
        return url
      }
    } catch (e) {
      // 继续下一个
    }
  }
  
  throw new Error('咪咕找不到')
}

async function fetchMiguUrl(keyword, checkInfo) {
  const encoded = encodeURIComponent(keyword)
  const url = `https://api.xcvts.cn/api/music/migu?gm=${encoded}&n=1&num=1&type=json`
  
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('超时'))
    }, 3000)
    
    request(url, { method: 'GET', timeout: 3000 }, (err, resp) => {
      clearTimeout(timeout)
      
      if (err) {
        reject(new Error('网络问题'))
        return
      }
      
      try {
        const text = resp.body
        const data = typeof text === 'string' ? JSON.parse(text) : text
        
        if (data.code === 200 && data.music_url) {
          // 需要检查信息
          if (checkInfo) {
            if (checkMatch(data, checkInfo)) {
              resolve(data.music_url)
            } else {
              reject(new Error('信息不对'))
            }
          } else {
            // 不需要检查，直接返回
            resolve(data.music_url)
          }
        } else {
          reject(new Error('没链接'))
        }
      } catch (e) {
        reject(new Error('解析出错'))
      }
    })
  })
}

function checkMatch(apiData, musicInfo) {
  const apiTitle = (apiData.title || '').toLowerCase()
  const apiArtist = (apiData.artist || '').toLowerCase()
  const apiAlbum = (apiData.album || '').toLowerCase()
  
  const songName = (musicInfo.name || '').toLowerCase()
  const singer = (musicInfo.singer || '').toLowerCase()
  const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
  
  // 歌名要对
  if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) {
    return false
  }
  
  // 专辑要对（如果有）
  if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) {
    return false
  }
  
  // 歌手要对（如果有）
  if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) {
    return false
  }
  
  return true
}

async function searchMiguMusic(info) {
  const keyword = info.keyword
  if (!keyword) {
    throw new Error('没关键词')
  }
  
  const page = info.page || 1
  const limit = Math.min(info.limit || 10, 20)
  
  const results = []
  const searchKeyword = keyword.trim()
  
  // 最多试3页
  for (let i = 1; i <= 3 && results.length < limit; i++) {
    try {
      const song = await searchMigu(searchKeyword, i)
      if (song) {
        results.push(song)
      }
    } catch (e) {
      // 这页出问题就跳过
    }
    
    // 稍微停一下
    if (i < 3) {
      await sleep(100)
    }
  }
  
  if (results.length === 0) {
    throw new Error('没找到')
  }
  
  return results
}

async function searchMigu(keyword, page) {
  const encoded = encodeURIComponent(keyword)
  const url = `https://api.xcvts.cn/api/music/migu?gm=${encoded}&n=${page}&num=1&type=json`
  
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('超时'))
    }, 2000)
    
    request(url, { method: 'GET', timeout: 2000 }, (err, resp) => {
      clearTimeout(timeout)
      
      if (err) {
        reject(new Error('网络问题'))
        return
      }
      
      try {
        const text = resp.body
        const data = typeof text === 'string' ? JSON.parse(text) : text
        
        if (data.code === 200) {
          const song = {
            name: data.title || keyword,
            singer: data.artist || '',
            albumName: data.album || '',
            id: `mg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
            source: 'mg',
            interval: data.duration || '00:00'
          }
          resolve(song)
        } else {
          reject(new Error('没搜到'))
        }
      } catch (e) {
        reject(new Error('解析出错'))
      }
    })
  })
}

function clean(text) {
  if (!text) return ''
  return text
    .replace(/\(\s*Live\s*\)/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: {
    tx: {
      name: 'QQ音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac', 'flac24bit']
    },
    kw: {
      name: '酷我音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac', 'flac24bit']
    },
    wy: {
      name: '网易云音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac', 'flac24bit']
    },
    mg: {
      name: '咪咕音乐',
      type: 'music',
      actions: ['musicUrl', 'search'],
      qualitys: ['128k', '320k'],
      supportSearchSuggestions: false
    }
  }
})

console.log('[幻音音源] 就绪')
/* ===== END huanyin ===== */
    },
  },
  {
    id: "hyw",
    name: "HYWmusic",
    fn: function (globalThis, document) {
/* ===== BEGIN hyw (HYWmusic) ===== */
/**
 * @name HYWmusic_公益版
 * @version v1.2.0
 * @author Ryn
 * @description qq群：1094095648；965503129
 * @homepage https://github.com/Macrohard0001/HYWmusic_source
 * @license MIT
 * @updateUrl https://103.79.184.97/api/releases?script=HYWmusic_%E5%85%AC%E7%9B%8A%E7%89%88&scriptType=free&releaseType=lx&version=v1.2.0
 *
 * 支持平台: kw、tx、wy、mg、qs、bili、ytb、xm、kg
 * 支持音质: 128k、320k、flac、flac24bit
 * 生成时间: 2026-10-08T11:39:01.047Z
 *
 * 协议参考：ikun-music-source.js + lxmusic.toside.cn/desktop/custom-source
 *   - MUSIC_QUALITY 每平台独立音质（收敛到规范标准集，高音质可直接请求由服务端解析）
 *   - actions 固定 ['musicUrl']（官方桌面/移动规范：非 local 源仅支持 musicUrl）
 *   - on handler 纯 Promise 风格：({action, source, info}) => Promise
 *   - inited 发送 status:true + sources
 *   - API_BASE 必须注入，禁止回退 localhost
 */

'use strict'

const DEV_ENABLE = false
const UPDATE_ENABLE = true

const { EVENT_NAMES, request, on, send, env, version: LX_VERSION } = globalThis.lx

// ====== 每平台独立音质（参考 ikun） ======
const MUSIC_QUALITY = JSON.parse('{"kw":["128k","320k","flac","flac24bit"],"tx":["128k","320k","flac","flac24bit"],"wy":["128k","320k","flac","flac24bit"],"mg":["128k","320k"],"qs":["128k","320k"],"bili":["128k","320k"],"ytb":["128k"],"xm":["128k","320k"],"kg":["128k","320k","flac","flac24bit"]}')
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

// ====== 运行参数 ======
const API_BASE = 'https://103.79.184.97'
const CARD_KEY = '6C1F-53W0-GRKI-EVFG'

// ====== 日志 ======
const log = {
  info: (...args) => { try { console.log('[HYWmusic]', ...args) } catch(e) {} },
  error: (...args) => { try { console.error('[HYWmusic ERROR]', ...args) } catch(e) {} },
  warn: (...args) => { try { console.warn('[HYWmusic WARN]', ...args) } catch(e) {} },
}

// ====== API_BASE 检查：禁止回退 localhost ======
if (!API_BASE || !/^https?:\/\//.test(API_BASE)) {
  log.error('API_BASE 未配置或格式非法: "' + API_BASE + '"，所有请求都将失败')
  log.error('请联系发行版管理员在创建发行版时设置 metadata.apiUrl')
}

// ====== HTTP 请求（严格对齐 ikun：仅 callback 风格 request） ======
const httpFetch = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    if (!API_BASE || !/^https?:\/\//.test(API_BASE)) {
      return reject(new Error('API_BASE 未配置或格式非法'))
    }
    const headers = {
      ...(options.headers || {}),
      'User-Agent': env ? `lx-music-${env}/${LX_VERSION}` : `lx-music-request/${LX_VERSION || '1.0.0'}`,
    }
    // Node http 拒绝非 Latin1 header 值：中文卡密会 ERR_INVALID_CHAR（请求未发出即失败，
    // LX 客户端表现 Invalid character in header content ["x-card-key"]）。
    // 服务端优先读 query key（本脚本已在 query 携带 key=卡密），header 仅在 ASCII 安全时附带。
    if (CARD_KEY && /^[\x20-\x7E]*$/.test(CARD_KEY)) headers['X-Card-Key'] = CARD_KEY
    const reqOptions = { ...options, headers }
    if (!reqOptions.method) reqOptions.method = 'GET'
    // 兼容 LX 沙箱 request 的两种 callback 签名：
    //   2 参数: (err, resp)       — resp.body 包含响应体
    //   3 参数: (err, resp, body) — body 是独立解析的响应体（needle 风格）
    // 部分版本 resp.body 为 undefined，body 在第三个参数；两者都取以兜底
    request(url, reqOptions, (err, resp, body) => {
      if (err) return reject(err)
      const respBody = (resp && resp.body !== undefined && resp.body !== null)
        ? resp.body
        : body
      resolve({
        statusCode: resp ? resp.statusCode : undefined,
        headers: resp ? resp.headers : undefined,
        body: respBody,
      })
    })
  })
}

// ====== 超时保护（保留但默认不使用，脚本内部调用） ======
// const withTimeout = (promise, ms) => Promise.race([
//   promise,
//   new Promise((_, reject) => setTimeout(() => reject(new Error('请求超时(' + ms + 'ms)')), ms))
// ])

// ====== musicInfo 字段收集：透传完整字段 ======
const collectMusicInfoParams = (musicInfo, platform) => {
  if (!musicInfo) return {}
  const params = {}
  const songId = musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash
    || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid || ''
  if (songId) params.songId = songId
  if (musicInfo.songmid) params.songmid = musicInfo.songmid
  if (musicInfo.hash) params.hash = musicInfo.hash

  const fields = ['albumAudioId', 'strMediaMid', 'mediaMid', 'copyrightId', 'rid', 'musicId',
    'albumId', 'albumName', 'albumMid', 'songname', 'songName', 'name', 'singer', 'singers', 'artist']
  for (const f of fields) {
    if (musicInfo[f] !== undefined && musicInfo[f] !== null && musicInfo[f] !== '') params[f] = musicInfo[f]
    if (musicInfo.meta && musicInfo.meta[f] !== undefined && musicInfo.meta[f] !== null && musicInfo.meta[f] !== '') params[f] = musicInfo.meta[f]
  }
  params.platform = platform
  params.source = platform  // 兼容 /api/music/info（仅读 source，不读 platform）
  return params
}

// ====== 获取音乐 URL（GET + query 参数，服务端仅支持 GET） ======
const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const params = collectMusicInfoParams(musicInfo, source)
  if (quality) params.quality = quality
  if (CARD_KEY) params.key = CARD_KEY

  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
    .join('&')
  const url = API_BASE + '/api/music/url' + (query ? '?' + query : '')

  const resp = await httpFetch(url, { method: 'GET' })
  let respBody = resp && resp.body
  if (typeof respBody === 'string') {
    try { respBody = JSON.parse(respBody) } catch (e) {
      throw new Error('服务端返回非 JSON 数据')
    }
  }
  if (!respBody || typeof respBody !== 'object') {
    throw new Error('空响应')
  }
  switch (respBody.code) {
    case 200:
      return respBody.url || respBody.data || respBody
    case 401:
    case 403:
      throw new Error(respBody.message || '鉴权失败')
    case 429:
      throw new Error('请求过速')
    case 500:
      throw new Error(respBody.message || '服务器错误')
    default:
      throw new Error(respBody.message || ('未知错误 code=' + respBody.code))
  }
}

// ====== 获取歌词 ======
const handleGetLyric = async (source, musicInfo) => {
  const params = collectMusicInfoParams(musicInfo, source)
  params.action = 'lyric'
  if (CARD_KEY) params.key = CARD_KEY
  try {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
      .join('&')
    const url = API_BASE + '/api/music/info' + (query ? '?' + query : '')
    const resp = await httpFetch(url, { method: 'GET' })
    let respBody = resp && resp.body
    if (typeof respBody === 'string') {
      try { respBody = JSON.parse(respBody) } catch (e) { respBody = null }
    }
    if (!respBody || respBody.code !== 200) return { lyric: '', tlyric: null, rlyric: null, lxlyric: null }
    const data = respBody.data || respBody
    return {
      lyric: data.lyric || '',
      tlyric: data.tlyric || null,
      rlyric: data.rlyric || null,
      lxlyric: data.lxlyric || null,
    }
  } catch (e) {
    return { lyric: '', tlyric: null, rlyric: null, lxlyric: null }
  }
}

// ====== 获取封面 ======
const handleGetPic = async (source, musicInfo) => {
  const params = collectMusicInfoParams(musicInfo, source)
  params.action = 'pic'
  if (CARD_KEY) params.key = CARD_KEY
  try {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
      .join('&')
    const url = API_BASE + '/api/music/info' + (query ? '?' + query : '')
    const resp = await httpFetch(url, { method: 'GET' })
    let respBody = resp && resp.body
    if (typeof respBody === 'string') {
      try { respBody = JSON.parse(respBody) } catch (e) { return '' }
    }
    if (!respBody || respBody.code !== 200) return ''
    const data = respBody.data || respBody
    return data.pic || data.url || ''
  } catch (e) { return '' }
}

// ====== on request（严格对齐 ikun：纯 Promise 风格，无 withTimeout） ======
on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
    case 'lyric':
      return handleGetLyric(source, info.musicInfo)
    case 'pic':
      return handleGetPic(source, info.musicInfo)
    default:
      return Promise.reject('action not support: ' + action)
  }
})

// ====== 构建 sources（每平台独立 qualitys，参考 ikun） ======
// v1.5.16：actions 固定 ['musicUrl'] —— 官方桌面/移动规范均规定非 local 源仅支持
// musicUrl；声明 lyric/pic 会被官方客户端过滤，且可能导致严格第三方客户端初始化失败。
const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  musicSources[item] = {
    name: item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

// ====== 发送 inited（参考 ikun：status: true + openDevTools） ======
send(EVENT_NAMES.inited, {
  status: true,
  openDevTools: DEV_ENABLE,
  sources: musicSources,
})

// ====== 更新检查（v1.3.5+：inited 后异步调用，发现新版本发 updateAlert） ======
const SCRIPT_VERSION = 'v1.2.0'
const UPDATE_URL = 'https://103.79.184.97/api/releases?script=HYWmusic_%E5%85%AC%E7%9B%8A%E7%89%88&scriptType=free&releaseType=lx&version=' + SCRIPT_VERSION

const parseVer = (s) => {
  const m = String(s || '').match(/\d+(?:\.\d+)+/)
  if (!m) return null
  return m[0].split('.').map((n) => parseInt(n, 10))
}

const cmpVer = (a, b) => {
  const va = parseVer(a)
  const vb = parseVer(b)
  if (!va || !vb) return 0
  const len = Math.max(va.length, vb.length)
  for (let i = 0; i < len; i++) {
    const x = va[i] || 0
    const y = vb[i] || 0
    if (x > y) return 1
    if (x < y) return -1
  }
  return 0
}

const checkUpdate = async () => {
  try {
    if (!UPDATE_ENABLE) return
    log.info('检查更新: ' + UPDATE_URL)
    // v1.4.14 修复：httpFetch resolve 的是 { statusCode, headers, body } 包装对象，
    // 旧模板误将包装对象整体 JSON.parse（等价于 parse "[object Object]"），
    // 必然抛 SyntaxError 静默 return —— 导致所有脚本更新检查永远失效、
    // 用户端永远收不到新版本提示（旧脚本用户长期滞留旧版）。
    const resp = await httpFetch(UPDATE_URL, { method: 'GET' })
    if (!resp || resp.statusCode !== 200) return
    let respBody = resp.body
    if (typeof respBody === 'string') {
      try { respBody = JSON.parse(respBody) } catch (e) { return }
    }
    if (!respBody || typeof respBody !== 'object') return
    if (respBody.code !== 200 || !respBody.data || !respBody.data.version) return
    const latestVersion = respBody.data.version
    if (cmpVer(latestVersion, SCRIPT_VERSION) > 0) {
      // 服务端返回相对路径，需补全为绝对 URL
      const absUrl = respBody.data.url && String(respBody.data.url).indexOf('http') === 0
        ? respBody.data.url
        : API_BASE + (respBody.data.url || '')
      log.info('发现新版本 ' + latestVersion + ' -> ' + absUrl)
      send(EVENT_NAMES.updateAlert, {
        log: respBody.data.updateLog || ('发现新版本 ' + latestVersion),
        updateUrl: absUrl,
      })
    } else {
      log.info('当前已是最新版本: ' + SCRIPT_VERSION)
    }
  } catch (e) {
    log.warn('更新检查失败: ' + (e && e.message))
  }
}

// 异步调用（不阻塞 inited；失败静默，不影响正常音源功能）
checkUpdate()

/* ===== END hyw ===== */
    },
  },
  {
    id: "huibi",
    name: "回避聚合",
    fn: function (globalThis, document) {
/* ===== BEGIN huibi (回避聚合) ===== */
/*!
 * @name 回避聚合 (HuiBi Aggregate)
 * @version 0.0.1
 * @description 融合多源之精华，全平台母带/全景声，智能缓存+并发/顺序Fallback，支持酷我代理解密、ChKSz API。
 * @author 回避
 * @homepage https://github.com/your-repo/HuiBiAggregate
 * @license MIT
 * @update 2026-08-18
 * @changelog
 *   - 基于星澜 v3.2.0 与星海 v3.2.13 深度融合
 *   - 新增用户配置区域（酷我代理解密、ChKSz apikey）
 *   - 引入Token认证与客户端头（星海）
 *   - 保留全部后端池
 *   - 保留LRU缓存 + 并发/顺序Fallback
 *   - 保留_u()混淆编码
 *   - v0.0.1: 智能音质降级，超时5s，音质匹配校验，高音质后端优先
 *   - 移除自动更新检查
 *   - 酷狗速度优化：高音质8s超时，低音质3s超时
 *   - 强制最高音质优先，拒绝降级到低音质
 *
 * ==================== 借鉴源标注 ====================
 * 本音源综合以下开源音源之优点创作而成：
 * 1. 独家音源 v5        - 动态配置思想、指纹/版本校验、混淆编码
 * 2. 屿溪-终章          - 咪咕24bit/母带、酷狗/酷我官方接口、长青海棠
 * 3. K×H测试·暗香浮动夜  - 混淆编码、日志脱敏、音质降级链、API分组并发竞速、
 *                          QQ越权、ygking、残像、星海聚合、yunmge、念心、
 *                          HelloWorld签名、FishAPI签名、FFAPI、酷我代理解密、
 *                          Token认证、LRU缓存
 * 4. 玉宁熙-Pro          - 缓存系统、版本检查、音质分平台定义
 * 5. 星海音乐源 v2.2.8   - 动态源配置、服务器状态检查、音质映射
 * 6. 星澜聚合音源 v3.2.0 - QQ/WY/KW/KG/MG 全平台后端池、SHA256纯JS实现、
 *                          Promise.any并发、网易云EAPI加密
 * 7. 星海音乐源 v3.2.13  - ChKSz API 支持、酷我代理解密配置、GD API音质映射
 * ====================================================
 */

const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx;

// ==================== 用户配置区域 ====================
const USER_CONFIG = {
    kwDecrypt: {
        url: '',
        allowEncryptedLossless: false,
        urlParamName: 'url',
        ekeyParamName: 'ekey',
    },
    chksz: {
        apikey: '',
        enableNetease: true,
        enableQQ: true,
    },
    debug: false,
};

// ==================== 解码函数 ====================
const _u = (str) => str.split('').map(c => String.fromCharCode(c.charCodeAt(0) + 5)).join('');

// ==================== 解析头部注解（支持 Cookie） ====================
const currentScript = currentScriptInfo
    ? currentScriptInfo.rawScript
    : (typeof document !== 'undefined' ? document.currentScript?.textContent || '' : '');

const parseHeader = (str) => {
    const comment = /^\/\*!(?:.|\n)+?\*\//.exec(str)?.[0];
    if (!comment) return {};
    const result = {};
    const pairs = [
        { key: 'tx_cookie', regex: /\*\s*@tx_cookie\s+(.+)/ },
        { key: 'wy_cookie', regex: /\*\s*@wy_cookie\s+(.+)/ },
    ];
    for (const { key, regex } of pairs) {
        const match = regex.exec(comment);
        const val = match?.[1]?.trim();
        result[key] = (!val || val === 'null') ? '' : val;
    }
    return result;
};
const config = parseHeader(currentScript);
const TX_COOKIE = config.tx_cookie;
const WY_COOKIE = config.wy_cookie;
const HAS_TX_COOKIE = !!TX_COOKIE;
const HAS_WY_COOKIE = !!WY_COOKIE;

// ==================== 音质列表（固定全音质） ====================
const MUSIC_QUALITY = {
    tx: ['128k','192k','320k','flac','flac24bit','hires','atmos','atmos_plus','master'],
    wy: ['128k','192k','320k','flac','flac24bit','hires','atmos','master'],
    kw: ['128k','192k','320k','flac','flac24bit'],
    kg: ['128k','192k','320k','flac','hires','atmos','master'],
    mg: ['128k','320k','flac'],
};
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY);
const QUALITY_PRIORITY = ['master', 'atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '192k', '128k'];

// ==================== 工具函数 ====================
const httpFetch = (url, options = {}) => new Promise((resolve, reject) => {
    // 默认超时，高音质单独控制
    const timeout = options.timeout || 5000;
    const finalOptions = { ...options, timeout };
    request(url, finalOptions, (err, resp) => {
        if (err) return reject(err);
        let body = resp.body;
        if (typeof body === 'string') {
            const trimmed = body.trim();
            if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
                try { body = JSON.parse(trimmed); } catch (e) {}
            }
        }
        resolve({ body, statusCode: resp.statusCode, headers: resp.headers || {} });
    });
});

const md5 = (str) => utils.crypto.md5(str);
const randomGuid = () => {
    const hex = '0123456789abcdef';
    let guid = '';
    for (let i = 0; i < 32; i++) guid += hex[Math.floor(Math.random() * 16)];
    return guid;
};
const aesEncrypt = (data, key, iv, mode) => {
    if (!version) mode = mode.split('-').pop();
    return utils.crypto.aesEncrypt(data, mode, key, iv);
};
const buf2hex = (buffer) => {
    return version
        ? utils.buffer.bufToString(buffer, 'hex')
        : [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('');
};
const wyEapi = (url, object) => {
    const eapiKey = 'e82ckenh8dichen8';
    const text = typeof object === 'object' ? JSON.stringify(object) : object;
    const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt');
    const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest;
    return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() };
};
const objToForm = (obj) => Object.keys(obj).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])).join('&');
const extractUrl = (obj, paths) => {
    for (const path of paths) {
        let val = obj;
        for (const key of path) {
            if (val == null) { val = undefined; break; }
            val = val[key];
        }
        if (Array.isArray(val)) val = val[0];
        if (typeof val === 'string' && (val.startsWith(_u('cook5**')) || val.startsWith(_u('cookn5**')))) return val;
        if (typeof val === 'string' && val.startsWith('//')) return 'https:' + val;
    }
    return '';
};
const cleanUrl = (url) => {
    if (!url) return '';
    const s = String(url).replace(/\\?u0026/gi, '&').replace(/\\&/g, '&').replace(/\$/g, '&');
    const idx = s.indexOf('?');
    return idx > 0 ? s.substring(0, idx) : s;
};
const qualityToLevel = (quality) => {
    const map = {
        '128k': 'standard', '192k': 'standard', '320k': 'exhigh',
        'flac': 'lossless', 'flac24bit': 'lossless', 'hires': 'lossless',
        'atmos': 'lossless', 'atmos_plus': 'lossless', 'master': 'lossless',
    };
    return map[quality] || 'standard';
};

const simpleGetQueryParam = (url, key) => {
    if (typeof url !== 'string' || !url) return null;
    const qIdx = url.indexOf('?');
    if (qIdx < 0) return null;
    const query = url.substring(qIdx + 1).split('#')[0];
    const pairs = query.split('&');
    for (const p of pairs) {
        const eq = p.indexOf('=');
        if (eq < 0) continue;
        if (p.substring(0, eq) === key) return decodeURIComponent(p.substring(eq + 1));
    }
    return null;
};

// ==================== 音质匹配校验（严格） ====================
const qualityMatch = (url, quality) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    // 高音质不得是 .mp3，必须包含 .flac 或 .mflac 或 .wav 等无损格式
    if (quality === 'master' || quality === 'hires' || quality === 'flac24bit' || quality === 'atmos' || quality === 'atmos_plus') {
        return !lower.includes('.mp3') && (lower.includes('.flac') || lower.includes('.mflac') || lower.includes('.wav'));
    }
    if (quality === 'flac') {
        return lower.includes('.flac') && !lower.includes('.mp3');
    }
    // 128k/192k/320k 允许 mp3 或其它，但一般 mp3
    return true;
};

// ==================== SHA256 ====================
var HEX_CHARS = '0123456789abcdef'.split('');
function Sha256() {
    this.blocks = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    this.h0 = 0x6a09e667;
    this.h1 = 0xbb67ae85;
    this.h2 = 0x3c6ef372;
    this.h3 = 0xa54ff53a;
    this.h4 = 0x510e527f;
    this.h5 = 0x9b05688c;
    this.h6 = 0x1f83d9ab;
    this.h7 = 0x5be0cd19;
    this.block = this.start = this.bytes = this.hBytes = 0;
    this.finalized = this.hashed = false;
    this.first = true;
}
Sha256.prototype.update = function(message) {
    if (this.finalized) return;
    var notString = typeof message !== 'string';
    var blocks = this.blocks;
    for (var i = 0; i < message.length; i++) {
        if (this.hashed) {
            this.hashed = false;
            blocks[0] = this.block;
            blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
        }
        var code = notString ? message[i] : message.charCodeAt(i);
        blocks[this.start >> 2] |= code << (24 - (this.start % 4) * 8);
        this.start++;
        if (this.start === 64) {
            this.block = blocks[16];
            this.start = 0;
            this.hash();
            this.hashed = true;
        }
    }
    this.bytes += message.length;
    if (this.bytes > 4294967295) {
        this.hBytes += this.bytes / 4294967296 << 0;
        this.bytes = this.bytes % 4294967296;
    }
    return this;
};
Sha256.prototype.finalize = function() {
    if (this.finalized) return;
    this.finalized = true;
    var blocks = this.blocks;
    var i = this.start;
    blocks[16] = this.block;
    blocks[i >> 2] |= 0x80 << (24 - (i % 4) * 8);
    this.block = blocks[16];
    if (i >= 56) {
        if (!this.hashed) this.hash();
        blocks[0] = this.block;
        blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
    }
    blocks[14] = this.hBytes << 3 | this.bytes >>> 29;
    blocks[15] = this.bytes << 3;
    this.hash();
};
Sha256.prototype.hash = function() {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var a = this.h0, b = this.h1, c = this.h2, d = this.h3, e = this.h4, f = this.h5, g = this.h6, h = this.h7, blocks = this.blocks;
    for (var j = 0; j < 64; j++) {
        if (j >= 16) {
            var w0 = blocks[j - 15];
            var w1 = blocks[j - 2];
            var s0 = ((w0 >>> 7) | (w0 << 25)) ^ ((w0 >>> 18) | (w0 << 14)) ^ (w0 >>> 3);
            var s1 = ((w1 >>> 17) | (w1 << 15)) ^ ((w1 >>> 19) | (w1 << 13)) ^ (w1 >>> 10);
            blocks[j] = blocks[j - 16] + s0 + blocks[j - 7] + s1;
        }
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = h + S1 + ch + K[j] + (blocks[j] >>> 0);
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = S0 + maj;
        h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    this.h0 = (this.h0 + a) >>> 0;
    this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0;
    this.h3 = (this.h3 + d) >>> 0;
    this.h4 = (this.h4 + e) >>> 0;
    this.h5 = (this.h5 + f) >>> 0;
    this.h6 = (this.h6 + g) >>> 0;
    this.h7 = (this.h7 + h) >>> 0;
};
Sha256.prototype.hex = function() {
    this.finalize();
    var h0 = this.h0, h1 = this.h1, h2 = this.h2, h3 = this.h3, h4 = this.h4, h5 = this.h5, h6 = this.h6, h7 = this.h7;
    return HEX_CHARS[(h0 >> 28) & 0x0F] + HEX_CHARS[(h0 >> 24) & 0x0F] + HEX_CHARS[(h0 >> 20) & 0x0F] + HEX_CHARS[(h0 >> 16) & 0x0F] + HEX_CHARS[(h0 >> 12) & 0x0F] + HEX_CHARS[(h0 >> 8) & 0x0F] + HEX_CHARS[(h0 >> 4) & 0x0F] + HEX_CHARS[h0 & 0x0F] + HEX_CHARS[(h1 >> 28) & 0x0F] + HEX_CHARS[(h1 >> 24) & 0x0F] + HEX_CHARS[(h1 >> 20) & 0x0F] + HEX_CHARS[(h1 >> 16) & 0x0F] + HEX_CHARS[(h1 >> 12) & 0x0F] + HEX_CHARS[(h1 >> 8) & 0x0F] + HEX_CHARS[(h1 >> 4) & 0x0F] + HEX_CHARS[h1 & 0x0F] + HEX_CHARS[(h2 >> 28) & 0x0F] + HEX_CHARS[(h2 >> 24) & 0x0F] + HEX_CHARS[(h2 >> 20) & 0x0F] + HEX_CHARS[(h2 >> 16) & 0x0F] + HEX_CHARS[(h2 >> 12) & 0x0F] + HEX_CHARS[(h2 >> 8) & 0x0F] + HEX_CHARS[(h2 >> 4) & 0x0F] + HEX_CHARS[h2 & 0x0F] + HEX_CHARS[(h3 >> 28) & 0x0F] + HEX_CHARS[(h3 >> 24) & 0x0F] + HEX_CHARS[(h3 >> 20) & 0x0F] + HEX_CHARS[(h3 >> 16) & 0x0F] + HEX_CHARS[(h3 >> 12) & 0x0F] + HEX_CHARS[(h3 >> 8) & 0x0F] + HEX_CHARS[(h3 >> 4) & 0x0F] + HEX_CHARS[h3 & 0x0F] + HEX_CHARS[(h4 >> 28) & 0x0F] + HEX_CHARS[(h4 >> 24) & 0x0F] + HEX_CHARS[(h4 >> 20) & 0x0F] + HEX_CHARS[(h4 >> 16) & 0x0F] + HEX_CHARS[(h4 >> 12) & 0x0F] + HEX_CHARS[(h4 >> 8) & 0x0F] + HEX_CHARS[(h4 >> 4) & 0x0F] + HEX_CHARS[h4 & 0x0F] + HEX_CHARS[(h5 >> 28) & 0x0F] + HEX_CHARS[(h5 >> 24) & 0x0F] + HEX_CHARS[(h5 >> 20) & 0x0F] + HEX_CHARS[(h5 >> 16) & 0x0F] + HEX_CHARS[(h5 >> 12) & 0x0F] + HEX_CHARS[(h5 >> 8) & 0x0F] + HEX_CHARS[(h5 >> 4) & 0x0F] + HEX_CHARS[h5 & 0x0F] + HEX_CHARS[(h6 >> 28) & 0x0F] + HEX_CHARS[(h6 >> 24) & 0x0F] + HEX_CHARS[(h6 >> 20) & 0x0F] + HEX_CHARS[(h6 >> 16) & 0x0F] + HEX_CHARS[(h6 >> 12) & 0x0F] + HEX_CHARS[(h6 >> 8) & 0x0F] + HEX_CHARS[(h6 >> 4) & 0x0F] + HEX_CHARS[h6 & 0x0F] + HEX_CHARS[(h7 >> 28) & 0x0F] + HEX_CHARS[(h7 >> 24) & 0x0F] + HEX_CHARS[(h7 >> 20) & 0x0F] + HEX_CHARS[(h7 >> 16) & 0x0F] + HEX_CHARS[(h7 >> 12) & 0x0F] + HEX_CHARS[(h7 >> 8) & 0x0F] + HEX_CHARS[(h7 >> 4) & 0x0F] + HEX_CHARS[h7 & 0x0F];
};
const sha256 = (message) => new Sha256().update(message).hex();

// ==================== Fish API 签名 ====================
const FISH_DOMAIN = 'music.gdstudio.xyz';
const FISH_VERSION = '20260510';
const fishSign = async (secret) => {
    const timeRes = await httpFetch(_u('cookn5**') + FISH_DOMAIN + '/time', { method: 'GET', timeout: 3000 });
    const timeStr = String(Number(timeRes.body) || Date.now()).slice(0, 9);
    const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret;
    return md5(signInput).slice(-8).toUpperCase();
};
const fishPost = async (params, secret) => {
    const sign = await fishSign(secret);
    params.s = sign;
    const body = objToForm(params);
    const res = await httpFetch(_u('cookn5**') + FISH_DOMAIN + '/api.php', {
        method: 'POST',
        timeout: 5000,
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            Origin: _u('cookn5**') + FISH_DOMAIN,
            Referer: _u('cookn5**') + FISH_DOMAIN + '/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'X-Requested-With': 'XMLHttpRequest',
        },
        body: body,
    });
    return res.body;
};

// ==================== Hello World 常量 ====================
const HELLO_WORLD_API_KEY = 'lxmusic';
const HELLO_WORLD_SECRET_KEY = 'JaJ?a7Nwk_Fgj?2o:znAkst';
const HELLO_WORLD_SCRIPT_MD5 = '1888f9865338afe6d5534b35171c61a4';
const HELLO_WORLD_API_URL = _u('cookn5**33)gshpnd^)si((adln3n');
const helloWorldSign = (requestPath) => sha256(requestPath + HELLO_WORLD_SCRIPT_MD5 + HELLO_WORLD_SECRET_KEY);
const HYW_API_BASE = _u('cook5**,+.)24),3/)42');
const HYW_CARD_KEY = 'MOLAN-BAIJI';

// ==================== QQ 文件配置 ====================
const TX_FILE_CONFIG = {
    '128k': { s: 'M500', e: '.mp3', br: '128k' },
    '320k': { s: 'M800', e: '.mp3', br: '320k' },
    flac: { s: 'F000', e: '.flac', br: 'flac' },
    flac24bit: { s: 'AI00', e: '.flac', br: 'flac24bit' },
    hires: { s: 'AI00', e: '.flac', br: 'hires' },
    atmos: { s: 'AI00', e: '.flac', br: 'atmos' },
    atmos_plus: { s: 'AI00', e: '.flac', br: 'atmos' },
    master: { s: 'AI00', e: '.flac', br: 'master' },
};

// ==================== 网易云音质映射 ====================
const WY_LEVEL_MAP = {
    '128k': 'standard',
    '320k': 'exhigh',
    flac: 'lossless',
    flac24bit: 'hires',
    hires: 'hires',
    atmos: 'sky',
    master: 'jymaster',
};

// ==================== 酷我音质 Level 映射 ====================
const KW_LEVEL_MAP = {
    '128k': '128k',
    '192k': '128k',
    '320k': '320k',
    flac: 'lossless',
    flac24bit: 'lossless',
};
const KW_STREAM_LEVEL_MAP = {
    '128k': '128k',
    '192k': '128k',
    '320k': '320k',
    flac: 'flac',
    flac24bit: 'flac',
    hires: 'hires',
    atmos: 'atmos',
    atmos_plus: 'atmos_plus',
    master: 'master',
};

// ==================== 酷狗音质 Level 映射 ====================
const KG_LEVEL_MAP = {
    '128k': 'standard',
    '192k': 'standard',
    '320k': 'exhigh',
    flac: 'lossless',
    flac24bit: 'hires',
    hires: 'hires',
    atmos: 'atmos',
    atmos_plus: 'atmos',
    master: 'clear',
};

// ==================== QQ越权（3重策略） ====================
const getQQExploit = async (songId, quality, musicInfo) => {
    const songmid = songId || musicInfo?.songmid || musicInfo?.id;
    if (!songmid) throw new Error('QQ越权: 缺少 songmid');
    const mediaMid = musicInfo?.mediaMid || musicInfo?.strMediaMid || musicInfo?.media_mid || '';
    const prefixMap = { '128k':'M500','192k':'M800','320k':'M800','flac':'F000','flac24bit':'RS01','hires':'RS01','atmos':'atmosphere','atmos_plus':'atmosphere','master':'AIM00' };
    const prefix = prefixMap[quality] || 'M800';
    const extMap = { 'M500':'mp3','M800':'mp3','F000':'flac','RS01':'flac','AIM00':'mflac','atmosphere':'flac' };
    const ext = extMap[prefix] || 'mp3';
    const midForFile = mediaMid || songmid;
    const qqKey = '1984LZXvCR';
    const qqUin = '1234567890';
    const pgv_pvid = Math.floor(Math.random() * 10000000000).toString();
    const qqCookie = `qm_keyst=${qqKey}; uin=o${qqUin}; pgv_pvid=${pgv_pvid}; qqmusic_key=${qqKey}; qqmusic_uin=o${qqUin}; psrf_qqaccess_token=${qqKey}; ts_uid=${pgv_pvid}; psi=${pgv_pvid}`;

    const filename = `${prefix}${midForFile}.${ext}`;
    const bodyA = {
        comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
        hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } },
        ekey: { method: 'GetEkey', module: 'music.vkey.GetEVkey', param: { finfo: [{ filename, mid: midForFile || '0' }] } }
    };
    try {
        const resp = await httpFetch(_u('cookn5**po)t)ll)^jh*^bd(]di*hpnd^p)a^b'), {
            method: 'POST', timeout: 5000,
            headers: { 'Content-Type': 'application/json', 'Referer': _u('cookn5**t)ll)^jh*'), 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie },
            body: JSON.stringify(bodyA)
        });
        const d = resp.body;
        if (d?.hot?.data?.urls?.[0]?.purl) {
            return _u('cookn5**_g)nom`\\h)llhpnd^)ll)^jh*') + d.hot.data.urls[0].purl;
        }
    } catch (e) {}

    const variants = [
        { filename: `${prefix}${songmid}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
        { filename: `${prefix}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
        { filename: `${prefix}${songmid}${songmid}.${ext}`, uin: '', loginflag: 1 },
        { filename: `${prefix}${songmid}.${ext}`, uin: '', loginflag: 1 }
    ];
    for (const v of variants) {
        try {
            const param = { filename: [v.filename], songmid: [songmid], songtype: [0], uin: v.uin, loginflag: v.loginflag, platform: '23', firstlogin: 1, newver: 1, nohash: 0, cms: 0 };
            const apiData = JSON.stringify({
                comm: { uin: v.uin ? parseInt(v.uin) : 0, format: 'json', ct: 23, cv: 0, ...(v.uin ? { qq: v.uin } : {}) },
                req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param }
            });
            const url = _u('cookn5**p)t)ll)^jh*^bd(]di*hpnd^p)a^b:ajmh\\o8enji!_\\o\\8') + encodeURIComponent(apiData);
            const resp = await httpFetch(url, {
                method: 'GET', timeout: 5000,
                headers: { 'Referer': _u('cookn5**t)ll)^jh*'), 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie }
            });
            const d = resp.body;
            if (d?.code === 0 && d?.req_0?.data?.midurlinfo?.[0]?.purl) {
                const sip = d.req_0.data.sip?.[0] || _u('cookn5**_g)nom`\\h)llhpnd^)ll)^jh*');
                return sip + d.req_0.data.midurlinfo[0].purl;
            }
        } catch (e) {}
    }

    try {
        const bodyC = {
            comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
            hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } }
        };
        const resp = await httpFetch(_u('cookn5**po)t)ll)^jh*^bd(]di*hpnd^p)a^b'), {
            method: 'POST', timeout: 5000,
            headers: { 'Content-Type': 'application/json', 'Referer': _u('cookn5**t)ll)^jh*'), 'User-Agent': 'Mozilla/5.0 QQMusic/2201', 'Cookie': qqCookie },
            body: JSON.stringify(bodyC)
        });
        const d = resp.body;
        if (d?.hot?.data?.urls?.[0]?.purl) {
            return _u('cookn5**_g)nom`\\h)llhpnd^)ll)^jh*') + d.hot.data.urls[0].purl;
        }
    } catch (e) {}

    throw new Error('QQ越权全部失败');
};

// -------- ygking QQ --------
const getYgkingTx = async (songId, quality, musicInfo) => {
    const mid = musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songId;
    if (!mid) throw new Error('ygking: 缺少 mid');
    const qMap = { '128k':'128','192k':'320','320k':'320','flac':'flac','flac24bit':'hires','hires':'hires','master':'master','atmos':'master','atmos_plus':'master' };
    const q = qMap[quality] || '320';
    const url = _u('cookn5**\\kd)tbfdib)^i*\\kd*njib*pmg:hd_8') + encodeURIComponent(mid) + _u('!lp\\gdot8') + q;
    const resp = await httpFetch(url, { method: 'GET', timeout: 5000 });
    const d = resp.body;
    if (d?.code === 0 && d?.data?.[mid]) {
        return d.data[mid];
    }
    throw new Error('ygking 失败');
};

// -------- 残像 WY --------
const getCanxiang = async (songId, quality, musicInfo) => {
    const id = musicInfo?.songId || musicInfo?.id || songId;
    const name = musicInfo?.songName || musicInfo?.name || '';
    const singer = musicInfo?.singer || '';
    const qMap = { '128k':'128k','192k':'320k','320k':'320k','flac':'flac','flac24bit':'hires','hires':'hires','master':'jymaster','atmos':'jymaster','atmos_plus':'jymaster' };
    const type = qMap[quality] || '320k';
    const token = 'canxiang_token_2026';
    let params = { token, type };
    if (id) params.id = String(id);
    else if (name) { params.msg = name + (singer ? ' ' + singer : ''); params.n = 1; }
    else throw new Error('残像: 缺少 id 或歌名');
    const query = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&');
    const url = _u('cookn5**\\kd)^\\isd\\ib)^i*\\kd*rtthpnd^:') + query;
    const resp = await httpFetch(url, { method: 'GET', timeout: 5000 });
    const d = resp.body;
    if (d?.code === 200 && d?.data?.url) {
        return d.data.url;
    }
    throw new Error('残像 失败');
};

// -------- 星海聚合 --------
const getXinghai = async (platform, songId, quality, musicInfo) => {
    const sourceMap = { kw: 'kw', kg: 'kg', mg: 'migu' };
    const source = sourceMap[platform];
    if (!source) throw new Error('星海聚合: 不支持平台 ' + platform);
    const id = platform === 'kg' ? (musicInfo?.hash || songId) : (musicInfo?.songmid || musicInfo?.rid || songId);
    if (!id) throw new Error('星海聚合: 缺少 id');
    const name = musicInfo?.name || musicInfo?.songName || '';
    const singer = musicInfo?.singer || '';
    const qMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'flac','flac24bit':'hires','hires':'hires','master':'flac','atmos':'flac','atmos_plus':'flac' };
    const qualityParam = qMap[quality] || '320kmp3';
    const url = _u('cookn5**\\kd)sdibc\\d)^jh*gs*\\kd*:njpm^`8') + source + _u('!i\\h`8') + encodeURIComponent(name + ' ' + singer) + _u('!njibhd_8') + encodeURIComponent(id) + _u('!lp\\gdot8') + qualityParam;
    const resp = await httpFetch(url, { method: 'GET', timeout: 5000 });
    const d = resp.body;
    if (d?.code === 200 && d?.url) return d.url;
    throw new Error('星海聚合 失败');
};
const getXinghaiKw = (songId, quality, musicInfo) => getXinghai('kw', songId, quality, musicInfo);
const getXinghaiKg = (songId, quality, musicInfo) => getXinghai('kg', songId, quality, musicInfo);
const getXinghaiMg = (songId, quality, musicInfo) => getXinghai('mg', songId, quality, musicInfo);

// -------- yunmge 酷我 --------
const getYunmgeKw = async (songId, quality, musicInfo) => {
    const id = musicInfo?.rid || musicInfo?.songmid || songId;
    if (!id) throw new Error('yunmge: 缺少 id');
    const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 };
    const wantBr = brMap[quality] || 320;
    const url = _u('cookn5**\\kd)tpihb`)^jh*fprj:f`t8tpihb`Zf`t!ojf`i8tpihb`Zojf`i!d_8') + encodeURIComponent(id);
    const resp = await httpFetch(url, { method: 'GET', timeout: 5000 });
    const d = resp.body;
    if (d?.code === 200 && d?.data?.all_bitrates) {
        const list = d.data.all_bitrates;
        const brOrder = [4000, 2000, 320, 192, 128];
        for (const br of brOrder) {
            if (br < wantBr) continue;
            const item = list.find(b => b.bitrate === br || String(b.bitrate) === String(br));
            if (item && item.play_url) return item.play_url;
        }
        const fallback = list.find(b => b.play_url);
        if (fallback) return fallback.play_url;
    }
    throw new Error('yunmge 失败');
};

// -------- 念心酷狗 --------
const getNianxinKg = async (songId, quality, musicInfo) => {
    const hash = musicInfo?.hash || musicInfo?.songmid || songId;
    if (!hash) throw new Error('念心: 缺少 hash');
    const levelMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'2000kflac','flac24bit':'4000kflac','hires':'hires','master':'4000kflac','atmos':'4000kflac','atmos_plus':'4000kflac' };
    const level = levelMap[quality] || '320kmp3';
    const url = _u('cookn5**h^k)id\\isdisu)^jh*fbll*fb)kck:d_8') + encodeURIComponent(hash) + _u('!g`q`g8') + level + _u('!otk`8hk.');
    const resp = await httpFetch(url, { method: 'GET', timeout: 5000 });
    const d = resp.body;
    if (d?.code === 200 && d?.url) return d.url;
    if (typeof d === 'string' && d.startsWith('http')) return d;
    throw new Error('念心 失败');
};

// ==================== FFAPI ====================
const extractFFURL = (d) => {
    if (!d || typeof d !== 'object') return '';
    if (typeof d.url === 'string' && d.url.startsWith('http')) return d.url;
    if (d.data) {
        if (typeof d.data === 'string' && d.data.startsWith('http')) return d.data;
        if (typeof d.data.url === 'string' && d.data.url.startsWith('http')) return d.data.url;
        if (typeof d.data.play_url === 'string' && d.data.play_url.startsWith('http')) return d.data.play_url;
        if (d.data.vipmusic && typeof d.data.vipmusic.url === 'string' && d.data.vipmusic.url.startsWith('http')) return d.data.vipmusic.url;
        if (Array.isArray(d.data) && d.data[0]) {
            if (typeof d.data[0].url === 'string' && d.data[0].url.startsWith('http')) return d.data[0].url;
            if (typeof d.data[0] === 'string' && d.data[0].startsWith('http')) return d.data[0];
        }
    }
    return '';
};
const getFFAPI = async (songmid, quality, musicInfo) => {
    const src = (musicInfo && musicInfo.source) || '';
    const id = songmid || '';
    if (!id) return '';
    let page = '';
    if (src === 'tx') page = 'https://y.qq.com/n/ryqq/songDetail/' + id;
    else if (src === 'wy') page = 'https://music.163.com/song?id=' + id;
    else if (src === 'kw') page = 'https://www.kuwo.cn/play_detail/' + id;
    else if (src === 'kg') page = 'https://www.kugou.com/song/#hash=' + id;
    else if (src === 'mg') page = 'https://music.migu.cn/v3/music/song/' + id;
    else return '';
    const res = await httpFetch('https://ffapi.cn/int/v2/songurl?url=' + encodeURIComponent(page), { method: 'GET', timeout: 5000 });
    const d = res && res.body;
    if (typeof d === 'string') {
        try { const j = JSON.parse(d); return extractFFURL(j); } catch (e) { return ''; }
    }
    return extractFFURL(d);
};

// ==================== ChKSz 接口 ====================
const CHKSZ_CONFIG = USER_CONFIG.chksz;
const CHKSZ_NETEASE_LEVEL_MAP = {
    '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless',
    'hires': 'hires', 'atmos': 'jymaster', 'master': 'jymaster'
};
const CHKSZ_QQ_SIZE_MAP = {
    '128k': '128k', '192k': '320k', '320k': '320k',
    'flac': 'flac', 'hires': 'hires',
    'atmos': 'master', 'atmos_plus': 'master', 'master': 'master'
};
const getChkszWy = async (id, quality) => {
    const level = CHKSZ_NETEASE_LEVEL_MAP[quality];
    if (!level) throw new Error('chksz不支持该品质');
    const url = `https://api.chksz.com/api/163_music?id=${id}&level=${level}&apikey=${encodeURIComponent(CHKSZ_CONFIG.apikey)}`;
    const resp = await httpFetch(url, { timeout: 5000 });
    if (resp.statusCode !== 200 || resp.body.code !== 200 || !resp.body.data?.url)
        throw new Error(`chksz网易失败: ${resp.body?.msg || '无url'}`);
    return resp.body.data.url;
};
const getChkszTx = async (mid, quality) => {
    const size = CHKSZ_QQ_SIZE_MAP[quality];
    if (!size) throw new Error('chksz不支持该品质');
    const url = `https://api.chksz.com/api/qq_music?mid=${mid}&size=${size}&type=json&apikey=${encodeURIComponent(CHKSZ_CONFIG.apikey)}`;
    const resp = await httpFetch(url, { timeout: 5000 });
    if (resp.statusCode !== 200 || resp.body.code !== 200 || !resp.body.url)
        throw new Error(`chksz QQ失败: ${resp.body?.msg || '无url'}`);
    return resp.body.url;
};

// ==================== 酷我代理解密 ====================
const KW_DECRYPT_PROXY = USER_CONFIG.kwDecrypt;
const processKwEncryptedUrl = (data, source) => {
    if (source !== 'kw' || !KW_DECRYPT_PROXY.allowEncryptedLossless) return data?.url || '';
    let ekey = data?.ekey || simpleGetQueryParam(data?.url, 'ekey') || '';
    if (!ekey || !KW_DECRYPT_PROXY.url) return data?.url || '';
    const rawUrl = typeof data.url === 'string' ? data.url : String(data.url);
    try {
        return `${KW_DECRYPT_PROXY.url}?${KW_DECRYPT_PROXY.urlParamName}=${encodeURIComponent(rawUrl)}&${KW_DECRYPT_PROXY.ekeyParamName}=${encodeURIComponent(ekey)}`;
    } catch (e) { return rawUrl; }
};

// ==================== Token 认证 ====================
let userToken = '';
let tokenTimestamp = 0;
const TOKEN_TTL = 5 * 60 * 1000;
let deviceId = '';
let clientHeader = '';

const generateDeviceId = () => 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
const buildClientHeader = () => {
    let deviceType = 'unknown';
    try {
        const p = (env?.platform || '').toLowerCase();
        if (p.includes('android')) deviceType = 'Android';
        else if (p.includes('ios')) deviceType = 'iOS';
        else if (p.includes('win')) deviceType = 'Windows';
        else if (p.includes('mac')) deviceType = 'macOS';
        else if (p.includes('linux')) deviceType = 'Linux';
    } catch (e) {}
    return `HuiBiAggregate/v0.0.1 (${deviceType})`;
};
const generateToken = (ip) => {
    if (!deviceId) deviceId = generateDeviceId();
    const payload = {
        device_id: deviceId,
        ip: ip || '0.0.0.0',
        timestamp: Math.floor(Date.now() / 1000),
        random: Math.random().toString(36).substring(2, 12)
    };
    tokenTimestamp = Date.now();
    try {
        if (globalThis.lx?.utils?.buffer?.from) {
            const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
            return globalThis.lx.utils.buffer.bufToString(buf, 'base64');
        }
        if (typeof Buffer !== 'undefined') return Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64');
        return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    } catch (e) { return ''; }
};
const ensureTokenFresh = () => {
    if (!userToken || (Date.now() - tokenTimestamp) > TOKEN_TTL) {
        userToken = generateToken(null);
    }
};

// ==================== 缓存系统 ====================
const CACHE_TTL_MS = 21600000;
const CACHE_MAX_SIZE = 300;
const urlCache = new Map();
const getCachedUrl = (key) => {
    const entry = urlCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
        urlCache.delete(key);
        return null;
    }
    return entry.url;
};
const setCachedUrl = (key, url) => {
    urlCache.set(key, { url, timestamp: Date.now() });
    if (urlCache.size > CACHE_MAX_SIZE) {
        const oldest = urlCache.keys().next().value;
        if (oldest) urlCache.delete(oldest);
    }
};
const buildCacheKey = (source, songId, quality) => `${source}_${songId}_${quality}`;

// ==================== 后端定义 ====================

// -------- QQ 音乐后端 --------
const TX_BACKENDS = [
    ...(CHKSZ_CONFIG.apikey && CHKSZ_CONFIG.enableQQ ? [{ name: 'ChKSz QQ', fetch: async (songId, quality, info) => getChkszTx(info?.songmid || songId, quality) }] : []),
    { name: 'ygking QQ', fetch: getYgkingTx },
    { name: 'QQ越权', fetch: getQQExploit },
    { name: 'QQ官方', fetch: async (songmid, quality) => {
        const fileInfo = TX_FILE_CONFIG[quality];
        if (!fileInfo) throw new Error('不支持的音质');
        const guid = randomGuid();
        const file = fileInfo.s + songmid + fileInfo.e;
        const reqData = {
            req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param: { filename: [file], guid, songmid: [songmid], songtype: [0], uin: '0', loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20' } },
            loginUin: '0',
            comm: { uin: '0', format: 'json', ct: 24, cv: 0 },
        };
        const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: _u('cookn5**t)ll)^jh*') };
        if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE;
        const res = await httpFetch(_u('cookn5**p)t)ll)^jh*^bd(]di*hpnd^p)a^b'), { method: 'POST', headers, body: JSON.stringify(reqData) });
        const d = res.body;
        if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {
            const sip = d.req_0.data.sip || [_u('cookn5**dnpm`)nom`\\h)llhpnd^)ll)^jh*')];
            return sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl;
        }
        throw new Error('QQ官方: 无数据');
    } },
    { name: '星海主后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8ll!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海主后端: ' + (d?.msg || '无数据'));
    } },
    { name: '星海备后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**um^_t)_k_in)jmb*gs*\\kd*\\kd)kck:njpm^`8ll!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海备后端: ' + (d?.msg || '无数据'));
    } },
    { name: 'HelloWorld QQ', fetch: async (songmid, quality, musicInfo) => {
        const keyword = encodeURIComponent(musicInfo?.name || musicInfo?.songName || '');
        if (!keyword) throw new Error('HelloWorld QQ: 缺少歌曲名');
        const qMap = { '128k': '0', '320k': '1', 'flac': '4', 'master': '5' };
        const type = qMap[quality] || '1';
        const url = _u('cookn5**\\)\\\\)^\\]*ll)hpnd^:hnb8') + keyword + _u('!i8,!otk`8') + type;
        const res = await httpFetch(url, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d) {
            if (d.data?.music && typeof d.data.music === 'string' && d.data.music.startsWith('http')) return d.data.music;
            if (d.playUrl && typeof d.playUrl === 'string' && d.playUrl.startsWith('http')) return d.playUrl;
            if (d.url && typeof d.url === 'string' && d.url.startsWith('http')) return d.url;
            if (d.data?.url && typeof d.data.url === 'string' && d.data.url.startsWith('http')) return d.data.url;
        }
        throw new Error('HelloWorld QQ: 无有效链接');
    } },
    { name: '溯音QQ', fetch: async (songmid, quality) => {
        const brMap = { '128k': '7', '320k': '5', flac: '4', flac24bit: '1', hires: '1', atmos: '1', master: '1' };
        const br = brMap[quality] || '7';
        const res = await httpFetch(_u('cookn5**jd\\kd)i`o*\\kd*LLZHpnd^:f`t8jd\\kd(`a1,..]2(\\^-a(_^2_(323^(_.`-+2\\3-020!otk`8enji!]m8') + br + '&n=1&mid=' + songmid, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']]);
        if (url) return url;
        throw new Error('溯音QQ: 无数据');
    } },
    { name: 'xcvts', fetch: async (songmid, quality) => {
        const apiKeys = ['78993344b9bf1105655599009cdba3d2', 'ce778eb0d1858edfb4b2071a115f1edf'];
        const qualityMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' };
        const q = qualityMap[quality] || 'standard';
        const errors = [];
        for (const key of apiKeys) {
            try {
                const res = await httpFetch(_u('cookn5**\\kd)s^qon)^i*\\kd*hpnd^*ll:\\kdF`t8') + key + '&mid=' + songmid + '&type=' + q, { method: 'GET', timeout: 5000 });
                const d = res.body;
                const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']]);
                if (url) return url;
            } catch (e) { errors.push(e.message); }
        }
        throw new Error('xcvts: ' + errors.join(' | '));
    } },
    { name: 'vkeys', fetch: async (songmid, quality) => {
        const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' };
        const q = qualityMap[quality];
        if (!q) throw new Error('vkeys 不支持的音质');
        const res = await httpFetch(_u('cookn5**\\kd)qf`tn)^i*q-*hpnd^*o`i^`io*b`opmg:hd_8') + songmid + '&quality=' + q, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data && d.data.url) return d.data.url;
        if (d && d.url) return d.url;
        throw new Error('vkeys: 无数据');
    } },
    { name: 'vkeys旧版', fetch: async (songmid, quality) => {
        const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' };
        const q = qualityMap[quality];
        if (!q) throw new Error('vkeys旧版 不支持的音质');
        const res = await httpFetch(_u('cookn5**\\kd)qf`tn)^i*hpnd^*o`i^`io*njib*gdif:hd_8') + songmid + '&quality=' + q, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['data', 'url'], ['url']]);
        if (url) return url;
        throw new Error('vkeys旧版: 无数据');
    } },
    { name: '柳云API', fetch: async (songmid, quality) => {
        const qualityMap = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'master', hires: 'atmos', atmos: 'atmos', atmos_plus: 'atmos', master: 'master' };
        const q = qualityMap[quality] || '128k';
        let card = '';
        try {
            const cardRes = await httpFetch(_u('cookn5**bdocp])^jh*>c\\mg`nKdf\\^cp*hpnd^_g*m`g`\\n`n*_jrigj\\_*f`tn*]\\dhpnd^)oso'), { method: 'GET', timeout: 5000 });
            card = String(cardRes.body || '').trim();
        } catch (e) {}
        const res = await httpFetch(_u('cookn5**\\kd)gdptpid_^)^i*]\\dhpnd^*hpnd^pmg)kck:njpm^`8os!hpnd^D_8') + songmid + '&quality=' + q + (card ? '&card=' + encodeURIComponent(card) : ''), { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('柳云API: 无数据');
    } },
    { name: '317ak', fetch: async (songmid, quality) => {
        const brMap = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7', hires: '9', atmos: '10', atmos_plus: '10', master: '10' };
        const br = brMap[quality] || '5';
        const res = await httpFetch(_u('cookn5**\\kd).,2\\f)^i*\\kd*tditp`*lltditp`:^f`t8UF21LE>DC0KKD>EJJSPC!d8') + songmid + '&br=' + br + '&type=json&lrc=1', { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('317ak: 无数据');
    } },
    { name: '玉宁熙', fetch: async (songmid, quality) => {
        const qualityMap = { '128k': '标准', '320k': 'HQ', flac: 'SQ', flac24bit: '母带', hires: '母带', atmos: '母带', master: '母带' };
        const q = qualityMap[quality] || '标准';
        const res = await httpFetch(_u('cookn5**\\kd(q-)tp\\a`ib)^i*<KD*llhpnd^)kck:otk`8') + encodeURIComponent(q) + '&mid=' + songmid + '&apikey=3ff23523e47465224a3f48579acf41f241540ce04b6cc0b94164f37a5b6299d5', { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data && d.data.music) return d.data.music;
        throw new Error('玉宁熙: 无数据');
    } },
    { name: '收集聚合', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**^t\\kd)ojk*<KD*llZhpnd^)kck:\\kdf`t8,aa_a02..a0_0.321+`1._2`/1]\\,2/.3_4a2]4_a^,3^0,]`,,+4.31a_2/^.\\,!otk`8enji!hd_8') + songmid, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.url) return d.url;
        throw new Error('收集聚合: 无数据');
    } },
    { name: 'lxmusic88', fetch: async (songmid, quality) => {
        try {
            const res = await httpFetch(_u('cookn5**33)gshpnd^)si((adln3n*gshpnd^q/*pmg*os*') + songmid + '/' + quality, { method: 'GET', timeout: 5000, headers: { 'x-request-key': 'lxmusic' } });
            const d = res.body;
            if (d && (d.code === 0 || d.code === 200) && d.data) return d.data;
            if (d && d.url) return d.url;
        } catch (e) {}
        const res = await httpFetch(_u('cookn5**33)gshpnd^)si((adln3n*gshpnd^q.*pmg*os*') + songmid + '/' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data) return d.data;
        throw new Error('lxmusic88: 无数据');
    } },
    { name: '念心直链', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*os)kck:d_8') + songmid + '&level=' + quality + '&type=mp3', { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d;
        if (d && d.url) return d.url;
        throw new Error('念心直链: 无数据');
    } },
    { name: '妖狐', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)t\\jcp_)^i*\\kd*hpnd^*llZkgpn:d_8') + songmid + '&level=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('妖狐: 无数据');
    } },
    { name: 'ChKsZ', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)^cfnu)ojk*\\kd'), { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'qq', songmid, quality }) });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('ChKsZ: ' + (d?.msg || '无数据'));
    } },
    { name: 'Huibq', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**gshpnd^\\kd)jim`i_`m)^jh*pmg*os*') + songmid + '/' + quality, { method: 'GET', timeout: 5000, headers: { 'X-Request-Key': 'share-v3' } });
        const d = res.body;
        if (d && d.code === 0) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('Huibq: 无数据');
    } },
    { name: '聚合API', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)hpnd^)g`m_)_k_in)jmb*os'), { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ musicInfo: { songmid }, type: quality }) });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('聚合API: 无数据');
    } },
    { name: 'FishAPI', fetch: async (songmid, quality) => {
        const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 };
        const br = brMap[quality];
        if (!br) throw new Error('FishAPI 不支持的音质');
        const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br: br }, encodeURIComponent(songmid));
        const url = result && result.url ? cleanUrl(String(result.url)) : '';
        if (url.startsWith('http')) return url;
        throw new Error('FishAPI: 无数据');
    } },
    { name: 'HYWmusic', fetch: async (songmid, quality) => {
        const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=tx&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, { method: 'GET', timeout: 5000, headers: { 'X-Card-Key': HYW_CARD_KEY } });
        const d = res.body;
        if (d && d.code === 200) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('HYWmusic: 无数据');
    } },
    { name: 'FFAPI', fetch: getFFAPI },
];

// -------- 网易云音乐后端 --------
const WY_BACKENDS = [
    ...(CHKSZ_CONFIG.apikey && CHKSZ_CONFIG.enableNetease ? [{ name: 'ChKSz 网易', fetch: async (songId, quality) => getChkszWy(songId, quality) }] : []),
    { name: '残像 WY', fetch: async (songId, quality) => {
        const info = { songId: songId, songName: '', singer: '' };
        return getCanxiang(songId, quality, info);
    } },
    { name: '网易云官方', fetch: async (songmid, quality) => {
        const level = WY_LEVEL_MAP[quality] || 'standard';
        const targetUrl = _u('cookn5**dio`ma\\^`.)hpnd^),1.)^jh*`\\kd*njib*`ic\\i^`*kg\\t`m*pmg*q,');
        const eapiUrl = '/api/song/enhance/player/url/v1';
        const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' };
        const encrypted = wyEapi(eapiUrl, payload);
        let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!';
        if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue;
        const res = await httpFetch(targetUrl, {
            method: 'POST', timeout: 5000,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
                Referer: _u('cookn5**hpnd^),1.)^jh*'),
                Cookie: cookieValue,
            },
            form: encrypted,
        });
        const d = res.body;
        if (d && d.data && d.data[0] && d.data[0].url && !d.data[0].freeTrialInfo) return d.data[0].url;
        if (d && d.data && d.data[0] && d.data[0].freeTrialInfo) throw new Error('VIP歌曲仅试听（配置Cookie后可用完整版）');
        throw new Error('网易云官方: 无数据');
    } },
    { name: 'ChKsZ-VIP', fetch: async (songmid, quality) => {
        const level = WY_LEVEL_MAP[quality] || 'standard';
        const res = await httpFetch(_u('cookn5**\\kd)^cfnu)ojk*\\kd*,1.Zhpnd^:d_8') + songmid + '&level=' + level, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('ChKsZ-VIP: ' + (d?.msg || '无数据'));
    } },
    { name: '笒鬼鬼', fetch: async (songmid, quality) => {
        const level = WY_LEVEL_MAP[quality] || 'standard';
        const res = await httpFetch(_u('cookn5**\\kd)^`ibpdbpd)^i*\\kd*i`o`\\n`*hpnd^Zq,)kck:d_8') + songmid + '&type=json&level=' + level, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data && d.data.url) return d.data.url;
        if (d && d.url) return d.url;
        throw new Error('笒鬼鬼: 无数据');
    } },
    { name: 'ikun网易云', fetch: async (songmid, quality, musicInfo) => {
        const songId = musicInfo?.hash ?? songmid;
        const res = await httpFetch(_u('cookn5**^)rrrr`])ojk*hpnd^*pmg'), {
            method: 'POST', timeout: 5000,
            headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-music-request/2.9.0', 'X-Api-Key': '' },
            body: { source: 'wy', musicId: songId, quality: quality },
            follow_max: 5,
        });
        const d = res.body;
        if (!d || isNaN(Number(d.code))) throw new Error('ikun网易云: 未知错误');
        if (d.code === 200 && d.url) return d.url;
        if (d.code === 403) throw new Error('ikun网易云: 鉴权失败');
        if (d.code === 429) throw new Error('ikun网易云: 请求过速');
        throw new Error('ikun网易云: ' + (d.message || '获取URL失败'));
    } },
    { name: '溯音163', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**jd\\kd)i`o*\\kd*Hpnd^Z,1.:d_8') + songmid + '&type=json', { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.url) return d.url;
        if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url;
        if (d && d.data && d.data.url) return d.data.url;
        throw new Error('溯音163: 无数据');
    } },
    { name: 'toubiec', fetch: async (songmid, quality) => {
        const level = WY_LEVEL_MAP[quality] || 'standard';
        const res = await httpFetch(_u('cookn5**rt\\kd)ojp]d`^)^i*\\kd*hpnd^*pmg'), {
            method: 'POST', timeout: 5000,
            headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Origin: _u('cookn5**rt\\kd)ojp]d`^)^i'), Referer: _u('cookn5**rt\\kd)ojp]d`^)^i*') },
            body: JSON.stringify({ id: songmid, level }),
        });
        const d = res.body;
        if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url;
        if (d && d.url) return d.url;
        throw new Error('toubiec: 无数据');
    } },
    { name: '星海主后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8i`o`\\n`!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海主后端: ' + (d?.msg || '无数据'));
    } },
    { name: '星海备后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**um^_t)_k_in)jmb*gs*\\kd*\\kd)kck:njpm^`8i`o`\\n`!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海备后端: ' + (d?.msg || '无数据'));
    } },
    { name: 'bugpk', fetch: async (songmid, quality) => {
        const level = WY_LEVEL_MAP[quality] || 'standard';
        const res = await httpFetch(_u('cookn5**\\kd)]pbkf)^jh*\\kd*,1.Zhpnd^:otk`8enji!d_n8') + songmid + '&level=' + level, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url'], ['data', 0, 'url']]);
        if (url) return url;
        throw new Error('bugpk: 无数据');
    } },
    { name: '念心直链', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cook5**hpnd^)isdisu)^jh*rt)kck:d_8') + songmid + '&level=' + quality + '&type=mp3', { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d;
        if (d && d.url) return d.url;
        throw new Error('念心直链: 无数据');
    } },
    { name: '妖狐', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)t\\jcp_)^i*\\kd*hpnd^*rtqdk:d_8') + songmid + '&level=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('妖狐: 无数据');
    } },
    { name: 'lxmusic88', fetch: async (songmid, quality) => {
        const level = WY_LEVEL_MAP[quality] || 'standard';
        const res = await httpFetch(_u('cookn5**33)gshpnd^)si((adln3n*gshpnd^q/*pmg*rt*') + songmid + '/' + level, { method: 'GET', timeout: 5000, headers: { 'x-request-key': 'lxmusic' } });
        const d = res.body;
        if (d && (d.code === 0 || d.code === 200)) {
            if (d.data) return d.data;
            if (d.url) return d.url;
        }
        throw new Error('lxmusic88: 无数据');
    } },
    { name: 'FishAPI', fetch: async (songmid, quality) => {
        const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 };
        const br = brMap[quality];
        if (!br) throw new Error('FishAPI 不支持的音质');
        const result = await fishPost({ types: 'url', id: songmid, source: 'netease', br: br }, encodeURIComponent(songmid));
        const url = result && result.url ? cleanUrl(String(result.url)) : '';
        if (url.startsWith('http')) return url;
        throw new Error('FishAPI: 无数据');
    } },
    { name: 'Huibq', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**gshpnd^\\kd)jim`i_`m)^jh*pmg*rt*') + songmid + '/' + quality, { method: 'GET', timeout: 5000, headers: { 'X-Request-Key': 'share-v3' } });
        const d = res.body;
        if (d && d.code === 0) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('Huibq: 无数据');
    } },
    { name: '聚合API', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)hpnd^)g`m_)_k_in)jmb*rt'), { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ musicInfo: { songmid }, type: quality }) });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('聚合API: 无数据');
    } },
    { name: 'HYWmusic', fetch: async (songmid, quality) => {
        const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=wy&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, { method: 'GET', timeout: 5000, headers: { 'X-Card-Key': HYW_CARD_KEY } });
        const d = res.body;
        if (d && d.code === 200) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('HYWmusic: 无数据');
    } },
    { name: 'FFAPI', fetch: getFFAPI },
];

// -------- 酷我音乐后端 --------
const KW_BACKENDS = [
    { name: '酷我官方', fetch: async (songmid, quality, musicInfo) => {
        const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' };
        const br = brMap[quality];
        if (!br) throw new Error('酷我官方 不支持的音质');
        let rid = musicInfo?.rid || '';
        if (!rid && musicInfo?.musicrid) rid = String(musicInfo.musicrid).replace(/^MUSIC_/, '');
        if (!rid) rid = songmid;
        const res = await httpFetch(_u('cookn5**hj]d)fprj)^i*hj]d)n:a8r`]!md_8') + rid + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('酷我官方: 无数据');
    } },
    { name: 'yunmge酷我', fetch: getYunmgeKw },
    { name: '星海主后端', fetch: async (songmid, quality, musicInfo) => {
        const name = musicInfo?.name || '';
        const singer = musicInfo?.singer || '';
        const interval = musicInfo?.interval || '';
        const albumName = musicInfo?.albumName || musicInfo?.album || '';
        const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8fr!i\\h`8') + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海主后端: ' + (d?.msg || '无数据'));
    } },
    { name: '星海备后端', fetch: async (songmid, quality, musicInfo) => {
        const name = musicInfo?.name || '';
        const singer = musicInfo?.singer || '';
        const interval = musicInfo?.interval || '';
        const albumName = musicInfo?.albumName || musicInfo?.album || '';
        const res = await httpFetch(_u('cookn5**um^_t)_k_in)jmb*gs*\\kd*\\kd)kck:njpm^`8fr!i\\h`8') + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海备后端: ' + (d?.msg || '无数据'));
    } },
    { name: '酷我流媒体', fetch: async (songmid, quality, musicInfo) => {
        const level = KW_STREAM_LEVEL_MAP[quality] || 'master';
        const songIdTmp = musicInfo?.songmid || musicInfo?.id || musicInfo?.hash || musicInfo?.songId || musicInfo?.musicId || songmid;
        if (!songIdTmp) throw new Error('酷我流媒体: 找不到歌曲ID');
        const songId = String(songIdTmp).trim();
        return _u('cook5**,20)-2),11)-.1534-3*frnom`\\h:d_8') + encodeURIComponent(songId) + '&level=' + level + '&stream=1';
    } },
    { name: '念心直链', fetch: async (songmid, quality) => {
        const level = qualityToLevel(quality);
        const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*fr)kck:d_8') + songmid + '&level=' + level + '&type=mp3', { method: 'GET', timeout: 5000 });
        if (typeof res.body === 'string' && res.body.startsWith('http')) return res.body;
        if (res.body?.url) return res.body.url;
        throw new Error('念心直链: 无数据');
    } },
    { name: '笒鬼鬼', fetch: async (songmid, quality) => {
        const level = KW_LEVEL_MAP[quality] || '128k';
        const res = await httpFetch(_u('cookn5**\\kd)^`ibpdbpd)^i*\\kd*fprj*hpnd^Zq,)kck:d_8') + songmid + '&type=song&format=json&level=' + level, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['data', 'url'], ['url']]);
        if (url) return url;
        throw new Error('笒鬼鬼: 无数据');
    } },
    { name: '妖狐', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)t\\jcp_)^i*\\kd*hpnd^*frqdk:d_8') + songmid + '&level=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('妖狐: 无数据');
    } },
    { name: '聚合API', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)hpnd^)g`m_)_k_in)jmb*fr'), { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ musicInfo: { songmid }, type: quality }) });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('聚合API: 无数据');
    } },
    { name: '酷我手机版', fetch: async (songmid, quality) => {
        const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' };
        const br = brMap[quality];
        if (!br) throw new Error('酷我手机版 不支持的音质');
        const res = await httpFetch(_u('cookn5**ihj]d)fprj)^i*hj]d)n:a8r`]!pn`m8+!njpm^`8frkg\\t`mc_Z\\mZ/).)+)3Zod\\i]\\jZO,<Zldmpd)\\kf!otk`8^jiq`moZpmgZrdocZndbi!md_8') + songmid + '&br=' + br, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl;
        throw new Error('酷我手机版: 无数据');
    } },
    { name: '酷我车机版', fetch: async (songmid, quality) => {
        const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' };
        const br = brMap[quality];
        if (!br) throw new Error('酷我车机版 不支持的音质');
        const res = await httpFetch(_u('cookn5**hj]d)fprj)^i*hj]d)n:a8r`]!pn`m8+!njpm^`8frkg\\t`m^\\mZ\\mZ1)+)+)4Z=Zed\\fjibZqc)\\kf!otk`8^jiq`moZpmgZrdocZndbi!]m8') + br + '&sig=0&rid=' + songmid, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl;
        throw new Error('酷我车机版: 无数据');
    } },
    { name: '聆澜', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**njpm^`)ncdld\\ied\\ib)^i*\\kd*hpnd^*pmg:njpm^`8fr!njibD_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        if (d && d.data && d.data.url) return d.data.url;
        throw new Error('聆澜: 无数据');
    } },
    { name: 'HYWmusic', fetch: async (songmid, quality) => {
        const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, { method: 'GET', timeout: 5000, headers: { 'X-Card-Key': HYW_CARD_KEY } });
        const d = res.body;
        if (d && d.code === 200) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('HYWmusic: 无数据');
    } },
    { name: '溯音酷我', fetch: async (songmid, quality, musicInfo) => {
        const brMap = { '128k': '7', '192k': '5', '320k': '5', flac: '1', flac24bit: '1' };
        const br = brMap[quality] || '7';
        const name = musicInfo?.name || '';
        const singer = musicInfo?.singer || '';
        const keyword = name + (singer ? ' ' + singer : '');
        if (!keyword) throw new Error('溯音酷我: 缺少歌曲名');
        const res = await httpFetch(_u('cookn5**jd\\kd)i`o*\\kd*Fprj:hnb8') + encodeURIComponent(keyword) + '&n=1&br=' + br, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data && d.data.url) return d.data.url;
        if (d && d.url) return d.url;
        throw new Error('溯音酷我: 无数据');
    } },
    { name: 'HelloWorld', fetch: async (songmid, quality, musicInfo) => {
        const songId = musicInfo?.rid || musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid;
        if (!songId) throw new Error('HelloWorld: 找不到歌曲ID');
        const requestPath = '/lxmusicv4/url/kw/' + songId + '/' + quality;
        const sign = helloWorldSign(requestPath);
        const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign;
        const res = await httpFetch(url, { method: 'GET', timeout: 5000, headers: { 'accept': 'application/json', 'x-request-key': HELLO_WORLD_API_KEY } });
        const d = res.body;
        if (d && (d.code === 0 || d.code === 200)) {
            const musicUrl = d.data || d.url;
            if (musicUrl) return musicUrl;
        }
        throw new Error('HelloWorld: ' + (d?.msg || '无数据'));
    } },
    { name: '星海酷我', fetch: getXinghaiKw },
    { name: 'FFAPI', fetch: getFFAPI },
];

// -------- 酷狗音乐后端（高音质后端优先） --------
const KG_BACKENDS = [
    // 高音质后端（支持 master/hires/atmos）
    { name: '星海主后端', fetch: async (songmid, quality, musicInfo) => {
        const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid;
        const albumId = musicInfo?.albumId || '';
        const mainHash = hash;
        const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8fb!lp\\gdot8') + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + mainHash + '&hash=' + hash, { method: 'GET', timeout: 8000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海主后端: ' + (d?.msg || '无数据'));
    } },
    { name: '念心KG', fetch: getNianxinKg },
    { name: '长青海棠', fetch: async (songmid, quality, musicInfo) => {
        const level = KG_LEVEL_MAP[quality] || 'standard';
        const hash = musicInfo?.hash || musicInfo?.songmid || songmid;
        const res = await httpFetch(_u('cookn5**hpnd^n`mq`m)c\\do\\ibr)^^*q,*hpnd^*m`njgq`(pmg'), {
            method: 'POST', timeout: 8000,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ source: 'kg', rid: hash, level: level }),
        });
        const d = res.body;
        if (d && d.code === 0 && d.data && d.data.url) return d.data.url;
        throw new Error('长青海棠: ' + (d?.msg || '无数据'));
    } },
    { name: 'HelloWorld', fetch: async (songmid, quality, musicInfo) => {
        const songId = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid;
        if (!songId) throw new Error('HelloWorld: 找不到歌曲ID');
        const requestPath = '/lxmusicv4/url/kg/' + songId + '/' + quality;
        const sign = helloWorldSign(requestPath);
        const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign;
        const res = await httpFetch(url, { method: 'GET', timeout: 8000, headers: { 'accept': 'application/json', 'x-request-key': HELLO_WORLD_API_KEY } });
        const d = res.body;
        if (d && (d.code === 0 || d.code === 200)) {
            const musicUrl = d.data || d.url;
            if (musicUrl) return musicUrl;
        }
        throw new Error('HelloWorld: ' + (d?.msg || '无数据'));
    } },
    { name: 'ChKsZ', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)^cfnu)ojk*\\kd'), {
            method: 'POST', timeout: 8000,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ source: 'kg', songmid, quality }),
        });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('ChKsZ: ' + (d?.msg || '无数据'));
    } },
    // 中音质及兜底后端（降级用，超时短）
    { name: '星海备后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**um^_t)_k_in)jmb*gs*\\kd*\\kd)kck:njpm^`8fb!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 3000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海备后端: ' + (d?.msg || '无数据'));
    } },
    { name: '妖狐', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)t\\jcp_)^i*\\kd*hpnd^*fbqdk:d_8') + songmid + '&level=' + quality, { method: 'GET', timeout: 3000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('妖狐: 无数据');
    } },
    { name: '酷狗官方', fetch: async (songmid, quality, musicInfo) => {
        const hash = musicInfo?.hash || songmid;
        const albumId = musicInfo?.albumId || '';
        const res = await httpFetch(_u('cookn5**rrr\\kd)fpbjp)^jh*tt*di_`s)kck:m8kg\\t*b`o_\\o\\!c\\nc8') + hash + '&platid=4&album_id=' + albumId + '&mid=00000000000000000000000000000000', { method: 'GET', timeout: 3000 });
        const d = res.body;
        if (d && d.status === 1 && d.data && d.data.play_backup_url) return d.data.play_backup_url;
        if (d && d.status === 1 && d.data && d.data.play_url) return d.data.play_url;
        throw new Error('酷狗官方: 无数据');
    } },
    { name: '长青SVIP直链', fetch: async (songmid, quality, musicInfo) => {
        const level = KG_LEVEL_MAP[quality] || 'standard';
        const hash = musicInfo?.hash || musicInfo?.songmid || songmid;
        const url = _u('cookn5**hpnd^)c\\do\\ibr)^^*fbll,*fb)kck:otk`8hk.!d_8') + hash + '&level=' + level;
        const res = await httpFetch(url, { method: 'GET', timeout: 3000 });
        const d = res.body;
        if (typeof d === 'string' && d.startsWith('http')) return d;
        if (d && d.url) return d.url;
        throw new Error('长青SVIP直链: 无数据');
    } },
    { name: '长青POST', fetch: async (songmid, quality, musicInfo) => {
        const level = KG_LEVEL_MAP[quality] || 'standard';
        const hash = musicInfo?.hash || songmid;
        const res = await httpFetch(_u('cook5**,20)-2),11)-.1*fbll,*fb)kck'), {
            method: 'POST', timeout: 3000,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ source: 'kg', id: hash, level: level }),
        });
        const d = res.body;
        if (typeof d === 'string' && d.startsWith('http')) return d;
        if (d && d.url) return d.url;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('长青POST: 无数据');
    } },
    { name: '聚合API', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)hpnd^)g`m_)_k_in)jmb*fb'), { method: 'POST', timeout: 3000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ musicInfo: { songmid }, type: quality }) });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('聚合API: 无数据');
    } },
    { name: '海棠API', fetch: async (songmid, quality, musicInfo) => {
        const level = KG_LEVEL_MAP[quality] || 'standard';
        const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid;
        const res = await httpFetch(_u('cookn5**hpnd^\\kd)c\\do\\ibr)i`o*fbll*fb)kck:otk`8enji!d_8') + hash + '&level=' + level, { method: 'GET', timeout: 3000 });
        const d = res.body;
        const url = extractUrl(d, [['url'], ['data', 'url']]);
        if (url) return url;
        throw new Error('海棠API: 无数据');
    } },
    { name: '聆澜', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**njpm^`)ncdld\\ied\\ib)^i*\\kd*hpnd^*pmg:njpm^`8fb!njibD_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 3000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        if (d && d.data && d.data.url) return d.data.url;
        throw new Error('聆澜: 无数据');
    } },
    { name: 'HYWmusic', fetch: async (songmid, quality) => {
        const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, { method: 'GET', timeout: 3000, headers: { 'X-Card-Key': HYW_CARD_KEY } });
        const d = res.body;
        if (d && d.code === 200) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('HYWmusic: 无数据');
    } },
    { name: '星海酷狗', fetch: getXinghaiKg },
    { name: 'FFAPI', fetch: getFFAPI },
];

// -------- 咪咕音乐后端 --------
const MG_BACKENDS = [
    { name: '星海咪咕', fetch: getXinghaiMg },
    { name: 'Migu直接源', fetch: async (songmid, quality) => {
        const level = qualityToLevel(quality);
        const res = await httpFetch(_u('cookn5**hpnd^)hdbp)^i*q.*\\kd*hpnd^*\\p_djKg\\t`m*b`oKg\\tDiaj:^jktmdbcoD_8') + encodeURIComponent(String(songmid)) + '&level=' + level, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data && d.data.playUrl) return d.data.playUrl;
        if (d && d.url) return d.url;
        if (d && d.playUrl) return d.playUrl;
        throw new Error('Migu直接源: 无数据');
    } },
    { name: 'Migu API', fetch: async (songmid, quality) => {
        const levelMap = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ' };
        const level = levelMap[quality] || 'HQ';
        const res = await httpFetch(_u('cookn5**\\kk)^)ia)hdbp)^i*HDBPH-)+*nom\\o`bt*gdno`i(pmg*q-)-:^jktmdbcoD_8') + encodeURIComponent(String(songmid)) + '&quality=' + level, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.data && d.data.url) return d.data.url;
        if (d && d.url) return d.url;
        if (d && d.data && d.data.playUrl) return d.data.playUrl;
        throw new Error('Migu API: 无数据');
    } },
    { name: '星海主后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8hdbp!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海主后端: ' + (d?.msg || '无数据'));
    } },
    { name: '星海备后端', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**um^_t)_k_in)jmb*gs*\\kd*\\kd)kck:njpm^`8hdbp!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        throw new Error('星海备后端: ' + (d?.msg || '无数据'));
    } },
    { name: '聚合API', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**\\kd)hpnd^)g`m_)_k_in)jmb*hb'), { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ musicInfo: { songmid }, type: quality }) });
        const d = res.body;
        if (d && d.code === 200 && d.data && d.data.url) return d.data.url;
        throw new Error('聚合API: 无数据');
    } },
    { name: '念心直链', fetch: async (songmid, quality) => {
        const level = qualityToLevel(quality);
        const res = await httpFetch(_u('cook5**hpnd^)isdisu)^jh*hb)kck:d_8') + encodeURIComponent(String(songmid)) + '&level=' + level + '&type=mp3', { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (typeof d === 'string' && d.startsWith('http')) return d;
        if (d && d.url) return d.url;
        throw new Error('念心直链: 无数据');
    } },
    { name: '聆澜', fetch: async (songmid, quality) => {
        const res = await httpFetch(_u('cookn5**njpm^`)ncdld\\ied\\ib)^i*\\kd*hpnd^*pmg:njpm^`8hb!njibD_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 5000 });
        const d = res.body;
        if (d && d.code === 200 && d.url) return d.url;
        if (d && d.data && d.data.url) return d.data.url;
        throw new Error('聆澜: 无数据');
    } },
    { name: 'HYWmusic', fetch: async (songmid, quality) => {
        const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, { method: 'GET', timeout: 5000, headers: { 'X-Card-Key': HYW_CARD_KEY } });
        const d = res.body;
        if (d && d.code === 200) {
            if (d.url) return d.url;
            if (d.data && d.data.url) return d.data.url;
        }
        throw new Error('HYWmusic: 无数据');
    } },
    { name: 'FFAPI', fetch: getFFAPI },
];

// ==================== 核心请求函数（智能降级 + 并发/顺序Fallback） ====================
const handleGetMusicUrl = async (source, musicInfo, userQuality) => {
    const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id;
    if (!songId) throw new Error('无法获取歌曲ID');

    const supportedQualities = MUSIC_QUALITY[source] || ['128k'];
    let startIndex = QUALITY_PRIORITY.indexOf(userQuality);
    if (startIndex === -1) startIndex = QUALITY_PRIORITY.length - 1;

    const backends = {
        tx: TX_BACKENDS,
        wy: WY_BACKENDS,
        kw: KW_BACKENDS,
        kg: KG_BACKENDS,
        mg: MG_BACKENDS,
    }[source];
    if (!backends) throw new Error('未知音源: ' + source);

    const startTime = Date.now();

    for (let i = startIndex; i < QUALITY_PRIORITY.length; i++) {
        const quality = QUALITY_PRIORITY[i];
        if (!supportedQualities.includes(quality)) continue;

        const cacheKey = buildCacheKey(source, songId, quality);
        const cached = getCachedUrl(cacheKey);
        if (cached) {
            console.log(`[回避聚合] 缓存命中: ${source} ${quality}`);
            if (quality !== userQuality) console.warn(`[回避聚合] 用户请求 ${userQuality}，已降级至 ${quality}`);
            return cached;
        }

        console.log(`[回避聚合] 尝试音质: ${quality} (用户请求: ${userQuality})`);

        // 对于高音质（master/hires/flac24bit/atmos），只尝试前N个高音质后端，超时设8秒
        let firstTierCount = 5;
        if (quality === 'master' || quality === 'hires' || quality === 'flac24bit' || quality === 'atmos' || quality === 'atmos_plus') {
            firstTierCount = 8; // 更多高音质后端
        }
        const firstTier = backends.slice(0, firstTierCount);
        let finalUrl = null;
        const errors = [];

        try {
            const result = await Promise.any(firstTier.map(async (backend) => {
                let url = await backend.fetch(songId, quality, musicInfo);
                // 音质严格校验
                if (!qualityMatch(url, quality)) {
                    throw new Error(`音质不匹配: 请求 ${quality}，但返回链接不符合高音质格式`);
                }
                if (source === 'kw' && typeof url === 'string' && url.includes('ekey')) {
                    url = processKwEncryptedUrl({ url, ekey: simpleGetQueryParam(url, 'ekey') }, source) || url;
                }
                if (url && typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
                    return url;
                }
                throw new Error(`${backend.name} 返回无效URL`);
            }));
            finalUrl = result;
        } catch (err) {
            if (err.errors) err.errors.forEach(e => errors.push(e.message || e));
            else errors.push(err.message);
        }

        if (!finalUrl) {
            // 如果高音质后端失败，再尝试剩余所有后端（可能降级），但使用较短超时
            for (const backend of backends.slice(firstTierCount)) {
                try {
                    let url = await backend.fetch(songId, quality, musicInfo);
                    if (!qualityMatch(url, quality)) {
                        throw new Error(`音质不匹配: 请求 ${quality}，但返回链接不符合`);
                    }
                    if (source === 'kw') url = processKwEncryptedUrl({ url, ekey: simpleGetQueryParam(url, 'ekey') }, source) || url;
                    if (url && typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
                        finalUrl = url;
                        break;
                    }
                    errors.push(`${backend.name}: 返回无效URL`);
                } catch (e) {
                    errors.push(`${backend.name}: ${e.message}`);
                }
            }
        }

        if (finalUrl) {
            setCachedUrl(cacheKey, finalUrl);
            const elapsed = Date.now() - startTime;
            console.log(`[回避聚合] ✅ 成功获取 ${source} ${quality} (${elapsed}ms)`);
            if (quality !== userQuality) console.warn(`[回避聚合] ⚠️ 用户请求 ${userQuality}，已降级至 ${quality}`);
            return finalUrl;
        }

        console.warn(`[回避聚合] ❌ 音质 ${quality} 全部失败，尝试降级`);
    }

    throw new Error(`所有音质尝试失败（从 ${userQuality} 降至最低）`);
};

// ==================== 事件注册 ====================
on(EVENT_NAMES.request, ({ action, source, info }) => {
    if (action === 'musicUrl') {
        return handleGetMusicUrl(source, info.musicInfo, info.type);
    }
    return Promise.reject('action not support: ' + action);
});

// ==================== 初始化 ====================
deviceId = generateDeviceId();
clientHeader = buildClientHeader();
userToken = generateToken(null);

const sources = {};
MUSIC_SOURCE.forEach(item => {
    const nameMap = { tx: 'QQ音乐', wy: '网易云音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐' };
    sources[item] = {
        name: nameMap[item] || item,
        type: 'music',
        actions: ['musicUrl'],
        qualitys: MUSIC_QUALITY[item],
    };
});

send(EVENT_NAMES.inited, {
    status: true,
    openDevTools: false,
    sources: sources,
});

console.log('[回避聚合] v0.0.1 已加载');
console.log('[回避聚合] 平台: ' + MUSIC_SOURCE.join(', '));
console.log('[回避聚合] 缓存 TTL: ' + (CACHE_TTL_MS / 3600000) + ' 小时');
if (CHKSZ_CONFIG.apikey) console.log('[回避聚合] ChKSz API 已启用');
if (KW_DECRYPT_PROXY.allowEncryptedLossless && KW_DECRYPT_PROXY.url) console.log('[回避聚合] 酷我代理解密已启用');
/* ===== END huibi ===== */
    },
  },
  {
    id: "doubao",
    name: "豆包定制",
    fn: function (globalThis, document) {
/* ===== BEGIN doubao (豆包定制) ===== */
/*!
 * @name 豆包定制[聚合音源]
 * @description v11.11接口满编版：溯音酷我128k恢复(10-15实测Range 206可播)，kw 128k五路兜底(溯音酷我/星海后端/酷我官方/长青/念心)满编；探测歌曲池轮换(晴天/海阔天空/稻香)防单曲被风控误判；v11.10双音质分域探测/音质校验/音质优先保持
 * @version 11.11 接口满编版
 * @author 豆包定制
 * @contribution 实测(2026-10-15)：溯音酷我flac✅206、128k✅恢复(10-07时410死链→10-15新签名可播)；溯音163(免费歌)✅；GDAPI(320)✅m801直链；星海后端(带X-Token)✅kw-bj；酷我官方✅206；网易云outer✅302；长青kw/念心kw✅302→car-er 206；仍失效:溯音QQ(-403)/溯音咪咕(502)/星海备(000)/星海zrcdy(410废弃)；上游全部无更新(pdone指纹一致/洛雪v2.12.6/星海51372B一致)
 */
// ============================================================
// 第一部分：常量配置
// ============================================================
const CACHE_TTL_MS = 21600000;          // 6小时 成功缓存
const FAIL_CACHE_TTL_MS = 300000;       // 5分钟 失败缓存
const CACHE_MAX_SIZE = 500;
const FAIL_CACHE_MAX_SIZE = 300;
const HTTP_URL_REGEX = /^https?:\/\//i;
const BREAKER_THRESHOLD = 3;            // 连续失败熔断阈值
const BREAKER_COOLDOWN_MS = 180000;     // 熔断冷却 3分钟
const RETRY_TIMES = 1;                  // 网络错误重试次数(v11.8:2→1，避免重试放大)
const RACE_OVERALL_TIMEOUT_MS = 6000;   // fallbackRace 整体超时(v11.8新增)

const ERROR_CODES = {
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  PARAM_ERROR: 'PARAM_ERROR',
  COPYRIGHT_LIMIT: 'COPYRIGHT_LIMIT',
  RATE_LIMIT: 'RATE_LIMIT',
  SERVER_ERROR: 'SERVER_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  MISMATCH: 'SONG_MISMATCH',
  CONFIG_ERROR: 'CONFIG_ERROR'
};

const TIMEOUT_CONFIG = { search: 3000, parse: 5000, default: 5000 }; // v11.8: parse 8000→5000

// API 端点
// GD Studio（实测：仅网易云 netease，br=999→真实flac/br=320→320k/br=128→128k；免费公共服务，5分钟50次限制，仅用于wy高音质链，不进128k兜底竞速）
const GD_API = "https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light";
const XINGHAI_BACKUP_API = "https://music-dl.sayqz.com/api/"; // 实测：域名不可解析，已失效（保留常量便于恢复）
// 溯音系（实测：仅 Kuwo 可用；QQ -403维护中；163 免费歌恢复可用；咪咕 502 IP限制）
const SUYIN_QQ_API = "https://oiapi.net/api/QQ_Music";
const SUYIN_QQ_KEY = "oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575";
const SUYIN_163_API = "https://oiapi.net/api/Music_163";
const SUYIN_KUWO_API = "https://oiapi.net/api/Kuwo";
const SUYIN_MIGU_API = "https://api.xcvts.cn/api/music/migu";
// Huibq：实测仅酷我真实可用，其他平台假兜底，默认关闭
const HUIBQ_API = "https://lxmusicapi.onrender.com";
const HUIBQ_REQUEST_KEY = "share-v3";
// 聆川（未配置，默认关闭）
const LINGCHUAN_API = "https://api.lingchuan.com/v1";
// 星海后端主域聚合（v11.8重新接入：仅 kw、仅128k；实测 code==200→真实酷我mp3；wy 签名URL本机403疑绑定后端出口IP，未接入wy）
const XINGHAI_BACKEND_API = "https://yy.zddyr.top/lx/api/";
// 网易云官方 outer 直连（免费歌302→真实mp3；VIP/无版权歌404自动跳过；固定128k）
const WY_OUTER_API = "https://music.163.com/song/media/outer/url?id={id}.mp3";
// 酷我官方直连（自研：搜索r.s→rid→convert_url，固定128k真实mp3，无第三方）
const KUWO_SEARCH_API = "http://search.kuwo.cn/r.s";
const KUWO_CONVERT_API = "http://antiserver.kuwo.cn/anti.s";
// ikun 服务器源（需卡密；填入 IKUN_API_KEY 并开启 ikun 开关后生效）
const IKUN_API = "https://api.ikunshare.com";
const IKUN_API_KEY = ""; // 填入你的 ikun 卡密后开启使用

// 长青SVIP（实测：IP白名单/无链接/需付费level，已失效，默认关闭）
const CHANGQING_URL_TEMPLATES = {
  tx: "http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}",
  wy: "http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}",
  kw: "https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}",
  kg: "https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}",
  mg: "https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}"
};
// 念心SVIP（实测：全部404/空跳转，已失效，默认关闭）
const NIANXIN_URL_TEMPLATES = {
  tx: "https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3",
  wy: "http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3",
  kw: "http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3",
  kg: "https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3",
  mg: "http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3"
};

// ============================================================
// 第二部分：音源开关（按实测结果配置，可自行调整）
// ============================================================
const SOURCE_TOGGLES = {
  // ---- 默认开启（实测可用） ----
  suyinKuwo: true,      // 溯音酷我：全平台兜底(第三方，支持flac/320k/128k)
  wyOuter: true,        // 网易云官方outer直连：固定128k免费歌直链(实测可用)
  kuwoOfficial: true,   // 酷我官方直连：固定128k真实mp3(实测可用，无第三方)
  suyin163: true,       // 溯音163：免费歌真实128k直链，VIP歌url:null自动跳过
  gdWy: true,           // GD Studio：wy flac/320k高音质优先源(限5min50次，仅高音质链用)
  xinghaiBackend: true, // 星海后端主域：kw 128k 第三重兜底(与溯音酷我/酷我官方并列)
  // ---- 默认关闭（接口失效/需配置，可自行开启） ----
  xinghaiBackup: false, // 星海备：域名不可解析
  suyinQQ: false,       // 溯音QQ：实测-403维护中
  suyinMigu: false,     // 溯音咪咕：实测502(上游IP被咪咕封)
  changqingVip: true,  // 长青：v11.9实测仅kw恢复(302→car-er.kuwo.cn新鲜mp3)，仅kw 128k兜底
  nianxinVip: true,    // 念心：v11.9实测仅kw恢复(302→car-er.kuwo.cn新鲜mp3)，仅kw 128k兜底
  huibq: false,         // Huibq：实测仅酷我真实，其他平台假兜底
  lingchuan: false,     // 聆川：需配置
  ikun: false           // ikun服务器源：需卡密(IKUN_API_KEY)，填入后开启
};

// ============================================================
// 第二部分B：健康探测模块（v11.8：探测清单收敛为当前可用源 + 并发探测 + 统一跟随302）
// ============================================================
// 运行时开关：随探测结果自动变化；buildSourceChain 以它为准
const runtimeToggles = { ...SOURCE_TOGGLES };

const HEALTH_CHECK_INTERVAL_MS = 10 * 60 * 1000; // 每10分钟一轮
const HEALTH_CHECK_INITIAL_DELAY_MS = 60 * 1000; // 加载后1分钟开始第一轮
const HEALTH_CHECK_TIMEOUT = 6000;                // 单次探测超时(v11.8:4000→6000，减少误摘)
const PROBE_PASS_REQUIRED = 2;                    // 连续通过2次才判定可用（防抖动）
const PROBE_FAIL_REQUIRED = 2;                    // 连续失败2次才判定失效（防抖动）
// v11.11：探测歌曲池轮换（晴天/海阔天空/稻香），避免单曲被风控导致探测误判
const PROBE_SONG_POOL = ["晴天", "海阔天空", "稻香"];

// 各源探测请求定义：仅保留当前可用源，失效源不再每轮空打
function buildProbeConfig() {
  const probeSong = PROBE_SONG_POOL[(globalThis.__probeRound || 0) % PROBE_SONG_POOL.length];
  return {
    gdWy: {
      url: `${GD_API}&types=url&source=netease&id=186016&br=320`,
      check: b => !!b && typeof b === "object" && typeof b.url === "string" && b.url.length > 0
    },
    xinghaiBackend: {
      url: `${XINGHAI_BACKEND_API}?source=kw&name=${encodeURIComponent("晴天")}&singer=${encodeURIComponent("周杰伦")}&songmid=1&interval=&albumName=&quality=128k`,
      headers: { "X-Token": xinghaiBackendToken(), "X-Client": "lx-aggregate/11.7" },
      check: b => !!b && typeof b === "object" && Number(b.code) === 200 && typeof b.url === "string" && b.url.length > 0
    },
    suyin163: {
      url: `${SUYIN_163_API}?id=2652820720`, // 探测用免费歌（code:0 + data[0].url 真实mp3）
      check: b => !!b && typeof b === "object" && Array.isArray(b.data) && typeof (b.data[0] || {}).url === "string" && b.data[0].url.length > 0
    },
    suyinKuwo: {
      // v11.10 P0：双音质分域探测(flac br=1 + 128k br=7)，任一可播即算源存活；
      // 修复"128k仍410死链但flac已恢复新签名"时单路探测误判整体失效、误摘高音质源
      // v11.11：探测歌曲走 PROBE_SONG_POOL 轮换，防单曲被风控误判
      probes: [
        {
          url: `${SUYIN_KUWO_API}?msg=${encodeURIComponent(probeSong)}&n=1&br=1`,
          check: b => !!b && typeof b === "object" && (!!(b.data && b.data.url) || /音乐链接/.test(String(b.message || ""))),
          extractUrl: b => ((b && b.data && b.data.url) ? b.data.url : (String((b && b.message) || "").match(/音乐链接[：:](\S+)/) || [])[1]) || null
        },
        {
          url: `${SUYIN_KUWO_API}?msg=${encodeURIComponent(probeSong)}&n=1&br=7`,
          check: b => !!b && typeof b === "object" && (!!(b.data && b.data.url) || /音乐链接/.test(String(b.message || ""))),
          extractUrl: b => ((b && b.data && b.data.url) ? b.data.url : (String((b && b.message) || "").match(/音乐链接[：:](\S+)/) || [])[1]) || null
        }
      ]
    },
    wyOuter: {
      url: WY_OUTER_API.replace("{id}", "2652820720"),
      headers: { "User-Agent": getMobileUserAgent() },
      checkRes: res => res.statusCode === 200 && /audio|octet|mpeg/i.test(String(res.headers?.["content-type"] || ""))
    },
    kuwoOfficial: {
      url: `${KUWO_SEARCH_API}?client=kt&all=${encodeURIComponent("晴天 周杰伦")}&pn=0&rn=1&ft=music&rformat=json&encoding=utf8`,
      headers: { "User-Agent": getMobileUserAgent() },
      check: b => {
        const raw = typeof b === "string" ? b : String(b || "");
        return raw.includes("MP3RID") && raw.includes("abslist");
      }
    },
    // v11.9：长青kw/念心kw 302→car-er.kuwo.cn新鲜mp3，Range校验可播(用rid=228908 晴天周杰伦)
    changqingVip: {
      url: CHANGQING_URL_TEMPLATES.kw.replace("{id}", "228908").replace("{level}", "standard"),
      headers: { "User-Agent": getMobileUserAgent(), "Range": "bytes=0-1023" },
      checkRes: res => (res.statusCode === 200 || res.statusCode === 206) && /audio|octet|mpeg/i.test(String(res.headers?.["content-type"] || "")) && !/kw\.php/.test(String(res.url || ""))
    },
    nianxinVip: {
      url: NIANXIN_URL_TEMPLATES.kw.replace("{id}", "228908").replace("{level}", "standard"),
      headers: { "User-Agent": getMobileUserAgent(), "Range": "bytes=0-1023" },
      checkRes: res => (res.statusCode === 200 || res.statusCode === 206) && /audio|octet|mpeg/i.test(String(res.headers?.["content-type"] || "")) && !/nxinxz\.com/.test(String(res.url || ""))
    }
  };
}

const probeState = {
  passCount: {},
  failCount: {},
  running: false
};

async function probeSingleSource(id, cfg) {
  // v11.10 P0：支持多路探测(probes)，任一路"结构+可播"通过即算源存活；
  // 解决溯音酷我"flac已恢复但128k仍410"时，单路(仅128k)探测误判整体失效、误摘高音质源的问题
  const probes = cfg.probes || [{
    url: cfg.url,
    headers: cfg.headers,
    check: cfg.check,
    checkRes: cfg.checkRes,
    extractUrl: cfg.extractUrl
  }];
  try {
    const results = await Promise.all(probes.map(async p => {
      try {
        const res = await httpRequest(p.url || "", {
          method: "GET",
          headers: { "User-Agent": getMobileUserAgent(), ...(p.headers || {}) },
          timeout: HEALTH_CHECK_TIMEOUT,
          follow_max: 5   // v11.8 P0：统一跟随302，修复wyOuter(outer 302→mp3)被误判失败
        });
        let usable = p.checkRes ? p.checkRes(res) : (p.check ? p.check(res.body) : true);
        // v11.9 P0：结构/状态通过后，对解析出的音频URL做Range可播性二次校验，
        // 识破"网关200、结构完整、但CDN签名已过期410死链"的假存活(如溯音酷我)
        if (usable && typeof p.extractUrl === "function") {
          const audioUrl = p.extractUrl(res.body);
          usable = audioUrl ? await isAudioPlayable(audioUrl) : false;
        }
        return usable;
      } catch (e) {
        return false;
      }
    }));
    return { usable: results.some(Boolean), raw: null };
  } catch (e) {
    return { usable: false, raw: null };
  }
}

function applyProbeResult(id, usable) {
  if (usable) {
    probeState.failCount[id] = 0;
    probeState.passCount[id] = (probeState.passCount[id] || 0) + 1;
    if (probeState.passCount[id] >= PROBE_PASS_REQUIRED) {
      const wasOff = runtimeToggles[id] === false;
      if (wasOff) {
        runtimeToggles[id] = true;
        logInfo(`健康探测: [${id}] 连续${PROBE_PASS_REQUIRED}次探测通过，已自动启用`);
      }
      probeState.passCount[id] = 0; // 重置，避免反复打日志
    }
  } else {
    probeState.passCount[id] = 0;
    probeState.failCount[id] = (probeState.failCount[id] || 0) + 1;
    if (probeState.failCount[id] >= PROBE_FAIL_REQUIRED) {
      const wasOn = runtimeToggles[id] === true;
      if (wasOn) {
        runtimeToggles[id] = false;
        logWarn(`健康探测: [${id}] 连续${PROBE_FAIL_REQUIRED}次探测失败，已自动关闭(恢复后会自动启用)`);
      }
      probeState.failCount[id] = 0;
    }
  }
}

async function runHealthCheck() {
  if (probeState.running) return;
  probeState.running = true;
  // v11.11：轮次先递增再构建配置，确保探测歌曲池轮换从首轮生效
  const round = (globalThis.__probeRound = (globalThis.__probeRound || 0) + 1);
  const probeConfig = buildProbeConfig();
  const ids = Object.keys(probeConfig);
  logInfo(`健康探测: 开始第${round}轮，共${ids.length}个源(并发)`);
  // v11.8 P2：改并发探测，一轮从~50s降到~6s
  await Promise.all(ids.map(async id => {
    const result = await probeSingleSource(id, probeConfig[id]);
    applyProbeResult(id, result.usable);
  }));
  const active = Object.keys(runtimeToggles).filter(k => runtimeToggles[k]);
  logInfo(`健康探测: 本轮完成，当前自动启用: ${active.join(", ")}`);
  probeState.running = false;
}

function startHealthCheck() {
  setTimeout(async () => {
    try { await runHealthCheck(); } catch (e) { logWarn(`健康探测异常: ${e.message}`); }
    setTimeout(function tick() {
      runHealthCheck().then(() => {
        setTimeout(tick, HEALTH_CHECK_INTERVAL_MS);
      }).catch(() => {
        setTimeout(tick, HEALTH_CHECK_INTERVAL_MS);
      });
    }, HEALTH_CHECK_INTERVAL_MS);
  }, HEALTH_CHECK_INITIAL_DELAY_MS);
}

const Q = ["128k", "320k", "flac", "flac24bit"];
const PLATFORM_QUALITIES = { wy: Q, tx: Q, kw: Q, kg: Q, mg: Q };
// v11.8 P0-6：上报 qualitys 按真实能力裁剪——不再上报无人能交付的 flac24bit
const REPORT_QUALITIES = {
  wy: ["128k", "320k", "flac"],   // outer/suyin163=128k；GD Studio=flac；suyinKuwo=flac兜底
  tx: ["128k", "320k", "flac"],   // 仅 suyinKuwo 搜索酷我兜底
  kw: ["128k", "320k", "flac"],   // kuwoOfficial/xinghaiBackend=128k；suyinKuwo=flac
  kg: ["128k", "320k", "flac"],   // 仅 suyinKuwo 搜索酷我兜底
  mg: ["128k", "320k", "flac"]    // 仅 suyinKuwo 搜索酷我兜底
};

const PLATFORM_TO_XINGHAI_BACKUP = { wy: "netease", tx: "qq", kw: "kuwo" };
const QUALITY_TO_BR = { "128k": "128", "192k": "192", "320k": "320", flac: "740", flac24bit: "999", "24bit": "999" };
const QUALITY_TO_SUYIN_QQ_BR = { "128k": 7, "320k": 5, flac: 4, hires: 3, atmos: 2, master: 1, "24bit": 1 };
const QUALITY_TO_KUWO_BR = { flac: 1, "320k": 5, "128k": 7, "24bit": 1 };
const HIRES_QUALITY_SET = new Set(["24bit", "flac", "flac24bit", "hires", "master", "atmos"]);
// v11.8 P0-4：实际音质降级阶梯（去掉无源区分的192k短接），请求音质放首位再向下降级
const QUALITY_PRIORITY = ["flac24bit", "flac", "320k", "128k"];
// v11.8 P0-1：音质等级数值，用于源能力过滤与缓存音质校验
const QUALITY_RANK = { "128k": 1, "192k": 2, "320k": 3, flac: 4, flac24bit: 5, hires: 4, master: 5, atmos: 5, "24bit": 5 };
function qualityRank(q) { return QUALITY_RANK[String(q || "128k").toLowerCase()] || 1; }
const QUALITY_FIRST = true; // 音质优先模式：解析从请求音质(默认flac)开始逐级降级

const { EVENT_NAMES, request, on, send, utils, env, version } = globalThis.lx;

// ============================================================
// 第三部分：日志 + LRU双层缓存 + 断路器
// ============================================================
const LOG_ENABLED = true;
function logInfo(...args) { if (LOG_ENABLED) console.log("[聚合音源][信息]", ...args); }
function logWarn(...args) { if (LOG_ENABLED) console.warn("[聚合音源][警告]", ...args); }
function logError(...args) { if (LOG_ENABLED) console.error("[聚合音源][错误]", ...args); }

// v11.8：直接用原字符串作 Map 键（Map 支持字符串键），省掉32位哈希与碰撞覆盖
function createLRUCache(maxSize, ttl) {
  const map = new Map();
  return {
    get(key) {
      const entry = map.get(key);
      if (!entry) return null;
      if (Date.now() - entry.timestamp >= ttl) { map.delete(key); return null; }
      map.delete(key);
      map.set(key, entry);
      return entry.value;
    },
    set(key, value) {
      if (map.has(key)) map.delete(key);
      map.set(key, { value, timestamp: Date.now() });
      if (map.size > maxSize) {
        const firstKey = map.keys().next().value;
        if (firstKey !== undefined) map.delete(firstKey);
      }
    },
    hasExpired(key) {
      const entry = map.get(key);
      if (!entry) return false;
      return Date.now() - entry.timestamp >= ttl;
    },
    getExpired(key) {
      const entry = map.get(key);
      return entry ? entry.value : null;
    }
  };
}
const successCache = createLRUCache(CACHE_MAX_SIZE, CACHE_TTL_MS);
const failCache = createLRUCache(FAIL_CACHE_MAX_SIZE, FAIL_CACHE_TTL_MS);

const breakerMap = new Map();
function getBreaker(sourceId) {
  if (!breakerMap.has(sourceId)) {
    breakerMap.set(sourceId, { state: 'closed', failureCount: 0, lastFailureTime: 0, totalRequests: 0, totalSuccess: 0, totalTime: 0 });
  }
  return breakerMap.get(sourceId);
}
function canExecute(sourceId) {
  const b = getBreaker(sourceId);
  if (b.state === 'closed') return true;
  if (b.state === 'open') {
    if (Date.now() - b.lastFailureTime >= BREAKER_COOLDOWN_MS) {
      b.state = 'half-open';
      return true;
    }
    return false;
  }
  return false;
}
function recordSuccess(sourceId, duration) {
  const b = getBreaker(sourceId);
  b.totalRequests++;
  b.totalSuccess++;
  b.totalTime += duration;
  if (b.state === 'half-open') { b.state = 'closed'; b.failureCount = 0; logWarn(`断路器[${sourceId}] 半开试探成功，恢复`); }
  b.failureCount = 0;
}
function recordFailure(sourceId) {
  const b = getBreaker(sourceId);
  b.totalRequests++;
  b.failureCount++;
  b.lastFailureTime = Date.now();
  if (b.state === 'half-open') { b.state = 'open'; logWarn(`断路器[${sourceId}] 半开试探失败，重新熔断`); return; }
  if (b.state === 'closed' && b.failureCount >= BREAKER_THRESHOLD) {
    b.state = 'open';
    logWarn(`断路器[${sourceId}] 连续失败${BREAKER_THRESHOLD}次，熔断${BREAKER_COOLDOWN_MS / 1000}秒`);
  }
}
function getSourceStats(sourceId) {
  const b = getBreaker(sourceId);
  return {
    successRate: b.totalRequests === 0 ? 1 : b.totalSuccess / b.totalRequests,
    avgTime: b.totalSuccess === 0 ? 9999 : b.totalTime / b.totalSuccess,
    state: b.state
  };
}

// ============================================================
// 第四部分：HTTP 请求封装
// ============================================================
function httpRequest(url, options = { method: "GET" }) {
  const timeout = options.timeout || TIMEOUT_CONFIG.default;
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    request(url, { timeout, ...options }, (err, res) => {
      const duration = Date.now() - startTime;
      if (err) {
        const code = String(err.message || "").includes("timeout") ? ERROR_CODES.NETWORK_TIMEOUT : ERROR_CODES.NETWORK_ERROR;
        const error = new Error(`${code}: ${err.message}`);
        error.code = code;
        reject(error);
        return;
      }
      let body = res?.body;
      if (typeof body === "string") {
        const trimmed = body.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith('"')) {
          try { body = JSON.parse(trimmed); } catch (e) { /* 保持原始 */ }
        }
      }
      const result = { statusCode: res?.statusCode ?? 0, headers: res?.headers || {}, body, duration, url: res?.url || url };
      if (result.statusCode >= 500) {
        const error = new Error(`${ERROR_CODES.SERVER_ERROR}: HTTP ${result.statusCode}`);
        error.code = ERROR_CODES.SERVER_ERROR;
        reject(error);
      } else if (result.statusCode === 429) {
        const error = new Error(`${ERROR_CODES.RATE_LIMIT}: 被限流`);
        error.code = ERROR_CODES.RATE_LIMIT;
        reject(error);
      } else if (result.statusCode >= 400) {
        const error = new Error(`${ERROR_CODES.NETWORK_ERROR}: HTTP ${result.statusCode}`);
        error.code = ERROR_CODES.NETWORK_ERROR;
        reject(error);
      } else {
        resolve(result);
      }
    });
  });
}

async function httpRequestWithRetry(url, options = {}, retries = RETRY_TIMES) {
  let lastError = null;
  for (let i = 0; i <= retries; i++) {
    try {
      return await httpRequest(url, options);
    } catch (e) {
      lastError = e;
      // 网络错误/超时/5xx临时错误重试；4xx(403/404)与429限流不重试
      if (e.code !== ERROR_CODES.NETWORK_TIMEOUT && e.code !== ERROR_CODES.NETWORK_ERROR && e.code !== ERROR_CODES.SERVER_ERROR) break;
      if (i < retries) {
        const delay = Math.pow(2, i) * 200;
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw lastError;
}

function buildQueryString(params = {}) {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? "?" + parts.join("&") : "";
}

async function httpGet(url, params = {}, timeoutType = 'default') {
  const fullUrl = url + buildQueryString(params);
  const res = await httpRequestWithRetry(fullUrl, { method: "GET", timeout: TIMEOUT_CONFIG[timeoutType] || TIMEOUT_CONFIG.default });
  return res.body;
}

async function httpPost(url, body = {}, timeout = 60000) {
  const res = await httpRequestWithRetry(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    timeout
  });
  return res.body;
}

// v11.9 P0：轻量音频可播性判定——Range 取前1KB，206/200音频即视为可播；410/403/超时一律视为死链
async function isAudioPlayable(audioUrl, timeoutMs = 3000) {
  if (!audioUrl || typeof audioUrl !== "string" || !HTTP_URL_REGEX.test(audioUrl)) return false;
  try {
    const res = await httpRequest(audioUrl, {
      method: "GET",
      headers: { "User-Agent": getMobileUserAgent(), "Range": "bytes=0-1023" },
      timeout: timeoutMs,
      follow_max: 5
    });
    const ct = String(res.headers?.["content-type"] || "");
    if (res.statusCode === 206) return true;
    if (res.statusCode === 200 && /audio|octet|mpeg|mp3|flac|ogg|aac/i.test(ct)) return true;
    return false;
  } catch (e) {
    return false; // 410 Gone/403/超时/网络错误 均判定不可播
  }
}

// ============================================================
// 第五部分：歌曲信息与匹配工具
// ============================================================
function normalizeQuality(quality) {
  const q = String(quality || "").toLowerCase();
  if (q === "128k") return "low";
  if (q === "320k") return "standard";
  if (q === "flac" || q === "flac24bit" || q === "24bit") return "lossless";
  return "128k";
}

function selectQuality(requestedQuality, supportedQualities) {
  const requested = String(requestedQuality || "128k").toLowerCase();
  if (supportedQualities.includes(requested)) return requested;
  const idx = QUALITY_PRIORITY.indexOf(requested);
  const start = idx >= 0 ? idx : QUALITY_PRIORITY.length - 1;
  for (let i = start; i < QUALITY_PRIORITY.length; i++) {
    if (supportedQualities.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  }
  for (let i = QUALITY_PRIORITY.length - 1; i >= 0; i--) {
    if (supportedQualities.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  }
  return supportedQualities[0] || "128k";
}

function qualityToNetease(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac" || q === "flac24bit" || q === "hires" || q === "master" || q === "atmos" || q === "24bit") return "lossless";
  if (q === "320k" || q === "192k") return "exhigh";
  return "standard";
}

function qualityToSuyinQQ(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac24bit") return "hires";
  if (q === "192k") return "320k";
  return QUALITY_TO_SUYIN_QQ_BR[q] ? q : "128k";
}

function getMobileUserAgent() {
  return "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
}

function getSongId(songInfo) {
  return (songInfo?.id || songInfo?.songmid || songInfo?.songId || songInfo?.hash || songInfo?.rid || songInfo?.mid || songInfo?.strMediaMid || songInfo?.mediaId || "").toString();
}

function getHashOrMid(songInfo) {
  return songInfo?.hash ?? songInfo?.songmid ?? songInfo?.id ?? null;
}

function getQQSongId(songInfo) {
  const mid = songInfo?.meta?.qq?.mid || songInfo?.meta?.mid || songInfo?.songmid ||
    (typeof songInfo?.id === "string" && !/^\d+$/.test(songInfo.id) ? songInfo.id : null);
  if (mid) return { type: "mid", value: mid };
  const songid = songInfo?.meta?.qq?.songid || songInfo?.meta?.songid ||
    (typeof songInfo?.id === "number" ? songInfo.id :
      (typeof songInfo?.id === "string" && /^\d+$/.test(songInfo.id) ? Number(songInfo.id) : null));
  if (songid) return { type: "songid", value: songid };
  return null;
}

function normalizeSongInfo(raw) {
  const id = raw?.id || raw?.vid ? String(raw.id || raw.vid) : "";
  return {
    id, songmid: id, hash: id,
    name: raw?.name ? String(raw.name) : "未知歌曲",
    singer: raw?.artists ? String(raw.artists) : "未知歌手",
    albumName: raw?.album ? String(raw.album) : "",
    duration: raw?.duration ? Math.floor(Number(raw.duration) / 1000) : 0,
    pic: raw?.cover || raw?.pic ? String(raw.cover || raw.pic) : "",
    _raw: raw || {}
  };
}

function getFirstData(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data[0] || null;
  if (data && typeof data === "object" && data[0]) return data[0];
  return null;
}

function normalizeKeyword(keyword) {
  if (!keyword) return "";
  return String(keyword)
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, "")
    .replace(/[^\w\u4e00-\u9fa5]/g, "")
    .trim()
    .toLowerCase();
}

function titleMatch(a, b) {
  const na = normalizeKeyword(a);
  const nb = normalizeKeyword(b);
  if (!na || !nb) return true;
  return na.includes(nb) || nb.includes(na);
}

function durationMatch(dur1, dur2, threshold = 5) {
  if (!dur1 || !dur2) return true;
  return Math.abs(Number(dur1) - Number(dur2)) <= threshold;
}

function buildSearchKeywords(songInfo) {
  const keywords = [];
  const name = songInfo?.name || "";
  const album = songInfo?.albumName || songInfo?.album || "";
  const singer = songInfo?.singer || "";
  if (name && album) {
    const kw = normalizeKeyword(name + album);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name && singer) {
    const kw = normalizeKeyword(name + singer);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name) {
    const kw = normalizeKeyword(name);
    if (kw) keywords.push({ keyword: kw, strict: false });
  }
  return keywords;
}

function songInfoMatch(responseData, songInfo) {
  const song = responseData?.song || responseData?.data?.song || "";
  const singer = responseData?.singer || responseData?.data?.singer || "";
  const album = responseData?.album || responseData?.data?.album || "";
  if (!titleMatch(song, songInfo?.name || "")) return false;
  if (songInfo?.singer && singer && !titleMatch(singer, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && album && !titleMatch(album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

function parseMessageSongInfo(message) {
  if (!message) return null;
  const result = {};
  const lines = String(message).split("\n");
  for (const line of lines) {
    if (line.startsWith("歌名：")) result.song = line.replace("歌名：", "").trim();
    if (line.startsWith("歌手：")) result.singer = line.replace("歌手：", "").trim();
    if (line.startsWith("专辑：")) result.album = line.replace("专辑：", "").trim();
  }
  return result.song ? result : null;
}

function validateUrl(url, sourceName) {
  if (!url || typeof url !== "string") throw new Error(`${ERROR_CODES.NOT_FOUND}: ${sourceName}返回空URL`);
  if (!HTTP_URL_REGEX.test(url.trim())) throw new Error(`${ERROR_CODES.PARAM_ERROR}: ${sourceName}非法URL格式`);
  return url;
}

// v11.8 P1：缓存 key 加入 songId 维度，避免同名不同版本冲突
function buildCacheKey(prefix, songInfo, quality = "") {
  const id = songInfo?.id || songInfo?.songmid || songInfo?.hash || songInfo?.rid || "";
  const name = songInfo?.name || "";
  const singer = songInfo?.singer || "";
  const album = songInfo?.albumName || songInfo?.album || "";
  return `${prefix}_${id}_${name}_${singer}_${album}_${quality}`;
}

// v11.8 P1：缓存值记录实际音质 {url, quality}，命中/过期兜底时校验
function getCachedUrl(cacheKey) { return successCache.get(cacheKey); }
function setCachedUrl(cacheKey, url, quality) { successCache.set(cacheKey, { url, quality: quality || "128k" }); }
function setFailCached(failKey) { failCache.set(failKey, true); }

// ============================================================
// 第六部分：音源实现
// ============================================================

/* 网易云官方 outer 直连（免费歌302直链，固定128k，VIP/无版权歌404自动跳过） */
async function wyOuterGetUrl(platform, songId, quality, songInfo) {
  if (platform !== "wy") throw new Error(`${ERROR_CODES.PARAM_ERROR}: 网易云官方仅支持wy平台`);
  const id = songId ?? songInfo?.id ?? songInfo?.songmid;
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 网易云官方缺少歌曲ID`);
  const url = WY_OUTER_API.replace("{id}", encodeURIComponent(String(id)));
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "User-Agent": getMobileUserAgent() },
    timeout: TIMEOUT_CONFIG.parse,
    follow_max: 5
  });
  const ct = String(res.headers?.["content-type"] || "");
  if (res.statusCode !== 200 || !/audio|octet|mpeg/i.test(ct)) {
    throw new Error(`${ERROR_CODES.NOT_FOUND}: 网易云该歌曲不可试听(可能需VIP)，跳过`);
  }
  return res.url || url;
}

/* 酷我官方直连（自研：搜索 r.s → rid → convert_url，固定128k真实mp3，无第三方） */
function kuwoUnescape(text) {
  return String(text || "")
    .replace(/&nbsp;/g, " ")
    .replace(/\\u([0-9a-fA-F]{4})/g, (m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .trim();
}

async function kuwoOfficialSearch(keyword, rn = 10) {
  const url = `${KUWO_SEARCH_API}?client=kt&all=${encodeURIComponent(keyword)}&pn=0&rn=${rn}&ft=music&rformat=json&encoding=utf8`;
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "User-Agent": getMobileUserAgent() },
    timeout: TIMEOUT_CONFIG.search
  });
  const raw = typeof res.body === "string" ? res.body : String(res.body || "");
  // 酷我返回 Python repr 风格(单引号)，清洗为 JSON
  const cleaned = raw.replace(/'/g, '"');
  let parsed = null;
  try { parsed = JSON.parse(cleaned); } catch (e) { /* 解析失败走正则兜底 */ }
  if (parsed && Array.isArray(parsed.abslist)) {
    return parsed.abslist.map(item => ({
      rid: String(item.MP3RID || "").replace("MP3_", ""),
      name: kuwoUnescape(item.NAME),
      singer: kuwoUnescape(item.ARTIST),
      duration: Number(item.DURATION) || 0
    })).filter(i => i.rid);
  }
  // 正则兜底
  const items = [];
  const blockRe = /\{'MP3RID':'MP3_(\d+)'/g;
  let m;
  while ((m = blockRe.exec(raw))) {
    items.push({ rid: m[1], name: "", singer: "", duration: 0 });
  }
  return items;
}

async function kuwoOfficialConvert(rid) {
  if (!rid) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 酷我官方缺少rid`);
  const url = `${KUWO_CONVERT_API}?type=convert_url&rid=${encodeURIComponent(rid)}&format=mp3&response=url`;
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "User-Agent": getMobileUserAgent() },
    timeout: TIMEOUT_CONFIG.parse
  });
  const text = typeof res.body === "string" ? res.body.trim() : String(res.body || "").trim();
  if (!text || text === "refuse request!" || !HTTP_URL_REGEX.test(text)) {
    throw new Error(`${ERROR_CODES.NOT_FOUND}: 酷我官方convert_url未返回链接`);
  }
  return text;
}

async function kuwoOfficialGetUrl(platform, songId, quality, songInfo) {
  if (platform !== "kw") throw new Error(`${ERROR_CODES.PARAM_ERROR}: 酷我官方仅支持kw平台`);
  if (!songInfo?.name) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 酷我官方需要歌曲名`);
  const cacheKey = buildCacheKey("kwoff", songInfo, "128k");
  const cached = getCachedUrl(cacheKey);
  if (cached && cached.url) return cached.url;
  const targetName = normalizeKeyword(songInfo.name);
  const targetSinger = normalizeKeyword(songInfo.singer);
  const items = await kuwoOfficialSearch(`${songInfo.name} ${songInfo.singer || ""}`.trim(), 10);
  if (!items.length) throw new Error(`${ERROR_CODES.NOT_FOUND}: 酷我官方搜索无结果`);
  // 匹配优先级：歌名精确 → 歌名包含 → 第一首；歌手/时长辅助校验
  let match = null;
  for (const item of items) {
    if (normalizeKeyword(item.name) === targetName) { match = item; break; }
  }
  if (!match) {
    for (const item of items) {
      const n = normalizeKeyword(item.name);
      if (n && n.includes(targetName)) { match = item; break; }
    }
  }
  if (!match) match = items[0];
  const url = await kuwoOfficialConvert(match.rid);
  setCachedUrl(cacheKey, url, "128k");
  return url;
}

/* ikun 服务器源（需卡密，默认关闭；填入 IKUN_API_KEY 并开启开关后生效） */
async function ikunGetUrl(platform, songId, quality, songInfo) {
  if (!IKUN_API_KEY) throw new Error(`${ERROR_CODES.CONFIG_ERROR}: ikun未配置卡密`);
  if (platform !== "kw" && platform !== "wy") throw new Error(`${ERROR_CODES.PARAM_ERROR}: ikun仅支持kw/wy平台`);
  const id = songInfo?.hash ?? songInfo?.songmid ?? songId;
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: ikun缺少歌曲ID`);
  const url = `${IKUN_API}/url?source=${encodeURIComponent(platform)}&songId=${encodeURIComponent(id)}&quality=${encodeURIComponent(quality || "128k")}`;
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent(), "X-Request-Key": IKUN_API_KEY },
    timeout: TIMEOUT_CONFIG.parse,
    follow_max: 5
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error(`${ERROR_CODES.SERVER_ERROR}: ikun返回无效`);
  const code = Number(body.code);
  if (code === 200 && body.url) return body.url;
  if (code === 403) throw new Error(`${ERROR_CODES.CONFIG_ERROR}: ikun卡密失效/鉴权失败`);
  if (code === 429) throw new Error(`${ERROR_CODES.RATE_LIMIT}: ikun请求过频`);
  throw new Error(`${ERROR_CODES.NOT_FOUND}: ikun ${body.message || "获取URL失败"}`);
}

/* GD Studio（v11.8接入：仅wy，br=999真实flac/br=320 320k/br=128 128k；限5min50次，仅用于wy高音质链，高音质优先、不进128k兜底竞速） */
async function gdWyGetUrl(platform, songId, quality, songInfo) {
  if (platform !== "wy") throw new Error(`${ERROR_CODES.PARAM_ERROR}: GD Studio仅支持网易云`);
  const id = songId ?? songInfo?.id;
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 缺少wy songId`);
  const q = String(quality || "flac").toLowerCase();
  const gdBrMap = { "128k": "128", "192k": "320", "320k": "320", flac: "999", flac24bit: "999", hires: "999" };
  const br = gdBrMap[q] || "320";
  const url = `${GD_API}&types=url&source=netease&id=${encodeURIComponent(id)}&br=${br}`;
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "User-Agent": "LX-Music-Mobile", Accept: "application/json" },
    timeout: TIMEOUT_CONFIG.parse
  });
  const body = res.body;
  if (!body || typeof body !== "object" || !body.url) throw new Error((body && body.message) || `${ERROR_CODES.NOT_FOUND}: GD Studio未返回可用URL`);
  return body.url;
}

/* 星海备（实测域名不可解析，默认关闭，保留函数便于恢复） */
async function xinghaiBackupGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI_BACKUP[platform];
  if (!source) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 星海备不支持该平台`);
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 缺少songId`);
  const selectedQuality = selectQuality(quality, ["128k", "320k"]);
  return `${XINGHAI_BACKUP_API}?source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}&type=url&br=${encodeURIComponent(selectedQuality)}`;
}

/* 星海后端主域聚合（v11.8：仅 kw、仅128k；code==200→url；wy签名URL本机403故不支持wy） */
function xinghaiBackendToken() {
  try {
    const payload = {
      device_id: 'lx-' + Math.random().toString(36).substring(2, 10),
      ip: '0.0.0.0',
      timestamp: Math.floor(Date.now() / 1000),
      random: Math.random().toString(36).substring(2, 12)
    };
    if (globalThis.lx?.utils?.buffer?.from) {
      const buf = globalThis.lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
      return globalThis.lx.utils.buffer.bufToString(buf, 'base64');
    }
    return btoa(JSON.stringify(payload));
  } catch (e) {
    return '';
  }
}
async function xinghaiBackendGetUrl(platform, songId, quality, songInfo) {
  if (platform !== "kw") {
    throw new Error(`${ERROR_CODES.PARAM_ERROR}: 星海后端主域仅接入kw(wy签名URL本机403疑绑定后端出口IP，需家庭宽带自验后再开)`);
  }
  // 仅128k可用；高音质请求在此直接失败，让上层降级到下一级音质/下一源
  if (String(quality || "128k").toLowerCase() !== "128k") {
    throw new Error(`${ERROR_CODES.NOT_FOUND}: 星海后端仅支持kw 128k，高音质跳过`);
  }
  const id = songId ?? getHashOrMid(songInfo) ?? "1";
  const params = {
    source: "kw",
    name: songInfo?.name || '',
    singer: songInfo?.singer || '',
    songmid: id,
    interval: songInfo?.interval || songInfo?.duration || '',
    albumName: songInfo?.albumName || songInfo?.album || '',
    quality: '128k'
  };
  const query = Object.keys(params).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');
  const res = await httpRequestWithRetry(`${XINGHAI_BACKEND_API}?${query}`, {
    method: "GET",
    headers: {
      "X-Token": xinghaiBackendToken(),
      "X-Client": "lx-aggregate/11.7",
      "User-Agent": "LX-Music-Mobile"
    },
    timeout: TIMEOUT_CONFIG.parse
  });
  const body = res.body;
  if (!body || typeof body !== "object") throw new Error(`${ERROR_CODES.SERVER_ERROR}: 星海后端返回无效`);
  if (Number(body.code) !== 200 || !body.url) throw new Error(body.msg || `${ERROR_CODES.NOT_FOUND}: 星海后端无可用链接`);
  return body.url;
}

/* Huibq（实测仅酷我真实，其他平台假兜底，默认关闭） */
async function huibqGetUrl(platform, songId, quality, songInfo) {
  if (!HUIBQ_API || !HUIBQ_REQUEST_KEY) throw new Error(`${ERROR_CODES.CONFIG_ERROR}: Huibq未配置`);
  const songIdVal = songInfo?.hash ?? songInfo?.songmid ?? songId;
  if (!songIdVal) throw new Error(`${ERROR_CODES.PARAM_ERROR}: Huibq缺少ID`);
  const selectedQuality = selectQuality(quality, ["128k", "320k"]);
  const url = `${HUIBQ_API}/url/${platform}/${encodeURIComponent(songIdVal)}/${encodeURIComponent(selectedQuality)}`;
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent(), "X-Request-Key": HUIBQ_REQUEST_KEY },
    timeout: TIMEOUT_CONFIG.parse
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error(`${ERROR_CODES.SERVER_ERROR}: Huibq返回无效`);
  if (Number(body.code) !== 0 || !body.url) throw new Error(body.msg || `${ERROR_CODES.NOT_FOUND}: Huibq未返回URL`);
  return body.url;
}

/* 聆川（未配置，默认关闭） */
async function lingchuanGetUrl(platform, songId, quality, songInfo) {
  if (!LINGCHUAN_API) throw new Error(`${ERROR_CODES.CONFIG_ERROR}: 聆川未配置`);
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 聆川缺少hash/songmid`);
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = `${LINGCHUAN_API}/url?source=${encodeURIComponent(platform)}&songId=${encodeURIComponent(hashOrMid)}&quality=${encodeURIComponent(selectedQuality)}`;
  const res = await httpRequestWithRetry(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent() },
    follow_max: 5,
    timeout: TIMEOUT_CONFIG.parse
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error(`${ERROR_CODES.SERVER_ERROR}: 聆川返回无效`);
  if (Number(body.code) !== 200 || !body.url) throw new Error(body.message || `${ERROR_CODES.NOT_FOUND}: 聆川未返回URL`);
  return body.url;
}

/* 溯音QQ（实测-403维护中，默认关闭） */
async function suyinQQGetUrl(songInfo, quality) {
  const qqId = getQQSongId(songInfo);
  if (!qqId) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 溯音QQ缺少songmid/id`);
  const normalizedQuality = qualityToSuyinQQ(quality);
  const startBr = QUALITY_TO_SUYIN_QQ_BR[normalizedQuality] || QUALITY_TO_SUYIN_QQ_BR["128k"];
  const brList = [startBr, 4, 5, 7]
    .filter((val, idx, arr) => arr.indexOf(val) === idx && val >= startBr)
    .sort((a, b) => a - b);
  let lastError = null;
  for (const br of brList) {
    try {
      const reqParams = { key: SUYIN_QQ_KEY, type: "json", br, n: 1 };
      if (qqId.type === "mid") reqParams.mid = qqId.value;
      else reqParams.songid = qqId.value;
      const res = await httpGet(SUYIN_QQ_API, reqParams, 'parse');
      if (res?.music) return res.music;
      if (res?.url) return res.url;
      if (res?.message) {
        const match = String(res.message).match(/音频链接[：:](.+?)(?:\n|$)/);
        if (match && match[1]) return match[1].trim();
      }
      throw new Error(`${ERROR_CODES.NOT_FOUND}: 溯音QQ未找到音频链接`);
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(`${ERROR_CODES.NOT_FOUND}: 溯音QQ全部音质尝试失败`);
}

/* 溯音163（免费歌真实128k直链，VIP歌url:null自动跳过，默认开启） */
async function suyin163GetUrl(songInfo) {
  const id = songInfo?.songmid || songInfo?.id;
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 溯音163缺少songmid/id`);
  const res = await httpGet(SUYIN_163_API, { id }, 'parse');
  if (res?.code === 0 && res?.data) {
    const item = Array.isArray(res.data) ? res.data[0] : res.data;
    if (item?.url) return item.url;
  }
  throw new Error(`${ERROR_CODES.NOT_FOUND}: 溯音163获取失败`);
}

/* 溯音酷我（实测可用：核心音源 + 全平台兜底，支持flac/320k/128k） */
async function suyinKuwoSearch(keyword, br, songInfo = null) {
  const res = await httpGet(SUYIN_KUWO_API, { msg: keyword, n: 1, br }, 'parse');
  if (res?.data?.url) {
    if (songInfo && !songInfoMatch(res, songInfo)) throw new Error(`${ERROR_CODES.MISMATCH}: 溯音酷我歌曲信息不匹配`);
    return res.data.url;
  }
  if (res?.message) {
    const match = String(res.message).match(/音乐链接[：:](\S+)/);
    if (match && match[1]) {
      if (songInfo) {
        const parsed = parseMessageSongInfo(res.message);
        if (parsed && !songInfoMatch(parsed, songInfo)) throw new Error(`${ERROR_CODES.MISMATCH}: 溯音酷我歌曲信息不匹配`);
      }
      return match[1];
    }
  }
  throw new Error(`${ERROR_CODES.NOT_FOUND}: 溯音酷我未找到链接`);
}

async function suyinKuwoGetUrl(songInfo, quality) {
  if (!songInfo?.name) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 溯音酷我需要歌曲名`);
  const cacheKey = buildCacheKey("kw", songInfo, quality);
  const cached = getCachedUrl(cacheKey);
  if (cached && cached.url) return cached.url;
  const selectedQuality = selectQuality(quality, ["flac", "320k", "128k"]);
  const br = QUALITY_TO_KUWO_BR[selectedQuality] || 1;
  const keywords = buildSearchKeywords(songInfo);
  let lastError = null;
  for (const item of keywords) {
    try {
      const url = await suyinKuwoSearch(item.keyword, br, item.strict ? songInfo : null);
      if (url) {
        // v11.9 P0：解析出的酷我CDN链接必须Range可播，否则视为签名过期死链(410)，不缓存、不计成功，继续下一源
        if (!await isAudioPlayable(url, 2500)) {
          throw new Error(`${ERROR_CODES.NOT_FOUND}: 溯音酷我签名URL已过期(CDN 410)，不可播`);
        }
        setCachedUrl(cacheKey, url, selectedQuality);
        return url;
      }
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(`${ERROR_CODES.NOT_FOUND}: 溯音酷我失败`);
}

/* 溯音咪咕（实测502，默认关闭） */
async function suyinMiguGetUrl(songInfo) {
  if (!songInfo?.name) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 溯音咪咕需要歌曲名`);
  const cacheKey = buildCacheKey("mg", songInfo);
  const cached = getCachedUrl(cacheKey);
  if (cached && cached.url) return cached.url;
  const keywords = buildSearchKeywords(songInfo);
  let lastError = null;
  for (const item of keywords) {
    try {
      const res = await httpGet(SUYIN_MIGU_API, { gm: item.keyword, n: 1, num: 1, type: "json" }, 'parse');
      if (res?.code === 200 && res?.musicInfo) {
        if (item.strict && !songInfoMatch(res, songInfo)) throw new Error(`${ERROR_CODES.MISMATCH}: 溯音咪咕歌曲信息不匹配`);
        setCachedUrl(cacheKey, res.musicInfo, "128k");
        return res.musicInfo;
      }
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error(`${ERROR_CODES.NOT_FOUND}: 溯音咪咕失败`);
}

/* 溯音统一入口 */
async function suyinGetUrl(platform, songId, quality, songInfo) {
  switch (platform) {
    case "tx": return suyinQQGetUrl(songInfo, quality);
    case "wy": return suyin163GetUrl(songInfo);
    case "kw": return suyinKuwoGetUrl(songInfo, quality);
    case "mg": return suyinMiguGetUrl(songInfo);
    default: throw new Error(`${ERROR_CODES.PARAM_ERROR}: 溯音不支持该平台`);
  }
}

/* 长青SVIP（v11.9实测仅kw恢复：302→car-er.kuwo.cn新鲜mp3；wy/tx/kg/mg仍403/401/404，不可接） */
async function changqingGetUrl(platform, songId, quality, songInfo) {
  if (platform !== "kw") throw new Error(`${ERROR_CODES.PARAM_ERROR}: 长青今日仅kw恢复(其余平台仍403/401/404)`);
  const id = getPlatformSongId(platform, songInfo);
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 长青缺少kw rid`);
  // 仅128k测通，固定standard级别，忽略请求音质
  const target = CHANGQING_URL_TEMPLATES.kw.replace("{id}", encodeURIComponent(String(id))).replace("{level}", encodeURIComponent("standard"));
  // v11.9：跟随302取car-er.kuwo.cn新鲜mp3直链（Range轻量校验，不下载全曲）
  const res = await httpRequestWithRetry(target, {
    method: "GET",
    headers: { "User-Agent": getMobileUserAgent(), "Range": "bytes=0-1023" },
    timeout: TIMEOUT_CONFIG.parse,
    follow_max: 5
  });
  const finalUrl = res.url || target;
  if (!HTTP_URL_REGEX.test(finalUrl) || /kw\.php/.test(finalUrl)) {
    throw new Error(`${ERROR_CODES.NOT_FOUND}: 长青kw未跟随到音频直链`);
  }
  return finalUrl;
}

/* 念心SVIP（v11.9实测仅kw恢复：302→car-er.kuwo.cn新鲜mp3；其余平台仍404，不可接） */
async function nianxinGetUrl(platform, songId, quality, songInfo) {
  if (platform !== "kw") throw new Error(`${ERROR_CODES.PARAM_ERROR}: 念心今日仅kw恢复(其余平台仍404)`);
  const id = getPlatformSongId(platform, songInfo);
  if (!id) throw new Error(`${ERROR_CODES.PARAM_ERROR}: 念心缺少kw rid`);
  const target = NIANXIN_URL_TEMPLATES.kw.replace("{id}", encodeURIComponent(String(id))).replace("{level}", encodeURIComponent("standard"));
  const res = await httpRequestWithRetry(target, {
    method: "GET",
    headers: { "User-Agent": getMobileUserAgent(), "Range": "bytes=0-1023" },
    timeout: TIMEOUT_CONFIG.parse,
    follow_max: 5
  });
  const finalUrl = res.url || target;
  if (!HTTP_URL_REGEX.test(finalUrl) || /nxinxz\.com/.test(finalUrl)) {
    throw new Error(`${ERROR_CODES.NOT_FOUND}: 念心kw未跟随到音频直链`);
  }
  return finalUrl;
}

function getPlatformSongId(platform, songInfo) {
  if (platform === "kg") return songInfo?.hash || songInfo?.songmid || songInfo?.id || songInfo?.rid || songInfo?.mid || null;
  if (platform === "tx") {
    const qqId = getQQSongId(songInfo);
    if (qqId?.value) return qqId.value;
  }
  return songInfo?.songmid || songInfo?.id || songInfo?.songId || songInfo?.rid || songInfo?.hash || null;
}

// ============================================================
// 第七部分：音源注册表 + 调度（源级音质过滤 + 竞速回退 + 6s整体超时）
// ============================================================
// v11.8 P0-1：每个源标注 maxQuality 真实能力；buildSourceChain 按请求音质过滤，杜绝128k源冒充flac竞速
const SOURCE_HANDLERS = {
  gdWy: { id: "gdWy", name: "GD Studio(网易)", fn: gdWyGetUrl, maxQuality: "flac" },
  wyOuter: { id: "wyOuter", name: "网易云官方", fn: wyOuterGetUrl, maxQuality: "128k" },
  kuwoOfficial: { id: "kuwoOfficial", name: "酷我官方直连", fn: kuwoOfficialGetUrl, maxQuality: "128k" },
  ikun: { id: "ikun", name: "ikun", fn: ikunGetUrl, maxQuality: "flac" },
  xinghaiBackup: { id: "xinghaiBackup", name: "星海备", fn: xinghaiBackupGetUrl, maxQuality: "128k" },
  xinghaiBackend: { id: "xinghaiBackend", name: "星海后端", fn: xinghaiBackendGetUrl, maxQuality: "128k" },
  huibq: { id: "huibq", name: "Huibq", fn: huibqGetUrl, maxQuality: "320k" },
  lingchuan: { id: "lingchuan", name: "聆川", fn: lingchuanGetUrl, maxQuality: "320k" },
  suyinQQ: { id: "suyinQQ", name: "溯音QQ", fn: (platform, songId, quality, songInfo) => suyinGetUrl("tx", songId, quality, songInfo), maxQuality: "flac" },
  suyin163: { id: "suyin163", name: "溯音163", fn: (platform, songId, quality, songInfo) => suyinGetUrl("wy", songId, quality, songInfo), maxQuality: "128k" },
  suyinKuwo: { id: "suyinKuwo", name: "溯音酷我", fn: (platform, songId, quality, songInfo) => suyinKuwoGetUrl(songInfo, quality), maxQuality: "flac" },
  suyinMigu: { id: "suyinMigu", name: "溯音咪咕", fn: (platform, songId, quality, songInfo) => suyinGetUrl("mg", songId, quality, songInfo), maxQuality: "flac" },
  changqingVip: { id: "changqingVip", name: "长青kw", fn: changqingGetUrl, maxQuality: "128k" },
  nianxinVip: { id: "nianxinVip", name: "念心kw", fn: nianxinGetUrl, maxQuality: "128k" }
};

// 构建音源链：按平台 + 请求音质过滤源能力（maxQuality >= 请求音质），高音质源在前
function buildSourceChain(platform, quality) {
  const chain = [];
  const t = runtimeToggles;
  const q = String(quality || "128k").toLowerCase();
  const canDo = (h) => qualityRank(h.maxQuality) >= qualityRank(q);
  const push = (h) => { if (h && canDo(h)) chain.push(h); };

  if (platform === "kw") {
    // 高音质(flac/320k)：只有溯音酷我；128k：溯音酷我 + 星海后端 + 酷我官方 + 长青 + 念心 多源竞速兜底
    if (t.suyinKuwo) push(SOURCE_HANDLERS.suyinKuwo);
    if (t.xinghaiBackend) push(SOURCE_HANDLERS.xinghaiBackend);
    if (t.kuwoOfficial) push(SOURCE_HANDLERS.kuwoOfficial);
    // v11.9：长青/念心 kw 128k，排在现有稳定源之后
    if (t.changqingVip) push(SOURCE_HANDLERS.changqingVip);
    if (t.nianxinVip) push(SOURCE_HANDLERS.nianxinVip);
    if (t.ikun) push(SOURCE_HANDLERS.ikun);
  }
  if (platform === "wy") {
    // 高音质(flac/320k)：GD Studio 优先(高音质补充)，suyinKuwo 搜索兜底；
    // 128k：suyin163 + wyOuter 官方直连优先（GD Studio 不进128k链，省配额）
    if (t.gdWy && (q === "flac" || q === "flac24bit" || q === "320k" || q === "hires")) push(SOURCE_HANDLERS.gdWy);
    if (t.suyin163) push(SOURCE_HANDLERS.suyin163);
    if (t.wyOuter) push(SOURCE_HANDLERS.wyOuter);
    if (t.ikun) push(SOURCE_HANDLERS.ikun);
  }
  // 全平台兜底（kw 已在上面 push，这里其余平台追加）
  if (t.suyinKuwo && platform !== "kw") push(SOURCE_HANDLERS.suyinKuwo);
  // 其他平台/备用源
  if (t.suyinQQ && platform === "tx") push(SOURCE_HANDLERS.suyinQQ);
  if (t.suyinMigu && platform === "mg") push(SOURCE_HANDLERS.suyinMigu);
  if (t.xinghaiBackup && platform !== "kg") push(SOURCE_HANDLERS.xinghaiBackup);
  // 长青/念心已在 kw 块内按 kw-only 顺序 push（maxQuality=128k，仅进kw 128k链）
  if (t.huibq) push(SOURCE_HANDLERS.huibq);
  if (t.lingchuan) push(SOURCE_HANDLERS.lingchuan);
  return chain;
}

function sortChainByHealth(chain) {
  return chain.slice().sort((a, b) => {
    const sa = getSourceStats(a.id);
    const sb = getSourceStats(b.id);
    const rateDiff = sb.successRate - sa.successRate;
    if (Math.abs(rateDiff) > 0.05) return rateDiff;
    return sa.avgTime - sb.avgTime;
  });
}

function raceFirst(promises) {
  return new Promise((resolve, reject) => {
    let remaining = promises.length;
    let lastError = null;
    for (const p of promises) {
      Promise.resolve(p).then(resolve, e => {
        lastError = e;
        if (--remaining === 0) reject(lastError);
      });
    }
  });
}

async function wrapExecute(handler, platform, songInfo, quality) {
  if (!canExecute(handler.id)) {
    throw new Error(`${ERROR_CODES.RATE_LIMIT}: 音源[${handler.name}]已熔断`);
  }
  const startTime = Date.now();
  try {
    const url = await handler.fn(platform, getHashOrMid(songInfo), quality, songInfo);
    recordSuccess(handler.id, Date.now() - startTime);
    const finalUrl = validateUrl(url, handler.name);
    logInfo(`[${handler.name}] 解析成功: ${songInfo?.name || ""} 音质[${quality || "128k"}]`);
    return finalUrl;
  } catch (e) {
    recordFailure(handler.id);
    throw e;
  }
}

// v11.8 P0-5：fallbackRace 加 6s 整体超时；超时后继续 rest 串行
async function fallbackRace(chain, platform, songInfo, quality) {
  if (chain.length === 1) {
    return wrapExecute(chain[0], platform, songInfo, quality);
  }
  const firstBatch = chain.slice(0, 3);
  const rest = chain.slice(3);
  const errors = [];
  let timeoutHandle;
  const overallTimeout = new Promise((_, rej) => {
    timeoutHandle = setTimeout(() => rej(new Error(`RACE_TIMEOUT:${RACE_OVERALL_TIMEOUT_MS}ms整体超时`)), RACE_OVERALL_TIMEOUT_MS);
  });
  try {
    const winner = await Promise.race([
      raceFirst(firstBatch.map(h => wrapExecute(h, platform, songInfo, quality))),
      overallTimeout
    ]);
    clearTimeout(timeoutHandle);
    return winner;
  } catch (e) { errors.push(e.message); }
  for (const handler of rest) {
    try {
      return await wrapExecute(handler, platform, songInfo, quality);
    } catch (e) { errors.push(`${handler.name}: ${e.message}`); }
  }
  throw new Error(errors.join("; "));
}

// v11.8 P0-4：请求音质放首位，再按 QUALITY_PRIORITY 向下降级，截到≤3级；flac24bit/192k不再被短路
function buildQualityChain(requested) {
  const req = String(requested || "flac").toLowerCase();
  if (QUALITY_FIRST) {
    const chain = [req];
    const idx = QUALITY_PRIORITY.indexOf(req);
    if (idx >= 0) {
      for (let i = idx + 1; i < QUALITY_PRIORITY.length && chain.length < 3; i++) {
        chain.push(QUALITY_PRIORITY[i]);
      }
    } else {
      for (const q of ["flac", "320k", "128k"]) {
        if (!chain.includes(q) && chain.length < 3) chain.push(q);
      }
    }
    return chain;
  }
  const req2 = String(requested || "128k").toLowerCase();
  const idx2 = QUALITY_PRIORITY.indexOf(req2);
  const start = idx2 >= 0 ? idx2 : QUALITY_PRIORITY.length - 1;
  const chain = [];
  for (let i = start; i < QUALITY_PRIORITY.length; i++) {
    chain.push(QUALITY_PRIORITY[i]);
  }
  if (!chain.includes(req2)) chain.unshift(req2);
  return chain;
}

async function getUrlWithFallback(platform, songInfo, quality) {
  if (!platform || typeof platform !== "string" || !PLATFORM_QUALITIES[platform]) {
    throw new Error(`${ERROR_CODES.PARAM_ERROR}: 无效的平台参数`);
  }
  if (!songInfo || typeof songInfo !== "object") {
    throw new Error(`${ERROR_CODES.PARAM_ERROR}: 无效的歌曲信息`);
  }

  const cacheKey = buildCacheKey(platform, songInfo, quality);

  // 1. 成功缓存命中（缓存值带实际音质）
  const cached = getCachedUrl(cacheKey);
  if (cached && cached.url) return cached.url;

  // 2. 失败缓存命中
  const failKey = buildCacheKey(`fail_${platform}`, songInfo, quality);
  if (failCache.get(failKey)) {
    throw new Error(`${ERROR_CODES.NOT_FOUND}: 该请求5分钟内已知失败，跳过`);
  }

  const errors = [];

  // 3. 音质降级链（请求音质首位→向下降级；链内按源能力过滤，末级必有源）
  const qualityChain = buildQualityChain(quality || (QUALITY_FIRST ? "flac" : "128k"));
  for (const q of qualityChain) {
    const selectedQuality = selectQuality(q, PLATFORM_QUALITIES[platform]);
    const chain = sortChainByHealth(buildSourceChain(platform, selectedQuality));
    if (!chain.length) {
      errors.push(`[${q}] 无可用音源`);
      continue;
    }
    try {
      const url = await fallbackRace(chain, platform, songInfo, selectedQuality);
      setCachedUrl(cacheKey, url, selectedQuality); // v11.8：记录实际音质
      return url;
    } catch (e) {
      errors.push(`[${q}] ${e.message}`);
    }
  }

  // 4. 过期缓存兜底：仅当过期记录的实际音质不低于请求音质时才返回（防128k冒充flac）
  if (successCache.hasExpired(cacheKey)) {
    const expired = successCache.getExpired(cacheKey);
    if (expired && expired.url) {
      if (qualityRank(expired.quality || "128k") >= qualityRank(quality)) {
        logWarn(`全部音源失败，返回过期缓存兜底(缓存音质${expired.quality}, 请求${quality})`);
        return expired.url;
      }
      logWarn(`过期缓存音质(${expired.quality})低于请求(${quality})，不兜底`);
    }
  }

  // 5. 记录失败缓存
  setFailCached(failKey);
  throw new Error(`${ERROR_CODES.NOT_FOUND}: 所有源均失败 [${errors.join(" | ")}]`);
}

// ============================================================
// 第八部分：音源配置上报 + 事件监听（洛雪官方协议）
// ============================================================
const sourceConfig = {};
const PLATFORM_NAMES = {
  wy: "网易云音乐", tx: "QQ音乐", kw: "酷我音乐", kg: "酷狗音乐", mg: "咪咕音乐"
};
Object.keys(PLATFORM_QUALITIES).forEach(platform => {
  sourceConfig[platform] = {
    name: PLATFORM_NAMES[platform],
    type: "music",
    actions: ["musicUrl"],
    qualitys: REPORT_QUALITIES[platform] || ["128k"] // v11.8 P0-6：按真实能力裁剪
  };
});

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== "musicUrl") {
    return Promise.reject(new Error(`${ERROR_CODES.PARAM_ERROR}: action not support`));
  }
  if (!info?.musicInfo) {
    return Promise.reject(new Error(`${ERROR_CODES.PARAM_ERROR}: 请求参数不完整`));
  }
  return getUrlWithFallback(source, info.musicInfo, info.type || (QUALITY_FIRST ? "flac" : "128k"))
    .catch(err => Promise.reject(err));
});

send(EVENT_NAMES.inited, {
  status: true,
  openDevTools: false,
  sources: sourceConfig
});

logInfo(`豆包定制聚合音源 v11.11 已加载，上报 ${Object.keys(sourceConfig).length} 个音源；溯音酷我128k恢复·kw五路兜底满编；探测歌曲池轮换(晴天/海阔天空/稻香)防风控；v11.10双音质分域探测/音质校验/音质优先均保留`);

// 启动健康探测（全自动自愈）
startHealthCheck();

/* ===== END doubao ===== */
    },
  },
  {
    id: "duopingtai",
    name: "多平台聚合",
    fn: function (globalThis, document) {
/* ===== BEGIN duopingtai (多平台聚合) ===== */
/*!
 * @name 多平台聚合音源
 * @version 1.0.0
 * @author HYWmusic
 * @description 多平台聚合音源 - 支持酷我、QQ音乐、网易云音乐（含高音质）
 *
 * 支持平台: 酷我、QQ、网易云
 * 支持音质: 128k、320k、flac、flac24bit、hires、atmos、atmos_plus、master
 * 生成时间: 2026-07-31
 */

'use strict'

const ENABLE_CACHE = true;
const CACHE_TTL = 20 * 60 * 1000;
const TIMEOUT = 10000;

const CONFIG = {
  kw: {
    name: '酷我音乐',
    // oiapi kw 最高支持 flac，高音质会降级到 flac
    qualitys: { '128k': '0', '320k': '5', 'flac': '1', 'flac24bit': '1', 'hires': '1', 'atmos': '1', 'atmos_plus': '1', 'master': '1' },
    api: 'https://oiapi.net/api/Kuwo?msg={keyword}&n=1&br={quality}',
    idField: ['rid', 'id', 'songmid', 'hash'],
    urlField: ['data.url', 'url', 'playUrl'],
    urlExtraField: ['data.rid'],   // kw 有时 URL 在别处
  },
  tx: {
    name: 'QQ音乐',
    // aa.cab tx 支持 128k~master 全音质
    qualitys: { '128k': '0', '320k': '1', 'flac': '2', 'flac24bit': '3', 'hires': '4', 'atmos': '5', 'atmos_plus': '5', 'master': '5' },
    api: 'https://a.aa.cab/qq.music?msg={keyword}&n=1&type={quality}',
    idField: ['songmid', 'id', 'hash'],
    urlField: ['data.music', 'playUrl', 'url', 'data.url'],
  },
  wy: {
    name: '网易云音乐',
    qualitys: {
      '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless',
      'hires': 'hires', 'atmos': 'jyeffect', 'atmos_plus': 'sky', 'master': 'jymaster',
    },
    api: 'https://api.bugpk.com/api/163_music?type=json&ids={id}&level={quality}',
    idField: ['id', 'songmid', 'hash'],
    urlField: ['url', 'data.url', 'playUrl'],
  },
};

const { EVENT_NAMES, request, on, send } = globalThis.lx;

const cache = Object.create(null);

function getCache(key) {
  if (!ENABLE_CACHE) return null;
  const entry = cache[key];
  if (!entry) return null;
  if (Date.now() > entry.expire) {
    delete cache[key];
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  if (!ENABLE_CACHE) return;
  cache[key] = { data, expire: Date.now() + CACHE_TTL };
}

const qualitys = Object.create(null);
const sources = Object.create(null);
const sourceKeys = Object.keys(CONFIG);

for (let i = 0, len = sourceKeys.length; i < len; i++) {
  const s = sourceKeys[i];
  const c = CONFIG[s];
  qualitys[s] = c.qualitys;
  sources[s] = {
    name: c.name,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: Object.keys(c.qualitys),
  };
}

function httpRequest(url) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('请求超时')), TIMEOUT);
    request(url, {}, (err, resp) => {
      clearTimeout(timer);
      if (err) return reject(err);
      resolve(resp.body);
    });
  });
}

function getField(obj, fields) {
  for (let i = 0, len = fields.length; i < len; i++) {
    const parts = fields[i].split('.');
    let val = obj;
    let ok = true;
    for (let j = 0, jLen = parts.length; j < jLen; j++) {
      const p = parts[j];
      if (val && typeof val === 'object' && val[p] !== undefined) {
        val = val[p];
      } else {
        ok = false;
        break;
      }
    }
    if (ok && val !== undefined && val !== null) return val;
  }
  return undefined;
}

function getSongId(info, fields) {
  for (let i = 0, len = fields.length; i < len; i++) {
    const val = info[fields[i]];
    if (val) return val;
  }
  return '';
}

function safeParseJSON(data) {
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

async function tryApi(s, info, quality) {
  const c = CONFIG[s];
  const id = getSongId(info, c.idField);
  const keyword = info.name || info.songname || info.singer || '';
  const qv = qualitys[s][quality] || quality;

  let url = c.api
    .replace(/\{id\}/g, encodeURIComponent(id || ''))
    .replace(/\{keyword\}/g, encodeURIComponent(keyword))
    .replace(/\{quality\}/g, qv);

  const data = await httpRequest(url);
  const parsed = safeParseJSON(data);
  if (!parsed) return Promise.reject('响应解析失败');

  // 从响应中提取播放 URL
  const result = getField(parsed, c.urlField);
  if (result && typeof result === 'string' && result.startsWith('http')) {
    return result;
  }

  return Promise.reject('找不到播放链接');
}

// 音质降级链
const QUALITY_FALLBACK = {
  'master':     ['master', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  'atmos_plus': ['atmos_plus', 'atmos', 'flac24bit', 'flac', '320k', '128k'],
  'atmos':      ['atmos', 'flac24bit', 'flac', '320k', '128k'],
  'hires':      ['hires', 'flac24bit', 'flac', '320k', '128k'],
  'flac24bit':  ['flac24bit', 'flac', '320k', '128k'],
  'flac':       ['flac', '320k', '128k'],
  '320k':       ['320k', '128k'],
  '128k':       ['128k'],
};

const apis = Object.create(null);
for (let i = 0, len = sourceKeys.length; i < len; i++) {
  const s = sourceKeys[i];
  const idFields = CONFIG[s].idField || [];
  const idLen = idFields.length;
  apis[s] = {
    async musicUrl(info, quality) {
      let id = '';
      for (let j = 0; j < idLen; j++) {
        const v = info[idFields[j]];
        if (v) { id = v; break; }
      }
      const key = s + '_' + (id || info.name) + '_' + quality;
      const cached = getCache(key);
      if (cached) return cached;

      // 按降级链逐级尝试
      const fallbackList = QUALITY_FALLBACK[quality] || [quality];
      for (let q = 0; q < fallbackList.length; q++) {
        const tryQuality = fallbackList[q];
        // 检查该平台是否支持此音质
        if (!qualitys[s][tryQuality] && !Object.values(qualitys[s]).includes(tryQuality)) continue;
        try {
          const result = await tryApi(s, info, tryQuality);
          setCache(key, result);
          return result;
        } catch (e) {
          // 降级继续
          continue;
        }
      }
      return Promise.reject('所有音质均失败');
    },
  };
}

on(EVENT_NAMES.request, ({ source, action, info }) => {
  if (action === 'musicUrl' && apis[source]) {
    return apis[source].musicUrl(info.musicInfo, qualitys[source][info.type]);
  }
  return Promise.reject('不支持');
});

send(EVENT_NAMES.inited, { openDevTools: false, sources });

/* ===== END duopingtai ===== */
    },
  },
  {
    id: "hyw2",
    name: "HYW 0.50",
    fn: function (globalThis, document) {
/* ===== BEGIN hyw2 (HYW 0.50) ===== */
/**
 * @name HYWmusic_beta
 * @version v0.50.1
 * @author Ryn
 * @description 不想写了
 * @homepage https://github.com/Miao-moe
 * @license MIT
 * @updateUrl http://103.79.184.97/api/releases?script=HYWmusic_beta&scriptType=free&version=v0.50.1
 *
 * 支持平台: kw、kg、tx、wy
 * 支持音质: 128k、320k、flac、flac24bit、master、atmos_plus、atmos、hires
 * 生成时间: 2026-07-31T08:25:56.852Z
 */

'use strict'

const { EVENT_NAMES, request, on, send } = globalThis.lx

const API_BASE = 'http://103.79.184.97' || 'http://localhost:3000'
const SUPPORTED_SOURCES = ["kw","kg","tx","wy"]
const ALLOWED_QUALITIES = ['128k', '320k', 'flac', 'flac24bit', 'master', 'atmos_plus', 'atmos', 'hires']
const CARD_KEY = 'EUWW-G8ZS-8IC5-4LXT'
const SCRIPT_VERSION = 'HYWmusic_beta_vv0.50.1'
const SCRIPT_NAME = 'HYWmusic_beta'
const CURRENT_VERSION = 'v0.50.1'
const UPDATE_URL = API_BASE + '/api/releases?script=' + encodeURIComponent(SCRIPT_NAME) + '&scriptType=free&version=' + CURRENT_VERSION

// ========== 日志输出 ==========
const log = {
  info: (...args) => { try { console.log('[Koneko]', ...args) } catch(e) {} },
  error: (...args) => { try { console.error('[Koneko ERROR]', ...args) } catch(e) {} },
  warn: (...args) => { try { console.warn('[Koneko WARN]', ...args) } catch(e) {} },
}

// ========== HTTP 请求封装 ==========
const httpRequest = (url) => new Promise((resolve, reject) => {
  const headers = {
    'X-Script-Version': SCRIPT_VERSION,
  }
  if (CARD_KEY) headers['X-Card-Key'] = CARD_KEY

  log.info('请求:', url)
  request(url, { headers }, (err, resp) => {
    if (err) {
      log.error('网络请求失败:', err)
      return reject(new Error('网络请求失败: ' + (err.message || err)))
    }
    log.info('响应状态:', resp.statusCode, '长度:', resp.body ? resp.body.length : 0)
    resolve(resp.body)
  })
})

const apiRequest = async (endpoint, params = {}) => {
  // 将 CARD_KEY 也放入 query 参数，确保服务端能收到
  const allParams = { ...params }
  if (CARD_KEY) allParams.key = CARD_KEY

  const query = Object.entries(allParams)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join('&')
  const url = API_BASE + endpoint + (query ? '?' + query : '')

  const body = await httpRequest(url)
  const data = typeof body === 'string' ? JSON.parse(body) : body

  if (data.code === 401 || data.code === 403) {
    log.error('权限不足:', data.message || data.code)
    throw new Error('无访问权限: ' + (data.message || ''))
  }
  if (data.code !== 200) {
    log.error('请求失败:', data.code, data.message || '')
    throw new Error('请求失败: ' + (data.message || 'code=' + data.code))
  }
  log.info('请求成功:', endpoint)
  return data
}

// 获取歌曲ID - 兼容各种字段名
const getSongId = (musicInfo) =>
  musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid

// ========== 核心功能 ==========

const getMusicUrl = async (source, musicInfo, quality) => {
  log.info('获取URL:', source, quality, JSON.stringify(musicInfo).substring(0, 200))
  if (!SUPPORTED_SOURCES.includes(source)) {
    log.error('不支持的平台:', source, '支持:', SUPPORTED_SOURCES)
    return Promise.reject(new Error('不支持的平台: ' + source))
  }
  const songId = getSongId(musicInfo)
  if (!songId) {
    log.error('歌曲ID不存在:', JSON.stringify(musicInfo))
    return Promise.reject(new Error('歌曲ID不存在'))
  }

  log.info('调用API: source=' + source + ' songId=' + songId + ' quality=' + quality)
  const data = await apiRequest('/api/music/url', { source, songId, quality })
  if (data.url) {
    log.info('获取URL成功:', data.url.substring(0, 100))
    return data.url
  }
  log.error('返回数据无url字段:', JSON.stringify(data).substring(0, 200))
  throw new Error('获取音乐链接失败')
}

const getLyric = async (source, musicInfo) => {
  const songId = getSongId(musicInfo)
  if (!songId) return { lyric: '', tlyric: '', rlyric: '', lxlyric: '' }
  try {
    const data = await apiRequest('/api/music/info', { action: 'lyric', source, songId })
    return data.data || { lyric: '', tlyric: '', rlyric: '', lxlyric: '' }
  } catch (e) { return { lyric: '', tlyric: '', rlyric: '', lxlyric: '' } }
}

const getPic = async (source, musicInfo) => {
  const songId = getSongId(musicInfo)
  if (!songId) return ''
  try {
    const data = await apiRequest('/api/music/info', { action: 'pic', source, songId })
    return data.data?.pic || ''
  } catch (e) { return '' }
}

// ========== 检查更新功能 ==========
// LX Music 官方规范：脚本需要处理 checkUpdate 事件来响应更新检查
// 服务端返回格式：{ code: 200, msg, data: { url, version, ... } } 表示有更新
//                { code: 0, msg } 表示无更新
on(EVENT_NAMES.checkUpdate, async () => {
  try {
    // 从服务端获取最新版本信息
    const response = await httpRequest(UPDATE_URL)
    const data = typeof response === 'string' ? JSON.parse(response) : response
    
    // code: 200 表示有新版本
    if (data.code === 200 && data.data) {
      const latestVersion = data.data.version
      const updateLog = data.data.updateLog || data.msg || ''
      const downloadUrl = data.data.url || (API_BASE + '/api/music/card-key/download?format=lx&script=' + encodeURIComponent(SCRIPT_NAME))
      
      // 版本比较：客户端再确认服务端版本确实更新（防止服务端误判）
      const isNewer = compareVersions(latestVersion, CURRENT_VERSION) > 0
      
      if (isNewer) {
        // 返回更新信息，LX Music 会自动弹出更新提示弹窗
        return {
          haveUpdate: true,
          version: latestVersion,
          log: updateLog,
          downloadUrl: downloadUrl,
        }
      }
    }
    
    // 没有更新（code: 0 或版本不比当前新）
    return {
      haveUpdate: false,
      version: CURRENT_VERSION,
      log: '',
    }
  } catch (e) {
    // 检查更新失败，返回当前版本信息
    return {
      haveUpdate: false,
      version: CURRENT_VERSION,
      log: '',
    }
  }
})

// 版本号比较函数
function compareVersions(v1, v2) {
  const parts1 = v1.split('.').map(Number)
  const parts2 = v2.split('.').map(Number)
  
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0
    const p2 = parts2[i] || 0
    if (p1 > p2) return 1
    if (p1 < p2) return -1
  }
  return 0
}

// ========== 事件注册 ==========
on(EVENT_NAMES.request, ({ source, action, info }) => {
  switch (action) {
    case 'musicUrl': return getMusicUrl(source, info.musicInfo, info.type)
    case 'lyric': return getLyric(source, info.musicInfo)
    case 'pic': return getPic(source, info.musicInfo)
  }
})

send(EVENT_NAMES.inited, {
  sources: {"kw":{"name":"酷我音乐","type":"music","actions":["musicUrl"],"qualitys":["128k","320k","flac","flac24bit","master","atmos_plus","atmos","hires"]},"kg":{"name":"酷狗音乐","type":"music","actions":["musicUrl"],"qualitys":["128k","320k","flac","flac24bit","master","atmos_plus","atmos","hires"]},"tx":{"name":"QQ音乐","type":"music","actions":["musicUrl"],"qualitys":["128k","320k","flac","flac24bit","master","atmos_plus","atmos","hires"]},"wy":{"name":"网易云音乐","type":"music","actions":["musicUrl"],"qualitys":["128k","320k","flac","flac24bit","master","atmos_plus","atmos","hires"]}}
})

/* ===== END hyw2 ===== */
    },
  },
  {
    id: "kxh",
    name: "K×H",
    fn: function (globalThis, document) {
/* ===== BEGIN kxh (K×H) ===== */
/**
 * @name K×H测试
 * @version 1.7.17
 * @author HYW & Koneko
 * @description Koneko×HYW音源技术测试音源 - 多源聚合 + 多链路回退，支持 5 大平台，集成加密保护
 *  v1.7.17 修复要点：
 *    1. 清除 ikun API (已失效)
 *    2. 清除海棠 API (已失效)
 *  v1.7.16 修复要点：
 *    1. 新增残像 API (网易云，支持 master/jymaster)
 *    2. 填入用户提供的残像 token
 *    3. 网易云第一组加残像（最高优先级）
 *  v1.7.15 修复要点：
 *    1. 新增 QQ 全音质 API (含 master，不需 apikey)
 *    2. 新增星海聚合 API (酷我/酷狗/咪咕)
 *    3. 填入用户提供的酷狗 API 凭据
 *  v1.7.14 修复要点：
 *    1. 填入用户提供的酷狗 API 凭据
 *    2. 更新日志脱敏: 移除所有 URL 和 apikey 暴露
 *    3. 注释脱敏: 移除所有 URL 和 apikey 暴露
 *  v1.7.13 修复要点：
 *    4. 描述字段移除 apikey 暴露（用户要求）
 *  v1.7.12 修复要点：
 *    1. 新增念心 API (mcp.nianxinxz.com) - 酷狗直链，支持全音质 (128k/320k/flac/hires)
 *    2. 念心实测: 返回完整 kuwo.cn 直链，不需二次请求
 *    3. yuafeng 酷狗: music 字段是 m.kugou.com 失效接口，已降级为 fallback
 *    4. 填入用户提供的酷狗 API 凭据
 *  v1.7.11 修复要点：
 *    1. chksz 修复: 路径 /music/wy (404) -> /api/163_music (200，参考玉宁熙用法)
 *    2. chksz level 映射修复: 用网易云标准 level (jymaster 而非 128k)
 *    3. 网易云 master (超清母带) 现在可用！实测拿到完整 master FLAC 直链
 *  v1.7.10 修复要点：
 *    1. 妖狐咪咕: 只有 id 没歌名时，先用 id 调妖狐搜索 API 拿到歌曲名，再请求 URL
 *    2. 酷狗 API: 需要用户填 apikey
 *    3. 描述字段脱敏: 所有 URL 在日志/注释里都不暴露
 *    4. API 配置区: 把需要用户填的 apikey 字段提到最上面，方便配置
 *  v1.7.9 修复要点：
 *    1. 修复 API 域名
 *    2. yunmge 超时: 4s -> 8s
 *    3. 移除音源文件里所有"专属"敏感字眼，改成中性描述（功能保留，描述不暴露细节）
 *  v1.7.8 修复要点：
 *    2. 新增 酷狗 yuafeng API (需 apikey)
 *    3. 新增 酷狗 clientappid: KM20260809C1B8F43A9CE47ADF (玉宁熙/冷雨)
 *    4. 酷狗 API 提示: 用户去对应平台注册可获取更高音质
 *    5. 修复加密 URL 丢字符 bug: _xd() 在 base64 padding 反转后开头是 = 时 break，导致部分 URL 丢首字符
 *  v1.7.6 修复要点：
 *    1. 新增 yunmge 酷我专用通道 (用 _xd 加密)
 *    2. 修复日志系统: 所有 [K×H] 硬编码改为 [K×H]，统一用 SCRIPT_NAME 变量
 *    3. 新增"下载方式"概念: sources 注册时附带 meta.downloadType='test'，初始化日志输出
 *    4. 修复混淆: 新增 _xd() 加密方式 (XOR + 自定义 base64 + 反转)，比原 _e() 更强
 *    5. 重命名音源: SCRIPT_NAME 改为 K×H测试，描述改为 Koneko×HYW音源技术测试音源
 *    6. v1.7.5 修复一并带入: 网易云 MUSIC_U cookie 注入本地 API，修复 /song -> /song/url/v1
 *  v1.7.4 修复要点：
 *    1. 脱敏增强: contentId/copyrightId/songId/songmid参数值脱敏，修复短URL路径(15+字符)遗漏
 *    2. 嵌套编码修复: pattern3跳过已含<<E:>>标记的路径，防止双重编码导致解码失败
 *    3. 日志参数合并: contentId:/copyrightId:标签与值合并为单参数，确保_mask能匹配
 *    4. purl日志修复: QQ专属purl值添加purl=前缀，使脱敏pattern6能正确匹配
 *    5. JSON错误脱敏: fetchJSON的JSON解析错误消息也经过_mask处理
 *  v1.7.5 修复要点：
 *    1. 网易云官方Cookie接入: 新增 API.neteaseCookie (MUSIC_U 凭据，_xd 加密混淆)，注入本地API调用
 *    2. 修复本地网易API路由: /song 路由不存在(404)，改为 NeteaseCloudMusicApi 标准路由 /song/url/v1
 *    3. 修复本地歌词/封面调用: /song?type=lyric|json 改为 /lyric 和 /song/detail
 *    4. 本地网易策略提权: 带上 MUSIC_U 后命中无损/VIP 几率大幅提升，挪到 wy 第一组最高优先级
 *  v1.7.3 修复要点：
 *    1. 日志脱敏: 所有日志输出自动脱敏API key、内部IP、完整URL、Cookie、purl等敏感信息
 *    2. 错误消息脱敏: throw new Error中的JSON.stringify也经过脱敏处理
 *  v1.7.2 修复要点：
 *    1. QQ专属增强: 所有策略携带完整Cookie(uin+qm_keyst+pgv_pvid)，策略B新增专属uin变体
 *    2. 恢复密钥: 内嵌RECOVERY_KEY，支持通过还原脚本恢复完整音源
 *  v1.7.1 修复要点：
 *    1. 修复混淆解码器: LX Music沙箱无Buffer/atob，改用纯JS base64解码
 *    2. QQ音乐专属: 3重策略(ut.y.qq.com GetEVkey + u.y.qq.com platform=23 + ut+key增强)
 *    3. 咪咕快速返回: 不逐层降级，直接尝试请求音质+PQ兜底，优先健康检查
 *    4. 咪咕返回支持音质: 日志输出实际可用音质(128k/320k/flac)
 *    5. 全量代码混淆: API key/URL/敏感数据均经base64+反转编码，防止泄露
 * @homepage Miao-moe
 * @license MIT
 *
 * 支持平台: 网易云音乐、QQ音乐、酷我音乐、酷狗音乐、咪咕音乐
 * 支持音质: 128k, 192k, 320k, flac, flac24bit, hires, atmos, atmos_plus, master
 * 生成时间: 2026-08-10
 *
 * RECOVERY_KEY: HYW_KONEKO_2026_v1_7_17_RESTORE
 */

'use strict'

const { EVENT_NAMES, request, on, send, env, version } = globalThis.lx

// ========== 混淆编解码器 (纯JS实现，兼容LX Music沙箱) ==========
// 编码方式: base64编码后反转字符串，运行时解码还原
// 注意: LX Music沙箱中没有Buffer(Node.js)和atob(浏览器)，必须用纯JS实现
// ========== v1.7.6 新加密系统: XOR + 自定义 base64 + 反转 ==========
// 与原 _d/_e (base64+反转) 并存，新加密值用 "X" 前缀标识
// 静态分析时看不到明文 URL/key/token，必须运行时调用 _xd() 才能解出
const _XOR_KEY = 'KonekoHYW_v176_SecretKey_2026'
const _B64_X = 'ZYXWVUTSRQPONMLKJIHGFEDCBAzyxwvutsrqponmlkjihgfedcba9876543210+/'
const _xd = (s) => {
  if (!s || s[0] !== 'X') return s
  try {
    const r = s.slice(1).split('').reverse().join('')
    // v1.7.8 修复: padding = 反转后可能在开头，需要移到末尾再解码
    let padding = ''
    let rest = ''
    for (const c of r) {
      if (c === '=') padding += c
      else rest += c
    }
    const normalized = rest + padding
    let binary = ''
    for (let i = 0; i < normalized.length; i += 4) {
      const a = _B64_X.indexOf(normalized[i])
      const b = _B64_X.indexOf(normalized[i + 1])
      const c = _B64_X.indexOf(normalized[i + 2])
      const d = _B64_X.indexOf(normalized[i + 3])
      if (a < 0 || b < 0) break
      binary += String.fromCharCode((a << 2) | (b >> 4))
      if (c >= 0 && normalized[i + 2] !== '=') binary += String.fromCharCode(((b & 15) << 4) | (c >> 2))
      if (d >= 0 && normalized[i + 3] !== '=') binary += String.fromCharCode(((c & 3) << 6) | d)
    }
    let out = ''
    for (let i = 0; i < binary.length; i++) {
      out += String.fromCharCode(binary.charCodeAt(i) ^ _XOR_KEY.charCodeAt(i % _XOR_KEY.length))
    }
    try { return decodeURIComponent(escape(out)) } catch (e) { return out }
  } catch (e) { return s }
}

// ========== 旧加密系统 (base64 + 反转，仅保留向后兼容) ==========
const _B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

const _d = (s) => {
  try {
    const r = s.split('').reverse().join('')
    let clean = ''
    for (let i = 0; i < r.length; i++) {
      const c = r[i]
      if (_B64.indexOf(c) >= 0 || c === '=') clean += c
    }
    let binary = ''
    for (let i = 0; i < clean.length; i += 4) {
      const a = _B64.indexOf(clean[i])
      const b = _B64.indexOf(clean[i + 1])
      const c = _B64.indexOf(clean[i + 2])
      const d = _B64.indexOf(clean[i + 3])
      if (a < 0 || b < 0) break
      binary += String.fromCharCode((a << 2) | (b >> 4))
      if (c >= 0 && clean[i + 2] !== '=') binary += String.fromCharCode(((b & 15) << 4) | (c >> 2))
      if (d >= 0 && clean[i + 3] !== '=') binary += String.fromCharCode(((c & 3) << 6) | d)
    }
    try { return decodeURIComponent(escape(binary)) } catch (e) { return binary }
  } catch (e) { return s }
}

// _e: 编码函数 (_d的逆操作) - 用于日志脱敏，编码后可用还原脚本解码
const _e = (s) => {
  try {
    // UTF-8 encode
    let binary = ''
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i)
      if (c < 128) binary += String.fromCharCode(c)
      else if (c < 2048) { binary += String.fromCharCode(192 | (c >> 6)); binary += String.fromCharCode(128 | (c & 63)) }
      else { binary += String.fromCharCode(224 | (c >> 12)); binary += String.fromCharCode(128 | ((c >> 6) & 63)); binary += String.fromCharCode(128 | (c & 63)) }
    }
    // Base64 encode
    let b64 = ''
    for (let i = 0; i < binary.length; i += 3) {
      const a = binary.charCodeAt(i)
      const b = i + 1 < binary.length ? binary.charCodeAt(i + 1) : 0
      const c = i + 2 < binary.length ? binary.charCodeAt(i + 2) : 0
      b64 += _B64[a >> 2]
      b64 += _B64[((a & 3) << 4) | (b >> 4)]
      b64 += i + 1 < binary.length ? _B64[((b & 15) << 2) | (c >> 6)] : '='
      b64 += i + 2 < binary.length ? _B64[c & 63] : '='
    }
    // 反转
    return b64.split('').reverse().join('')
  } catch (e) { return s }
}

// ========== 用户配置区 (放最上面方便填写) ==========
// v1.7.10: 把需要用户填的字段提到这里
const USER_CONFIG = {
  // 酷狗 API 凭据 - 在对应平台注册账号获取
  // 格式: ak_ 开头 + 40+ 位字符
  yuafeng_apikey: 'ak_d6c2d3eef8b8d16ac34b1fc38f6bfc198d8c2e6c25f38165',  // 用户填入的 apikey

  // 网易云 MUSIC_U Cookie (可选，已内置了一个默认的)
  // 如果想用自己的网易云账号 cookie，在这里替换
  netease_music_u: '',  // ← 留空则用内置的
}

// ========== API 配置 (混淆编码) ==========
const API = {
  // 本地API
  localQQ:   { base: _d('1MDMzoTO0EjLz4CM44SM3EzLvoDc0RHa'), enabled: true },
  localWy:   { base: _d('2MDMzoTO0EjLz4CM44SM3EzLvoDc0RHa'), enabled: true },
  miguLocal: { base: _d('3MDMzoTO0EjLz4CM44SM3EzLvoDc0RHa'), enabled: true },

  // 第三方API
  toubiec:   { base: _d('uNmLjVWaiV3b05SawFWe39yL6MHc0RHa'), enabled: true },
  ffapi:     { base: _d('=IjdvQnbp9ibj5SawFmZm9yL6MHc0RHa'), enabled: true },
  yaohu:     { base: _d('==wYpNXdt9SawF2LuNmLkVHavFWeukGch9yL6MHc0RHa'), key: _d('==gNBhGRyZkTTZ0Q3cne2R3SnZnb'), enabled: true },

  // 溯音API
  suyinQQ:   { base: _d('jl2c110XRF1LpBXYvQXZu5SawFWav9yL6MHc0RHa'), key: _d('1cTNygTY3AjMlNDZtMGO3gTLkdzYk1iZyMWYtcjYzMTM2YWZtkGchl2b'), enabled: true },
  suyinWy:   { base: _d('==wM2EzXjl2c110LpBXYvQXZu5SawFWav9yL6MHc0RHa'), key: _d('1cTNygTY3AjMlNDZtMGO3gTLkdzYk1iZyMWYtcjYzMTM2YWZtkGchl2b'), enabled: true },
  suyinKw:   { base: _d('=82d1t0LpBXYvQXZu5SawFWav9yL6MHc0RHa'), key: _d('1cTNygTY3AjMlNDZtMGO3gTLkdzYk1iZyMWYtcjYzMTM2YWZtkGchl2b'), enabled: true },

  // 迟言API (cyapi.top)
  cyapi: {
    qq: _d('==AcoBnLjl2c112XxF3LJBVQvA3b05SawFWej9yL6MHc0RHa'),
    wy: _d('whGcuU2chVGdl52LJBVQvA3b05SawFWej9yL6MHc0RHa'),
    key: _d('==wMlRTZ5Q2NxY2N4EWOwUWO4EmNyAjZyEzYxEWZxIGMidjMyQWMzcTO0gzYykTMxM2N0Q2MjFjY5EGM5UGOidTN'),
    enabled: true
  },

  // 非常刀
  chksz:     { base: _d('==QawF2Lw9Gduo3crh2YukGch9yL6MHc0RHa'), enabled: true },

  // 玉宁熙 (yuafeng/枫雨API)
  yuningxi:  { base: _d('==gbj5yZuVmZhVXeuIjdtkGch9yL6MHc0RHa'), key: _d('==wM3gjMyMTOhZ2YiVGN1EGMwYWO2gzMiBDO0QzYmR2YlFTZwEWY2UGOlJ2M2cTM1IDOhljZ1ETO2MDNhF2NzIWZ'), enabled: true },

  // fish-music
  fish:      { base: _d('=UWbuQXZlNXZj5SawFWLt9yL6MHc0RHa'), enabled: true },

  // HYWmusic
  hywmusic:  { base: _d('w9Gaz5CNkFDNyEGei5yYpNXdt9yL6MHc0RHa'), enabled: true },

  // 妖狐咪咕
  yaohuMg:   { base: _d('=U3Zp12Ljl2c112LpBXYv42YuMHd2NGeukGch9yL6MHc0RHa'), enabled: true },

  // v1.7.6: yunmge 酷我专用通道 (用 _xd 加密)
  // 解密脚本见项目根目录 decrypt_v176.py
  yunmge: {
    url:   _xd('XmtsSLVWXopEJuh8OBlpQyBZCTRtKcNpGu1cO7B6AEsIUzhcR'),
    key:   _xd('X=l7YKJ8UkQ7zdsoWVhUC34ZFRJoKQQEPWcEJGMJMkYtZVZYyrg7vxoUHS1sP'),
    token: _xd('X=t8CeBdEVVtzQItvINdJCcoM2RZZRZFKc9DxzsdEDAEv'),
    enabled: true
  },

  // v1.7.5: 网易云官方 Cookie (MUSIC_U) - 用 _xd 新加密
  neteaseCookie: _xd('X9ICz2ZEuWI8Jo9ozmAZwQJGTGtTuvoEEj5EvZx6YSdYKF4tMIAFQIknzL1Jwa1TBikmDGMbDD0JwZBZZf0VF1U9RcNUFHdcwYJmNn4TS/4rPtBoPRVtYXVdzMQEXYU8HoZbAjIJxZFqyncnuxM8QlpbvWlJY9o7GI8tInBWRGw7yUFZXKgTUzdtPHIUDzkZwYxZYkYVCMBaRYIURq8YxZZtGgUYBQlXCm1rO1QtwYNmAOUru7B8InRozeAZYSNazEp7uw0URBsEXYV6YWt7KxMSIGwaQmR7AVZJwb5sVkgmOxI8DyMCw9Edxy5VEKVFRWYrEjwDw7QSJwNsT4woPxcUC+EmwXNJT5ZEWMwoMFw8Bv5ZYXNWSElnWzcURu0UuLZ6YccTKmltJEgFRwEcyaMJYKw7yyZCPjB8DxQCYXFmwikWR/EWFPMEFC17wLJSJhwDydobCGwUO3w6XWVtTOEEX7V8HmV8ziYdWRVpzpssWv0oFCgoxZBtwW5TLppZJmB9EplTyXRdxTg7Vt8ZCGMrCC4SYUZJxx9GE1MpEVkURqcnY9wSNyNDSO5UDp1EOPxtX7ACyRwXvYEoJsNrUwVtZaIpSsYTvhpXRllHvWx6YawTKFkmMFMWREwDTY5tZ65sVBpCOzIoPz0ZZ6ESYv59FMRaEOk8EEhIYVpdMfUcSQpbCG8UC24JYYBdTRIEXVI8NIAbBzVJYWB9zG9DXDgEFedUv6YtxUx7Kx4mIpJpDwUIy6USwToIAzp6EuIbPAQ6wOBdXeYVFKVGFcxrEIhcwasZImYTTMl8DxkbP0YZxRZdT/ZoXYMoHsxbUABdWVBpAH1sukpEFhlXuaw6ZTtDJppdJxQpDtF7zLBtYUAnAB9CDfd8Cj1SYZtZYjkWF4AWRVwoEjo7WaQZIyFsTPdrFJoECRBtZawJy5NXXTMXICYrVfUZwbYWyrkYWf1XEjpHWawSwccTGD0JGpBpRqBYz9E6YK4cyh0CPfBbOiNCwTBCxlsVE2EWCVYECnwTxUJ6MgUczd8UCx4oO1ISxZxCyM8ox6N8MrJUBgw6WVFaymIDSdtXO0lqY'),


  // v1.7.10: 酷狗 yuafeng API
  // ⚠️ apikey 从 USER_CONFIG.yuafeng_apikey 读取
  // ⚠️ clientid 已内置
  yuafeng: {
    url: _xd('X=9tY5N9CCoUxJFsPygJVMQJK3ZoEV0JxsB6AEsIUzhcR'),
    apikey: USER_CONFIG.yuafeng_apikey || '',  // 从 USER_CONFIG 读取
    clientid: _xd('X=J6T5R8ucBbHrB8AA5JwZFqAmUTvAoEExQXZ'),
    enabled: !!USER_CONFIG.yuafeng_apikey  // 没填就禁用，避免无效请求
  },

  // v1.7.16: 残像 API (网易云，支持 master/jymaster)
  canxiang: {
    url: _xd('XTxZS+h8HQEVxJFsPygJVMIJLo5VEu1cO7B6AEsIUzhcR'),
    token: _xd('XX5ZAlRoDCwtyoNbOxRZHS1sP'),
    enabled: true
  },

  // v1.7.15: QQ 全音质 API (含 master，不需 apikey)
  ygking: {
    url: _xd('X=NJTJVVXopEJuh8OBl9LyVYCVhtL9VoGu1cO7B6AEsIUzhcR'),
    enabled: true
  },

  // v1.7.15: 星海聚合 API (酷我/酷狗/咪咕)
  xinghai: {
    url: _xd('X==JSAQpKD8cQyEISChFRnR8FOsoQfB6AEsIUzhcR'),
    enabled: true
  },


  // v1.7.12: 念心 API - 酷狗直链
  // 实测: 128k/320k/flac/hires 全部支持，返回完整直链
  nianxin: {
    url: _xd('X=1rCS0IV9tSNtdsWTVpX4xoDW8sNDBJAL9YSP9IK+1EDuBZK3B6AEsIUzhcR'),
    enabled: true
  },

  // QQ音乐专属配置
  qqDirect: {
    key: _d('=ElZalmdyZ3VSJ1Qhp1bJh3YwNXNxdXSHJVRCpXcYhTcjd0Z3UDMjdnTOB3QFh1Xj9VQa1mRmJ0QtxWRsV3a1JGM30iVrBHW2Uzbwg2TtZUbo50MmNDRwY3YD50MrNjNfx0XI9VU'),
    uin: _d('==ANxgTO5IjN3YzM'),
    enabled: true
  },
}

const SCRIPT_NAME = 'K×H测试'
const SCRIPT_VERSION = '1.7.17'
const SCRIPT_DESC = 'Koneko×HYW音源技术测试音源 - v1.7.10'
const DOWNLOAD_TYPE = '测试'
const SUPPORTED_SOURCES = ['wy', 'tx', 'kw', 'kg', 'mg']

const PLATFORM_NAMES = {
  wy: '网易云音乐', tx: 'QQ音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐'
}

// 音质映射
const QMAP = {
  '128k': '128', '192k': '192', '320k': '320',
  'flac': 'flac', 'flac24bit': 'flac24bit',
  'hires': 'hires', 'atmos': 'atmos', 'atmos_plus': 'atmos_plus', 'master': 'master'
}

// 音质降级链
const QUALITY_FALLBACK = {
  'master':      ['master', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  'hires':       ['hires', 'flac24bit', 'flac', '320k', '128k'],
  'flac24bit':   ['flac24bit', 'flac', '320k', '128k'],
  'flac':        ['flac', '320k', '128k'],
  'atmos':       ['atmos', 'master', 'flac', '320k', '128k'],
  'atmos_plus':  ['atmos_plus', 'atmos', 'master', 'flac', '320k', '128k'],
  '320k':        ['320k', '192k', '128k'],
  '192k':        ['192k', '320k', '128k'],
  '128k':        ['128k'],
}

// v1.7.0: 各平台实际支持音质（用于日志输出和初始化声明）
const PLATFORM_QUALITIES = {
  tx: { supported: ['128k', '320k', 'flac', 'hires', 'master', 'atmos', 'atmos_plus'], note: 'QQ专属支持全音质' },
  wy: { supported: ['128k', '320k', 'flac', 'hires', 'master'], note: 'chksz 支持 jymaster 超清母带' },
  kw: { supported: ['128k', '320k', 'flac', 'hires'], note: '妖狐搜索返回无损' },
  kg: { supported: ['128k', '320k', 'flac'], note: '妖狐搜索返回无损' },
  mg: { supported: ['128k', '320k', 'flac'], note: '本地API: PQ/HQ/SQ' },
}

// ========== 日志脱敏系统 (可逆编码) ==========
// 敏感信息用_e()编码后包裹在<<E:...>>中，普通用户看到的是乱码
// 拥有还原脚本+密钥的开发者可以解码还原
const _mask = (s) => {
  if (!s) return s
  let r = String(s)
  // 1. 脱敏URL中的敏感参数值 (key, token, contentId, copyrightId等)
  r = r.replace(/([?&](?:key|apikey|api_key|token|access_token|qm_keyst|qqmusic_key|psrf_qqaccess_token|contentId|copyrightId|songId|songmid)=)([^&\s"'<>]+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')
  // 2. 脱敏内部IP地址后两段
  r = r.replace(/(\d{1,3}\.\d{1,3})\.(\d{1,3}\.\d{1,3})(:\d+)?/g, (m, p1, p2, p3) => p1 + '.<<E:' + _e(p2) + '>>' + (p3 || ''))
  // 3. 脱敏完整音频URL路径 (保留域名，跳过已含<<E:>>标记的路径防止嵌套编码)
  r = r.replace(/(https?:\/\/[^/]+\/)([^\s"'<>]{15,})/g, (m, p1, p2) => p2.includes('<<E:') ? m : p1 + '<<E:' + _e(p2) + '>>')
  // 4. 脱敏contentId/copyrightId (URL参数和错误消息中均生效)
  r = r.replace(/(contentId[=:]\s?)(\d+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')
  r = r.replace(/(copyrightId[=:]\s?)(\d+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')
  // 5. 脱敏Cookie中的敏感值
  r = r.replace(/(qm_keyst=)([^;\s<>]+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')
  r = r.replace(/(uin=o)(\d+)/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')
  // 6. 脱敏purl路径
  r = r.replace(/(purl[=:]\s?)([^\s"'<>]{10,})/gi, (m, p1, p2) => p1 + '<<E:' + _e(p2) + '>>')
  return r
}

// 批量脱敏日志参数
const _maskArgs = (args) => args.map(a => {
  if (typeof a === 'string') return _mask(a)
  if (typeof a === 'object') {
    try { return _mask(JSON.stringify(a)) } catch (e) { return '[obj]' }
  }
  return a
})

// ========== 日志系统 (v1.7.6: 改用 SCRIPT_NAME) ==========
const _LOG_TAG = `[${SCRIPT_NAME}]`
const log = {
  i: (...a) => { try { console.log(_LOG_TAG, ..._maskArgs(a)) } catch (e) {} },
  e: (...a) => { try { console.error(`${_LOG_TAG} ERR`, ..._maskArgs(a)) } catch (e) {} },
  w: (...a) => { try { console.warn(`${_LOG_TAG} WARN`, ..._maskArgs(a)) } catch (e) {} },
  d: (...a) => { try { console.debug(`${_LOG_TAG} DBG`, ..._maskArgs(a)) } catch (e) {} },
  t: (level, ...a) => {
    try {
      const ts = new Date().toISOString().substring(11, 19)
      const fn = level === 'e' ? console.error : level === 'w' ? console.warn : console.log
      fn(`[${SCRIPT_NAME} ${ts}]`, ..._maskArgs(a))
    } catch (e) {}
  },
}

// ========== HTTP工具 ==========
const DEFAULT_TIMEOUT = 4000

const http = (url, opts = {}) => new Promise((resolve, reject) => {
  const defaultOpts = {
    method: 'GET',
    timeout: DEFAULT_TIMEOUT,
    headers: { 'X-Client-Software': 'lx' }
  }
  const finalOpts = { ...defaultOpts, ...opts }
  log.d('HTTP', finalOpts.method, url.substring(0, 120))
  request(url, finalOpts, (err, resp) => {
    if (err) {
      log.d('HTTP错误:', err.message || err)
      return reject(new Error('请求错误: ' + (err.message || err)))
    }
    let body = resp?.body
    if (typeof body === 'string') {
      const trimmed = body.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try { body = JSON.parse(trimmed) } catch (e) { /* 保留原始字符串 */ }
      }
    }
    resolve({
      statusCode: resp?.statusCode ?? 0,
      headers: resp?.headers || {},
      body: body
    })
  })
})

const isValidJsonResponse = (resp) => {
  if (!resp || resp.statusCode >= 400) return false
  const body = resp.body
  if (!body) return false
  if (typeof body === 'object') return true
  if (typeof body === 'string') {
    const trimmed = body.trim().toLowerCase()
    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) return false
    if (trimmed.includes('cloudflare') && trimmed.includes('challenge')) return false
    if (trimmed.includes('just a moment')) return false
  }
  return true
}

const fetchJSON = async (url, opts = {}) => {
  const resp = await http(url, opts)
  if (!isValidJsonResponse(resp)) {
    throw new Error('HTTP ' + resp.statusCode + ': ' + _mask(url).substring(0, 60))
  }
  let body = resp.body
  if (typeof body === 'string') {
    const trimmed = body.trim()
    try { body = JSON.parse(trimmed) } catch (e) {
      throw new Error('JSON解析失败: ' + _mask(trimmed).substring(0, 100))
    }
  }
  return body
}

const httpGet = async (url, params = {}) => {
  const queryStr = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null)
    .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
    .join('&')
  const sep = url.includes('?') ? '&' : '?'
  const fullUrl = url + (queryStr ? sep + queryStr : '')
  return fetchJSON(fullUrl, { method: 'GET', timeout: DEFAULT_TIMEOUT })
}

const httpPost = async (url, body = {}, timeout = DEFAULT_TIMEOUT) => {
  return fetchJSON(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    timeout: timeout
  })
}

// 从歌曲信息中提取ID
const getId = (info) => {
  if (!info || typeof info !== 'object') return ''
  const id = info.songmid || info.songId || info.id || info.hash || info.rid || info.musicId || info.copyrightId || info.songid || info.mid || info.strMediaMid || info.FileHash || info.fileHash || info.copyrightid || ''
  if (id) return String(id)
  const src = info.source || ''
  switch (src) {
    case 'kg': return String(info.hash || info.FileHash || info.fileHash || info.songId || info.id || '')
    case 'tx': return String(info.songmid || info.strMediaMid || info.mid || info.songId || info.id || '')
    case 'wy': return String(info.songId || info.id || info.songmid || '')
    case 'kw': return String(info.songId || info.rid || info.musicId || info.id || info.songmid || '')
    case 'mg': return String(info.copyrightId || info.songId || info.songmid || info.id || '')
    default: return String(info.songId || info.songmid || info.id || info.hash || '')
  }
}

const isValidAudioUrl = (url) => {
  if (!url || typeof url !== 'string') return false
  if (!url.startsWith('http://') && !url.startsWith('https://')) return false
  if (url.includes('404') && url.length < 50) return false
  const lower = url.toLowerCase()
  const audioPatterns = ['.mp3', '.flac', '.m4a', '.ogg', '.wav', 'music.126.net', 'qqmusic', 'kuwo.cn', 'kugou.com', 'migu', 'music']
  return audioPatterns.some(p => lower.includes(p))
}

const extractUrl = (data) => {
  if (!data) return ''
  if (typeof data === 'string') return data.startsWith('http') ? data : ''
  if (typeof data !== 'object') return ''
  if (typeof data.url === 'string' && data.url.startsWith('http')) return data.url
  if (data.data) {
    if (typeof data.data === 'string' && data.data.startsWith('http')) return data.data
    if (typeof data.data.url === 'string' && data.data.url.startsWith('http')) return data.data.url
    if (data.data.vipmusic && typeof data.data.vipmusic.url === 'string' && data.data.vipmusic.url.startsWith('http')) return data.data.vipmusic.url
    if (typeof data.data.play_url === 'string' && data.data.play_url.startsWith('http')) return data.data.play_url
    if (Array.isArray(data.data) && data.data.length > 0) {
      if (typeof data.data[0].url === 'string' && data.data[0].url.startsWith('http')) return data.data[0].url
      if (typeof data.data[0] === 'string' && data.data[0].startsWith('http')) return data.data[0]
    }
  }
  if ((data.code === 200 || data.code === 0 || data.status === 200) && data.data) {
    return extractUrl({ data: data.data })
  }
  if (data.text && typeof data.text === 'string') {
    const match = data.text.match(/https?:\/\/[^\s"']+/)
    if (match) return match[0]
  }
  if (data.data && data.data.text && typeof data.data.text === 'string') {
    const match = data.data.text.match(/https?:\/\/[^\s"']+/)
    if (match) return match[0]
  }
  return ''
}

// ========== API实现 ==========

// 1. 本地QQ (3035)
const getLocalQQ = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  const typeMap = { '128k': 'MP3_128', '192k': 'MP3_320', '320k': 'MP3_320', 'flac': 'FLAC', 'flac24bit': 'Master', 'hires': 'Master', 'master': 'Master' }
  log.d('本地QQ请求:', id, q)
  const data = await httpGet(`${API.localQQ.base}/song/urls`, { mids: id, type: typeMap[q] || 'MP3_128' })
  const url = extractUrl(data) || (data && data.data && data.data[id] && data.data[id].url) || ''
  if (url) return url
  throw new Error('localQQ fail: ' + _mask(JSON.stringify(data)).substring(0, 100))
}

// 2. 本地网易 (3036)
const getLocalWy = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  const levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires', 'hires': 'hires', 'master': 'jymaster' }
  log.d('本地网易请求:', id, q)
  // v1.7.5: 修复路由 /song -> /song/url/v1，注入 MUSIC_U cookie
  const data = await httpPost(`${API.localWy.base}/song/url/v1`, {
    id: id,
    level: levelMap[q] || 'standard',
    encodeType: 'flac',
    cookie: API.neteaseCookie,
  })
  if (data && data.code === 200 && Array.isArray(data.data) && data.data[0] && data.data[0].url) {
    return data.data[0].url
  }
  const url = extractUrl(data)
  if (url) return url
  throw new Error('localWy fail: ' + _mask(JSON.stringify(data)).substring(0, 100))
}

// 3. Toubiec (网易)
const getToubiec = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  const levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires' }
  log.d('Toubiec请求:', id, q)
  const data = await httpGet(`${API.toubiec.base}/song`, { id: id, level: levelMap[q] || 'standard' })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('toubiec fail')
}

// 4. FFAPI
const getFFAPI = async (info, q) => {
  const id = getId(info)
  const src = info.source
  if (!id) throw new Error('no id')
  let url = ''
  if (src === 'tx') url = `https://y.qq.com/n/ryqq/songDetail/${id}`
  else if (src === 'wy') url = `https://music.163.com/song?id=${id}`
  else if (src === 'kw') url = `https://www.kuwo.cn/play_detail/${id}`
  else if (src === 'kg') url = `https://www.kugou.com/song/#hash=${id}`
  else if (src === 'mg') url = `https://music.migu.cn/v3/music/song/${id}`
  else throw new Error('unsupported src: ' + src)
  log.d('FFAPI请求:', src, id)
  const data = await httpGet(`${API.ffapi.base}/songurl`, { url: url })
  const u = extractUrl(data)
  if (u) return u
  throw new Error('ffapi fail')
}

// 5. 妖狐 - 酷我 (搜索模式返回FLAC无损)
// v1.7.6: yunmge 酷我专用通道 (URL/key/token 已 _xd 加密)
//   返回 data.all_bitrates 数组，按音质选最佳 bitrate 取 play_url
// v1.7.8: 酷狗 yuafeng API (POST/GET, 需 apikey)
// 注意: apikey 从 USER_CONFIG.yuafeng_apikey 读取
const getYuafengKg = async (info, q) => {
  if (!API.yuafeng.apikey) {
    throw new Error('yuafengKg: 未配置 apikey')
  }
  const hash = info.hash || info.songmid || info.id || ''
  if (!hash) throw new Error('yuafengKg: no hash')
  log.d('yuafeng酷狗请求:', hash, q)
  const data = await httpGet(API.yuafeng.url, {
    apikey: API.yuafeng.apikey,
    hash: hash,
    msg: (info.songName || '') + ' ' + (info.singer || ''),
    n: 1,
  })
  if (data && data.code === 200) {
    const url = data.url || (data.data && data.data.url) || ''
    if (url && isValidAudioUrl(url)) {
      log.d('yuafeng酷狗成功:', q)
      return url
    }
  }
  throw new Error('yuafengKg fail: code=' + (data?.code ?? 'null'))
}

// v1.7.12: 念心酷狗 API (mcp.nianxinxz.com) - 直接返回 kuwo.cn 直链
// 实测: 支持 128k/320k/flac/hires，返回完整直链不需二次请求
const getNianxinKg = async (info, q) => {
  const hash = info.hash || info.songmid || info.id || ''
  if (!hash) throw new Error('nianxinKg: no hash')
  // 念心 level 映射（实测支持）
  const levelMap = {
    '128k': '128kmp3',
    '192k': '320kmp3',  // 没专门 192k，降级到 320k
    '320k': '320kmp3',
    'flac': '2000kflac',
    'flac24bit': '4000kflac',
    'hires': 'hires',
    'master': '4000kflac',  // 念心没有 master，用最高 4000kflac
    'atmos': '4000kflac',
    'atmos_plus': '4000kflac',
  }
  const level = levelMap[q] || '320kmp3'
  log.d('念心酷狗请求:', hash, q, '->', level)
  const data = await httpGet(API.nianxin.url, { id: hash, level: level }, 8000)
  // 返回: { code: 200, msg: '换源成功', url: '<直链>' }
  if (data && data.code === 200 && data.url) {
    log.d('念心酷狗成功:', q, '(level=' + level + ')')
    return data.url
  }
  throw new Error('nianxinKg fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.msg || '').substring(0, 60))
}

// v1.7.16: 残像 API (网易云)
// GET /api/wyymusic?token=<token>&msg=<keyword>&n=1&type=<quality>
// 或 GET /api/wyymusic?token=<token>&id=<songId>&type=<quality>
// 返回: { code: 200, data: { url, quality, cover, lyric, ... } }
const getCanxiang = async (info, q) => {
  const id = info.songId || info.id || info.songmid || ''
  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  
  // 音质映射
  const qMap = {
    '128k': '128k', '192k': '320k', '320k': '320k',
    'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires',
    'master': 'jymaster', 'atmos': 'jymaster', 'atmos_plus': 'jymaster',
  }
  const type = qMap[q] || '320k'
  
  log.d('残像请求:', id || (songName + singer), q, '->', type)
  
  // 优先用 id 直接调，没有 id 用 msg 搜索
  const params = { token: API.canxiang.token, type: type }
  if (id) {
    params.id = String(id)
  } else if (songName) {
    params.msg = songName + (singer ? ' ' + singer : '')
    params.n = 1
  } else {
    throw new Error('canxiang: no id and no songName')
  }
  
  const data = await httpGet(API.canxiang.url, params, 8000)
  
  if (data && data.code === 200 && data.data && data.data.url) {
    log.d('残像成功:', q, '(type=' + type + ', quality=' + (data.data.quality || '?') + ')')
    return data.data.url
  }
  throw new Error('canxiang fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.msg || '').substring(0, 60))
}

// v1.7.15: QQ 全音质 API (含 master)
// GET /api/song/url?mid={mid}&quality={128|320|flac|hires|master}
// 返回: { code: 0, data: { "<mid>": "<url>" } }
const getYgkingTx = async (info, q) => {
  const mid = info.songmid || info.strMediaMid || info.mediaMid || info.id || ''
  if (!mid) throw new Error('ygking: no mid')
  // 音质映射
  const qMap = {
    '128k': '128', '192k': '320', '320k': '320',
    'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires',
    'master': 'master', 'atmos': 'master', 'atmos_plus': 'master',
  }
  const quality = qMap[q] || '320'
  log.d('ygking QQ请求:', mid, q, '->', quality)
  const data = await httpGet(API.ygking.url, { mid: mid, quality: quality }, 8000)
  // 返回: { code: 0, data: { "<mid>": "<url>" } }
  if (data && data.code === 0 && data.data) {
    const url = data.data[mid] || data.data[Object.keys(data.data)[0]] || ''
    if (url && isValidAudioUrl(url)) {
      log.d('ygking QQ成功:', q, '(quality=' + quality + ')')
      return url
    }
  }
  throw new Error('ygking fail: code=' + (data?.code ?? 'null'))
}

// v1.7.15: 星海聚合 API (酷我/酷狗/咪咕)
// GET /lx/api/?source={kw|kg|migu}&name={name}&songmid={id}&quality={quality}
// 返回: { code: 200, url: "<直链>" }
const getXinghai = async (source, info, q) => {
  const id = source === 'kg' ? (info.hash || info.songmid || info.id || '')
           : source === 'migu' ? (info.songId || info.contentId || info.id || '')
           : (info.songmid || info.rid || info.id || '')
  if (!id) throw new Error('xinghai: no id for source=' + source)
  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  const name = songName + (singer ? ' ' + singer : '')
  // 音质映射
  const qMap = {
    '128k': '128kmp3', '192k': '320kmp3', '320k': '320kmp3',
    'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires',
    'master': 'flac', 'atmos': 'flac', 'atmos_plus': 'flac',
  }
  const quality = qMap[q] || '320kmp3'
  log.d('星海请求:', source, id, q, '->', quality)
  const data = await httpGet(API.xinghai.url, {
    source: source, name: name, songmid: String(id), quality: quality,
  }, 8000)
  if (data && data.code === 200 && data.url) {
    log.d('星海成功:', source, q)
    return data.url
  }
  throw new Error('xinghai fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.message || '').substring(0, 60))
}

const getXinghaiKw = (info, q) => getXinghai('kw', info, q)
const getXinghaiKg = (info, q) => getXinghai('kg', info, q)
const getXinghaiMg = (info, q) => getXinghai('migu', info, q)

const getYunmgeKw = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('yunmgeKw: no id')

  // 音质 → bitrate 映射（yunmge 返回的 bitrate 是数字: 128/192/320/2000/4000）
  const brMap = {
    '128k': 128, '192k': 192, '320k': 320,
    'flac': 2000, 'flac24bit': 2000, 'hires': 4000,
    'atmos': 4000, 'atmos_plus': 4000, 'master': 4000
  }
  // 音质降级链（yunmge 视角）
  const brFallback = {
    '4000': [4000, 2000, 320, 192, 128],
    '2000': [2000, 320, 192, 128],
    '320':  [320, 192, 128],
    '192':  [192, 128],
    '128':  [128],
  }
  const wantBr = brMap[q] || 320
  const tryBrs = brFallback[String(wantBr)] || [wantBr]

  log.d('yunmge酷我请求:', id, q, '->', wantBr)
  const data = await httpGet(API.yunmge.url, {
    key: API.yunmge.key,
    token: API.yunmge.token,
    id: id,
  }, 8000)  // v1.7.9: 8s 超时，避免竞速被 abort

  if (!data || data.code !== 200 || !data.data) {
    throw new Error('yunmgeKw fail: code=' + (data?.code ?? 'null') + ' msg=' + _mask(JSON.stringify(data)).substring(0, 80))
  }

  const allBrs = data.data.all_bitrates || []
  if (allBrs.length === 0) {
    throw new Error('yunmgeKw: no all_bitrates')
  }

  // 按降级链选最佳 bitrate
  for (const br of tryBrs) {
    const item = allBrs.find(b => b.bitrate === br || String(b.bitrate) === String(br))
    if (item && item.play_url) {
      log.d('yunmge酷我成功:', 'bitrate=' + item.bitrate, 'label=' + (item.label || ''))
      return item.play_url
    }
  }

  // 兜底：返回第一个可用 url
  for (const item of allBrs) {
    if (item.play_url) {
      log.d('yunmge酷我兜底返回:', 'bitrate=' + item.bitrate)
      return item.play_url
    }
  }

  throw new Error('yunmgeKw: all play_url empty')
}

const getYaohuKw = async (info, q) => {
  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  if (songName) {
    const searchKey = songName + singer
    log.d('妖狐酷我搜索:', searchKey)
    const data = await httpGet(`${API.yaohu.base}/kuwo`, {
      key: API.yaohu.key, action: 'search', msg: searchKey, n: 1
    })
    const vm = data?.data?.vipmusic || {}
    const url = vm.url || ''
    if (url && isValidAudioUrl(url)) {
      log.d('妖狐酷我搜索成功, level:', vm.level, 'bitrate:', vm.bitrate)
      return url
    }
  }
  const id = getId(info)
  if (!id) throw new Error('yaohuKw: no id and no songName')
  log.d('妖狐酷我ID解析:', id)
  const data = await httpGet(`${API.yaohu.base}/kuwo`, {
    key: API.yaohu.key, action: 'song', id: id, size: 'lossless'
  })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('yaohuKw fail: ' + _mask(JSON.stringify(data)).substring(0, 100))
}

// 5b. 妖狐 - 酷狗
const getYaohuKg = async (info, q) => {
  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  if (!songName) throw new Error('no songName for kg search')
  const qualityMap = { '128k': '128', '192k': '320', '320k': '320', 'flac': 'flac', 'flac24bit': 'high', 'hires': 'high', 'master': 'high' }
  const quality = qualityMap[q] || '128'
  const searchKey = songName + singer
  log.d('妖狐酷狗请求:', searchKey, quality)
  const data = await httpGet(`${API.yaohu.base}/kg`, {
    key: API.yaohu.key, msg: searchKey, n: 1, quality: quality
  })
  const playUrl = data?.data?.play_url || ''
  if (playUrl && isValidAudioUrl(playUrl)) return playUrl
  const url = extractUrl(data)
  if (url) return url
  throw new Error('yaohuKg fail: ' + _mask(JSON.stringify(data)).substring(0, 100))
}

// 5c. 妖狐 - QQ/网易通用
const getYaohu = async (info, q) => {
  const src = info.source
  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  if (!songName) throw new Error('no songName')
  const pathMap = { wy: 'wy', tx: 'qq' }
  const path = pathMap[src]
  if (!path) throw new Error('unsupported src: ' + src)
  const searchKey = songName + singer
  log.d('妖狐通用请求:', path, searchKey)
  const data = await httpGet(`${API.yaohu.base}/${path}`, {
    key: API.yaohu.key, msg: searchKey, n: 1
  })
  const musicUrl = data?.data?.musicurl || ''
  if (musicUrl && isValidAudioUrl(musicUrl)) return musicUrl
  const url = extractUrl(data)
  if (url) return url
  throw new Error('yaohu fail: ' + _mask(JSON.stringify(data)).substring(0, 100))
}

// 5d. 妖狐 - 咪咕 (搜索模式)
// v1.7.10: 只有 id 没歌名时，先调妖狐搜索 API 拿到歌曲名再请求 URL
const getYaohuMg = async (info, q) => {
  let songName = info.songName || info.name || ''
  const singer = info.singer || ''
  const id = getId(info)

  // v1.7.10: 如果只有 id 没歌名，用 id 调搜索 API 拿歌名
  if (!songName && id) {
    log.d('妖狐咪咕: 无歌名，用 id 搜索获取:', id)
    try {
      const searchData = await httpGet(`${API.yaohuMg.base}`, {
        key: API.yaohu.key, msg: String(id), n: 1
      })
      const song = searchData?.data?.vipmusic || searchData?.data?.[0] || null
      if (song && (song.songName || song.name)) {
        songName = song.songName || song.name
        log.d('妖狐咪咕: 通过 id 搜索到歌名:', songName)
      }
    } catch (e) {
      log.d('妖狐咪咕: id 搜索失败:', e.message)
    }
  }

  if (!songName) throw new Error('yaohuMg: 无歌名且 id 搜索失败')
  const searchKey = songName + (singer ? ' ' + singer : '')
  log.d('妖狐咪咕请求:', searchKey)
  const data = await httpGet(`${API.yaohuMg.base}`, {
    key: API.yaohu.key, msg: searchKey, n: 1
  })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('yaohuMg fail: ' + _mask(JSON.stringify(data)).substring(0, 100))
}

// v1.7.0: 咪咕本地API (3037) - 快速返回模式
// 改进点:
//   1. 优先健康检查(缓存60s)，API不可达时快速跳过
//   2. 直接尝试请求音质，失败立即PQ兜底，不逐层降级
//   3. 日志输出实际支持音质(128k/320k/flac)
const _miguHealthCache = { ok: null, ts: 0 }
const MIGU_HEALTH_TTL = 60000

const checkMiguHealth = async () => {
  const now = Date.now()
  if (_miguHealthCache.ok !== null && now - _miguHealthCache.ts < MIGU_HEALTH_TTL) {
    return _miguHealthCache.ok
  }
  try {
    const resp = await http(`${API.miguLocal.base}/api/search?text=test&page=1&size=1`, { timeout: 2000 })
    _miguHealthCache.ok = isValidJsonResponse(resp)
    _miguHealthCache.ts = now
    log.d('咪咕API健康检查:', _miguHealthCache.ok ? '正常' : '异常')
    return _miguHealthCache.ok
  } catch (e) {
    _miguHealthCache.ok = false
    _miguHealthCache.ts = now
    log.d('咪咕API健康检查: 异常', e.message)
    return false
  }
}

const getMiguLocal = async (info, q) => {
  // v1.7.0: 支持的音质 (本地API toneFlag: PQ=128k, HQ=320k, SQ=无损FLAC)
  const supportedQ = ['128k', '320k', 'flac']
  log.d('咪咕支持音质:', supportedQ.join('/'), '| 请求音质:', q)

  // v1.7.0: 优先健康检查
  const healthy = await checkMiguHealth()
  if (!healthy) {
    throw new Error('miguLocal: API不可达(健康检查失败)')
  }

  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  let contentId = ''
  let copyrightId = ''

  const rawId = getId(info)
  if (rawId) {
    if (rawId.length > 15) {
      contentId = rawId
    } else if (rawId.length >= 8 && rawId.length <= 14) {
      copyrightId = rawId
    } else {
      contentId = info.contentId || rawId
      copyrightId = info.copyrightId || info.copyrightid || ''
    }
  }
  contentId = info.contentId || contentId
  copyrightId = info.copyrightId || info.copyrightid || copyrightId

  log.d('咪咕本地(3037):', songName, 'contentId: ' + contentId, 'copyrightId: ' + copyrightId)

  // 如果没有contentId，搜索获取
  if (!contentId) {
    if (!songName) throw new Error('miguLocal: 无contentId且无songName')
    const searchKey = songName + (singer ? ' ' + singer : '')
    log.d('咪咕本地搜索:', searchKey)
    const searchData = await httpGet(`${API.miguLocal.base}/api/search`, { text: searchKey, page: 1, size: 5 })
    if (searchData && searchData.success && searchData.data && searchData.data.items) {
      const items = searchData.data.items
      let matched = null
      if (copyrightId) {
        matched = items.find(it => it.song && (it.song.copyrightId === copyrightId))
      }
      if (!matched && items.length > 0) {
        matched = items[0]
      }
      if (matched && matched.song) {
        contentId = matched.song.contentId || ''
        copyrightId = copyrightId || matched.song.copyrightId || ''
        log.d('咪咕搜索匹配:', matched.song.songName, 'contentId: ' + contentId)
      }
    }
  }

  if (!contentId) {
    throw new Error('miguLocal: 无法获取contentId')
  }

  // 音质映射
  const toneFlagMap = { '128k': 'PQ', '192k': 'HQ', '320k': 'HQ', 'flac': 'SQ', 'flac24bit': 'ZQ', 'hires': 'ZQ' }
  const toneFlag = toneFlagMap[q] || 'PQ'

  // v1.7.0: 快速返回 - 内部URL请求函数
  const tryGetUrl = async (flag) => {
    const url = `${API.miguLocal.base}/api/url/h5v2.4?contentId=${contentId}&copyrightId=${copyrightId || ''}&resourceType=2&toneFlag=${flag}`
    const data = await httpGet(url)
    if (data && data.success && data.data && data.data.url && typeof data.data.url === 'string') {
      return data.data.url
    }
    const u = extractUrl(data)
    if (u) return u
    return ''
  }

  // v1.7.0: 直接尝试请求音质
  let url = await tryGetUrl(toneFlag)
  if (url) {
    log.d('咪咕本地成功:', q, '(toneFlag=' + toneFlag + ')', url.substring(0, 60))
    return url
  }

  // v1.7.0: 快速兜底 - 直接尝试PQ(128k)，不走逐层降级
  if (q !== '128k') {
    log.d('咪咕快速兜底: 请求音质', q, '失败，直接尝试PQ(128k)')
    url = await tryGetUrl('PQ')
    if (url) {
      log.d('咪咕兜底成功(PQ/128k):', url.substring(0, 60))
      return url
    }
  }

  throw new Error(_mask('miguLocal fail: contentId=' + contentId + ' toneFlag=' + toneFlag))
}

// 6. 溯音QQ
const getSuyinQQ = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  const brMap = { '128k': 7, '192k': 5, '320k': 5, 'flac': 4, 'hires': 3, 'flac24bit': 1, 'master': 1 }
  log.d('溯音QQ请求:', id, q)
  const data = await httpGet(API.suyinQQ.base, { key: API.suyinQQ.key, type: 'json', br: brMap[q] || 7, n: 1, mid: id })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('suyinQQ fail')
}

// 7. 溯音网易
const getSuyinWy = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  const levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires', 'hires': 'hires', 'master': 'jymaster' }
  log.d('溯音网易请求:', id, q)
  const data = await httpGet(API.suyinWy.base, { key: API.suyinWy.key, type: 'json', level: levelMap[q] || 'standard', n: 1, id: id })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('suyinWy fail')
}

// 8. 溯音酷我
const getSuyinKw = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  const brMap = { '128k': 7, '192k': 5, '320k': 5, 'flac': 1, 'flac24bit': 1, 'hires': 1 }
  log.d('溯音酷我请求:', id, q)
  const data = await httpGet(API.suyinKw.base, { key: API.suyinKw.key, type: 'json', br: brMap[q] || 7, n: 1, id: id })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('suyinKw fail')
}

// 10. cyapi (迟言API)
const getCyapi = async (info, q) => {
  const src = info.source
  const id = getId(info)
  if (!id && src !== 'wy') throw new Error('cyapi: no id')

  if (src === 'tx') {
    log.d('cyapi QQ请求 mid:', id)
    const data = await httpGet(API.cyapi.qq, { apikey: API.cyapi.key, type: 'json', mid: id })
    if (data && data.url && typeof data.url === 'string' && data.url.startsWith('http')) {
      return data.url
    }
    throw new Error('cyapi QQ fail: no url field')
  } else if (src === 'wy') {
    const songName = info.songName || info.name || ''
    const singer = info.singer || ''
    if (!songName) throw new Error('cyapi WY: no songName')
    const searchKey = songName + (singer ? ' ' + singer : '')
    log.d('cyapi 网易请求:', searchKey)
    const data = await httpGet(API.cyapi.wy, { apikey: API.cyapi.key, msg: searchKey, n: 1, type: 'json' })
    if (data && data.url && typeof data.url === 'string' && data.url.startsWith('http')) {
      return data.url
    }
    throw new Error('cyapi WY fail: no url field')
  }
  throw new Error('cyapi: unsupported src: ' + src)
}

// 12. chksz (v1.7.11: 修复路径 + level 映射，支持 master)
// 玉宁熙音源同款用法
// level: standard/exhigh/lossless/hires/jymaster(超清母带)
const getChksz = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  // v1.7.11: 完整的网易云 level 映射（含 master/jymaster）
  const levelMap = {
    '128k': 'standard',
    '192k': 'exhigh',
    '320k': 'exhigh',
    'flac': 'lossless',
    'flac24bit': 'hires',
    'hires': 'hires',
    'master': 'jymaster',     // 超清母带
    'atmos': 'jymaster',
    'atmos_plus': 'jymaster',
  }
  const level = levelMap[q] || 'standard'
  log.d('chksz请求:', id, q, '->', level)
  // v1.7.11: 路径 /music/wy -> /api/163_music (玉宁熙用法)
  const data = await httpGet(`${API.chksz.base}/api/163_music`, { id: id, level: level })
  // 返回结构: { code: 200, data: { url: '...' } }
  if (data && data.code === 200 && data.data && data.data.url) {
    log.d('chksz成功:', q, '(level=' + level + ')')
    return data.data.url
  }
  // 兼容旧结构
  const url = extractUrl(data)
  if (url) return url
  throw new Error('chksz fail: code=' + (data?.code ?? 'null'))
}

// 17. fish-music
const getFish = async (info, q) => {
  const id = getId(info)
  const src = info.source
  if (!id) throw new Error('no id')
  log.d('fish请求:', src, id)
  const data = await httpGet(`${API.fish.base}/${src}/song`, { id: id })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('fish fail')
}

// 18. HYWmusic
const getHYW = async (info, q) => {
  const id = getId(info)
  if (!id) throw new Error('no id')
  log.d('HYW请求:', id)
  const data = await httpGet(`${API.hywmusic.base}/api/music`, { mid: id })
  const url = extractUrl(data)
  if (url) return url
  throw new Error('hyw fail')
}

// 20. 玉宁熙 (yuafeng/枫雨API)
const getYuafeng = async (info, q) => {
  const src = info.source
  const songName = info.songName || info.name || ''
  const singer = info.singer || ''
  if (!songName) throw new Error('yuafeng: no songName')

  const endpointMap = {
    wy: 'wymusic', tx: 'qqmusic', kw: 'kwmusic',
    kg: 'kgmusic', mg: 'mgmusic'
  }
  const endpoint = endpointMap[src]
  if (!endpoint) throw new Error('yuafeng: unsupported src: ' + src)

  const typeMap = {
    '128k': '1', '192k': '2', '320k': '2',
    'flac': '4', 'flac24bit': '4', 'hires': '4',
    'master': '4', 'atmos': '4', 'atmos_plus': '4'
  }
  const type = typeMap[q] || '1'

  const searchKey = songName + (singer ? ' ' + singer : '')
  log.d('玉宁熙请求:', endpoint, searchKey, 'type=' + type)

  const data = await httpGet(`${API.yuningxi.base}/API/${endpoint}.php`, {
    apikey: API.yuningxi.key, msg: searchKey, n: 1, type: type
  })

  if (data && data.code === 0 && data.data) {
    const musicUrl = data.data.music
    if (musicUrl && typeof musicUrl === 'string' && musicUrl.startsWith('http')) {
      log.d('玉宁熙成功:', endpoint, musicUrl.substring(0, 60))
      return musicUrl
    }
    if (src === 'mg' && data.data.copyrightId && data.data.id) {
      log.d('玉宁熙咪咕: 搜索成功但直链空, copyrightId=' + data.data.copyrightId)
      throw new Error(_mask('yuafeng mg: 直链为空 copyrightId=' + String(data.data.copyrightId)))
    }
  }

  throw new Error('yuafeng fail: code=' + (data?.code ?? 'null') + ' msg=' + (data?.msg || '').substring(0, 60))
}

// v1.7.0: QQ音乐专属接口 - 3重策略
//   策略A: ut.y.qq.com (测试网关) CgiGetHotVkey/GetEVkey - 无VIP校验
//   策略B: u.y.qq.com (生产网关) platform=23 + 双songmid - VIP校验宽松
//   策略C: ut.y.qq.com 带Cookie+guid增强版
const getQQExploit = async (info, q) => {
  const songmid = getId(info)
  if (!songmid) throw new Error('QQ专属: no songmid')

  const mediaMid = info.mediaMid || info.strMediaMid || info.media_mid || info.strmediamid || ''

  // 音质前缀映射
  const qualityPrefix = {
    '128k': 'M500', '192k': 'M800', '320k': 'M800',
    'flac': 'F000', 'flac24bit': 'RS01', 'hires': 'RS01',
    'atmos': 'atmosphere', 'atmos_plus': 'atmosphere',
    'master': 'AIM00'
  }
  const prefix = qualityPrefix[q] || 'M800'

  // 文件扩展名
  const extMap = {
    'M500': 'mp3', 'M800': 'mp3',
    'F000': 'flac', 'RS01': 'flac', 'RS02': 'flac',
    'AIM00': 'mflac', 'atmosphere': 'flac'
  }
  const ext = extMap[prefix] || 'mp3'

  // filename中的mid: 优先用mediaMid(命中率更高), 没有则用songmid
  const midForFile = mediaMid || songmid
  const qqKey = API.qqDirect.key
  const qqUin = API.qqDirect.uin

  // v1.7.2: 构建完整Cookie，携带uin+qm_keyst+pgv_pvid等字段，提高专属成功率
  const pgv_pvid = Math.floor(Math.random() * 10000000000).toString()
  const qqCookie = `qm_keyst=${qqKey}; uin=o${qqUin}; pgv_pvid=${pgv_pvid}; qqmusic_key=${qqKey}; qqmusic_uin=o${qqUin}; psrf_qqaccess_token=${qqKey}; ts_uid=${pgv_pvid}; psi=${pgv_pvid}`

  // ========== 策略A: ut.y.qq.com 专属 (CgiGetHotVkey/GetEVkey) ==========
  const filenameA = `${prefix}${midForFile}.${ext}`
  const bodyA = {
    comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
    hot: {
      method: 'CgiGetHotVkey',
      module: 'music.vkey.GetEVkey',
      param: { filename: [filenameA], songmid: [songmid] }
    },
    ekey: {
      method: 'GetEkey',
      module: 'music.vkey.GetEVkey',
      param: { finfo: [{ filename: filenameA, mid: midForFile || '0' }] }
    }
  }

  try {
    log.d('QQ专属(ut)请求:', songmid, prefix, filenameA)
    const resp = await http('https://ut.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST',
      timeout: DEFAULT_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        'Referer': 'https://y.qq.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Cookie': qqCookie
      },
      body: JSON.stringify(bodyA)
    })

    if (isValidJsonResponse(resp)) {
      const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
      const urls = data?.hot?.data?.urls || []
      if (urls.length > 0 && urls[0].purl) {
        const sip = 'https://dl.stream.qqmusic.qq.com/'
        log.d('QQ专属(ut)成功:', prefix, 'purl=' + urls[0].purl.substring(0, 60))
        return `${sip}${urls[0].purl}`
      }
      log.d('QQ专属(ut)无purl:', JSON.stringify(data?.hot?.data || {}).substring(0, 100))
    }
  } catch (e) {
    log.d('QQ专属(ut)失败:', e.message)
  }

  // ========== 策略B: u.y.qq.com platform=23 绕过 (CgiGetVkey) ==========
  // v1.7.2: 新增专属uin变体，携带完整Cookie
  const variants = [
    { name: '双songmid+专属uin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
    { name: '单songmid+专属uin', filename: `${prefix}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
    { name: '双songmid+空uin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: '', loginflag: 1 },
    { name: '单songmid+空uin', filename: `${prefix}${songmid}.${ext}`, uin: '', loginflag: 1 },
  ]

  for (const v of variants) {
    try {
      const param = {
        filename: [v.filename],
        songmid: [songmid],
        songtype: [0],
        uin: v.uin,
        loginflag: v.loginflag,
        platform: '23',
        firstlogin: 1,
        newver: 1,
        nohash: 0,
        cms: 0,
      }
      const apiData = JSON.stringify({
        comm: { uin: v.uin ? parseInt(v.uin) : 0, format: 'json', ct: 23, cv: 0, ...(v.uin ? { qq: v.uin } : {}) },
        req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param }
      })
      const url = `https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data=${encodeURIComponent(apiData)}`
      log.d('QQ专属(u,p23)请求:', v.name, songmid, prefix)
      const resp = await http(url, {
        method: 'GET',
        timeout: DEFAULT_TIMEOUT,
        headers: {
          'Referer': 'https://y.qq.com/',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Cookie': qqCookie
        }
      })

      if (isValidJsonResponse(resp)) {
        const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
        const songInfo = data?.req_0?.data?.midurlinfo?.[0]
        if (data?.code === 0 && songInfo?.purl) {
          const sip = data.req_0?.data?.sip?.[0] || 'https://dl.stream.qqmusic.qq.com/'
          log.d('QQ专属(u,p23)成功:', v.name, prefix)
          return `${sip}${songInfo.purl}`
        }
      }
    } catch (e) {
      log.d(`QQ专属(u,p23) ${v.name}失败:`, e.message)
    }
  }

  // ========== 策略C: ut.y.qq.com 带Cookie+guid专属 (增强版) ==========
  const bodyC = {
    comm: {
      ct: 19, cv: 0,
      guid: pgv_pvid,
      tmeAppID: 'qqmusic', qq: qqUin
    },
    hot: {
      method: 'CgiGetHotVkey',
      module: 'music.vkey.GetEVkey',
      param: { filename: [filenameA], songmid: [songmid] }
    }
  }

  try {
    log.d('QQ专属(ut+key)请求:', songmid, prefix)
    const resp = await http('https://ut.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST',
      timeout: DEFAULT_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        'Referer': 'https://y.qq.com/',
        'User-Agent': 'Mozilla/5.0 QQMusic/2201',
        'Cookie': qqCookie
      },
      body: JSON.stringify(bodyC)
    })

    if (isValidJsonResponse(resp)) {
      const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
      const urls = data?.hot?.data?.urls || []
      if (urls.length > 0 && urls[0].purl) {
        const sip = 'https://dl.stream.qqmusic.qq.com/'
        log.d('QQ专属(ut+key)成功:', prefix)
        return `${sip}${urls[0].purl}`
      }
    }
  } catch (e) {
    log.d('QQ专属(ut+key)失败:', e.message)
  }

  throw new Error('QQ专属全部失败: ' + _mask(songmid) + ' ' + prefix)
}

// ========== API分组与优先级配置 ==========
const API_GROUPS = {
  // QQ音乐 (v1.7.15: ygking 优先)
  tx: [
    // Group 0: QQ 全音质 (v1.7.15, 最高优先级，含 master)
    [
      { name: 'ygkingQQ', fn: getYgkingTx },
    ],
    // Group 1: QQ专属接口(最高优先级)
    [
      { name: 'QQ专属', fn: getQQExploit },
    ],
    // Group 2: 快速第三方API（并行）
    [
      { name: 'cyapi QQ', fn: getCyapi },
      { name: '溯音QQ', fn: getSuyinQQ },
      { name: 'FFAPI', fn: getFFAPI },
    ],
    // Group 3: 搜索型API（并行）
    [
      { name: '妖狐QQ', fn: getYaohu },
      { name: '玉宁熙TX', fn: getYuafeng },
    ],
    // Group 4: 本地API兜底
    [
      { name: '本地QQ(3035)', fn: getLocalQQ },
      { name: 'HYW', fn: getHYW },
      { name: 'fish', fn: getFish },
    ],
  ],
  // 网易云 (v1.7.16: 残像提到第一组，支持 master)
  wy: [
    [
      { name: '残像WY', fn: getCanxiang },  // v1.7.16: 残像，支持 master/jymaster
      { name: 'chksz', fn: getChksz },
      { name: '本地网易(3036+cookie)', fn: getLocalWy },
      { name: '妖狐WY', fn: getYaohu },
      { name: 'cyapi 网易', fn: getCyapi },
      { name: '溯音网易', fn: getSuyinWy },
      { name: 'Toubiec', fn: getToubiec },
    ],
    [
      { name: '玉宁熙WY', fn: getYuafeng },
      { name: 'FFAPI', fn: getFFAPI },
    ],
    [
      { name: 'HYW', fn: getHYW },
      { name: 'fish', fn: getFish },
    ],
  ],
  // 酷我 (v1.7.15: 星海)
  kw: [
    [
      { name: '星海酷我', fn: getXinghaiKw },  // v1.7.15: 星海
      { name: 'yunmge酷我', fn: getYunmgeKw },
      { name: '妖狐酷我', fn: getYaohuKw },
      { name: '溯音酷我', fn: getSuyinKw },
    ],
    [
      { name: '玉宁熙KW', fn: getYuafeng },
      { name: 'FFAPI', fn: getFFAPI },
    ],
    [
      { name: 'fish', fn: getFish },
    ],
  ],
  // 酷狗 (v1.7.15: 星海)
  kg: [
    [
      { name: '星海酷狗', fn: getXinghaiKg },  // v1.7.15: 星海
      { name: '念心酷狗', fn: getNianxinKg },
      { name: 'yuafeng酷狗', fn: getYuafengKg },
      { name: '妖狐酷狗', fn: getYaohuKg },
    ],
    [
      { name: '玉宁熙KG', fn: getYuafeng },
      { name: 'FFAPI', fn: getFFAPI },
    ],
    [
      { name: 'fish', fn: getFish },
    ],
  ],
  // 咪咕 (v1.7.15: 星海提到第一组)
  mg: [
    [
      { name: '星海咪咕', fn: getXinghaiMg },  // v1.7.15: 星海
      { name: '咪咕本地(3037)', fn: getMiguLocal },
    ],
    // Group 2: 兜底
    [
      { name: '妖狐咪咕', fn: getYaohuMg },
      { name: 'FFAPI', fn: getFFAPI },
      { name: 'fish', fn: getFish },
    ],
  ],
}

// 并行竞速
const raceApis = async (apis, info, quality) => {
  if (!apis || apis.length === 0) return null

  return new Promise((resolve) => {
    let remaining = apis.length
    let settled = false

    apis.forEach(async (api) => {
      try {
        const url = await api.fn(info, quality)
        if (url && isValidAudioUrl(url)) {
          if (!settled) {
            settled = true
            resolve({ url, name: api.name })
          }
          return
        }
      } catch (e) {
        log.d(`[竞速] ${api.name} 失败:`, e.message)
      }
      remaining--
      if (remaining === 0 && !settled) {
        settled = true
        resolve(null)
      }
    })
  })
}

// ========== 聚合获取URL ==========
const getMusicUrl = async (source, musicInfo, quality) => {
  log.t('i', '=== 获取URL开始 v1.7.1 ===')
  log.t('i', '平台:', PLATFORM_NAMES[source] || source, '| 请求音质:', quality, '| 歌曲ID:', getId(musicInfo))

  // v1.7.0: 输出平台支持音质
  const pq = PLATFORM_QUALITIES[source]
  if (pq) {
    log.t('i', '平台支持音质:', pq.supported.join('/'), '(' + pq.note + ')')
  }

  if (!SUPPORTED_SOURCES.includes(source)) {
    log.t('e', '不支持的平台:', source)
    throw new Error('不支持的平台: ' + source)
  }

  // 获取音质降级链
  const fallbackChain = QUALITY_FALLBACK[quality] || [quality]
  log.t('i', '音质降级链:', fallbackChain.join(' -> '))

  const groups = API_GROUPS[source]
  if (!groups || groups.length === 0) {
    throw new Error('未配置API组: ' + source)
  }

  // v1.7.0: 咪咕快速返回优化
  // 对于咪咕，不使用逐层降级，直接尝试请求音质+PQ兜底
  if (source === 'mg') {
    log.t('i', '咪咕快速模式: 不逐层降级，直接尝试+PQ兜底')
    for (let gi = 0; gi < groups.length; gi++) {
      const group = groups[gi]
      log.t('i', `[音质${quality}] 组${gi+1}/${groups.length} 并行尝试 ${group.length} 个API: ${group.map(a => a.name).join(', ')}`)
      const result = await raceApis(group, musicInfo, quality)
      if (result && result.url) {
        log.t('i', `✓ 成功! 来源:${result.name} -> ${result.url.substring(0, 80)}...`)
        return result.url
      }
      log.t('w', `[音质${quality}] 组${gi+1} 全部失败`)
    }
    log.t('e', '=== 咪咕所有API均失败 ===')
    throw new Error('咪咕所有API均失败 (v1.7.1 快速模式)')
  }

  // 其他平台: 按音质降级链逐档尝试
  for (let qi = 0; qi < fallbackChain.length; qi++) {
    const currentQ = fallbackChain[qi]
    const isLastQuality = (qi === fallbackChain.length - 1)

    if (qi > 0) {
      log.t('w', `音质 ${fallbackChain[qi-1]} 全部失败，降级到 ${currentQ}`)
    }

    for (let gi = 0; gi < groups.length; gi++) {
      const group = groups[gi]
      const isLocalGroup = (gi === groups.length - 1)

      if (isLocalGroup && !isLastQuality && qi > 0) {
        continue
      }

      log.t('i', `[音质${currentQ}] 组${gi+1}/${groups.length} 并行尝试 ${group.length} 个API: ${group.map(a => a.name).join(', ')}`)

      const result = await raceApis(group, musicInfo, currentQ)
      if (result && result.url) {
        log.t('i', `✓ 成功! 音质:${currentQ} 来源:${result.name} -> ${result.url.substring(0, 80)}...`)
        if (currentQ !== quality) {
          log.t('w', `⚠ 用户请求 ${quality}，已降级到 ${currentQ}`)
        }
        return result.url
      }

      log.t('w', `[音质${currentQ}] 组${gi+1} 全部失败`)
    }
  }

  log.t('e', '=== 所有API + 所有音质档 均失败 ===')
  throw new Error('所有API均失败 (v1.7.1 已尝试音质降级)')
}

// ========== 歌词 ==========
const getLyric = async (source, musicInfo) => {
  const id = getId(musicInfo)
  if (!id) {
    log.w('歌词: 无歌曲ID')
    return { lyric: '', tlyric: '', rlyric: '', lxlyric: '' }
  }

  log.t('i', '获取歌词:', PLATFORM_NAMES[source] || source, id)

  try {
    if (source === 'wy') {
      // v1.7.5: /song?type=lyric -> /lyric
      const data = await httpPost(`${API.localWy.base}/lyric`, { id: id, cookie: API.neteaseCookie })
      if (data && (data.status === 200 || data.code === 200) && data.data) {
        log.t('i', '歌词获取成功(网易)')
        return {
          lyric: data.data.lrc?.lyric || '',
          tlyric: data.data.tlyric?.lyric || '',
          rlyric: data.data.romalrc?.lyric || '',
          lxlyric: ''
        }
      }
    } else if (source === 'tx') {
      const data = await httpGet(`${API.localQQ.base}/song/lyric`, { mid: id, decode: 1 })
      if (data && data.code === 0 && data.data) {
        log.t('i', '歌词获取成功(QQ)')
        return {
          lyric: data.data.lyric || '',
          tlyric: data.data.trans || '',
          rlyric: data.data.roma || '',
          lxlyric: ''
        }
      }
    }
  } catch (e) {
    log.t('e', '歌词获取失败:', e.message)
  }

  log.w('歌词: 无结果')
  return { lyric: '', tlyric: '', rlyric: '', lxlyric: '' }
}

// ========== 封面 ==========
const getPic = async (source, musicInfo) => {
  const id = getId(musicInfo)
  if (!id) {
    log.w('封面: 无歌曲ID')
    return ''
  }

  log.t('i', '获取封面:', PLATFORM_NAMES[source] || source, id)

  try {
    if (source === 'wy') {
      // v1.7.5: /song?type=json -> /song/detail
      const data = await httpPost(`${API.localWy.base}/song/detail`, { ids: id, cookie: API.neteaseCookie })
      if (data && (data.status === 200 || data.code === 200) && data.data && data.data.pic) {
        log.t('i', '封面获取成功(网易)')
        return data.data.pic
      }
    } else if (source === 'tx') {
      const data = await httpGet(`${API.localQQ.base}/song/detail`, { mids: id })
      if (data && data.code === 0 && data.data && data.data.length > 0) {
        const pic = data.data[0].album?.cover || ''
        if (pic) log.t('i', '封面获取成功(QQ)')
        return pic
      }
    }
  } catch (e) {
    log.t('e', '封面获取失败:', e.message)
  }

  log.w('封面: 无结果')
  return ''
}

// ========== 事件注册 ==========
on(EVENT_NAMES.request, ({ source, action, info }) => {
  log.t('d', '事件:', action, PLATFORM_NAMES[source] || source)

  switch (action) {
    case 'musicUrl':
      return getMusicUrl(source, info.musicInfo, info.type)
        .then(url => {
          log.t('i', 'musicUrl 返回成功')
          return url
        })
        .catch(err => {
          log.t('e', 'musicUrl 返回失败:', err.message)
          throw err
        })
    case 'lyric':
      return getLyric(source, info.musicInfo)
    case 'pic':
      return getPic(source, info.musicInfo)
    default:
      log.w('未知事件:', action)
      return Promise.reject(new Error('未知事件: ' + action))
  }
})

// ========== 初始化 ==========
send(EVENT_NAMES.inited, {
  openDevTools: false,
  meta: {
    name: SCRIPT_NAME,
    desc: SCRIPT_DESC,
    version: SCRIPT_VERSION,
    author: 'HYW & Koneko',
    downloadType: DOWNLOAD_TYPE,
    homepage: 'https://github.com/Miao-moe'
  },
  sources: {
    wy: {
      name: '网易云音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
      meta: { downloadType: 'test', desc: SCRIPT_DESC }
    },
    tx: {
      name: 'QQ音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
      meta: { downloadType: 'test', desc: SCRIPT_DESC }
    },
    kw: {
      name: '酷我音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
      meta: { downloadType: 'test', desc: SCRIPT_DESC, primary: 'yunmge' }
    },
    kg: {
      name: '酷狗音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
      meta: { downloadType: 'test', desc: SCRIPT_DESC }
    },
    mg: {
      name: '咪咕音乐',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
      meta: { downloadType: 'test', desc: SCRIPT_DESC }
    }
  }
})

log.t('i', '========================================')
log.t('i', `${SCRIPT_NAME} v${SCRIPT_VERSION} 初始化完成`)
log.t('i', `描述: ${SCRIPT_DESC}`)
log.t('i', `下载方式: ${DOWNLOAD_TYPE}`)
log.t('i', '支持平台: 网易云/QQ/酷我/酷狗/咪咕')
log.t('i', '支持音质: 128k/192k/320k/flac/flac24bit/hires/atmos/atmos_plus/master')
log.t('i', 'v1.7.17: 清除 ikun + 海棠')
log.t('i', '【酷狗提示】未配置 yuafeng apikey，酷狗高音质不可用。请在脚本顶部 USER_CONFIG.yuafeng_apikey 填入 apikey')
log.t('i', 'v1.7.6: yunmge酷我通道 + 日志修复 + 新加密系统(_xd) + 下载方式: 测试')
log.t('i', 'v1.7.5: 网易云MUSIC_U注入 + /song/url/v1路由修复 + 本地网易提权')
log.t('i', '咪咕支持音质: 128k(PQ)/320k(HQ)/flac(SQ)')
log.t('i', '========================================')
/* ===== END kxh ===== */
    },
  },
  {
    id: "qixian",
    name: "栖弦",
    fn: function (globalThis, document) {
/* ===== BEGIN qixian (栖弦) ===== */
/*!
 * @name 栖弦Dev1.1.2蛊
 * @description 全平台多源音源
 * @version 橘子·最后更新·2026-11-27
 * @author 
 */
const { EVENT_NAMES, request, on, send } = globalThis.lx;

// ============ 常量 ============
const CHIYAN_KEY = '';
const NKI_KEY = '';
const HYW_KEY    = '6C1F-53W0-GRKI-EVFG';
const CUNYU_TOKEN = '';
const MIGU_KEY = '';
const IKUN_KEY = '';
const IKUN_KEY2 = '';

// --- 缓存与并发控制 ---
const CACHE_TTL = 20 * 60 * 1000;      // 链接缓存有效期：20 分钟（防止短时间重复请求同一首歌）
const CACHE_MAX = 300;                 // 缓存上限，超过后淘汰最旧的
const INFLIGHT_MAX = 5;                // 最大同时处理的歌曲数（非子源并发，是客户端请求层）
const PENDING_MAX = 6;                 // 排队上限
const PENDING_MAX_AGE = 120 * 1000;    // 排队超时时间：2 分钟

// --- 智能路由打分参数 ---
const STATS_DECAY = 0.99;              // 衰减率（越久远的数据，权重越低，让系统能动态适应接口变化）
const STATS_LIMIT = 200;               // 每个源最多记录 200 次样本，防止内存泄漏
const MIN_SAMPLES = 3;                 // 至少测试 3 次，才开始用分数干预排序
const NO_SOURCE_TTL = 30 * 60 * 1000;  // 标记为“无源”后，30 分钟内不再请求它，节省时间

const PLAY_LEVEL = '128k';             // 默认播放音质
const STRICT_LEVELS = ['master', 'jymaster', 'hires', 'flac24bit', 'flac', 'atmos', 'atmos_plus', 'sky', 'jyeffect'];
const PLAY_TOTAL_TIMEOUT = 8000;         // 播放时总超时：8 秒
const DOWNLOAD_TOTAL_TIMEOUT = 10000;    // 下载时总超时：10 秒
const SIZE_PROBE_TIMEOUT = 5000;         // 体积探测超时：5 秒

// ============ 🛠️ 核心开关区 ============

// 【子源调试日志】
const LOG_SUBSOURCE = false; 

// 【跨平台串台校验】
const STRICT_HOST = false;

// 【音频格式校验】
const STRICT_SUFFIX = true; 

// 【体积校验总开关】
const ENABLE_SIZE_CHECK = true;  

// 【体积校验日志】
const LOG_SIZE_CHECK = true;     

// 【🔥 并发发车时间差（毫秒）】
const SOURCE_STEP_GAP = 0; 

// 【跨平台兜底配置】
const KW_FALLBACK = { tx: true, wy: true, kg: true, mg: true };
const KW_FALLBACK_DELAY = 500;

const WY_FALLBACK = { tx: true, kg: true, kw: true, mg: true };
const WY_FALLBACK_DELAY = 500;

const TX_FALLBACK = { wy: true, kg: true, kw: true, mg: true };
const TX_FALLBACK_DELAY = 500;

// 【咪咕路径替换】
const ENABLE_MIGU_MAGIC = true;

// 【咪咕映射字典】
const MIGU_REVERSE_RULES = {
    'hires': [
        { re: /\/歌曲下载\/flac\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },
        { re: /\/标清高清\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },
        { re: /\/歌曲下载\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },
    ],
    'flac24bit': [
        { re: /\/歌曲下载\/flac\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },
        { re: /\/标清高清\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },
        { re: /\/歌曲下载\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/flac_24bit/', ext: '.flac' },
    ],
    'flac': [
        { re: /\/歌曲下载\/flac_24bit\//i, to: '/歌曲下载/flac/', ext: '.flac' },
        { re: /\/标清高清\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/flac/', ext: '.flac' },
        { re: /\/歌曲下载\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/flac/', ext: '.flac' },
    ],
    '320k': [
        { re: /\/歌曲下载\/flac_24bit\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },
        { re: /\/歌曲下载\/flac\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },
        { re: /\/标清高清\/MP3_128_16_Stero\//i, to: '/标清高清/MP3_320_16_Stero/', ext: '.mp3' },
        { re: /\/歌曲下载\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/MP3_320_16_Stero/', ext: '.mp3' },
    ],
    '128k': [
        { re: /\/歌曲下载\/flac_24bit\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },
        { re: /\/歌曲下载\/flac\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },
        { re: /\/标清高清\/MP3_320_16_Stero\//i, to: '/标清高清/MP3_128_16_Stero/', ext: '.mp3' },
        { re: /\/歌曲下载\/MP3_(128|320)_16_Stero\//i, to: '/歌曲下载/MP3_128_16_Stero/', ext: '.mp3' },
    ],
    'master': [],
    'atmos': [],
    'atmos_plus': [],
};

// ============ 播放/下载源顺序 ============
const PLAY_ORDER = {
    tx: ['tx_cy', 'tx_ly', 'tx_ly2', 'tx_ht', 'tx_ikun1', 'tx_nki', 'tx_tang', 'tx_xhs', 'tx_hyw', 'tx_ikun2', 'tx_zddyr', 'tx_anime', 'tx_lzm', 'tx_ksdj'],
    wy: ['wy_cy', 'wy_ikun', 'wy_ikun1', 'wy_nx', 'wy_hyw', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_anime', 'wy_cy2', 'wy_lzm', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
    kg: ['kg_cy', 'kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun1', 'kg_ikun2', 'kg_anime', 'kg_ksdj'],
    kw: ['kw_mobi', 'kw_car', 'kw_zx', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2', 'kw_anime', 'kw_ksdj'],
    mg: ['mg_sy', 'mg_wen', 'mg_official', 'mg_zddyr', ],
};

const DOWNLOAD_ORDER = {
    tx: {
        master:     ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_zddyr', 'tx_ikun1', 'tx_ikun2', 'tx_anime'],
        atmos_plus: ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_ikun1', 'tx_ikun2'],
        atmos:      ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_ikun1', 'tx_ikun2', 'tx_anime', 'tx_nki','tx_tang'],
        jyeffect:   ['tx_ly', 'tx_ly2'],
        sky:        ['tx_ly', 'tx_ly2'],
        hires:      ['tx_ly', 'tx_ly2', 'tx_ikun1', 'tx_ikun2', 'tx_tang', 'tx_ksdj'],
        flac24bit:  ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_hyw', 'tx_ikun1', 'tx_ikun2', 'tx_tang', 'tx_ksdj'],
        flac:       ['tx_ly', 'tx_ly2', 'tx_ht', 'tx_hyw', 'tx_ikun1', 'tx_ikun2', 'tx_cy', 'tx_tang', 'tx_nki', 'tx_anime', 'tx_ksdj'],
    },
    wy: {
        master:     ['wy_ikun', 'wy_ikun1', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        jymaster:   ['wy_ikun', 'wy_ikun1', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        atmos:      ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_ikun', 'wy_ikun1', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        sky:        ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_cy2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        jyeffect:   ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        atmos_plus: ['wy_cy', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun', 'wy_ikun1', 'wy_ikun2', 'wy_cy2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        hires:      ['wy_cy', 'wy_ikun', 'wy_ikun1', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        flac24bit:  ['wy_cy', 'wy_ikun', 'wy_ikun1', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
        flac:       ['wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nx', 'wy_ikun', 'wy_ikun1', 'wy_cy', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_cy2', 'wy_leiz', 'wy_kangqi', 'wy_yutang'],
    },
    kg: {
        master:     ['kg_ht', 'kg_zddyr', 'kg_ikun1', 'kg_ikun2', 'kg_anime'],
        hires:      ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun1', 'kg_ikun2', 'kg_ksdj'],
        atmos:      ['kg_ht', 'kg_ikun1', 'kg_ikun2'],
        flac24bit:  ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun1', 'kg_ikun2', 'kg_ksdj'],
        flac:       ['kg_cy', 'kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun1', 'kg_ikun2', 'kg_anime', 'kg_ksdj'],
    },
    kw: {
        master:     ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],
        atmos_plus: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],
        atmos:      ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2'],
        hires:      ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2', 'kw_ksdj'],
        flac24bit:  ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2', 'kw_ksdj'],
        flac:       ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun1', 'kw_ikun2', 'kw_anime', 'kw_ksdj'],
    },
    mg: {
        hires:      [ 'mg_wen', 'mg_official', 'mg_sy','mg_zddyr', ],
        flac24bit:  [ 'mg_wen', 'mg_official', 'mg_sy','mg_zddyr', ],
        flac:       [ 'mg_wen', 'mg_official', 'mg_sy','mg_zddyr', ],
    },
};

// ============ 白名单 ============
const PLATFORM_HOSTS = {
    tx: ['stream.qqmusic.qq.com', 'qqmusic.qq.com', 'bdycdn.cn', 'bdycdn.com', 'tc.qq.com', 'isure6.ptqqmusic.gitv.tv', 'aqqmusic.tc.qq.com', 'ws.stream.qqmusic.qq.com', 'c.y.qq.com'],
    wy: ['music.126.net', '126.net', 'metingapi.nanorocky.top', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],
    kg: ['kugou.com', 'bdycdn.cn', 'bdycdn.com', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],
    kw: ['kuwo.cn', 'kuwo.com', '175.27.166.236'],
    mg: ['migu.cn', 'freetyst.nf.migu.cn', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],
};
function hostOk(url, platform) {
    if (!url || !platform) return false;
    const hosts = PLATFORM_HOSTS[platform];
    if (!hosts) return true;
    const low = String(url).toLowerCase();
    for (let i = 0; i < hosts.length; i++) if (low.indexOf(hosts[i]) >= 0) return true;
    return false;
}

// ============ 严格档格式校验 ============
function suffixOk(url, quality) {
    const lowUrl = String(url).toLowerCase();
    
    if (lowUrl.indexOf('.mflac') >= 0 || lowUrl.indexOf('mgg') >= 0) {
        return false;
    }

    const isLossless = STRICT_LEVELS.indexOf(quality) >= 0;
    if (!isLossless) return true; 
    
    if (quality === 'atmos' || quality === 'atmos_plus') {
        if (lowUrl.indexOf('.mp3') >= 0) return false;
        return true;
    }

    if (lowUrl.indexOf('.mp3') >= 0 || lowUrl.indexOf('.m4a') >= 0 || lowUrl.indexOf('m800') >= 0) {
        return false;
    }
    return true;
}

function isTrialUrl(url) {
    const low = String(url || '').toLowerCase();
    let features = [];

    if (/music\.163\.com\/song\/media\/outer\/url/i.test(low)) features.push('网易云外链');
    if (/\/outer\/url/i.test(low) || /\/song\/media\/outer/i.test(low)) features.push('外链跳转器');
    if (/fcg_pyq_play/i.test(low)) features.push('非音频网页');
    if (/\/rs02[0-9a-z]+\.mp3/i.test(low)) features.push('QQ铃声截断(RS02)');
    if (/trial|试听|audition|preview|free.?trial/i.test(low)) features.push('trial关键词');
    if (/_30\.(mp3|flac|m4a|aac)|30s\.(mp3|flac|m4a|aac)|short\.(mp3|flac|m4a)/i.test(low)) features.push('30s文件');
    if (/cdn-img\.gitcode\.com/i.test(low)) features.push('gitcode假试听');

    return features.length > 0 ? features.join(', ') : null;
}

// ============ 工具 ============
function log() {
    if (!LOG_SUBSOURCE) return;
    try {
        const a = Array.prototype.slice.call(arguments);
        console.log.apply(console, a);
    } catch (e) {}
}
function isValidUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u); }
function httpsToHttp(u) { return String(u || '').replace(/^https:\/\//i, 'http://'); }

function b64Encode(str) {
    try {
        const lxBuf = globalThis.lx && globalThis.lx.utils && globalThis.lx.utils.buffer;
        if (lxBuf && lxBuf.from) return lxBuf.bufToString(lxBuf.from(str, 'utf-8'), 'base64');
    } catch (e) {}
    try {
        if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf-8').toString('base64');
    } catch (e) {}
    try { return btoa(unescape(encodeURIComponent(str))); } catch (e) { return ''; }
}

function parseSize(s) {
    if (!s) return 0;
    if (typeof s === 'number') return s > 0 ? s : 0;
    const m = String(s).trim().match(/^([\d.]+)\s*([KMGT]?)B?$/i);
    if (!m) return 0;
    const n = parseFloat(m[1]);
    const unit = (m[2] || '').toUpperCase();
    const mul = { '': 1, K: 1024, M: 1048576, G: 1073741824, T: 1099511627776 }[unit] || 1;
    return n * mul;
}
function fmtMB(n) { return (n / 1048576).toFixed(1) + 'M'; }

function expectedSize(mi, quality) {
    if (!mi) return 0;
    
    const aliases = {
        'hires': ['hires', 'flac24bit'],
        'flac24bit': ['flac24bit', 'hires'],
        'master': ['master', 'flac24bit'],
        'atmos': ['atmos', 'flac24bit'],
        'atmos_plus': ['atmos_plus', 'flac24bit'],
        'sky': ['sky', 'flac24bit'],
        'jyeffect': ['jyeffect', 'flac24bit']
    };
    const checkKeys = aliases[quality] || [quality];

    if (mi._types) {
        for (let i = 0; i < checkKeys.length; i++) {
            const k = checkKeys[i];
            if (mi._types[k] && mi._types[k].size) {
                return parseSize(mi._types[k].size);
            }
        }
    }

    if (Array.isArray(mi.types)) {
        for (let i = 0; i < checkKeys.length; i++) {
            const k = checkKeys[i];
            for (let j = 0; j < mi.types.length; j++) {
                if (mi.types[j].type === k) return parseSize(mi.types[j].size);
            }
        }
    }
    return 0;
}

async function probeUrl(url) {
    try {
        const finalRes = await httpRequest(url, {
            method: 'GET',
            headers: { 'Range': 'bytes=0-0', 'User-Agent': 'Mozilla/5.0 (Linux; Android 13)' },
            timeout: SIZE_PROBE_TIMEOUT,
        });

        const h = (finalRes.headers || {});
        const cr = String(h['content-range'] || '');
        const m = cr.match(/\/(\d+)/);
        
        let size = 0;
        if (m) size = parseInt(m[1], 10);
        else if (h['content-length']) size = parseInt(h['content-length'], 10) || 0;
        
        return { size: size };
    } catch (e) { 
        return { size: 0 }; 
    }
}

function httpRequest(url, options) {
    options = options || { method: 'GET' };
    return new Promise(function (resolve, reject) {
        request(url, Object.assign({ timeout: 12000 }, options), function (err, res) {
            if (err) return reject(new Error('请求错误: ' + err.message));
            let body = res && res.body;
            if (typeof body === 'string') {
                const t = body.trim();
                if (t.charAt(0) === '{' || t.charAt(0) === '[') { try { body = JSON.parse(t); } catch (e) {} }
            }
            resolve({ statusCode: (res && res.statusCode) || 0, headers: (res && res.headers) || {}, body: body });
        });
    });
}
async function httpGet(url, params, headers) {
    let full = url;
    if (params) {
        const qs = Object.keys(params).filter(function (k) { return params[k] !== undefined && params[k] !== null; })
            .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
        if (qs) full += (url.indexOf('?') >= 0 ? '&' : '?') + qs;
    }
    const opts = { method: 'GET' };
    if (headers) opts.headers = headers;
    const res = await httpRequest(full, opts);
    if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);
    return res.body;
}
async function httpPost(url, body, headers) {
    const opts = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}), body: JSON.stringify(body) };
    const res = await httpRequest(url, opts);
    if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);
    return res.body;
}
async function httpPostForm(url, body, headers) {
    const qs = Object.keys(body).map(function(k) { return encodeURIComponent(k) + '=' + encodeURIComponent(body[k]); }).join('&');
    const opts = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/x-www-form-urlencoded' }, headers || {}), body: qs };
    const res = await httpRequest(url, opts);
    if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);
    return res.body;
}
function pickField(obj, paths) {
    for (let i = 0; i < paths.length; i++) {
        const ks = paths[i].split('.');
        let v = obj;
        for (let j = 0; j < ks.length; j++) {
            if (v == null) { v = undefined; break; }
            const k = ks[j];
            const m = k.match(/^([^\[]+)\[(\d+)\]$/);
            if (m) { const t = v[m[1]]; v = t == null ? undefined : t[parseInt(m[2], 10)]; }
            else v = v[k];
        }
        if (isValidUrl(v)) return httpsToHttp(v);
    }
    return null;
}
function idOf(mi, platform) {
    if (!mi) return '';
    let cand = '';
    if (platform === 'tx') cand = mi.songmid || mi.mid || mi.id || '';
    else if (platform === 'kg') cand = mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, '') || '';
    else if (platform === 'mg') cand = mi.copyrightId || mi.songmid || mi.id || '';
    else cand = mi.songmid || mi.id || '';
    return String(cand).replace(/^(kw_|qq_|wy_|kg_|mg_)/, '');
}

function miguCopyrightId(mi) {
    if (!mi) return '';
    if (mi.copyrightId) return String(mi.copyrightId);
    const raw = String(mi.id || mi.songmid || '').replace(/^mg_/, '');
    if (raw && /[A-Za-z]/.test(raw)) return raw;
    return '';
}

async function miguInternalId(mi) {
    const cid = miguCopyrightId(mi);
    if (cid) {
        try {
            const info = await httpGet('http://101.200.224.166/musicfree/index.php',
                { key: MIGU_KEY, action: 'musicInfo', copyright_id: cid });
            if (info && info.music && info.music.id) return String(info.music.id);
        } catch (e) {}
    }
    return idOf(mi, 'mg');
}

// ==================== 星海 Token（服务器签发） ====================
let xhTk = '', xhTs = 0, xhPrm = null;
async function xhGetTk() {
    if (xhTk && Date.now() - xhTs < 240000) return xhTk;
    if (xhPrm) return xhPrm;
    xhPrm = (async () => {
        const r = await httpGet('https://yy1.zddyr.top/lx/api/token.php',
            { device_id: 'lx-online-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4) },
            { 'User-Agent': 'lx-music', 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)' });
        if (!r?.data?.token) throw new Error('token.php 无 token');
        xhTk = r.data.token; xhTs = Date.now();
        return xhTk;
    })().finally(() => { xhPrm = null; });
    return xhPrm;
}

// ============ 状态 ============
const urlCache = new Map();
const sidMap = new Map();
const noSourceMap = new Map();
const inflight = {};
const pending = [];
let currentPlayingKey = null;
const stats = { play: {}, download: {} };

function markNoSource(source, mid) {
    if (!mid) return;
    noSourceMap.set(source + ':' + mid, Date.now() + NO_SOURCE_TTL);
}
function isNoSource(source, mid) {
    if (!mid) return false;
    const key = source + ':' + mid;
    const expire = noSourceMap.get(key);
    if (!expire) return false;
    if (Date.now() > expire) { noSourceMap.delete(key); return false; }
    return true;
}

function scoreKey(sid, quality) { return quality ? (sid + '@' + quality) : sid; }

function recOk(action, key, ms) {
    const s = stats[action];
    if (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };
    const e = s[key];
    if (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; } 
    e.ok = e.ok * STATS_DECAY + 1;
    e.fail *= STATS_DECAY;
    e.ms = e.ms * STATS_DECAY + (ms || 0);
    e.n = e.n * STATS_DECAY + 1;
}
function recFail(action, key) {
    const s = stats[action];
    if (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };
    const e = s[key];
    if (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; }
    e.fail = e.fail * STATS_DECAY + 1;
    e.ok *= STATS_DECAY;
    e.n = e.n * STATS_DECAY + 1;
}
function sortByScore(action, list, quality) {
    list.sort(function (a, b) {
        const sa = stats[action][scoreKey(a, quality)] || stats[action][a];
        const sb = stats[action][scoreKey(b, quality)] || stats[action][b];
        if (!sa && !sb) return 0;
        if (!sa) return -1;
        if (!sb) return 1;
        const ra = sa.ok / (sa.ok + sa.fail + 1);
        const rb = sb.ok / (sb.ok + sb.fail + 1);
        if (Math.abs(ra - rb) > 0.1) return rb - ra; 
        const msA = sa.n > 0 ? sa.ms / sa.n : Infinity;
        const msB = sb.n > 0 ? sb.ms / sb.n : Infinity;
        return msA - msB; 
    });
    return list;
}

// ============ 缓存 ============
function buildCacheKey(source, mi, quality) {
    let id = '';
    if (source === 'kg') id = (mi && (mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, ''))) || '';
    else if (source === 'mg') id = (mi && (mi.copyrightId || mi.songmid || mi.id)) || '';
    else id = (mi && (mi.songmid || mi.id || mi.mid)) || '';
    const title = (mi && (mi.title || mi.name)) || '';
    const artist = (mi && (mi.artist || mi.singer)) || '';
    const fb = title + '|' + artist;
    return source + ':' + (id || fb) + ':' + quality;
}
function getCachedUrl(key) {
    const item = urlCache.get(key);
    if (!item) return null;
    if (Date.now() > item.expireAt) {
        urlCache.delete(key);
        sidMap.delete(String(item.url));
        return null;
    }
    return item.url;
}
function setCachedUrl(key, url) {
    if (!isValidUrl(url)) return false;
    const isPhp = url.toLowerCase().indexOf('.php') >= 0;
urlCache.set(key, { url: url, expireAt: Date.now() + Math.max(60 * 1000, isPhp ? CACHE_TTL - 15 * 60 * 1000 : CACHE_TTL), ts: Date.now() });
    if (urlCache.size > CACHE_MAX) {
        const arr = [];
        urlCache.forEach(function (v, k) { arr.push([k, v]); });
        arr.sort(function (a, b) { return a[1].ts - b[1].ts; });
        for (let i = 0; i < arr.length - CACHE_MAX; i++) {
            const evicted = urlCache.get(arr[i][0]);
            if (evicted) sidMap.delete(String(evicted.url));
            urlCache.delete(arr[i][0]);
        }
    }
    return true;
}
function cleanupCache() {
    const now = Date.now();
    const toDel = [];
    urlCache.forEach(function (v, k) { if (now > v.expireAt) toDel.push(k); });
    for (let i = 0; i < toDel.length; i++) {
        const v = urlCache.get(toDel[i]);
        if (v) sidMap.delete(String(v.url));
        urlCache.delete(toDel[i]);
    }
    noSourceMap.forEach(function (expire, key) {
        if (now > expire) noSourceMap.delete(key);
    });
}

// ============ inflight / pending ============
function isPendingExpired(e) { return Date.now() - e.pendingTs >= PENDING_MAX_AGE; }
function cleanupExpiredPending() {
    for (let i = pending.length - 1; i >= 0; i--) {
        if (isPendingExpired(pending[i])) {
            const e = pending.splice(i, 1)[0];
            if (e.reject) e.reject(new Error('pending timeout'));
        }
    }
}
function pumpPendingToInflight() {
    cleanupExpiredPending();
    while (Object.keys(inflight).length < INFLIGHT_MAX && pending.length > 0) {
        const e = pending.shift();
        if (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); continue; }
        startInflight(e);
    }
}
function startInflight(entry) {
    entry.ts = Date.now();
    inflight[entry.id] = entry;
    (async function () {
        let url = null;
        try { url = await fetchUrlBySource(entry.source, entry.musicInfo, entry.quality); }
        catch (e) { log('  ⛔ 获取失败 | ' + entry.id + ' | ' + e.message); }
        if (isValidUrl(url)) {
            setCachedUrl(entry.key, url);
            log('  ✅ 获取成功 | ' + entry.id);
            if (entry.resolve) entry.resolve(url);
        } else {
            if (entry.reject) entry.reject(new Error('音源返回了无效的播放地址'));
        }
        if (inflight[entry.id] === entry) delete inflight[entry.id];
        pumpPendingToInflight();
    })();
}
function evictOldestInflight(protectId) {
    while (Object.keys(inflight).length >= INFLIGHT_MAX) {
        let oid = null, ots = Infinity;
        for (const id in inflight) {
            if (id === protectId || id === currentPlayingKey) continue;
            if (inflight[id].ts < ots) { ots = inflight[id].ts; oid = id; }
        }
        if (!oid) break;
        const e = inflight[oid]; e.pendingTs = Date.now(); delete inflight[oid];
        if (pending.length >= PENDING_MAX) { const d = pending.shift(); if (d.reject) d.reject(new Error('pending overflow')); }
        pending.push(e);
    }
}
async function getOrFetchUrl(source, mi, quality) {
    const key = buildCacheKey(source, mi, quality);
    currentPlayingKey = key;

    const c = getCachedUrl(key);
    if (c) {
        log('  💾 命中缓存 | ' + key);
        return Promise.resolve({ _url: c, _fromCache: true });
    }

    for (const id in inflight) {
        if (inflight[id].key === key) {
            return inflight[id].promise.then(function (u) { return { _url: u, _fromCache: false }; });
        }
    }
    for (let i = 0; i < pending.length; i++) {
        if (pending[i].key === key) {
            const e = pending.splice(i, 1)[0];
            if (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); break; }
            if (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);
            startInflight(e);
            return e.promise.then(function (u) { return { _url: u, _fromCache: false }; });
        }
    }
    cleanupExpiredPending();
    let rp, rf;
    const promise = new Promise(function (res, rej) { rp = res; rf = rej; });
    const entry = { id: key, key: key, source: source, musicInfo: mi, quality: quality, promise: promise, resolve: rp, reject: rf, ts: 0, pendingTs: 0 };
    if (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);
    startInflight(entry);
    return promise.then(function (u) { return { _url: u, _fromCache: false }; });
}

// ============ ikun 子源 ============
async function ikun_common(mi, source, q, useKey) {
    const id = idOf(mi, source);
    const headers = { 'User-Agent': 'lx-music-desktop/2.10.1' };
    if (useKey) headers['X-Api-Key'] = IKUN_KEY;
    const r = await httpPost('https://c.wwwweb.top/music/url', { source: source, musicId: id, quality: q }, headers);
    if (!r || r.code !== 200) throw new Error('ikun获取URL失败');
    if (!isValidUrl(r.url)) throw new Error('ikun无URL');
    return httpsToHttp(r.url);
}
async function tx_ikun1(mi, q) { return ikun_common(mi, 'tx', q, true); }
async function wy_ikun(mi, q) { return ikun_common(mi, 'wy', q, false); }
async function wy_ikun1(mi, q) { return ikun_common(mi, 'wy', q, true); }
async function kg_ikun1(mi, q) { return ikun_common(mi, 'kg', q, true); }
async function kw_ikun(mi, q) { return ikun_common(mi, 'kw', q, false); }
async function kw_ikun1(mi, q) { return ikun_common(mi, 'kw', q, true); }

const IKUN2_QUALITY = {
    tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
    wy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster'], 
    kg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
    kw: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
};
async function ikun2_common(mi, source, q) {
    const supported = IKUN2_QUALITY[source];
    if (!supported || supported.indexOf(q) < 0) throw new Error('ikun2不支持 ' + q);
    const id = idOf(mi, source);
    if (!id) throw new Error('ikun2缺ID');
    const r = await httpPost('https://c.wwwweb.top/music/url',
        { source: source, musicId: id, quality: q },
        { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': IKUN_KEY2 });
    if (!r || r.code !== 200) throw new Error('ikun2获取URL失败');
    if (!isValidUrl(r.url)) throw new Error('ikun2无URL');
    return httpsToHttp(r.url);
}
async function tx_ikun2(mi, q) { return ikun2_common(mi, 'tx', q); }
async function wy_ikun2(mi, q) { return ikun2_common(mi, 'wy', q); }
async function kg_ikun2(mi, q) { return ikun2_common(mi, 'kg', q); }
async function kw_ikun2(mi, q) { return ikun2_common(mi, 'kw', q); }

// ============ anime 子源 ============
async function tx_anime(mi, q) {
    const mid = idOf(mi, 'tx');
    if (!mid) throw new Error('anime缺mid');
    const map = { '128k': '128k', '320k': '192k', 'flac': 'flac', 'master': 'master', 'atmos': '320k' };
    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'tx', musicId: mid, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });
    if (!r || r.code !== 200) throw new Error('anime获取URL失败');
    if (!isValidUrl(r.url)) throw new Error('anime无URL');
    return httpsToHttp(r.url);
}
async function wy_anime(mi, q) {
    const id = idOf(mi, 'wy');
    if (!id) throw new Error('anime缺id');
    const map = { '128k': '128k' };
    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'wy', musicId: id, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });
    if (!r || r.code !== 200) throw new Error('anime获取URL失败');
    if (!isValidUrl(r.url)) throw new Error('anime无URL');
    return httpsToHttp(r.url);
}
async function kg_anime(mi, q) {
    const hash = idOf(mi, 'kg');
    if (!hash) throw new Error('anime缺hash');
    const map = { '128k': '128k', '320k': '320k', 'flac': 'flac', 'master': 'master' };
    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kg', musicId: hash, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });
    if (!r || r.code !== 200) throw new Error('anime获取URL失败');
    if (!isValidUrl(r.url)) throw new Error('anime无URL');
    return httpsToHttp(r.url);
}
async function kw_anime(mi, q) {
    const rid = idOf(mi, 'kw');
    if (!rid) throw new Error('anime缺rid');
    const map = { '128k': '128k', '320k': '192k', 'flac': 'flac' };
    const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kw', musicId: rid, quality: map[q] || q }, { 'User-Agent': 'lx-music-desktop/2.10.1', 'X-Api-Key': '' });
    if (!r || r.code !== 200) throw new Error('anime获取URL失败');
    if (!isValidUrl(r.url)) throw new Error('anime无URL');
    return httpsToHttp(r.url);
}

// ============ QQ 子源 ============
async function qq_cy(mi, q) {
    const mid = idOf(mi, 'tx');
    if (isNoSource('tx_cy', mid)) throw new Error('迟言已标记无源');
    const map = { '128k': 'm4a', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac' };
    const r = await httpGet('https://cyapi.top/API/qq_music.php', { apikey: CHIYAN_KEY, type: 'json', mid: mid, quality: map[q] || '320k' });
    if (!r || !isValidUrl(r.url)) {
        markNoSource('tx_cy', mid);
        throw new Error('迟言无URL');
    }
    if (!/stream\.qqmusic\.qq\.com/i.test(r.url)) {
        markNoSource('tx_cy', mid);
        throw new Error('迟言假链接');
    }
    return httpsToHttp(r.url);
}
async function qq_xhs(mi) {
    const mid = idOf(mi, 'tx');
    const r = await httpGet('https://api.xunhuisi.store/API/QQMusic/Song.php', { id: mid, quality: 'high', type: 'json' });
    if (!r || !isValidUrl(r.music_url)) throw new Error('巡回寺无URL');
    return httpsToHttp(r.music_url);
}
async function qq_hyw(mi, q) {
    const mid = idOf(mi, 'tx');
    const r = await httpGet('http://103.79.184.97/api/music/url', { source: 'tx', songId: mid, quality: q, key: HYW_KEY }, { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY });
    const u = pickField(r, ['url', 'data.url']);
    if (!u) throw new Error('HYW无URL');
    return u;
}
async function qq_tang(mi, q) {
    const mid = idOf(mi, 'tx');
    const r = await httpGet('https://tang.api.s01s.cn/music_open_api.php', { mid: mid });
    if (!r || typeof r !== 'object') throw new Error('tang无响应');

    const map = {
        'master':     'song_play_url_sq',      
        'jymaster':   'song_play_url_sq',     
        'atmos_plus': 'song_play_url_pq',      
        'atmos':      'song_play_url_pq',      
        'jyeffect':   'song_play_url_pq',      
        'sky':        'song_play_url_pq',      
        'flac24bit':  'song_play_url_sq',      
        'hires':      'song_play_url_sq',     
        'flac':       'song_play_url_sq',     
        '320k':       'song_play_url_hq',     
        '128k':       'song_play_url_standard' 
    };

    const field = map.hasOwnProperty(q) ? map[q] : 'song_play_url_sq';

    if (r[field] && typeof r[field] === 'string' && r[field].trim()) {
        return httpsToHttp(r[field].trim());
    }
    
    throw new Error('tang无 ' + q + ' 链接');
}
async function qq_ht(mi, q) {
    const mid = idOf(mi, 'tx');
    const map = { master: 'jymaster', atmos_plus: '2999', atmos: 'jyeffect', flac: 'lossless', flac24bit: 'lossless', '320k': 'exhigh', '128k': 'standard' };
    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'tx', rid: mid, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('长青海棠无URL');
    return u;
}
async function qq_nki(mi, q) {
    const mid = idOf(mi, 'tx');
    if (!mid) throw new Error('西瓜糖缺mid');
    
    const r = await httpGet('https://api.nki.pw/API/music_open_api.php', { apikey: NKI_KEY, mid: mid, json: 1 });
    if (!r) throw new Error('西瓜糖无响应');

    const map = {
    'hires': 'song_play_url_accom',
    'flac24bit': 'song_play_url_accom',
    'atmos': 'song_play_url_pq',
    'flac': 'song_play_url_sq',
    '320k': 'song_play_url_hq',
    '128k': 'song_play_url_standard'
};
    const field = map[q];
    if (!field) throw new Error('西瓜糖不支持 ' + q);

    const u = r[field];
    if (!isValidUrl(u)) throw new Error('西瓜糖无 ' + q + ' 链接');
    
    return httpsToHttp(u);
}
async function qq_zddyr(mi, q) {
    const mid = idOf(mi, 'tx');
    const map = { master: 'master', hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
    const quality = map[q] || '320k';

    const token = await xhGetTk();

    const r = await httpGet('https://yy1.zddyr.top/lx/api/',
        { source: 'tx', songmid: mid, quality: quality },
        { 'X-Token': token, 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });
    const u = pickField(r, ['url', 'data.url']);
    if (!u) throw new Error('星海(tx)无URL: ' + ((r && r.msg) || ''));
    return u;
}

async function tx_ly(mi, q) {
    const mid = idOf(mi, 'tx');
    const map = { '128k': '4', '320k': '8', flac: '10', flac24bit: '10', hires: '10', atmos: '12', master: '16' };
    const quality = map[q] || '8';

    const url = `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${mid}&quality=${quality}`;
    const r = await httpGet(url);
    
    if (!r || r.code !== 200 || !r.data || !r.data.url) {
        throw new Error('落月无URL');
    }

    const qualityStr = r.data.quality || '';
    if (qualityStr.indexOf('试听') >= 0) {
        throw new Error('落月返回了试听片段');
    }

    return httpsToHttp(r.data.url);
}

async function tx_ly2(mi, q) {
    const mid = idOf(mi, 'tx');
    if (!mid) throw new Error('落月缺 mid');

    const map = { 
        'master': '14',
        'jymaster': '14',
        'atmos_plus': '16',
        'atmos': '13',
        'hires': '10',
        'flac24bit': '10',
        'flac': '10',
        '320k': '8',
        '128k': '4'
    };
    
    const quality = map[q];
    if (!quality) throw new Error('落月不支持该档位');

    const url = `https://api.vkeys.cn/music/tencent/song/link?mid=${mid}&quality=${quality}`;
    const r = await httpGet(url);
    
    if (!r || r.code !== 0 || !r.data || !r.data.url) {
        throw new Error('落月无源');
    }

    return httpsToHttp(r.data.url);
}

async function tx_lzm(mi, q) {
    const id = idOf(mi, 'tx');
    if (!id) throw new Error('明明缺ID');
    const r = await httpPostForm('https://music.lzmhhh.com/api/music/url', { id: id, type: 'qq' }, { 'Referer': 'https://music.lzmhhh.com/' });
    const u = pickField(r, ['url', 'data.url', 'data']);
    if (!u) throw new Error('明明无URL');
    return u;
}

// ============ 网易云 子源 ============
async function wy_cy(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        master: 'jymaster', 
        jymaster: 'jymaster',
        atmos: 'hires', 
        atmos_plus: 'lossless', 
        sky: 'lossless',
        jyeffect: 'lossless',
        hires: 'hires', 
        flac24bit: 'hires', 
        flac: 'lossless', 
        '320k': 'exhigh', 
        '128k': 'standard' 
    };
    const r = await httpGet('https://www.cunyuapi.top/163music_play', { id: id, quality: map[q] || 'exhigh', api_token: CUNYU_TOKEN });
    const u = r && r.song_file_url;
    if (!isValidUrl(u)) throw new Error('存雨无URL');
    return httpsToHttp(u);
}

async function wy_xt(mi, q) {
    const id = idOf(mi, 'wy');
    if (!id || !/^\d+$/.test(id)) throw new Error('xt: 缺少有效数字 ID');

    const map = {
        '128k': 1,
        '320k': 2,
        'flac': 3,
        'flac24bit': 4,
        'hires': 4,
        'atmos': 5,
        'atmos_plus': 5,
        'master': 7,
        'jymaster': 7
    };
    const yz = map[q] || 7;

    const url = `https://api.s0o1.com/API/wyy_music/?id=${id}&yz=${yz}`;
    const res = await httpGet(url); 
    
    if (!res || !res.data || !res.data.url) {
        throw new Error('xt 接口未返回 URL');
    }
    return res.data.url.replace(/^https:\/\//i, 'http://');
}

async function wy_xtv2(mi, q) {
    const id = idOf(mi, 'wy');
    if (!id || !/^\d+$/.test(id)) throw new Error('xtv2: 缺少有效数字 ID');

    const map = {
        '128k': 'standard',
        '320k': 'exhigh',
        'flac': 'lossless',
        'flac24bit': 'hires',
        'hires': 'hires',
        'atmos': 'jyeffect',
        'atmos_plus': 'jyeffect',
        'master': 'jymaster',
        'jymaster': 'jymaster'
    };
    const level = map[q] || 'lossless';

    const url = `https://api.s0o1.com/API/wyy_v2/?action=song&url=${id}&level=${level}&type=json`;
    const res = await httpGet(url); 
    
    if (!res || res.status !== 200 || !res.data || !res.data.url) {
        throw new Error('xtv2 接口未返回 URL');
    }
    return res.data.url.replace(/^https:\/\//i, 'http://');
}

async function wy_nx(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        master: 'jymaster', 
        jymaster: 'jymaster', 
        atmos: 'jyeffect', 
        atmos_plus: 'lossless', 
        sky: 'lossless',
        jyeffect: 'lossless',
        hires: 'hires', 
        flac24bit: 'hires', 
        flac: 'lossless', 
        '320k': 'exhigh', 
        '128k': 'standard' 
    };
    const r = await httpGet('https://mcp.nianxinxz.com/share/ceshi/wy.php', { id: id, level: map[q] || 'exhigh' });
    if (!r || r.code !== 200) throw new Error('念心无数据');
    if (!isValidUrl(r.url)) throw new Error('念心无URL');
    return httpsToHttp(r.url);
}

async function wy_cy2(mi, q) {
    const id = idOf(mi, 'wy');
    if (!id) throw new Error('迟言缺ID');
    
    const songName = (mi && (mi.title || mi.name)) || '';
    const singerName = (mi && (mi.artist || mi.singer)) || '';
    const msg = `${songName} ${singerName}`.trim();
    if (!msg) throw new Error('迟言缺搜索词');

    const searchData = await httpGet('https://cyapi.top/API/netease.php', {
        apikey: CHIYAN_KEY, msg: msg, type: 'json'
    });
    const list = searchData && searchData.list ? searchData.list : [];
    if (!list.length) throw new Error('迟言搜索无结果');

    let targetN = 1;
    let idIndex = list.findIndex(item => String(item.id) === String(id));
    if (idIndex !== -1) {
        targetN = idIndex + 1;
    } else {
        for (let i = 0; i < list.length; i++) {
            if ((list[i].name || '').includes(songName) && (list[i].artists || '').includes(singerName)) {
                targetN = i + 1; break;
            }
        }
    }

    const data = await httpGet('https://cyapi.top/API/netease.php', {
        apikey: CHIYAN_KEY, msg: msg, n: String(targetN), type: 'json'
    });
    if (!data || !isValidUrl(data.url)) {
        throw new Error('迟言无URL');
    }
    return httpsToHttp(data.url);
}

async function wy_ht(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        master: 'jymaster', 
        jymaster: 'jymaster', 
        atmos: 'jyeffect', 
        atmos_plus: 'lossless', 
        sky: 'lossless',
        jyeffect: 'lossless',
        hires: 'hires', 
        flac24bit: 'hires', 
        flac: 'lossless', 
        '320k': 'exhigh', 
        '128k': 'standard' 
    };
    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'wy', rid: id, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('长青海棠无URL');
    return u;
}
async function wy_ht2(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        'master':     'jymaster', 
        'jymaster':   'jymaster',
        'atmos':      'sky', 
        'atmos_plus': 'lossless', 
        'sky':        'sky',
        'jyeffect':   'jyeffect',
        'hires':      'hires', 
        'flac24bit':  'hires',
        'flac':       'lossless', 
        '320k':       'exhigh', 
        '128k':       'standard' 
    };
    const level = map[q];
    if (!level) throw new Error('海棠(net)不支持 ' + q);

    const r = await httpGet('https://musicapi.haitangw.net/music/wy_song_kw.php', 
        { type: 'json', id: id, level: level });
    
    const u = r?.data?.url;
    if (!isValidUrl(u)) throw new Error('海棠(net)无URL');
    return httpsToHttp(u);
}
async function wy_ht3(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        'master':     'jymaster', 
        'jymaster':   'jymaster',
        'atmos':      'sky', 
        'atmos_plus': 'lossless', 
        'sky':        'sky',
        'jyeffect':   'jyeffect',
        'hires':      'hires', 
        'flac24bit':  'hires',
        'flac':       'lossless', 
        '320k':       'exhigh', 
        '128k':       'standard' 
    };
    const level = map[q];
    if (!level) throw new Error('海棠(cc)不支持 ' + q);

    const r = await httpGet('https://music.haitangw.cc/music/wy_song_kw.php', 
        { type: 'json', id: id, level: level });
    
    const u = r?.data?.url;
    if (!isValidUrl(u)) throw new Error('海棠(cc)无URL');
    return httpsToHttp(u);
}
async function wy_hyw(mi, q) {
    const id = idOf(mi, 'wy');
    const r = await httpGet('http://103.79.184.97/api/music/url', { platform: 'wy', songId: id, quality: q, key: HYW_KEY }, { 'User-Agent': 'lx-music-mobile/2.0.0', 'X-Card-Key': HYW_KEY });
    const u = pickField(r, ['url', 'data.url', 'data']);
    if (!u) throw new Error('HYW无URL');
    return u;
}
async function wy_zddyr(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
    const quality = map[q];
    if (!quality) throw new Error('星海(wy)不支持 ' + q);

    const token = await xhGetTk();

    const r = await httpGet('https://yy1.zddyr.top/lx/api/',
        { source: 'wy', songmid: id, quality: quality },
        { 'X-Token': token, 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });
    const u = pickField(r, ['url', 'data.url']);
    if (!u) throw new Error('星海(wy)无URL');
    return u;
}
async function wy_qgg(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' };
    const level = map[q];
    if (!level) throw new Error('芩鬼鬼不支持 ' + q);
    const r = await httpGet('https://api.cenguigui.cn/api/netease/music_v1.php',
        { id: id, type: 'json', level: level });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('芩鬼鬼无URL');
    return u;
}
async function wy_nanorocky(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        '128k': '128', '320k': '320', flac: '999', flac24bit: '999',
        hires: '1999', atmos: '2999', master: '9999' 
    };
    const br = map[q] || '320';
    const url = `https://metingapi.nanorocky.top/?server=netease&type=url&br=${br}&id=${id}`;

    return new Promise((resolve, reject) => {
        httpRequest(url, { 
            method: 'GET', timeout: 8000, 
            headers: { 'Range': 'bytes=0-10', 'User-Agent': 'Mozilla/5.0' } 
        }, (err, res) => {
            if (err) return resolve(url);
            if (res.statusCode === 200 || res.statusCode === 206) return resolve(url);
            reject(new Error('nanorocky状态码异常: ' + res.statusCode));
        });
    });
}

async function wy_bugpk(mi, q) {
    const id = idOf(mi, 'wy');
    const map = { 
        master: 'jymaster', 
        atmos: 'sky', 
        hires: 'hires', 
        flac24bit: 'lossless', 
        flac: 'lossless', 
        '320k': 'exhigh', 
        '128k': 'standard' 
    };
    const level = map[q] || 'standard';
    
    const res = await httpRequest(`https://api.bugpk.com/api/163_music?type=json&ids=${id}&level=${level}`, { 
        method: 'GET', 
        timeout: 15000 
    });
    
    if (res.body && res.body.status === 200 && res.body.url) {
        return httpsToHttp(res.body.url);
    }
    throw new Error('BugPk无有效URL');
}

async function wy_gdstudio(mi, q) {
    const id = idOf(mi, 'wy');
    if (!id) throw new Error('gdstudio缺ID');

    const map = {
        '128k': 128,
        '320k': 320,
        flac: 1411,
    };
    const br = map[q] || 1411;

    const base = {
        use_xbridge3: 'true', loader_name: 'forest', need_sec_link: '1',
        sec_link_scene: 'im', theme: 'light',
        types: 'url', source: 'netease', id: id
    };
    const API = 'https://music-api.gdstudio.xyz/api.php';

    async function call(b) {
        const r = await httpGet(API, Object.assign({ br: b }, base));
        if (!r || !isValidUrl(r.url)) throw new Error('gdstudio无URL');
        return r.url;
    }

    try { return await call(br); } catch (e) {
        await new Promise(function (res) { setTimeout(res, 1200); });
        try { return await call(br); } catch (e2) {
            if (br !== 320) { try { return await call(320); } catch (e3) {} }
            if (br !== 128) { try { return await call(128); } catch (e4) {} }
            throw new Error('gdstudio失败');
        }
    }
}

async function wy_leiz(mi, q) {
    const id = idOf(mi, 'wy');
    const map = {
        'master': 'jymaster', 'jymaster': 'jymaster',
        'atmos_plus': 'jyeffect', 'atmos': 'jyeffect', 
        'sky': 'sky', 'jyeffect': 'jyeffect',
        'flac24bit': 'hires', 'hires': 'hires',
        'flac': 'lossless', '320k': 'exhigh', '128k': 'standard'
    };
    const level = map[q];
    if (!level) throw new Error('LeiZ不支持');
    
    const jumpUrl = `https://api.bileizhen.top/api/netease?id=${id}&level=${level}`;
    
    return new Promise((resolve, reject) => {
        request(jumpUrl, {
            method: 'GET',
            headers: { 'Range': 'bytes=0-0', 'User-Agent': 'Mozilla/5.0' },
            timeout: 4000
        }, function(err, res) {
            if (err || !res || !res.url || res.url === jumpUrl) {
                return reject(new Error('LeiZ无URL'));
            }
            resolve(res.url);
        });
    });
}

async function wy_kangqi(mi, q) {
    const id = idOf(mi, 'wy');
    const map = {
        'master': 'jymaster', 'jymaster': 'jymaster',
        'atmos_plus': 'lossless', 'atmos': 'jyeffect', 
        'sky': 'sky', 'jyeffect': 'jyeffect',
        'flac24bit': 'hires', 'hires': 'hires',
        'flac': 'lossless', '320k': 'exhigh', '128k': 'standard'
    };
    const level = map[q];
    if (!level) throw new Error('KangQi不支持');
    const r = await httpGet('https://ncm.kangqiovo.com/Song_V1', { id, level, type: 'json' });
    const u = pickField(r, ['url', 'data.url']);
    if (!u) throw new Error('KangQi无URL');
    return u;
}

async function wy_yutang(mi, q) {
    const id = idOf(mi, 'wy');
    const map = {
        'flac24bit': 'hires', 'hires': 'hires',
        'flac': 'lossless', '320k': 'exhigh', '128k': 'standard'
    };
    const level = map[q];
    if (!level) throw new Error('雨棠小屋不支持');
    const r = await httpGet('https://api.yutangxiaowu.cn/api/music/Song_V1', { url: id, level, type: 'json' });
    const u = pickField(r, ['url', 'data.url']);
    if (!u) throw new Error('雨棠小屋无URL');
    return u;
}

async function wy_lzm(mi, q) {
    const id = idOf(mi, 'wy');
    if (!id) throw new Error('明明音乐缺ID');
    const r = await httpPostForm('https://music.lzmhhh.com/api/music/url', { id: id, type: 'wy' }, { 'Referer': 'https://music.lzmhhh.com/' });
    const u = pickField(r, ['url', 'data.url', 'data']);
    if (!u) throw new Error('明明音乐无URL');
    return u;
}

// ============ 酷狗 子源 ============
async function kg_cy(mi, q) {
    const hash = idOf(mi, 'kg');
    if (!hash) throw new Error('迟言缺 hash');
    const map = { '128k': '128', '320k': '320', flac: 'flac' };
    const quality = map[q] || '320';
    const r = await httpGet('https://cyapi.top/API/kugou_music.php', { apikey: CHIYAN_KEY, id: hash, quality: quality });
    const url = r && r.data && r.data.url;
    if (!isValidUrl(url)) throw new Error('迟言无URL');
    return httpsToHttp(url);
}
async function kg_ht(mi, q) {
    const hash = idOf(mi, 'kg');
    const map = { master: 'master', jymaster: 'jymaster', hires: 'hires', atmos: 'atmos', flac24bit: 'flac24bit', flac: 'lossless', '320k': '320k', '128k': '128k' };
    const level = map[q] || '320k';
    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url',
        { source: 'kg', rid: hash, level: level },
        { 'User-Agent': 'Mozilla/5.0' });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('长青海棠无URL');
    return u;
}
async function kg_zddyr(mi, q) {
    const hash = idOf(mi, 'kg');
    const map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
    const quality = map[q] || '320k';

    const token = await xhGetTk();

    const r = await httpGet('https://yy1.zddyr.top/lx/api/',
        { source: 'kg', mainHash: hash, quality: quality },
        { 'X-Token': token, 'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-music' });
    if (!r || !isValidUrl(r.url)) throw new Error('星海无URL');
    return httpsToHttp(r.url);
}
async function kg_hyw(mi, q) {
    const hash = idOf(mi, 'kg');
    const map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
    const quality = map[q] || '320k';
    
    const url = 'http://103.79.184.97/api/music/url?source=kg&songId=' + encodeURIComponent(hash) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_KEY);
    const res = await httpRequest(url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY }, timeout: 3000 });
    const u = pickField(res.body, ['url', 'data.url']);
    if (!u) throw new Error('HYW无URL');
    return u;
}

// ============ ksdj ============
const KSDJ_QUALITY_MAP = {
    '128k':      '128k',
    '320k':      '320k',
    'flac':      'flac',
    'flac24bit': 'flac24bit',
    'hires':     'flac24bit',
};

async function ksdjFetch(source, id, quality) {
    const api = 'https://ksdjskdsd1123.nnice.cn/api/music-url';
    const r1 = await httpGet(api, { source: source, songId: id, quality: quality });
    const jumpUrl = r1 && r1.url;
    if (!isValidUrl(jumpUrl)) throw new Error('ksdj无跳转URL');

    const r2 = await httpGet(jumpUrl);
    const body = (r2 && typeof r2 === 'object') ? r2 : {};
    const finalUrl = body.data || body.url || extractAnyUrl(body);
    if (!isValidUrl(finalUrl)) throw new Error('ksdj无最终URL');

    return httpsToHttp(finalUrl);
}

async function tx_ksdj(mi, q) {
    const quality = KSDJ_QUALITY_MAP[q];
    if (!quality) throw new Error('ksdj不支持 ' + q);
    const id = idOf(mi, 'tx');
    if (!id) throw new Error('ksdj缺tx id');
    return await ksdjFetch('tx', id, quality);
}

async function kw_ksdj(mi, q) {
    const quality = KSDJ_QUALITY_MAP[q];
    if (!quality) throw new Error('ksdj不支持 ' + q);
    const id = idOf(mi, 'kw');
    if (!id) throw new Error('ksdj缺kw id');
    return await ksdjFetch('kw', id, quality);
}

async function kg_ksdj(mi, q) {
    const quality = KSDJ_QUALITY_MAP[q];
    if (!quality) throw new Error('ksdj不支持 ' + q);
    const id = idOf(mi, 'kg');
    if (!id) throw new Error('ksdj缺kg id');
    return await ksdjFetch('kg', id, quality);
}

// ============ 通用兜底 ============
async function searchKwFallback(kw) {
    const url = 'http://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(kw) +
        '&pn=0&rn=30&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1' +
        '&show_copyright_off=1&newver=1&ft=music&cluster=0&strategy=2012' +
        '&encoding=utf8&rformat=json&vermerge=1&mobi=1&issubtitle=1&_=' + Date.now();
    try {
        let res = await httpGet(url, null, { 'User-Agent': 'Mozilla/5.0' });
        if (typeof res === 'string') {
            let s = res.trim();
            if (s.charAt(0) === '(') s = s.slice(1);
            if (s.charAt(s.length - 1) === ')') s = s.slice(0, -1);
            try { res = JSON.parse(s); } catch (e) { return []; }
        }
        const list = (res && res.abslist) ? res.abslist : [];
        return list.map(o => ({
            id: o.MUSICRID ? String(o.MUSICRID).replace(/^MUSIC_/, '') : (o.DC_TARGETID || o.rid || ''),
            title: o.SONGNAME || o.NAME || '',
            artist: o.ARTIST || o.FARTIST || '',
            duration: Number(o.DURATION || 0) * 1000,
        }));
    } catch (e) {
        return [];
    }
}

async function searchWyFallback(kw) {
    const url = 'https://music.163.com/api/cloudsearch/pc?s=' + encodeURIComponent(kw) + '&type=1&limit=30&offset=0';
    try {
        let res = await httpGet(url, null, {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://music.163.com/',
        });
        if (typeof res === 'string') { try { res = JSON.parse(res); } catch (e) { return []; } }
        const songs = (res && res.result && res.result.songs) || [];
        if (!Array.isArray(songs)) return [];
        return songs.map(s => ({
            id: String(s.id),
            title: s.name || '',
            artist: (s.ar || s.artists || []).map(a => a.name).filter(Boolean).join('&'),
            duration: Number(s.dt || 0),
        }));
    } catch (e) {
        return [];
    }
}

async function searchQQ(kw) {
    const url = 'https://c.y.qq.com/soso/fcgi-bin/client_search_cp?n=30&w=' + encodeURIComponent(kw);
    try {
        const res = await httpRequest(url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0' } });
        let body = res.body;
        if (typeof body === 'string') {
            const t = body.trim();
            if (t.indexOf('callback(') === 0) {
                const inner = t.replace(/^callback\(/, '').replace(/\);?$/, '');
                try { body = JSON.parse(inner); } catch (e) { return []; }
            } else {
                try { body = JSON.parse(t); } catch (e) { return []; }
            }
        }
        if (!body || typeof body !== 'object') return [];
        const songs = body.data && body.data.song && body.data.song.list;
        if (!Array.isArray(songs)) return [];
        return songs.map(s => ({
            songmid: String(s.mid || s.songmid || ''),
            title: s.songname || '',
            artist: Array.isArray(s.singer) ? s.singer.map(x => x.name).filter(Boolean).join('&') : '',
            duration: Number(s.interval || 0) * 1000,
        }));
    } catch (e) {
        log('[搜索QQ] 异常: ' + e.message);
        return [];
    }
}

async function syncFallback(mi, q, cfg) {
    if (mi.__in_fallback) throw new Error('已在兜底中，禁止递归');

    const localMi = Object.assign({}, mi, { __in_fallback: true });

    await new Promise(resolve => setTimeout(resolve, cfg.delay));
    if (localMi.__is_resolved) throw new Error('静默退出');

    const songName = localMi.title || localMi.name || '';
    const singerName = localMi.artist || localMi.singer || '';
    if (!songName || !singerName) throw new Error('缺少歌名或歌手');

    let expectedDuration = 0;
    if (localMi.interval) {
        if (typeof localMi.interval === 'string' && localMi.interval.indexOf(':') > -1) {
            const parts = localMi.interval.split(':');
            if (parts.length === 2) expectedDuration = (parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10)) * 1000;
        } else {
            expectedDuration = Number(localMi.interval || 0);
            if (expectedDuration > 0 && expectedDuration < 10000) expectedDuration *= 1000;
        }
    }

    const mainArtist = String(singerName).split(/[\/&、,，]/)[0].trim();
    const stripHtml = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').trim();
    const norm = (s) => stripHtml(s).toLowerCase().replace(/[\s\u3000]+/g, '');
    const wT = norm(songName);
    const wA = norm(mainArtist);
    if (!wT || !wA) throw new Error('歌名或歌手为空');

    function getInterLen(s1, s2) {
        let a = s1.split(''), b = s2.split(''), count = 0;
        for (let i = 0; i < a.length; i++) {
            const idx = b.indexOf(a[i]);
            if (idx !== -1) { count++; b.splice(idx, 1); }
        }
        return count;
    }

    function calcSim(a, b) {
        if (!a || !b) return 0;
        if (a === b) return 1.0;
        const inter = getInterLen(a, b);
        if (inter === 0) return 0;
        const union = a.length + b.length - inter;
        return inter / union;
    }

    function matchList(list) {
        let best = null, bestScore = -1;
        for (let i = 0; i < list.length; i++) {
            const o = list[i];
            const curId = o.songmid || o.id || o.rid;
            if (!curId) continue;
            const rTitle = norm(o.title || '');
            const rArtist = norm(o.artist || '');
            const rDuration = Number(o.duration || 0);
            const durDiff = (expectedDuration > 0 && rDuration > 0) ? Math.abs(rDuration - expectedDuration) : -1;

            if (expectedDuration > 0 && rDuration > 0 && durDiff > 1500) continue;

            const tSim = calcSim(wT, rTitle);
            const aSim = calcSim(wA, rArtist);

            const passStrict = (tSim >= 0.3 && aSim >= 0.2);
            const passLooseA = (i <= 2 && expectedDuration > 0 && rDuration > 0 && durDiff <= 150 && tSim >= 0.1 && aSim >= 0.3);
            const passLooseB = (i <= 2 && expectedDuration > 0 && rDuration > 0 && durDiff <= 150 && tSim >= 0.8);

            if (!passStrict && !passLooseA && !passLooseB) continue;

            const score = (tSim + aSim) / 2;
            if (score > bestScore) {
                bestScore = score;
                best = { id: curId, title: o.title || '', artist: o.artist || '' };
            }
        }
        return best;
    }

    const labelMap = { tx: 'QQ', wy: '网易', kg: '酷狗', kw: '酷我', mg: '咪咕' };
    const tag = '[' + (labelMap[cfg.platform] || cfg.platform) + '兜底]';

    let hit = null;

    const list1 = await cfg.search(songName + ' ' + mainArtist);
    if (list1 && list1.length) {
        hit = matchList(list1);
        if (hit) log(tag + ' L1(歌曲+歌手) 命中 → ' + hit.title + ' - ' + hit.artist);
    }

    if (!hit) {
        const list2 = await cfg.search(mainArtist);
        if (list2 && list2.length) {
            hit = matchList(list2);
            if (hit) log(tag + ' L2(歌手) 命中 → ' + hit.title + ' - ' + hit.artist);
        }
    }

    if (!hit) {
        log(tag + ' 未匹配到合适音源');
        throw new Error('未匹配到合适音源');
    }
    if (localMi.__is_resolved) throw new Error('静默退出');

    const newMi = cfg.makeMi(localMi, hit.id);
    return await cfg.getUrl(newMi, q);
}

async function sync_kw(mi, q) {
    return await syncFallback(mi, q, {
        platform: 'kw',
        delay: KW_FALLBACK_DELAY,
        search: searchKwFallback,
        getUrl: kwGetUrl,
        makeMi: (mi, rid) => Object.assign({}, mi, { rid: rid, songmid: rid, id: 'kw_' + rid, source: 'kw' }),
    });
}

async function sync_wy(mi, q) {
    return await syncFallback(mi, q, {
        platform: 'wy',
        delay: WY_FALLBACK_DELAY,
        search: searchWyFallback,
        getUrl: wyGetUrl,
        makeMi: (mi, sid) => {
            const m = Object.assign({}, mi, { songmid: sid, id: 'wy_' + sid, source: 'wy' });
            delete m._types;
            return m;
        },
    });
}

async function sync_tx(mi, q) {
    return await syncFallback(mi, q, {
        platform: 'tx',
        delay: TX_FALLBACK_DELAY,
        search: searchQQ,
        getUrl: txGetUrl,
        makeMi: (mi, mid) => {
            const m = Object.assign({}, mi, { songmid: mid, mid: mid, id: 'tx_' + mid, source: 'tx' });
            delete m._types;
            return m;
        },
    });
}

// ============ 酷我 子源 ============
async function kw_mobi(mi, q) {
    const rid = idOf(mi, 'kw');
    const map = { master: '20900kmflac', atmos_plus: '20501kmflac', atmos: '20201kmflac', hires: '2000kflac', flac24bit: '2000kflac', flac: '2000kflac', '320k': '320kmp3', '128k': '128kmp3' };
    const r = await httpGet('http://nmobi.kuwo.cn/mobi.s',
        { f: 'web', user: 0, source: 'kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: rid, br: map[q] || '320kmp3' },
        { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('酷我手机无URL');
    return u;
}
async function kw_car(mi, q) {
    const rid = idOf(mi, 'kw');
    const map = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '2000kflac', hires: '2000kflac' };
    const r = await httpGet('http://mobi.kuwo.cn/mobi.s',
        { f: 'web', user: 0, source: 'kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk', type: 'convert_url_with_sign', br: map[q] || '320kmp3', sig: 0, rid: rid },
        { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('酷我车机无URL');
    return u;
}
async function kw_zx(mi, q) {
    const rid = idOf(mi, 'kw');
    const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' };
    const level = map[q];
    if (!level) throw new Error('酷我专线不支持 ' + q);
    return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(rid) + '&level=' + encodeURIComponent(level) + '&stream=1';
}
async function kw_ht(mi, q) {
    const rid = idOf(mi, 'kw');
    const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' };
    const level = map[q];
    if (!level) throw new Error('长青海棠(kw)不支持 ' + q);
    const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url',
        { source: 'kw', rid: rid, level: level },
        { 'User-Agent': 'Mozilla/5.0' });
    const u = pickField(r, ['data.url']);
    if (!u) throw new Error('长青海棠(kw)无URL');
    return u;
}

// ============ 咪咕 子源 ============
async function mg_wen(mi, q) {
    const map = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'SQ', hires: 'SQ', master: 'SQ', atmos: 'SQ', atmos_plus: 'SQ' };
    const quality = map[q] || 'HQ';
    const realId = await miguInternalId(mi);
    const r = await httpGet('http://101.200.224.166/musicfree/index.php',
        { key: MIGU_KEY, action: 'musicSource', id: realId, quality: quality });
    if (!r || !isValidUrl(r.url)) throw new Error('温部署无URL');
    return httpsToHttp(r.url);
}
async function mg_sy(mi, q) {
    const map = {
        '128k': 'PQ', '320k': 'HQ',
        flac: 'SQ', flac24bit: 'ZQ24', hires: 'ZQ24',
        master: 'ZQ32', atmos: 'ZQ24', atmos_plus: 'ZQ32',
    };
    const br = map[q] || 'HQ';

    const wantCid = mi && mi.copyrightId ? String(mi.copyrightId) : '';
    if (!wantCid) throw new Error('溯音缺 cid');

    const kw = [
        mi && (mi.title || mi.name),
        mi && (mi.artist || mi.singer)
    ].filter(Boolean).join(' ').trim();
    if (!kw) throw new Error('溯音缺关键词');

    const taskFast = (async function () {
        const r = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw, br: br, n: 1 });
        if (!r || r.code !== 1 || !r.data || !isValidUrl(r.data.url)) {
            throw new Error('极速无URL');
        }
        if (String(r.data.copyrightId || '') !== wantCid) {
            throw new Error('极速 cid 不符');
        }
        return r.data.url;
    })();

    const taskSearch = (async function () {
        const searchRes = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw });
        if (!searchRes || searchRes.code !== 1) throw new Error('搜索失败');
        let list = Array.isArray(searchRes.data) ? searchRes.data
                 : (searchRes.data && typeof searchRes.data === 'object' ? [searchRes.data] : []);

        let hitIdx = -1;
        for (let i = 0; i < list.length; i++) {
            if (String(list[i].copyrightId || '') === wantCid) { hitIdx = i; break; }
        }
        if (hitIdx < 0) throw new Error('无此 cid');

        const r = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw, br: br, n: hitIdx + 1 });
        if (!r || r.code !== 1 || !r.data || !isValidUrl(r.data.url)) {
            throw new Error('取链失败');
        }
        if (String(r.data.copyrightId || '') !== wantCid) {
            throw new Error('cid 不符');
        }
        return r.data.url;
    })();

    try {
        return await Promise.any([taskFast, taskSearch]);
    } catch (e) {
        throw new Error('溯音无源');
    }
}
async function mg_zddyr(mi, q) {
    const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' };
    const quality = map[q] || '320k';
    const realId = await miguInternalId(mi);

    const token = await xhGetTk();

    const name = (mi && (mi.title || mi.name)) || '';
    const singer = (mi && (mi.artist || mi.singer)) || '';
    const url = 'https://yy1.zddyr.top/lx/api/?source=migu'
        + '&name=' + encodeURIComponent(name)
        + '&singer=' + encodeURIComponent(singer)
        + '&songmid=' + encodeURIComponent(realId)
        + '&quality=' + encodeURIComponent(quality);

    const r = await httpGet(url, null, {
        'X-Token': token,
        'X-Client': 'XingHaiMusicSource/v3.2.17 (Android)',
        'User-Agent': 'lx-music',
    });
    if (!r || !isValidUrl(r.url)) throw new Error('星海无URL');
    return httpsToHttp(r.url);
}

async function mg_zddyr2(mi, q) {
    const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' };
    const quality = map[q] || '320k';
    const realId = await miguInternalId(mi);

    const url = 'https://yy1.zddyr.top/lx/api/?source=migu'
        + '&songmid=' + encodeURIComponent(realId)
        + '&quality=' + encodeURIComponent(quality);

    const r = await httpGet(url);
    if (!r || !isValidUrl(r.url)) throw new Error('星海2无URL');
    return httpsToHttp(r.url);
}

function extractAnyUrl(obj, depth) {
    depth = depth || 0;
    if (depth > 6 || obj == null) return null;
    if (typeof obj === 'string') {
        const s = obj.trim();
        return /^https?:\/\//i.test(s) ? s : null;
    }
    if (typeof obj !== 'object') return null;
    const keys = ['playUrl', 'url', 'musicUrl', 'play_url', 'src'];
    for (let i = 0; i < keys.length; i++) {
        const v = obj[keys[i]];
        if (v && typeof v === 'string') {
            const u = extractAnyUrl(v, depth + 1);
            if (u) return u;
        }
    }
    const vals = Object.keys(obj).map(function (k) { return obj[k]; });
    for (let i = 0; i < vals.length; i++) {
        const u = extractAnyUrl(vals[i], depth + 1);
        if (u) return u;
    }
    return null;
}

async function mg_official(mi, q) {
    const songId = String(mi.id || mi.songmid || '').replace(/^mg_/, '');
    if (!songId) throw new Error(' 缺 songId');

    const randomId = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

    const headers = {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        'channel': '014000D',
        'token': '',
        'aversionid': randomId,
    };

    async function reqApi(flag) {
        const u = 'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4?netType=01&resourceType=E&songId=' + encodeURIComponent(songId) + '&toneFlag=' + flag;
        const r = await httpRequest(u, { method: 'GET', headers, timeout: 5000 });
        const body = r.body;
        let url = null;
        if (body && body.code === '000000') {
            url = extractAnyUrl(body.data) || extractAnyUrl(body);
        }
        if (!isValidUrl(url)) {
            let msg = 'API 拒绝';
            if (body && body.data && body.data.dialogInfo) msg = body.data.dialogInfo.text || '无版权';
            else if (body && body.info) msg = body.info;
            throw new Error(msg);
        }
        return url;
    }

    let baseUrl;
    try { baseUrl = await reqApi('HQ'); }
    catch (e) { baseUrl = await reqApi('PQ'); }

    return httpsToHttp(baseUrl);
}

// ============ 并发竞速挑优 ============
async function serialTry(candidates, mi, q, platform, action, totalTimeoutMs) {
    if (candidates.length === 0) throw new Error('无候选源');

    const startTs = Date.now();
    const isLossless = STRICT_LEVELS.indexOf(q) >= 0;
    const expSize = isLossless ? expectedSize(mi, q) : 0;

    return new Promise(function (resolve, reject) {
        let done = false;
        let activeCount = 0;
        let firedCount = 0; 
        const totalCount = candidates.length;
        const errors = [];
        const timers = [];

        timers.push(setTimeout(function () {
            if (done) return;
            done = true;
            clearTimers();
            reject(new Error(platform + (action === 'download' ? '严格模式' : '播放') + '全部失败: ' + errors.join(' | ')));
        }, totalTimeoutMs));

        function clearTimers() {
            for (let i = 0; i < timers.length; i++) clearTimeout(timers[i]);
            timers.length = 0;
        }

        function recordFail(cand, reason) {
            if (done) return;
            errors.push(cand.sid + ':' + reason);
            recFail(action, scoreKey(cand.sid, q));
        }

        function checkAllFailed() {
            if (!done && firedCount === totalCount && activeCount === 0) {
                done = true;
                clearTimers();
                reject(new Error(platform + (action === 'download' ? '严格模式' : '播放') + '全部失败: ' + errors.join(' | ')));
            }
        }

        function fireAll() {
            if (done) return;
            for (let i = 0; i < candidates.length; i++) {
                const cand = candidates[i];
                timers.push(setTimeout(function () {
                    if (done) { firedCount++; checkAllFailed(); return; }
                    firedCount++;
                    activeCount++;
                    handleCandidate(cand).finally(() => {
                        activeCount--;
                        checkAllFailed();
                    });
                }, i * SOURCE_STEP_GAP));
            }
        }

        async function handleCandidate(cand) {
            const elapsed = Date.now() - startTs;
            const left = totalTimeoutMs - elapsed;
            if (left <= 800) {
                recordFail(cand, '总超时');
                return;
            }

            const perTimeout = left; 
            if (!done) log('  🔄 [' + cand.sid + '] 尝试 | ' + q + ' | 剩余总超时 ' + perTimeout + 'ms');
            const t0 = Date.now();

            let url;
            try {
                url = await Promise.race([
                    cand.fn(mi, q),
                    new Promise(function (_, rej) { setTimeout(function () { rej(new Error('总超时')); }, perTimeout); }),
                ]);
            } catch (e) {
                if (done) return;
                recordFail(cand, e.message);
                log('  ❌ [' + cand.sid + '] 失败 | ' + e.message);
                return;
            }

            if (done) return;

            if (!isValidUrl(url)) {
                recordFail(cand, '无效URL');
                log('  ❌ [' + cand.sid + '] 无效URL');
                return;
            }

            if (platform === 'mg' && ENABLE_MIGU_MAGIC) {
                const rules = MIGU_REVERSE_RULES[q] || [];
                if (rules.length > 0) {
                    let decoded = decodeURIComponent(url);
                    for (let i = 0; i < rules.length; i++) {
                        const rule = rules[i];
                        if (rule.re.test(decoded)) {
                            decoded = decoded.replace(rule.re, rule.to);
                            decoded = decoded.replace(/\.(mp3|m4a|flac|wav)(?=\?|$)/i, rule.ext);
                            url = encodeURI(decoded);
                            log(`  🔄 [${cand.sid}] 反推命中: ${q}`);
                            break;
                        }
                    }
                }
            }

            if (STRICT_HOST && !hostOk(url, platform)) {
                recordFail(cand, '串台');
                log('  ❌ [' + cand.sid + '] 串台 | ' + url.slice(0, 80));
                return;
            }
            if (STRICT_SUFFIX && !suffixOk(url, q)) {
                recordFail(cand, '格式不符');
                
                let suffix = 'unknown';
                const lowUrl = url.toLowerCase();
                if (lowUrl.includes('.mflac')) suffix = 'mflac';
                else if (lowUrl.includes('mgg')) suffix = 'mgg';
                else if (lowUrl.includes('.mp3')) suffix = 'mp3';
                else if (lowUrl.includes('.m4a')) suffix = 'm4a';
                else if (lowUrl.includes('m800')) suffix = 'm800';
                else {
                    const match = lowUrl.match(/\.([a-z0-9]+)(?:\?|$)/);
                    if (match) suffix = match[1];
                }
                
                log('  🚫 [' + cand.sid + '] 格式不符 ' + q + ' → ' + suffix);
                return;
            }

            const trialFeature = isTrialUrl(url);
            if (trialFeature) {
                recordFail(cand, trialFeature);
                log('  🚫 [' + cand.sid + '] 拦截: ' + trialFeature + ' → ' + url.slice(0, 80));
                return;
            }

            if (ENABLE_SIZE_CHECK && isLossless) {
                let finalProbe = await probeUrl(url);

                if (finalProbe.size === 0) {
                    recordFail(cand, '测不出体积');
                    if (LOG_SIZE_CHECK) log('  📉 [' + cand.sid + '] 测不出体积 判定为假货/外链 直接踢掉');
                    return;
                }

                if (expSize > 0) {
                    const actualMB = finalProbe.size / 1048576;
                    const expMB = expSize / 1048576;
                    const minRule1 = Math.max(0, expMB - 5);
                    const maxRule1 = expMB + 5;
                    const baseTen = Math.floor(expMB / 10) * 10;
                    const minRule2 = baseTen === 0 ? 0 : baseTen;
                    const maxRule2 = baseTen + 10;
                    const minMB = Math.min(minRule1, minRule2);
                    const maxMB = Math.max(maxRule1, maxRule2);

                    if (actualMB < minMB || actualMB > maxMB) {
                        recordFail(cand, '体积不符');
                        if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 体积异常 | 实际: ' + actualMB.toFixed(1) + 'MB | 预期: ' + expMB.toFixed(1) + 'MB | 合法区间: ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB | 直接踢掉');
                        return;
                    } else {
                        if (LOG_SIZE_CHECK) log('  🎯 [' + cand.sid + '] 体积通过 | 实际: ' + actualMB.toFixed(1) + 'MB | 落在 ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB');
                    }
                } else {
                    // 盲测
                    const actualMB = finalProbe.size / 1048576;
                    const lowUrl = url.toLowerCase();
                    let isInvalid = false;

                    if (q === 'atmos' || q === 'atmos_plus') {
                        if (lowUrl.includes('.mp3')) {
                            recordFail(cand, '假全景声(MP3)');
                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 体积校验失败: 请求全景声却返回了 MP3');
                            isInvalid = true;
                        } else if (actualMB < 5) {
                            recordFail(cand, '体积过小(盲测)');
                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际只有 ' + actualMB.toFixed(1) + 'MB 直接踢掉');
                            isInvalid = true;
                        } else if (actualMB > 250) {
                            recordFail(cand, '体积过大(盲测)');
                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际高达 ' + actualMB.toFixed(1) + 'MB 直接踢掉');
                            isInvalid = true;
                        }
                    } else {
                        if (lowUrl.includes('.mp3') || lowUrl.includes('.m4a')) {
                            recordFail(cand, '假无损(MP3/M4A)');
                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 体积校验失败: 请求无损却返回了 MP3/M4A');
                            isInvalid = true;
                        } else if (actualMB < 10) {
                            recordFail(cand, '体积过小(盲测)');
                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际只有 ' + actualMB.toFixed(1) + 'MB 直接踢掉');
                            isInvalid = true;
                        } else if (actualMB > 600) {
                            recordFail(cand, '体积过大(盲测)');
                            if (LOG_SIZE_CHECK) log('  🚫 [' + cand.sid + '] 未知预期体积 但实际高达 ' + actualMB.toFixed(1) + 'MB 直接踢掉');
                            isInvalid = true;
                        }
                    }
                    
                    if (isInvalid) return;

                    if (LOG_SIZE_CHECK) log('  🎯 [' + cand.sid + '] 盲测通过 | 实际: ' + actualMB.toFixed(1) + 'MB (未知预期)');
                }
            }

            if (done) return;
            const ms = Date.now() - t0;
            recOk(action, scoreKey(cand.sid, q), ms);
            log('  ✅ [' + cand.sid + '] 成功 | ' + q + ' | ' + ms + 'ms | ' + url.slice(0, 120));
            sidMap.set(String(url), cand.sid);
            
            done = true; 
            mi.__is_resolved = true;
            clearTimers(); 
            resolve(url); 
        }

        fireAll();
    });
}

// ============ 每个平台一个 getter ============
async function txGetUrl(mi, quality) {
    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;
    const q = quality;
    const action = isStrict ? 'download' : 'play';
    const FN_MAP = { tx_cy: qq_cy, tx_xhs: qq_xhs, tx_hyw: qq_hyw, tx_tang: qq_tang, tx_ht: qq_ht, tx_nki: qq_nki, tx_zddyr: qq_zddyr, tx_ly: tx_ly, tx_ly2: tx_ly2, tx_ikun1: tx_ikun1, tx_ikun2: tx_ikun2, tx_anime: tx_anime, tx_lzm: tx_lzm, tx_ksdj: tx_ksdj, sync_kw: sync_kw, sync_wy: sync_wy, sync_tx: sync_tx };
    let list = isStrict ? (DOWNLOAD_ORDER.tx[q] || DOWNLOAD_ORDER.tx.flac || []).slice() : PLAY_ORDER.tx.slice();
    list = sortByScore(action, list, q);
    if (!mi.__in_fallback) {
        if (KW_FALLBACK.tx) list.push('sync_kw');
        if (WY_FALLBACK.tx) list.push('sync_wy');
        list.push('sync_tx');
    }
    const candidates = [];
    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });
    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;
    return await serialTry(candidates, mi, q, 'tx', action, timeout);
}
async function wyGetUrl(mi, quality) {
    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;
    const q = quality;
    const action = isStrict ? 'download' : 'play';
    const FN_MAP = { wy_cy: wy_cy, wy_cy2: wy_cy2, wy_ikun: wy_ikun, wy_ikun1: wy_ikun1, wy_nx: wy_nx, wy_ht: wy_ht, wy_ht2: wy_ht2, wy_ht3: wy_ht3, wy_hyw: wy_hyw, wy_zddyr: wy_zddyr, wy_qgg: wy_qgg, wy_nanorocky: wy_nanorocky, wy_bugpk: wy_bugpk, wy_xt: wy_xt, wy_xtv2: wy_xtv2, wy_ikun2: wy_ikun2, wy_gdstudio: wy_gdstudio, wy_anime: wy_anime, wy_leiz: wy_leiz, wy_kangqi: wy_kangqi, wy_yutang: wy_yutang, wy_lzm: wy_lzm, sync_kw: sync_kw, sync_tx: sync_tx, sync_wy: sync_wy };
    
    let list = isStrict ? (DOWNLOAD_ORDER.wy[q] || DOWNLOAD_ORDER.wy.flac || []).slice() : PLAY_ORDER.wy.slice();
    list = sortByScore(action, list, q);
    if (!mi.__in_fallback) {
        if (KW_FALLBACK.wy) list.push('sync_kw');
        if (TX_FALLBACK.wy) list.push('sync_tx');
        list.push('sync_wy');
    }
    
    const candidates = [];
    for (let i = 0; i < list.length; i++) {
        if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });
    }
    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;
    return await serialTry(candidates, mi, q, 'wy', action, timeout);
}
async function kgGetUrl(mi, quality) {
    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;
    const q = quality;
    const action = isStrict ? 'download' : 'play';
    const FN_MAP = { kg_cy: kg_cy, kg_ht: kg_ht, kg_zddyr: kg_zddyr, kg_hyw: kg_hyw, kg_ikun1: kg_ikun1, kg_ikun2: kg_ikun2, kg_anime: kg_anime, kg_ksdj: kg_ksdj, sync_kw: sync_kw, sync_wy: sync_wy, sync_tx: sync_tx };
    let list = isStrict ? (DOWNLOAD_ORDER.kg[q] || DOWNLOAD_ORDER.kg.flac || []).slice() : PLAY_ORDER.kg.slice();
    list = sortByScore(action, list, q);
    if (!mi.__in_fallback) {
        if (KW_FALLBACK.kg) list.push('sync_kw');
        if (WY_FALLBACK.kg) list.push('sync_wy');
        if (TX_FALLBACK.kg) list.push('sync_tx');
    }
    const candidates = [];
    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });
    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;
    return await serialTry(candidates, mi, q, 'kg', action, timeout);
}
async function kwGetUrl(mi, quality) {
    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;
    const q = quality;
    const action = isStrict ? 'download' : 'play';
    const FN_MAP = { kw_mobi: kw_mobi, kw_car: kw_car, kw_zx: kw_zx, kw_ht: kw_ht, kw_ikun: kw_ikun, kw_ikun1: kw_ikun1, kw_ikun2: kw_ikun2, kw_anime: kw_anime, kw_ksdj: kw_ksdj, sync_wy: sync_wy, sync_tx: sync_tx, sync_kw: sync_kw };
    let list = isStrict ? (DOWNLOAD_ORDER.kw[q] || DOWNLOAD_ORDER.kw.flac || []).slice() : PLAY_ORDER.kw.slice();
    list = sortByScore(action, list, q);
    if (!mi.__in_fallback) {
        if (WY_FALLBACK.kw) list.push('sync_wy');
        if (TX_FALLBACK.kw) list.push('sync_tx');
        list.push('sync_kw');
    }
    const candidates = [];
    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });
    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;
    return await serialTry(candidates, mi, q, 'kw', action, timeout);
}
async function mgGetUrl(mi, quality) {
    const isStrict = STRICT_LEVELS.indexOf(quality) >= 0;
    const q = quality;
    const action = isStrict ? 'download' : 'play';
    const FN_MAP = { mg_sy: mg_sy, mg_wen: mg_wen, mg_official: mg_official, mg_zddyr: mg_zddyr, mg_zddyr2: mg_zddyr2, sync_kw: sync_kw, sync_wy: sync_wy, sync_tx: sync_tx };
    let list = isStrict ? (DOWNLOAD_ORDER.mg[q] || DOWNLOAD_ORDER.mg.flac || []).slice() : PLAY_ORDER.mg.slice();
    list = sortByScore(action, list, q);
    if (!mi.__in_fallback) {
        if (KW_FALLBACK.mg) list.push('sync_kw');
        if (WY_FALLBACK.mg) list.push('sync_wy');
        if (TX_FALLBACK.mg) list.push('sync_tx');
    }
    const candidates = [];
    for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] });
    const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT;
    return await serialTry(candidates, mi, q, 'mg', action, timeout);
}

const SOURCE_GETTERS = {
    tx: txGetUrl, wy: wyGetUrl, kg: kgGetUrl, kw: kwGetUrl, mg: mgGetUrl,
};
async function fetchUrlBySource(source, mi, quality) {
    const getter = SOURCE_GETTERS[source];
    if (!getter) throw new Error('未知音源: ' + source);
    return await getter(mi, quality);
}

// ============ 对外配置 ============
const sourceConfig = {
    tx: { name: 'QQ音乐', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'master', 'hires', 'atmos', 'atmos_plus', 'jyeffect', 'sky', 'jymaster'] },
    wy: { name: '网易云', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'jyeffect', 'sky', 'atmos_plus', 'atmos', 'master', 'jymaster'] },
    kg: { name: '酷狗',   type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master', 'jymaster'] },
    kw: { name: '酷我',   type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'] },
    mg: { name: '咪咕',   type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'master', 'atmos', 'atmos_plus'] },
};

// ============ 取链主函数 ============
const handleGetMusicUrl = async (source, musicInfo, quality) => {
    const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id;
    if (!songId) throw new Error('无法获取歌曲ID');

    const title = musicInfo.title || musicInfo.name || '未知歌曲';
    const singer = musicInfo.artist || musicInfo.singer || '未知歌手';
    const t0 = Date.now();

    const supported = sourceConfig[source] ? sourceConfig[source].qualitys : ['128k'];
    const targetQuality = supported.includes(quality) ? quality : (supported[supported.length - 1] || '128k');

    const hostSize = expectedSize(musicInfo, targetQuality);
    const expLog = hostSize > 0 ? (hostSize / 1048576).toFixed(2) + 'mb' : '未知';

    console.log('--- 开始 | ' + source + ' | ' + targetQuality + ' | ' + title + ' - ' + singer + ' | id=' + songId + ' | ' + expLog);

    try {
        const pack = await getOrFetchUrl(source, musicInfo, targetQuality);
        const url = pack._url;
        const fromCache = pack._fromCache;
        const cost = Date.now() - t0;
        const sid = sidMap.get(String(url)) || (fromCache ? '缓存' : '未知');

        if (fromCache) {
            console.log('--- 结束 | 成功 | ' + cost + 'ms | 最终使用源: ' + sid + ' | ' + String(url));
        } else {
            console.log('--- 结束 | 成功 | ' + cost + 'ms | 最终使用源: ' + sid);
        }
        return url;
    } catch (e) {
        const cost = Date.now() - t0;
        console.log('--- 结束 | 失败 | ' + cost + 'ms | ' + (e && e.message ? e.message : String(e)).slice(0, 150));
        throw e;
    }
};

on(EVENT_NAMES.request, function (payload) {
    const action = payload.action, source = payload.source, info = payload.info;
    if (action !== 'musicUrl') return Promise.reject(new Error('action not support'));
    if (!info || !info.musicInfo) return Promise.reject(new Error('请求参数不完整'));
    cleanupCache();
    const q = info.type || PLAY_LEVEL;
    return handleGetMusicUrl(source, info.musicInfo, q);
});

send(EVENT_NAMES.inited, {
    openDevTools: false,
    sources: sourceConfig,
});

log('栖弦Dev 已加载');
/* ===== END qixian ===== */
    },
  }
];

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
          // 校验口径与星澜/星海一致：只看链接是否可用，不猜码率、不猜时长。
          // （星澜是 isHttpUrl + HEAD 状态码；星海是 statusCode===200 && body.url。
          //  之前加的「时长/码率」校验是我自己发明的，会误杀好链接、来回翻车，已删除。）
          // 只保留两个客观能判死的：HTTP 4xx/5xx、返回 HTML 或 JSON（死接口）。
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
