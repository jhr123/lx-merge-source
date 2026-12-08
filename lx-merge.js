/*!
 * @name 四平台 Hi-Res 合并音源 (lx-merge)
 * @description 31 个公开洛雪音源打包合一，按音质分档起跑、失败自动换源；QQ/网易/酷狗/酷我/咪咕 全平台
 * @version 1.1.20261208.153654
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
  concurrency: 6,
  // 单个子源取链超时（毫秒）
  // 注意：子源内部自己会串行/并发跑多条后端，耗时经常 8~12 秒。
  // 这里必须比子源内部超时更长，否则会被外层提前掐死（实测 6000 会误杀 wy/kg）。
  timeout: 15000,
  // 整次取链的硬上限（毫秒）。多档叠加时可能拖很久，超过这个就报错收手。
  deadline: 30000,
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
  initWait: 700,

  // 子源优先级，靠前的先试。留空按音质匹配度排。
  order: ['xinglan', 'jiexiang', 'xinghai', 'qixian', 'huibi', 'kulao', 'doubao', 'xigua'],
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
  downgradeAfter: 1500,
  // 在线更新提示：启动后比对版本，有新版就通过洛雪的 updateAlert 弹一次提示。
  // 留空则关闭。
  updateUrl: 'https://raw.githubusercontent.com/jhr123/lx-merge-source/build/version.json',
  // 打开后会把每个子源的加载情况挂到 globalThis.__lxMergeSubs，方便排查
  debug: false,
};

// 由 build.js 自动写入：版本号、构建时间、本次打包的子源
var BUILD_META = {"version":"1.1.20261208.153654","builtAt":"2026-12-08 07:36:54Z","sources":["xinglan","jiexiang","xinghai","q1010","yuningxi","qdy","changqing","qingliang","feichangdao","helloworld","suyin","huanyin","hyw","huibq","qixian","huibi","kulao","doubao","yuxi","xigua","anne","nya","wuming","zhizun","monster","zicheng","ikunhk","feimao","nianxin","aya","wending"]};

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
    id: "q1010",
    name: "1010音源",
    fn: function (globalThis, document) {
/* ===== BEGIN q1010 (1010音源) ===== */
/*!
 * @name 1010🎵音源
 * @description 五大平台(wy/tx/kw/kg/mg)聚合直链音源｜每条链路均经真实取链实测(HTTP Range 206 音频校验)筛选｜优先级并发 + 串行兜底｜链路健康度自动降权｜结果缓存
 * @version 1.2.0
 * @author Lincoln
 * @license MIT
 * @update 2026-11-09
 * @changelog
 *   - 以「全豆要[聚合音源] v9.3」架构为骨架重写
 *   - 剔除 v9.3 中已失效的 Huibq / 聆川 / 汽水VIP(api.vsaa.cn) 链路
 *   - 剔除 v9.3 中实测已 404/403 的念心、长青海棠、溯音QQ 链路
 *   - 新增实测可用后端：网易官方、酷我官方三重(mobi/nmobi/antiserver)、Vkeys、Vkeys-FLAC、流云BaiMusic、溯音咪咕
 *   - 新增链路健康度降权、结果缓存、歌手匹配校验(mg)、可播放性预检
 *   - v1.1.0: 并入社区聚合兜底链路 ikun分享(wy/kw)、幻音解析(wy/tx/kw)，来源 pdone/lx-music-source(2026-09 实测可用)
 *   - 汽水音乐(Soda)：LX Music 仅支持 wy/tx/kw/kg/mg/local，无对应平台且无可用接口，未整合
 *   - 六音/野花/LX/长青/野草/JuheApi 等因混淆或需异步初始化，保留为独立备用源，与本源并列导入即可
 *   - v1.2.0 (2026-11-09): 并入 pdone 11-08 新增音源中的 3 条实测可用兜底链路
 *     · wy: FFAPI网易(ffapi.cn, GET)、Lzm网易(music.lzmhhh.com, POST form + Referer)
 *     · tx: 巡回寺QQ(api.xunhuisi.store, GET, 精确取 music_url 字段)
 *     · 依据：2026-11-09 真实歌曲取链 + HTTP Range 206 音频校验；均排在既有链路之后
 *     · runLink 新增可选 opts 透传(method/body/headers)，未声明时仍为 GET，对旧链路零影响
 *     · 排除：api.bileizhen.top(安全中心判定黑灰产)、nxinxz/haitangw(返回音频字节流非 url)、
 *       yutangxiaowu/kangqiovo/metings(参数 400)、lzmhhh 的 tx(密钥次数不足)
 *     · kw 侧本次无可移植的新端点；酷我官方 mobi/nmobi/antiserver 与 HYW 实测仍可出链
 */

const { EVENT_NAMES, request, on, send } = globalThis.lx

// ==================== 可调参数 ====================
const CFG = {
  reqTimeout: 8000,      // 单条链路超时(ms) —— v9.3 硬编码 2000 过短，易误杀慢链路
  concurrent: 3,         // 首批并发链路数
  cacheTTL: 3 * 60 * 60 * 1000,  // 缓存有效期 3 小时
  cacheMax: 600,         // 缓存最大条目
  failThreshold: 3,      // 连续失败多少次后降权
  cooldown: 10 * 60 * 1000,      // 降权冷却时间 10 分钟
  enablePrecheck: true,  // 对取到的直链做可播放性预检
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

// ==================== 平台与音质 ====================
const PLATFORM_NAMES = { wy: '网易云音乐', tx: 'QQ音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐' }

const PLATFORM_QUALITY = {
  wy: ['flac', '320k', '192k', '128k'],
  tx: ['flac', '320k', '128k'],
  kw: ['flac', '320k', '192k', '128k'],
  kg: ['flac', '320k', '128k'],
  mg: ['320k', '128k'],
}

const HIRES = new Set(['24bit', 'flac', 'flac24bit', 'hires', 'master', 'atmos'])

// ==================== HTTP 层 ====================
function httpGet(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      method: opts.method || 'GET',
      timeout: opts.timeout || CFG.reqTimeout,
      headers: Object.assign({ 'User-Agent': UA }, opts.headers || {}),
    }
    if (opts.body) options.body = opts.body
    request(url, options, (err, res) => {
      if (err) return reject(new Error('请求失败:' + (err && err.message ? err.message : err)))
      const status = (res && res.statusCode) || 0
      if (status >= 400) return reject(new Error('HTTP ' + status))
      let body = res && res.body
      if (typeof body === 'string') {
        const t = body.trim()
        if (t.charAt(0) === '{' || t.charAt(0) === '[' || t.charAt(0) === '"') {
          try { body = JSON.parse(t) } catch (e) { /* 保持原始字符串 */ }
        }
      }
      resolve(body)
    })
  })
}

// ==================== 通用工具 ====================
const BAD_EXT = /\.(jpe?g|png|gif|webp|svg|ico|css|js|json|html?|txt|xml)(\?|$)/i

/** 从任意响应体中递归挑出第一个"像音频直链"的 URL */
function pickUrl(body, depth = 0) {
  if (!body || depth > 6) return null
  if (typeof body === 'string') {
    const t = body.trim()
    if (/^https?:\/\/\S+$/.test(t) && !BAD_EXT.test(t)) return t
    const m = /https?:\/\/[\w\-._~:/?#[\]@!$&'()*+,;=%]{20,800}/.exec(t)
    if (m) {
      const u = m[0].replace(/["'\\)\]}>,]+$/g, '')
      if (!BAD_EXT.test(u)) return u
    }
    return null
  }
  if (Array.isArray(body)) {
    for (const v of body) { const r = pickUrl(v, depth + 1); if (r) return r }
    return null
  }
  if (typeof body === 'object') {
    const preferred = ['url', 'musicUrl', 'music_url', 'playUrl', 'play_url', 'link', 'song_url', 'mp3', 'src', 'audio', 'download', 'data']
    for (const k of preferred) if (body[k] != null) { const r = pickUrl(body[k], depth + 1); if (r) return r }
    for (const k of Object.keys(body)) {
      if (preferred.indexOf(k) >= 0) continue
      const r = pickUrl(body[k], depth + 1)
      if (r) return r
    }
  }
  return null
}

function isLikelyAudio(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) && url.length > 15 && !BAD_EXT.test(url)
}

/** 取字段：按候选名依次命中 */
function pickField(obj, names) {
  if (!obj) return ''
  for (const n of names) {
    if (obj[n] !== undefined && obj[n] !== null && String(obj[n]) !== '') return String(obj[n])
  }
  return ''
}

/** 各平台从 musicInfo 取歌曲 ID */
function getSongId(platform, mi) {
  if (!mi) return ''
  switch (platform) {
    case 'kg': return pickField(mi, ['hash', 'songmid', 'id', 'mhash'])
    case 'tx': return pickField(mi, ['songmid', 'mid', 'strMediaMid', 'id'])
    case 'kw': return pickField(mi, ['songmid', 'rid', 'id'])
    case 'mg': return pickField(mi, ['songmid', 'copyrightId', 'id'])
    default: return pickField(mi, ['songmid', 'id'])
  }
}

function getSongName(mi) { return pickField(mi, ['name', 'songName', 'title']) }
function getSinger(mi) {
  const s = pickField(mi, ['singer', 'artist', 'author'])
  if (s && s !== 'Unknown') return s
  const arr = mi && (mi.singers || mi.artists)
  if (Array.isArray(arr) && arr.length) {
    return arr.map(x => (typeof x === 'string' ? x : (x && (x.name || x.singer)) || '')).filter(Boolean).join('、')
  }
  return ''
}

/** 歌手粗匹配：用于 mg（按歌名搜索）防串歌 */
function singerHit(a, b) {
  if (!a || !b) return true
  const norm = s => String(s).replace(/[\s、,，·.。&/]/g, '').toLowerCase()
  const A = norm(a), B = norm(b)
  if (!A || !B) return true
  return A.indexOf(B) >= 0 || B.indexOf(A) >= 0
}

/** 音质选择：请求音质不存在时向下取最接近档位 */
function selectQuality(requested, list) {
  const q = String(requested || '128k').toLowerCase()
  if (list.indexOf(q) >= 0) return q
  const order = ['flac24bit', 'flac', '320k', '192k', '128k']
  const idx = order.indexOf(q)
  if (idx >= 0) {
    for (let i = idx; i < order.length; i++) if (list.indexOf(order[i]) >= 0) return order[i]
  }
  return list[list.length - 1]
}

// ==================== 音质参数映射 ====================
const WY_BR = { flac: '999000', '320k': '320000', '192k': '192000', '128k': '128000' }
const GD_BR = { flac: '999', '320k': '320', '192k': '192', '128k': '128' }
const KW_BR = { flac: '2000kflac', '320k': '320kmp3', '192k': '192kmp3', '128k': '128kmp3' }
const HYW_Q = { flac: 'flac', '320k': '320k', '192k': '192k', '128k': '128k' }

const enc = v => encodeURIComponent(String(v === undefined || v === null ? '' : v))

// ==================== 链路定义 ====================
// 每条链路：{ name, build(ctx) -> url, parse(body, ctx) -> url|null, headers? }
// 顺序即优先级；实测通过率高的排前面。
const CHAIN = {
  wy: [
    {
      name: '网易官方',
      build: c => `https://music.163.com/api/song/enhance/player/url?id=${enc(c.id)}&ids=%5B${enc(c.id)}%5D&br=${WY_BR[c.q] || '320000'}`,
      parse: b => pickUrl(b),
      headers: { Referer: 'https://music.163.com/' },
    },
    {
      name: '星海GD',
      build: c => `https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=${enc(c.id)}&br=${GD_BR[c.q] || '320'}`,
      parse: b => pickUrl(b),
    },
    {
      name: '溯音163',
      build: c => `https://oiapi.net/api/Music_163?id=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      name: '笒鬼鬼',
      build: c => `https://api.cenguigui.cn/api/netease/music_v1.php?id=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      name: 'HYW',
      build: c => `http://103.79.184.97/api/music/url?source=wy&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      name: 'Bugpk外链',
      build: c => `https://api.bugpk.com/api/163_music?type=json&ids=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      // 社区源 pdone/lx-music-source · ikun音源 v22 · 实测可用 2026-09
      name: 'ikun分享',
      build: c => `https://api.ikunshare.com/url?source=${c.platform}&songId=${enc(c.id)}&quality=${enc(c.q)}`,
      parse: b => (b && typeof b === 'object' && b.url) ? b.url : pickUrl(b),
      headers: { 'X-Request-Key': '' },
    },
    {
      // 社区源 pdone/lx-music-source · 幻音音源 v3 · 实测可用 2026-09
      name: '幻音解析',
      build: c => `https://music-dl.sayqz.com/api/?source=netease&id=${enc(c.id)}&type=url&br=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
    {
      // v1.2.0 新增 · pdone/qingliang(2026-11-08) · 2026-11-09 实测出链 + Range 206
      name: 'FFAPI网易',
      build: c => `https://ffapi.cn/int/v1/netease_url?id=${enc(c.id)}&quality=exhigh`,
      parse: b => (b && typeof b === 'object' && typeof b.url === 'string' && /^https?:\/\//.test(b.url)) ? b.url : pickUrl(b),
    },
    {
      // v1.2.0 新增 · pdone/qingliang(2026-11-08) · 必须 POST form + Referer
      name: 'Lzm网易',
      build: c => `https://music.lzmhhh.com/api/music/url`,
      opts: c => ({
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Referer: 'https://music.lzmhhh.com/',
        },
        body: `id=${enc(c.id)}&type=wy`,
      }),
      parse: b => (b && typeof b === 'object' && typeof b.data === 'string' && /^https?:\/\//.test(b.data)) ? b.data : pickUrl(b),
    },
  ],
  tx: [
    {
      name: 'Vkeys',
      build: c => `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      name: 'Vkeys无损',
      build: c => `https://api.vkeys.cn/music/tencent/song/link?mid=${enc(c.id)}`,
      parse: b => pickUrl(b),
      hiresOnly: true, // 返回 flac，仅在高音质请求时优先尝试
    },
    {
      name: 'HYW',
      build: c => `http://103.79.184.97/api/music/url?source=tx&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      name: '流云BaiMusic',
      build: c => `https://api.liuyunidc.cn/baimusic/musicurl.php?source=tx&musicId=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      // 社区源 pdone/lx-music-source · 幻音音源 v3 · 实测可用 2026-09
      name: '幻音解析',
      build: c => `https://music-dl.sayqz.com/api/?source=qq&id=${enc(c.id)}&type=url&br=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
    {
      // v1.2.0 新增 · pdone/qingliang(2026-11-08) · 2026-11-09 实测 2/2 出链
      // 响应含网页 link 字段，必须精确取 music_url
      name: '巡回寺QQ',
      build: c => `https://api.xunhuisi.store/API/QQMusic/Song.php?mid=${enc(c.id)}&type=json`,
      parse: b => (b && typeof b === 'object' && typeof b.music_url === 'string' && /^https?:\/\//.test(b.music_url.trim())) ? b.music_url.trim() : pickUrl(b),
    },
  ],
  kw: [
    {
      name: '酷我官方nmobi',
      build: c => `https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=${enc(c.id)}&br=${KW_BR[c.q] || '320kmp3'}`,
      parse: b => pickUrl(b),
    },
    {
      name: '酷我官方mobi',
      build: c => `https://mobi.kuwo.cn/mobi.s?f=web&type=convert_url_with_sign&rid=${enc(c.id)}&br=${KW_BR[c.q] || '320kmp3'}`,
      parse: b => pickUrl(b),
    },
    {
      name: '酷我antiserver',
      build: c => `http://antiserver.kuwo.cn/anti.s?type=convert_url&rid=${enc(c.id)}&format=mp3&response=url`,
      parse: b => pickUrl(b),
    },
    {
      name: 'HYW',
      build: c => `http://103.79.184.97/api/music/url?source=kw&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      // 社区源 pdone/lx-music-source · ikun音源 v22 · 实测可用 2026-09
      name: 'ikun分享',
      build: c => `https://api.ikunshare.com/url?source=${c.platform}&songId=${enc(c.id)}&quality=${enc(c.q)}`,
      parse: b => (b && typeof b === 'object' && b.url) ? b.url : pickUrl(b),
      headers: { 'X-Request-Key': '' },
    },
    {
      // 社区源 pdone/lx-music-source · 幻音音源 v3 · 实测可用 2026-09
      name: '幻音解析',
      build: c => `https://music-dl.sayqz.com/api/?source=kuwo&id=${enc(c.id)}&type=url&br=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
  ],
  kg: [
    {
      name: 'HYW',
      build: c => `http://103.79.184.97/api/music/url?source=kg&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      name: '海棠备用',
      build: c => `https://music.haitangw.cc/kgqq/kg.php?type=mp3&id=${enc(c.id)}&level=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
    {
      name: '念心备用',
      build: c => `https://music.nxinxz.com/kgqq/kg.php?id=${enc(c.id)}&level=${enc(c.q)}&type=mp3`,
      parse: b => pickUrl(b),
    },
  ],
  mg: [
    {
      name: '溯音咪咕',
      build: c => `https://oiapi.net/api/MiGu_Music?msg=${enc(c.name)}&n=1&type=json`,
      // 该接口按歌名搜索，必须校验歌手，防止串歌
      parse: (b, c) => {
        const d = b && b.data
        if (!d) return pickUrl(b)
        const got = pickField(d, ['singer', 'singers', 'artist'])
        if (!singerHit(got, c.singer)) return null
        return pickField(d, ['url', 'musicUrl', 'playUrl']) || pickUrl(d)
      },
    },
    {
      name: '溯音咪咕(歌手)',
      build: c => `https://oiapi.net/api/MiGu_Music?msg=${enc(c.name + ' ' + c.singer)}&n=1&type=json`,
      parse: (b, c) => {
        const d = b && b.data
        if (!d) return pickUrl(b)
        return pickField(d, ['url', 'musicUrl', 'playUrl']) || pickUrl(d)
      },
    },
    {
      name: 'XCVTS咪咕',
      build: c => `https://api.xcvts.cn/api/music/migu?gm=${enc(c.name)}`,
      parse: b => pickUrl(b),
    },
  ],
}

// ==================== 链路健康度 ====================
const health = Object.create(null)   // name -> { fail:number, until:number }
function isCooling(name) {
  const h = health[name]
  if (!h) return false
  return h.fail >= CFG.failThreshold && Date.now() < h.until
}
function markOk(name) { if (health[name]) health[name].fail = 0 }
function markFail(name) {
  const h = health[name] || (health[name] = { fail: 0, until: 0 })
  h.fail += 1
  if (h.fail >= CFG.failThreshold) h.until = Date.now() + CFG.cooldown
}

// ==================== 缓存 ====================
const cache = new Map()
function cacheGet(key) {
  const hit = cache.get(key)
  if (!hit) return null
  if (Date.now() - hit.t > CFG.cacheTTL) { cache.delete(key); return null }
  return hit.url
}
function cacheSet(key, url) {
  cache.set(key, { url, t: Date.now() })
  if (cache.size > CFG.cacheMax) {
    const first = cache.keys().next().value
    cache.delete(first)
  }
}

// ==================== 可播放性预检 ====================
function precheck(url) {
  if (!CFG.enablePrecheck) return Promise.resolve(true)
  return new Promise(resolve => {
    let settled = false
    const done = v => { if (!settled) { settled = true; resolve(v) } }
    const timer = setTimeout(() => done(true), 4000) // 预检超时视为可用，不阻塞
    try {
      request(url, { method: 'GET', timeout: 3500, headers: { 'User-Agent': UA, Range: 'bytes=0-511' } }, (err, res) => {
        clearTimeout(timer)
        if (err) return done(true)
        const code = (res && res.statusCode) || 0
        if (code === 0 || code >= 400) return done(false)
        const body = res && res.body
        if (typeof body === 'string' && (/^\s*<(!doctype|html)/i.test(body) || /^\s*\{/.test(body))) return done(false)
        done(true)
      })
    } catch (e) { clearTimeout(timer); done(true) }
  })
}

// ==================== 单链路执行 ====================
async function runLink(link, ctx) {
  const url = link.build(ctx)
  // opts 可选：{ method, body, headers } —— 供 POST form 类链路使用；
  // 未声明时 method 回退 GET，行为与旧版一致。
  const o = (typeof link.opts === 'function' ? link.opts(ctx) : link.opts) || {}
  const body = await httpGet(url, {
    method: o.method,
    body: o.body,
    headers: Object.assign({}, link.headers || {}, o.headers || {}),
    timeout: CFG.reqTimeout,
  })
  const direct = link.parse ? link.parse(body, ctx) : pickUrl(body)
  if (!isLikelyAudio(direct)) throw new Error('未取到直链')
  if (!(await precheck(direct))) throw new Error('直链不可播放')
  return direct
}

// ==================== 调度：优先级并发 + 串行兜底 ====================
async function getUrl(platform, musicInfo, requestedQuality) {
  const qualitys = PLATFORM_QUALITY[platform]
  if (!qualitys) throw new Error('不支持的平台: ' + platform)
  const q = selectQuality(requestedQuality, qualitys)
  const id = getSongId(platform, musicInfo)
  const name = getSongName(musicInfo)
  const singer = getSinger(musicInfo)
  if (!id && platform !== 'mg') throw new Error('缺少歌曲 ID')
  if (!name && platform === 'mg') throw new Error('缺少歌曲名')

  const ctx = { id, name, singer, q, platform, hires: HIRES.has(String(requestedQuality || '').toLowerCase()) }

  const ck = platform + ':' + id + ':' + q
  const cached = cacheGet(ck)
  if (cached) return cached

  let links = (CHAIN[platform] || []).filter(l => !isCooling(l.name))
  // 高音质请求时把 hiresOnly 链路提前
  if (ctx.hires) {
    links = links.filter(l => l.hiresOnly).concat(links.filter(l => !l.hiresOnly))
  } else {
    links = links.filter(l => !l.hiresOnly) // 非高音质不浪费请求在纯无损链路上
  }
  if (!links.length) links = (CHAIN[platform] || []).slice()

  const errors = []
  const batch = links.slice(0, CFG.concurrent)
  if (batch.length) {
    const results = await Promise.allSettled(batch.map(l =>
      runLink(l, ctx).then(u => { markOk(l.name); return { link: l, url: u } })
    ))
    // 严格按数组顺序取首个成功者，尊重链路优先级
    for (let i = 0; i < results.length; i++) {
      const r = results[i]
      if (r.status === 'fulfilled') { cacheSet(ck, r.value.url); return r.value.url }
      markFail(batch[i].name)
      errors.push(batch[i].name + ':' + ((r.reason && r.reason.message) || '失败'))
    }
  }
  // 串行兜底剩余链路
  for (const l of links.slice(CFG.concurrent)) {
    try {
      const u = await runLink(l, ctx)
      markOk(l.name)
      cacheSet(ck, u)
      return u
    } catch (e) {
      markFail(l.name)
      errors.push(l.name + ':' + (e.message || '失败'))
    }
  }
  throw new Error('全部链路失败 → ' + errors.join(' | '))
}

// ==================== 注册 ====================
const sourceConfig = {}
Object.keys(PLATFORM_QUALITY).forEach(p => {
  sourceConfig[p] = {
    name: PLATFORM_NAMES[p],
    type: 'music',
    actions: ['musicUrl'],
    qualitys: PLATFORM_QUALITY[p],
  }
})

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== 'musicUrl') return Promise.reject(new Error('action not support'))
  if (!sourceConfig[source]) return Promise.reject(new Error('source not support'))
  const musicInfo = info && info.musicInfo
  if (!musicInfo) return Promise.reject(new Error('请求参数不完整'))
  return getUrl(source, musicInfo, (info && info.type) || '128k')
})

send(EVENT_NAMES.inited, { openDevTools: false, sources: sourceConfig })

console.log('1010🎵音源 v1.2.0 已加载 —— 平台: wy/tx/kw/kg/mg')

/* ===== END q1010 ===== */
    },
  },
  {
    id: "yuningxi",
    name: "玉宁熙-Pro",
    fn: function (globalThis, document) {
/* ===== BEGIN yuningxi (玉宁熙-Pro) ===== */
/*!
 * @name lx-玉宁熙-Pro
 * @description 禁止批量下载 2秒内最多4次请求
 * @version v1.2.5
 * @author ynx(2363768762)
 * 交流群822317725
 * 最后更新 2026.8.23 适配lxmusic 双端通用
 * 公益音源,切勿批量下载
 * 限流配置 2秒内最多4次请求 会影响测试音源音质 没事就不要点了
 * Tips:
 * 1.QQ音乐接口没有hires和atmos音质 会自动降级flac
 * 2.QQ接口来自第三方API
 * 3.网易接口来自IKUN音源
 * 4.酷我接口来自车机
 * 5.酷狗接口来自星海音源
 * 6.咪咕接口由云汀提供
 */
// ===================== 配置区 =====================
const DEV_LOG = false; // 日志开关（生产环境建议关闭）
const YuNingXi = ''; //不要填  apikey可能会更换 留意群通知
const CACHE_TTL = 1000 * 60 * 20; // 缓存20分钟
// ====================音源不要外传====================
// ====================音源不要外传====================
// ====================音源不要外传====================

// =================== 玉宁熙666 ===================
(function(n,r){const 玉宁熙666nJ={n:'0x6e8',r:'0x864',F:'0x899',W:'XfK[',f:'0x749',z:'0x5ab',q:'0x72e',N:'WwC*',t:0x505,G:'0x577',e:0x435,Z:'TMav',P:'0x5aa',T:'0x5bf',S:'0x69b',D:'Xq9V',i:'0xee',w:'0x173',h:0xa6,H:0x70,c:0x29a,M:0x23,x:'0xbc',m:'0x142',Q:0x23d,B:'0x20e',s:0x268,g:'0x175',d:0xe4,X:'0x1c9',b:'0x44',E:'0x174',u:'0x50e',o:0x3a7,L:'0x4f0',v:'PbsC',O:0x3e,y:0xc3,I:'0x134',j:'0x38'},玉宁熙666na={n:0x2bb},玉宁熙666nY={n:'0x36d'};function a(n,r,F,W){return 玉宁熙666r(W- -玉宁熙666nY.n,r);}function Y(n,r,F,W){return 玉宁熙666F(n-玉宁熙666na.n,W);}const F=n();while(!![]){try{const W=parseInt(Y(玉宁熙666nJ.n,玉宁熙666nJ.r,玉宁熙666nJ.F,玉宁熙666nJ.W))/(0x322+-0x1*0x1425+0x1104)+parseInt(Y(玉宁熙666nJ.f,玉宁熙666nJ.z,玉宁熙666nJ.q,玉宁熙666nJ.N))/(0x866+0x8b*-0x28+0xd54)*(-parseInt(Y(玉宁熙666nJ.t,玉宁熙666nJ.G,玉宁熙666nJ.e,玉宁熙666nJ.Z))/(0x13*0x11b+-0x1*-0xfa7+-0x24a5))+parseInt(Y(玉宁熙666nJ.P,玉宁熙666nJ.T,玉宁熙666nJ.S,玉宁熙666nJ.D))/(0x2139+0x1d74+-0x3ea9*0x1)+-parseInt(a(-玉宁熙666nJ.i,-玉宁熙666nJ.w,-玉宁熙666nJ.h,-玉宁熙666nJ.H))/(-0x1c*0x94+0xc2e+-0x407*-0x1)+-parseInt(a(-玉宁熙666nJ.c,-玉宁熙666nJ.M,-玉宁熙666nJ.x,-玉宁熙666nJ.m))/(-0x31b+-0x45b+0x2*0x3be)*(parseInt(a(-玉宁熙666nJ.Q,-玉宁熙666nJ.B,-玉宁熙666nJ.s,-玉宁熙666nJ.g))/(-0x3b2*-0x5+-0x1*-0x1a7b+0x2*-0x1677))+-parseInt(a(-玉宁熙666nJ.d,-玉宁熙666nJ.X,-玉宁熙666nJ.b,-玉宁熙666nJ.E))/(0x2126+-0x6*-0x5b4+0x1672*-0x3)+-parseInt(Y(玉宁熙666nJ.u,玉宁熙666nJ.o,玉宁熙666nJ.L,玉宁熙666nJ.v))/(-0x5*-0x325+0xf93+-0x1f43)*(-parseInt(a(-玉宁熙666nJ.O,玉宁熙666nJ.y,-玉宁熙666nJ.I,-玉宁熙666nJ.j))/(-0x1993+-0x1*-0x2486+0x85*-0x15));if(W===r)break;else F['push'](F['shift']());}catch(f){F['push'](F['shift']());}}}(玉宁熙666n,0xf6ce6+0x3f127+-0x8edfb));if(!globalThis['lx'])throw new Error(玉宁熙666J(0x3a,'TfKC',0x1af,0x64)+玉宁熙666J('0x265','GLgb','0x3b6',0x2eb));const {EVENT_NAMES,request,on,send,currentScriptInfo,env}=globalThis['lx'],isMobile=env===玉宁熙666J(0x1b7,'9FY)',0x22f,'0x23e'),devLog=(...r)=>{const 玉宁熙666nA={n:'0x68f',r:0x657,F:0x613,W:'0x508',f:'0x42c',z:'0x1f1',q:0x40f,N:0x394,t:'Gr1s',G:'0x437',e:'0x3ab',Z:0x39e,P:'faMn',T:'0x4d',S:'0x91',D:'0x1a7'},玉宁熙666nK={n:0x163},玉宁熙666np={n:0x18a,r:0x193,F:'0x19f'},F={};F[p(玉宁熙666nA.n,玉宁熙666nA.r,玉宁熙666nA.F,玉宁熙666nA.W)]=p(玉宁熙666nA.f,玉宁熙666nA.z,玉宁熙666nA.q,玉宁熙666nA.N)+'V]';const W=F;function K(n,r,F,W){return 玉宁熙666J(n-玉宁熙666np.n,n,F-玉宁熙666np.r,W-玉宁熙666np.F);}function p(n,r,F,W){return 玉宁熙666r(W-玉宁熙666nK.n,F);}if(DEV_LOG)console[K(玉宁熙666nA.t,玉宁熙666nA.G,玉宁熙666nA.e,玉宁熙666nA.Z)](W[K(玉宁熙666nA.P,玉宁熙666nA.T,玉宁熙666nA.S,玉宁熙666nA.D)],...r);},IP_LIMIT_MAP=new Map(),checkIpLimit=()=>{const 玉宁熙666r9={n:0x2d9,r:0x253,F:'0x2cc',W:'0x408',f:'0x3bf',z:0x3cf,q:'^LVX',N:0x49b,t:'0x5e1',G:0x2f3,e:0x479,Z:'0x4d4',P:0x4f5,T:0x351,S:'0x384',D:'0x2f1',i:'0x2d2',w:0x2ea,h:'%1Id',H:0x24f,c:0x4b2,M:0x421,x:'faMn',m:'0x389',Q:0x209,B:0x8a,s:'*Wf^',g:'0x1fc',d:0x2cf,X:'0x22f',b:'seb)',E:0x200,u:'0x334',o:0x3e9,L:'C$J7',v:0x23c,O:0x537,y:'0x49d',I:0x54f,j:0x59b,V:0x135,k:'0x1f0',C:0x2ae,R:'0x42f',J:'0x296',nH:0x25b,nY:0x330,na:0x44b,nJ:0x42d,np:0x3d4,nK:'9FY)',nA:0x3c3,nl:'0x443',nU:'0x66e',r0:0x4bc,r1:'0x572',r2:0x4b5,r3:'0x2c9',r4:'PbsC',r5:'0x447',r6:0x2c8,r7:'0x9a',r8:'XfK[',r9:'0x241',rn:'0x2fb',rr:'0x4c8',rF:'0x3f3',rW:'0x3f0',rf:0x4c8,rz:'0x4aa',rq:0x493,rN:0x62b,rt:0x30b,rG:'0x3f9',re:'0x263',rZ:'0x2b7',rP:0x3e1,rT:0x4fa,rS:'0x46d',rD:0x31a,ri:'0x2b2',rw:'0x329',rh:'0x3d5',rH:0x315,rc:0x413,rM:'0x48d',rx:0x517,rm:0x380,rQ:0x5d3,rB:0x423,rs:'0x2d9',rg:0x229,rd:0x124,rX:0x2ba,rb:'0x428',rE:'0x1e8',ru:'0x1c1',ro:'8pFp',rL:0x257,rv:0x509,rO:'C#NM',ry:'0x3b5',rI:'0x583',rj:0x58b,rV:'macp',rk:'0x3f7',rC:0x35d,rR:'0x32f',rY:'LXSI',ra:'0x1ed',rJ:0x356,rp:'0x3f1',rK:'0x506',rA:0x67f,rl:0x408,rU:0x3a2,F0:'0x2b5',F1:0x352,F2:0x394,F3:0x201,F4:0x2f2,F5:0x1e0,F6:0x25d,F7:'0x2ae',F8:'0x3ea',F9:0xdb,Fn:0x153,Fr:0x28b,FF:'0x20c',FW:'0x287',Ff:'0x2ed',Fz:'0wrE',Fq:0x255,FN:'0x28f',Ft:0x2de,FG:']NCs',Fe:'0x29d',FZ:0x1e2,FP:'0x2ca',FT:0x2be,FS:'0x2b0',FD:'0x197',Fi:0x3ab,Fw:'0x266',Fh:0x45c,FH:0x392,Fc:'y1od',FM:'0x3dc',Fx:0x451,Fm:'0x3f5',FQ:'0x42b'},玉宁熙666r8={n:0x9b},玉宁熙666r7={n:'0xba',r:0x1ce,F:'0x1a4'},r={'DTHDF':A(玉宁熙666r9.n,玉宁熙666r9.r,玉宁熙666r9.F,玉宁熙666r9.W)+'V]','qpbnO':function(N,t){return N(t);},'yJaYA':function(N,t){return N(t);},'stHNA':l(玉宁熙666r9.f,玉宁熙666r9.z,玉宁熙666r9.q,玉宁熙666r9.N),'CrYOG':function(N,t){return N===t;},'FaUUG':A(玉宁熙666r9.t,玉宁熙666r9.G,玉宁熙666r9.e,玉宁熙666r9.Z),'llXBd':function(N,t){return N>t;},'SNZNL':function(N,t){return N+t;},'BsFYS':function(N,t){return N*t;},'ylshT':function(N,t){return N>t;},'mmwPk':function(N,t){return N===t;},'FcDiW':A(玉宁熙666r9.P,玉宁熙666r9.T,玉宁熙666r9.S,玉宁熙666r9.D),'BecYs':l(玉宁熙666r9.i,玉宁熙666r9.w,玉宁熙666r9.h,玉宁熙666r9.H),'NMlqg':function(N,t){return N<t;},'gWdHq':l(玉宁熙666r9.c,玉宁熙666r9.M,玉宁熙666r9.x,玉宁熙666r9.m),'ZaLBf':l(玉宁熙666r9.Q,玉宁熙666r9.B,玉宁熙666r9.s,玉宁熙666r9.g)},F=r[l(玉宁熙666r9.d,玉宁熙666r9.X,玉宁熙666r9.b,玉宁熙666r9.E)];function l(n,r,F,W){return 玉宁熙666J(n-玉宁熙666r7.n,F,F-玉宁熙666r7.r,W-玉宁熙666r7.F);}function A(n,r,F,W){return 玉宁熙666r(F-玉宁熙666r8.n,n);}const W=Date[l(玉宁熙666r9.u,玉宁熙666r9.o,玉宁熙666r9.L,玉宁熙666r9.v)]();for(const [N,t]of IP_LIMIT_MAP[A(玉宁熙666r9.O,玉宁熙666r9.y,玉宁熙666r9.I,玉宁熙666r9.j)]()){if(r[A(玉宁熙666r9.V,玉宁熙666r9.k,玉宁熙666r9.C,玉宁熙666r9.R)](r[A(玉宁熙666r9.J,玉宁熙666r9.nH,玉宁熙666r9.nY,玉宁熙666r9.na)],r[l(玉宁熙666r9.nJ,玉宁熙666r9.np,玉宁熙666r9.nK,玉宁熙666r9.nA)])){if(r[A(玉宁熙666r9.nl,玉宁熙666r9.nU,玉宁熙666r9.r0,玉宁熙666r9.r1)](W,t[l(玉宁熙666r9.r2,玉宁熙666r9.r3,玉宁熙666r9.r4,玉宁熙666r9.r5)]))IP_LIMIT_MAP[l(玉宁熙666r9.r6,玉宁熙666r9.r7,玉宁熙666r9.r8,玉宁熙666r9.r9)](N);}else return r;}const f=r[A(玉宁熙666r9.rn,玉宁熙666r9.rr,玉宁熙666r9.rF,玉宁熙666r9.rW)](W,r[A(玉宁熙666r9.rf,玉宁熙666r9.rz,玉宁熙666r9.rq,玉宁熙666r9.rN)](-0x15fb+0x265a+-0x105d,0xb46+0x1*0x239f+-0x2afd*0x1)),z=IP_LIMIT_MAP[A(玉宁熙666r9.rt,玉宁熙666r9.rG,玉宁熙666r9.re,玉宁熙666r9.rZ)](F);if(!z||r[A(玉宁熙666r9.rP,玉宁熙666r9.rT,玉宁熙666r9.rS,玉宁熙666r9.rD)](W,z[A(玉宁熙666r9.ri,玉宁熙666r9.rw,玉宁熙666r9.rh,玉宁熙666r9.rH)])){if(r[A(玉宁熙666r9.rc,玉宁熙666r9.m,玉宁熙666r9.rM,玉宁熙666r9.rx)](r[A(玉宁熙666r9.rm,玉宁熙666r9.rQ,玉宁熙666r9.rB,玉宁熙666r9.rs)],r[A(玉宁熙666r9.rg,玉宁熙666r9.rd,玉宁熙666r9.rX,玉宁熙666r9.rb)])){if(W)f[l(玉宁熙666r9.rE,玉宁熙666r9.ru,玉宁熙666r9.ro,玉宁熙666r9.rL)](zNgMmR[l(玉宁熙666r9.rv,玉宁熙666r9.rg,玉宁熙666r9.rO,玉宁熙666r9.ry)],...z);}else{const G={};return G[l(玉宁熙666r9.rI,玉宁熙666r9.rj,玉宁熙666r9.rV,玉宁熙666r9.rk)]=0x1,G[l(玉宁熙666r9.rC,玉宁熙666r9.rR,玉宁熙666r9.rY,玉宁熙666r9.ra)]=f,IP_LIMIT_MAP[A(玉宁熙666r9.rJ,玉宁熙666r9.rp,玉宁熙666r9.rK,玉宁熙666r9.rA)](F,G),!![];}}if(r[A(玉宁熙666r9.rl,玉宁熙666r9.rU,玉宁熙666r9.F0,玉宁熙666r9.F1)](z[l(玉宁熙666r9.F2,玉宁熙666r9.F3,玉宁熙666r9.r8,玉宁熙666r9.F4)],-0x26c6+-0x19*-0x8e+0x2*0xc76)){if(r[A(玉宁熙666r9.F5,玉宁熙666r9.F6,玉宁熙666r9.F7,玉宁熙666r9.F8)](r[A(玉宁熙666r9.F9,玉宁熙666r9.Fn,玉宁熙666r9.Fr,玉宁熙666r9.FF)],r[l(玉宁熙666r9.FW,玉宁熙666r9.Ff,玉宁熙666r9.Fz,玉宁熙666r9.Fq)])){r[l(玉宁熙666r9.FN,玉宁熙666r9.Ft,玉宁熙666r9.FG,玉宁熙666r9.Fe)](N,t);if(G)return r[A(玉宁熙666r9.FZ,玉宁熙666r9.FP,玉宁熙666r9.FT,玉宁熙666r9.FS)](e,Z);r[l(玉宁熙666r9.FD,玉宁熙666r9.Fi,玉宁熙666r9.r8,玉宁熙666r9.Fw)](P,T);}else return z[l(玉宁熙666r9.Fh,玉宁熙666r9.FH,玉宁熙666r9.Fc,玉宁熙666r9.FM)]+=0x1d59*0x1+0x1e0a+-0x3b62,IP_LIMIT_MAP[l(玉宁熙666r9.Fx,玉宁熙666r9.Fm,玉宁熙666r9.r4,玉宁熙666r9.FQ)](F,z),!![];}return![];},URL_CACHE=new Map(),getCache=r=>{const 玉宁熙666rf={n:0x25e,r:0x33c,F:'0x14d',W:0x2a4,f:'0x321',z:0x224,q:0x49b,N:0x302,t:'0x1d8',G:'0x179',e:'0x1c',Z:'0x196',P:0x1f,T:'macp',S:'0x197',D:0xf1,i:'0x2fa',w:'seb)',h:0x193,H:0x1fd,c:0x2e4,M:0x2d6,x:0x1ff,m:'0x89',Q:'097#',B:'0x11b',s:0x1c3,g:0x382,d:0x20a,X:0x3cf,b:'0x324',E:0x271,u:0x2d,o:0x120,L:0x307,v:'%1Id',O:0x1f2,y:0x1dc,I:'0x310',j:0x136,V:0x33d,k:0x196,C:0x381,R:'0x3b1',J:0x20b,nH:0x2f6,nY:0x286,na:'0x22',nJ:0x295,np:0x1cf,nK:0x117,nA:'dXM)',nl:0x8c,nU:0xd7,r0:'0x398',r1:'0x2e4',r2:0x343,r3:0x24b},玉宁熙666rW={n:0x16},玉宁熙666rF={n:'0x166',r:0x123,F:0x46},F={};F[U(玉宁熙666rf.n,玉宁熙666rf.r,玉宁熙666rf.F,玉宁熙666rf.W)]=function(q,N){return q>N;},F[U(玉宁熙666rf.f,玉宁熙666rf.z,玉宁熙666rf.q,玉宁熙666rf.N)]=function(q,N){return q===N;},F[U(玉宁熙666rf.t,玉宁熙666rf.G,-玉宁熙666rf.e,玉宁熙666rf.Z)]=n0(玉宁熙666rf.P,玉宁熙666rf.T,玉宁熙666rf.S,玉宁熙666rf.D);function n0(n,r,F,W){return 玉宁熙666J(n-玉宁熙666rF.n,r,F-玉宁熙666rF.r,W- -玉宁熙666rF.F);}const W=F;function U(n,r,F,W){return 玉宁熙666r(W- -玉宁熙666rW.n,F);}const f=URL_CACHE[n0(玉宁熙666rf.i,玉宁熙666rf.w,玉宁熙666rf.h,玉宁熙666rf.H)](r);if(!f)return null;if(W[U(玉宁熙666rf.c,玉宁熙666rf.M,玉宁熙666rf.x,玉宁熙666rf.W)](Date[n0(玉宁熙666rf.m,玉宁熙666rf.Q,玉宁熙666rf.B,玉宁熙666rf.s)](),f[U(玉宁熙666rf.g,玉宁熙666rf.d,玉宁熙666rf.X,玉宁熙666rf.b)])){if(W[n0(玉宁熙666rf.E,玉宁熙666rf.Q,-玉宁熙666rf.u,玉宁熙666rf.o)](W[n0(玉宁熙666rf.L,玉宁熙666rf.v,玉宁熙666rf.O,玉宁熙666rf.y)],W[U(玉宁熙666rf.I,玉宁熙666rf.j,玉宁熙666rf.V,玉宁熙666rf.k)]))return URL_CACHE[U(玉宁熙666rf.C,玉宁熙666rf.R,玉宁熙666rf.J,玉宁熙666rf.nH)](r),null;else W=f[U(玉宁熙666rf.nY,玉宁熙666rf.na,玉宁熙666rf.nJ,玉宁熙666rf.np)](z[n0(玉宁熙666rf.nK,玉宁熙666rf.nA,玉宁熙666rf.nl,玉宁熙666rf.nU)]);}return f[U(玉宁熙666rf.r0,玉宁熙666rf.r1,玉宁熙666rf.r2,玉宁熙666rf.r3)];},setCache=(r,F)=>{const 玉宁熙666rt={n:'0x661',r:0x6c6,F:'0x56b',W:'0x659',f:'0x783',z:0x92d,q:'0x722',N:'Gr1s',t:'0x54b',G:'0x5b0',e:'0x571',Z:'@1#z',P:0x628,T:0x61a,S:'0x7ab',D:0x5c4},玉宁熙666rN={n:'0x31e'},玉宁熙666rz={n:'0x97',r:'0x1e',F:0x4ab};function n2(n,r,F,W){return 玉宁熙666J(n-玉宁熙666rz.n,W,F-玉宁熙666rz.r,n-玉宁熙666rz.F);}const W={};W[n1(玉宁熙666rt.n,玉宁熙666rt.r,玉宁熙666rt.F,玉宁熙666rt.W)]=function(z,q){return z+q;};function n1(n,r,F,W){return 玉宁熙666r(r-玉宁熙666rN.n,F);}const f=W;URL_CACHE[n2(玉宁熙666rt.f,玉宁熙666rt.z,玉宁熙666rt.q,玉宁熙666rt.N)](r,{'data':F,'expire':f[n2(玉宁熙666rt.t,玉宁熙666rt.G,玉宁熙666rt.e,玉宁熙666rt.Z)](Date[n1(玉宁熙666rt.P,玉宁熙666rt.T,玉宁熙666rt.S,玉宁熙666rt.D)](),CACHE_TTL)});},httpFetch=(n,r={})=>new Promise((F,W)=>{const 玉宁熙666rp={n:0x1a4,r:0x151,F:'0xda',W:0x2b,f:0x18d,z:'0x118',q:0x2a7,N:'0x173',t:'0x166',G:'0x15',e:0x1,Z:'SIWj',P:0x2d1,T:0x183,S:0x3f5,D:'d!&J',i:'0x313',w:'0x27a',h:'0x267',H:'4M%[',c:0x2a2,M:0x150,x:0xf1,m:'Gr1s',Q:0xfb,B:0x8e,s:'0x88',g:0x1e7,d:0x211,X:'0xdb',b:'0xa2',E:'0x52',u:0x3,o:0x19,L:0x148,v:0x102,O:'0x2d4',y:0x154,I:'0x142',j:'0x4a',V:'0x27f',k:0x3fb,C:0x109,R:'XfK[',J:'0x173',nH:'0x47',nY:'0x3b',na:'0xd2',nJ:'0x21f',np:0x237,nK:'0x1f9',nA:'(QBM',nl:'0xc1',nU:'0xd4',r0:'0x10a',r1:0x56,r2:0x38,r3:'0x13c',r4:'0x4c',r5:'0wrE',r6:0x82,r7:'0xe7',r8:'0x8a',r9:0x1ca,rn:0x75,rr:0x42,rF:0xcf,rW:'0x1f0',rf:0x21a,rz:'0x23d',rq:'0x2fb',rN:'tQhR',rt:'0x2b5',rG:0x3b3,re:0x15f,rZ:'Xq9V',rP:'0x7b',rT:'0xf1',rS:0x12a,rD:'0xc1'},玉宁熙666rJ={n:'4M%[',r:'0x10b',F:0xa1,W:'0xa7',f:'0x2b',z:0x15a,q:0xcc,N:0x22,t:'p6$m',G:0x19c,e:'0x195',Z:'0x5',P:0x120,T:0x122,S:'0x117',D:'0x131',i:'Xq9V',w:0x271,h:'0xc1',H:'0x146',c:')ieN',M:0x106,x:0x86,m:0x5b,Q:'C#NM',B:0x75,s:'0x11',g:0xde,d:'0wrE',X:0x2e,b:'0xeb',E:'0x166',u:'9FY)',o:0x1a4,L:'0x10f',v:'0x76',O:'0xf4',y:0x1cd,I:0x3b,j:'0xaa'},玉宁熙666ra={n:'0x12e',r:0x19b,F:'0x19a'},玉宁熙666rY={n:0x23,r:'0x107',F:'0x1c5'},玉宁熙666rR={n:'0x1e2',r:0xf3,F:'0x12',W:'0x83',f:'0x72',z:'0xc',q:'0x4c',N:'0x27',t:'0x4f2',G:'g#Bc',e:'0x393',Z:'0x345',P:'0x135',T:'#hg(',S:'0x10a',D:'0x59',i:'0x5a',w:'0x73',h:0x1ed,H:0x166,c:'0xf0',M:0xeb,x:0x1c4,m:0x42,Q:0x1d7,B:'PbsC',s:'0x1b6',g:0x197,d:'BqVL',X:0x17e,b:0x293,E:0x2f,u:'0x5e',o:0x245,L:'0xcf',v:'0x283',O:0x18d,y:0x2f6,I:0x1d6,j:0x1b,V:0xa8,k:'0x1a2',C:0xe2,R:0x194,J:0x1b0,nH:0x6c,nY:0x47,na:'0x2e0',nJ:'iON&',np:'0x3dc',nK:0x303,nA:'0x41b',nl:'8pFp',nU:0x451,r0:0x461,r1:'0x24a',r2:'WFf6',r3:'0x15b',r4:0x1f9},玉宁熙666ru={n:0x5,r:0x1f4,F:'0xe9'},玉宁熙666rX={n:'0x61d',r:'0x72a',F:0x64c,W:0x65e},玉宁熙666rg={n:0x7e3,r:'0x671',F:0x85b,W:'0x96c'},玉宁熙666rc={n:'0x3d',r:0x177,F:'0x43'},玉宁熙666rG={n:0x35c};function n3(n,r,F,W){return 玉宁熙666r(r- -玉宁熙666rG.n,n);}const f={'DOQtz':function(t,G){return t(G);},'LVIJa':function(t){return t();},'QRlfU':function(t,G){return t(G);},'xtUPP':function(t,G,e){return t(G,e);},'lOcOE':function(t,G,e,Z){return t(G,e,Z);},'chaBi':function(t,G){return t!==G;},'vgSHl':n3(玉宁熙666rp.n,玉宁熙666rp.r,玉宁熙666rp.F,玉宁熙666rp.W),'ADDlr':n3(玉宁熙666rp.f,玉宁熙666rp.z,玉宁熙666rp.q,玉宁熙666rp.N),'ZdRDS':function(t,G){return t===G;},'yKswA':n4(玉宁熙666rp.t,-玉宁熙666rp.G,玉宁熙666rp.e,玉宁熙666rp.Z),'ksYsr':function(t,G){return t(G);},'AJzjx':function(t){return t();},'sacOh':n4(玉宁熙666rp.P,玉宁熙666rp.T,玉宁熙666rp.S,玉宁熙666rp.D),'viUAG':n4(玉宁熙666rp.i,玉宁熙666rp.w,玉宁熙666rp.h,玉宁熙666rp.H),'QQVjG':function(t,G,e){return t(G,e);}};if(!f[n4(玉宁熙666rp.c,玉宁熙666rp.M,玉宁熙666rp.x,玉宁熙666rp.m)](checkIpLimit)){if(f[n3(-玉宁熙666rp.Q,玉宁熙666rp.B,-玉宁熙666rp.s,玉宁熙666rp.g)](f[n3(-玉宁熙666rp.d,-玉宁熙666rp.X,玉宁熙666rp.b,玉宁熙666rp.E)],f[n3(玉宁熙666rp.u,玉宁熙666rp.o,-玉宁熙666rp.L,-玉宁熙666rp.v)]))f[n3(玉宁熙666rp.O,玉宁熙666rp.y,玉宁熙666rp.I,-玉宁熙666rp.j)](f,new z(n4(玉宁熙666rp.V,玉宁熙666rp.k,玉宁熙666rp.C,玉宁熙666rp.R)+q+n3(-玉宁熙666rp.J,-玉宁熙666rp.nH,玉宁熙666rp.nY,-玉宁熙666rp.na)+N));else return f[n4(玉宁熙666rp.nJ,玉宁熙666rp.np,玉宁熙666rp.nK,玉宁熙666rp.nA)](W,new Error(n3(-玉宁熙666rp.nl,-玉宁熙666rp.nU,-玉宁熙666rp.r0,-玉宁熙666rp.r1)+n4(玉宁熙666rp.r2,-玉宁熙666rp.r3,玉宁熙666rp.r4,玉宁熙666rp.r5)+n3(-玉宁熙666rp.r6,-玉宁熙666rp.r7,玉宁熙666rp.r8,-玉宁熙666rp.r9)+n3(-玉宁熙666rp.rn,玉宁熙666rp.rr,-玉宁熙666rp.rF,玉宁熙666rp.rW)));}function n4(n,r,F,W){return 玉宁熙666J(n-玉宁熙666rc.n,W,F-玉宁熙666rc.r,n-玉宁熙666rc.F);}const z=r[n4(玉宁熙666rp.rf,玉宁熙666rp.rz,玉宁熙666rp.rq,玉宁熙666rp.rN)]||-0x2dad+0x2d9f+-0x1*-0x1f4e,q=f[n4(玉宁熙666rp.rt,玉宁熙666rp.rG,玉宁熙666rp.re,玉宁熙666rp.rZ)](setTimeout,()=>{const 玉宁熙666rC={n:'0x129',r:'0x170',F:'0x205',W:0x15f,f:0x1a3,z:'0x2a1',q:0x1c8,N:'0x34c',t:'0xbe',G:0x211,e:'0x260',Z:0xd2},玉宁熙666rI={n:'faMn',r:0x3e0,F:'0x2da',W:'0x492'},玉宁熙666rE={n:'0x92e',r:0x958,F:'%1Id',W:'0x876'},玉宁熙666rb={n:'0x3a2'},玉宁熙666rd={n:'0x1c9'},玉宁熙666rB={n:0x96,r:0xec,F:0xaf,W:'0x1e1'},玉宁熙666rQ={n:0x11f},玉宁熙666rm={n:'0x216',r:0x3c0,F:0x2d0,W:0x1fc},玉宁熙666rx={n:'0x29a'},玉宁熙666rM={n:'0xdc',r:'0x60',F:0x1b8};function nr(n,r,F,W){return n4(F-玉宁熙666rM.n,r-玉宁熙666rM.r,F-玉宁熙666rM.F,r);}const t={'GJQjv':function(e,Z){function n5(n,r,F,W){return 玉宁熙666r(n- -玉宁熙666rx.n,W);}return f[n5(玉宁熙666rm.n,玉宁熙666rm.r,玉宁熙666rm.F,玉宁熙666rm.W)](e,Z);},'TECAI':function(e){function n6(n,r,F,W){return 玉宁熙666r(r- -玉宁熙666rQ.n,F);}return f[n6(-玉宁熙666rB.n,玉宁熙666rB.r,-玉宁熙666rB.F,玉宁熙666rB.W)](e);},'issBe':function(e,Z){const 玉宁熙666rs={n:'0x391'};function n7(n,r,F,W){return 玉宁熙666r(n-玉宁熙666rs.n,F);}return f[n7(玉宁熙666rg.n,玉宁熙666rg.r,玉宁熙666rg.F,玉宁熙666rg.W)](e,Z);},'EKKtK':function(e,Z,P){function n8(n,r,F,W){return 玉宁熙666r(W-玉宁熙666rd.n,F);}return f[n8(玉宁熙666rX.n,玉宁熙666rX.r,玉宁熙666rX.F,玉宁熙666rX.W)](e,Z,P);},'fwejv':function(e,Z,P,T){function n9(n,r,F,W){return 玉宁熙666F(W-玉宁熙666rb.n,F);}return f[n9(玉宁熙666rE.n,玉宁熙666rE.r,玉宁熙666rE.F,玉宁熙666rE.W)](e,Z,P,T);}};function nn(n,r,F,W){return n3(r,W-玉宁熙666ru.n,F-玉宁熙666ru.r,W-玉宁熙666ru.F);}if(f[nn(玉宁熙666rR.n,玉宁熙666rR.r,-玉宁熙666rR.F,玉宁熙666rR.W)](f[nn(-玉宁熙666rR.f,-玉宁熙666rR.z,玉宁熙666rR.q,-玉宁熙666rR.N)],f[nr(玉宁熙666rR.t,玉宁熙666rR.G,玉宁熙666rR.e,玉宁熙666rR.Z)]))f[nr(玉宁熙666rR.P,玉宁熙666rR.T,玉宁熙666rR.S,玉宁熙666rR.D)](W,new Error(nn(玉宁熙666rR.i,玉宁熙666rR.w,玉宁熙666rR.h,玉宁熙666rR.H)+z+nn(玉宁熙666rR.c,玉宁熙666rR.M,-玉宁熙666rR.x,-玉宁熙666rR.m)+n));else{const 玉宁熙666rV={n:'0x535',r:'9FY)',F:0x3c9,W:0x343,f:0x1fd,z:'%1Id',q:'0x352',N:0x3fb,t:'0xf6',G:0x212,e:'0x170'},玉宁熙666rj={n:0x14e,r:0xe7,F:'0xc8'},玉宁熙666ry={n:'0x102',r:0x97,F:0x199},玉宁熙666rO={n:'4M%[',r:'0x385',F:0x321,W:'0x1d2'},玉宁熙666rL={n:0xbb,r:0x169,F:'0xc5',W:0x32},玉宁熙666ro={n:'0x92',r:'0xc9',F:'0x1f4'},e={'Alcae':function(T,S){function nF(n,r,F,W){return nn(n-玉宁熙666ro.n,W,F-玉宁熙666ro.r,n-玉宁熙666ro.F);}return lYBRak[nF(玉宁熙666rL.n,玉宁熙666rL.r,-玉宁熙666rL.F,玉宁熙666rL.W)](T,S);},'iLeVl':function(T,S){const 玉宁熙666rv={n:0x33,r:0x223,F:0x85};function nW(n,r,F,W){return nr(n-玉宁熙666rv.n,n,F-玉宁熙666rv.r,W-玉宁熙666rv.F);}return lYBRak[nW(玉宁熙666rO.n,玉宁熙666rO.r,玉宁熙666rO.F,玉宁熙666rO.W)](T,S);},'NptxJ':function(T,S){function nf(n,r,F,W){return nr(n-玉宁熙666ry.n,n,r-玉宁熙666ry.r,W-玉宁熙666ry.F);}return lYBRak[nf(玉宁熙666rI.n,玉宁熙666rI.r,玉宁熙666rI.F,玉宁熙666rI.W)](T,S);}};if(!lYBRak[nr(玉宁熙666rR.Q,玉宁熙666rR.B,玉宁熙666rR.P,玉宁熙666rR.s)](S))return lYBRak[nr(玉宁熙666rR.g,玉宁熙666rR.d,玉宁熙666rR.X,玉宁熙666rR.b)](d,new X(nn(玉宁熙666rR.E,玉宁熙666rR.u,-玉宁熙666rR.o,-玉宁熙666rR.L)+nn(-玉宁熙666rR.v,-玉宁熙666rR.O,-玉宁熙666rR.y,-玉宁熙666rR.I)+nn(-玉宁熙666rR.j,玉宁熙666rR.V,-玉宁熙666rR.k,-玉宁熙666rR.C)+nn(玉宁熙666rR.R,玉宁熙666rR.J,玉宁熙666rR.nH,玉宁熙666rR.nY)));const Z=w[nr(玉宁熙666rR.na,玉宁熙666rR.nJ,玉宁熙666rR.np,玉宁熙666rR.nK)]||-0x348b+-0x16b7+0x1*0x6a82,P=lYBRak[nr(玉宁熙666rR.nA,玉宁熙666rR.nl,玉宁熙666rR.nU,玉宁熙666rR.r0)](h,()=>{function nz(n,r,F,W){return nr(n-玉宁熙666rj.n,r,F-玉宁熙666rj.r,W-玉宁熙666rj.F);}t[nz(玉宁熙666rV.n,玉宁熙666rV.r,玉宁熙666rV.F,玉宁熙666rV.W)](Z,new P(nz(玉宁熙666rV.f,玉宁熙666rV.z,玉宁熙666rV.q,玉宁熙666rV.N)+Z+nz(玉宁熙666rV.t,玉宁熙666rV.r,玉宁熙666rV.G,玉宁熙666rV.e)+u));},Z);t[nr(玉宁熙666rR.r1,玉宁熙666rR.r2,玉宁熙666rR.r3,玉宁熙666rR.r4)](x,m,Q,(v,O)=>{const 玉宁熙666rk={n:0x10d,r:0x14a,F:0x40};e[nq(-玉宁熙666rC.n,-玉宁熙666rC.r,-玉宁熙666rC.F,-玉宁熙666rC.W)](Z,P);if(v)return e[nq(玉宁熙666rC.f,玉宁熙666rC.z,玉宁熙666rC.q,玉宁熙666rC.N)](P,v);function nq(n,r,F,W){return nn(n-玉宁熙666rk.n,F,F-玉宁熙666rk.r,n-玉宁熙666rk.F);}e[nq(-玉宁熙666rC.t,-玉宁熙666rC.G,-玉宁熙666rC.e,玉宁熙666rC.Z)](u,O);});}},z);f[n3(-玉宁熙666rp.rP,玉宁熙666rp.rT,玉宁熙666rp.rS,玉宁熙666rp.rD)](request,n,r,(t,G)=>{function nt(n,r,F,W){return n3(n,W- -玉宁熙666rY.n,F-玉宁熙666rY.r,W-玉宁熙666rY.F);}function nN(n,r,F,W){return n4(F- -玉宁熙666ra.n,r-玉宁熙666ra.r,F-玉宁熙666ra.F,n);}if(f[nN(玉宁熙666rJ.n,玉宁熙666rJ.r,玉宁熙666rJ.F,-玉宁熙666rJ.W)](f[nt(玉宁熙666rJ.f,-玉宁熙666rJ.z,-玉宁熙666rJ.q,玉宁熙666rJ.N)],f[nN(玉宁熙666rJ.t,玉宁熙666rJ.G,玉宁熙666rJ.e,-玉宁熙666rJ.Z)])){f[nt(玉宁熙666rJ.P,玉宁熙666rJ.T,玉宁熙666rJ.S,玉宁熙666rJ.D)](clearTimeout,q);if(t)return f[nN(玉宁熙666rJ.i,玉宁熙666rJ.w,玉宁熙666rJ.h,玉宁熙666rJ.H)](W,t);f[nN(玉宁熙666rJ.c,-玉宁熙666rJ.M,-玉宁熙666rJ.x,-玉宁熙666rJ.m)](F,G);}else F=W[nN(玉宁熙666rJ.Q,-玉宁熙666rJ.B,-玉宁熙666rJ.s,玉宁熙666rJ.g)][nN(玉宁熙666rJ.d,玉宁熙666rJ.X,-玉宁熙666rJ.b,-玉宁熙666rJ.E)][nN(玉宁熙666rJ.u,-玉宁熙666rJ.o,-玉宁熙666rJ.L,-玉宁熙666rJ.v)][nt(-玉宁熙666rJ.O,玉宁熙666rJ.y,-玉宁熙666rJ.I,玉宁熙666rJ.j)]();});}),httpFetchNoLimit=(n,r={})=>new Promise((F,W)=>{const 玉宁熙666FT={n:0x48f,r:0x389,F:0x228,W:'0x380',f:0x276,z:0x2b7,q:0x3fe,N:'GLgb',t:0x161,G:0x2b4,e:'0x3ed',Z:'@1#z',P:0x752,T:0x5ed,S:0x6ff,D:'0x5bf',i:'0x2e3',w:'0x2a0',h:'0x25c',H:'097#',c:'0x551',M:0x56f,x:'0x56b',m:'0x4d6',Q:'0x32c',B:0x48c,s:0x55b,g:'Ts9&',d:0x5ed,X:0x56c,b:'0x4c4',E:'0x67f',u:'0x4d0',o:'0x39a',L:0x370,v:'8pFp',O:0x37f,y:'0x47f',I:'0x395',j:'9FY)',V:'0x681',k:'0x599',C:0x598,R:'LXSI',J:0x3b1,nH:0x451,nY:'0x4aa',na:'4M%['},玉宁熙666FP={n:'LXSI',r:0xa5,F:'0xdf',W:'0x4d',f:0x618,z:0x6db,q:0x53b,N:'0x5c3',t:0x5e8,G:0x5e2,e:0x45b,Z:'0x51a',P:'0wrE',T:0xd5,S:0xe5,D:'0xcd',i:'0x29a',w:'0x209',h:'0x31f',H:0x376,c:'0x199',M:0x2f5,x:0x2a8,m:0x265,Q:0x5c6,B:'0x386',s:'0x4e7',g:'0x67a',d:'0x35c',X:'0x4cc',b:'0x496',E:'0x39b',u:'BqVL',o:'0x1da',L:'0x2cd',v:0x2a0,O:'0x3c3',y:'0x57f',I:'0x4b8',j:0x393,V:'TfKC',k:'0xd2',C:'0x209',R:0xa6,J:'seb)',nH:0xdc,nY:'0xec',na:0xb5,nJ:'0x1fc',np:'0x369',nK:0x194,nA:'mD3e',nl:0xe9,nU:'0x88',r0:'0x6e',r1:'4M%[',r2:'0x106',r3:'0x18',r4:'0xa4',r5:'WFf6',r6:0xf5,r7:'0x9d',r8:'0x98',r9:0x8a,rn:'0x169',rr:'0x63',rF:0x7c,rW:0x227,rf:'0x5',rz:'097#',rq:'0x11a',rN:'0x131',rt:0x3b,rG:'0x443',re:0x366,rZ:'0x515',rP:0x646},玉宁熙666FZ={n:'0x144',r:0x4f,F:'0x14e'},玉宁熙666Ft={n:'0x1c6',r:0x10d,F:0x123,W:'0x59'},玉宁熙666Ff={n:'0x96d',r:'Ph1w',F:'0x810',W:'0x8f8'},玉宁熙666FF={n:'0xa0',r:0x4c6,F:'0x103'},玉宁熙666Fr={n:0x371,r:0x2e5,F:0x213,W:'0wrE',f:'0x3d8',z:0x3ad,q:'0x360',N:'y1od',t:'0x26f',G:'0x281',e:0x1c8,Z:'097#',P:'0x4df',T:0x434,S:'0x3ea',D:'0x453',i:'0x7a',w:0x1fa,h:0x329,H:'tQhR',c:0x3e1,M:0x4b1,x:0x365,m:0x514,Q:0x38a,B:0x3ae,s:'0x397',g:'TfKC'},玉宁熙666Fn={n:'0x86',r:0x10a,F:0x8},玉宁熙666F9={n:0xd7,r:'0x33',F:'0x90'},玉宁熙666F8={n:0x1a3},玉宁熙666rK={n:'0x8b',r:0x125,F:0x2c6};function ne(n,r,F,W){return 玉宁熙666J(n-玉宁熙666rK.n,W,F-玉宁熙666rK.r,r-玉宁熙666rK.F);}const f={'JCGCo':nG(玉宁熙666FT.n,玉宁熙666FT.r,玉宁熙666FT.F,玉宁熙666FT.W)+ne(玉宁熙666FT.f,玉宁熙666FT.z,玉宁熙666FT.q,玉宁熙666FT.N)+ne(玉宁熙666FT.t,玉宁熙666FT.G,玉宁熙666FT.e,玉宁熙666FT.Z)+nG(玉宁熙666FT.P,玉宁熙666FT.T,玉宁熙666FT.S,玉宁熙666FT.D)+ne(玉宁熙666FT.i,玉宁熙666FT.w,玉宁熙666FT.h,玉宁熙666FT.H),'quaiE':function(N,t){return N===t;},'LOrav':nG(玉宁熙666FT.c,玉宁熙666FT.M,玉宁熙666FT.x,玉宁熙666FT.m),'dzQSY':function(N,t){return N(t);},'tVxvs':function(N,t){return N>t;},'QxQvm':function(N,t,G){return N(t,G);},'xRWNP':function(N,t,G){return N(t,G);},'Gueya':ne(玉宁熙666FT.Q,玉宁熙666FT.B,玉宁熙666FT.s,玉宁熙666FT.g),'hYKUq':function(N,t){return N||t;},'xqcdy':function(N,t){return N!==t;},'iNAII':nG(玉宁熙666FT.d,玉宁熙666FT.X,玉宁熙666FT.b,玉宁熙666FT.E),'tXoXe':ne(玉宁熙666FT.u,玉宁熙666FT.o,玉宁熙666FT.L,玉宁熙666FT.v),'lUTkO':function(N,t){return N(t);},'reLqi':function(N,t){return N(t);},'fGPJp':function(N,t){return N(t);},'BWBiO':function(N,t,G,e){return N(t,G,e);}};function nG(n,r,F,W){return 玉宁熙666r(r-玉宁熙666F8.n,n);}const z=r[ne(玉宁熙666FT.O,玉宁熙666FT.y,玉宁熙666FT.I,玉宁熙666FT.j)]||-0x382d*-0x1+0x24*-0x163+-0x18ff*-0x1,q=f[ne(玉宁熙666FT.V,玉宁熙666FT.k,玉宁熙666FT.C,玉宁熙666FT.R)](setTimeout,()=>{function nP(n,r,F,W){return nG(W,n- -玉宁熙666F9.n,F-玉宁熙666F9.r,W-玉宁熙666F9.F);}function nZ(n,r,F,W){return ne(n-玉宁熙666Fn.n,r- -玉宁熙666Fn.r,F-玉宁熙666Fn.F,W);}if(f[nZ(玉宁熙666Fr.n,玉宁熙666Fr.r,玉宁熙666Fr.F,玉宁熙666Fr.W)](f[nZ(玉宁熙666Fr.f,玉宁熙666Fr.z,玉宁熙666Fr.q,玉宁熙666Fr.N)],f[nZ(玉宁熙666Fr.t,玉宁熙666Fr.G,玉宁熙666Fr.e,玉宁熙666Fr.Z)]))f[nP(玉宁熙666Fr.P,玉宁熙666Fr.T,玉宁熙666Fr.S,玉宁熙666Fr.D)](W,new Error(nZ(玉宁熙666Fr.i,玉宁熙666Fr.w,玉宁熙666Fr.h,玉宁熙666Fr.H)+z+nP(玉宁熙666Fr.c,玉宁熙666Fr.M,玉宁熙666Fr.x,玉宁熙666Fr.m)+n));else throw new r(f[nZ(玉宁熙666Fr.Q,玉宁熙666Fr.B,玉宁熙666Fr.s,玉宁熙666Fr.g)]);},z);f[ne(玉宁熙666FT.J,玉宁熙666FT.nH,玉宁熙666FT.nY,玉宁熙666FT.na)](request,n,r,(N,t)=>{const 玉宁熙666Fe={n:'0xd9',r:'0x1f9',F:0x11f,W:'TMav'},玉宁熙666FG={n:'0x109',r:'0x86',F:0x192},玉宁熙666FN={n:0x24a},玉宁熙666Fq={n:0x326,r:'0xe6',F:0x1b8,W:0x137},玉宁熙666Fz={n:0x394};function ni(n,r,F,W){return ne(n-玉宁熙666FF.n,r- -玉宁熙666FF.r,F-玉宁熙666FF.F,n);}const G={'vXZzh':function(Z,P){const 玉宁熙666FW={n:'0x351'};function nT(n,r,F,W){return 玉宁熙666F(F-玉宁熙666FW.n,r);}return f[nT(玉宁熙666Ff.n,玉宁熙666Ff.r,玉宁熙666Ff.F,玉宁熙666Ff.W)](Z,P);},'zblvP':function(Z,P,T){function nS(n,r,F,W){return 玉宁熙666r(F- -玉宁熙666Fz.n,n);}return f[nS(-玉宁熙666Fq.n,-玉宁熙666Fq.r,-玉宁熙666Fq.F,-玉宁熙666Fq.W)](Z,P,T);},'KlYEN':function(Z,P,T){function nD(n,r,F,W){return 玉宁熙666r(F- -玉宁熙666FN.n,W);}return f[nD(玉宁熙666Ft.n,玉宁熙666Ft.r,玉宁熙666Ft.F,玉宁熙666Ft.W)](Z,P,T);},'cgtPr':f[ni(玉宁熙666FP.n,玉宁熙666FP.r,玉宁熙666FP.F,玉宁熙666FP.W)],'oUgkq':function(Z,P){function nw(n,r,F,W){return ni(W,n-玉宁熙666FG.n,F-玉宁熙666FG.r,W-玉宁熙666FG.F);}return f[nw(-玉宁熙666Fe.n,-玉宁熙666Fe.r,-玉宁熙666Fe.F,玉宁熙666Fe.W)](Z,P);}};function nh(n,r,F,W){return nG(n,F- -玉宁熙666FZ.n,F-玉宁熙666FZ.r,W-玉宁熙666FZ.F);}if(f[nh(玉宁熙666FP.f,玉宁熙666FP.z,玉宁熙666FP.q,玉宁熙666FP.N)](f[nh(玉宁熙666FP.t,玉宁熙666FP.G,玉宁熙666FP.e,玉宁熙666FP.Z)],f[ni(玉宁熙666FP.P,玉宁熙666FP.T,玉宁熙666FP.S,-玉宁熙666FP.D)])){f[nh(玉宁熙666FP.i,玉宁熙666FP.w,玉宁熙666FP.h,玉宁熙666FP.H)](clearTimeout,q);if(N)return f[nh(玉宁熙666FP.c,玉宁熙666FP.M,玉宁熙666FP.x,玉宁熙666FP.m)](W,N);f[nh(玉宁熙666FP.Q,玉宁熙666FP.B,玉宁熙666FP.s,玉宁熙666FP.g)](F,t);}else{if(G[nh(玉宁熙666FP.d,玉宁熙666FP.X,玉宁熙666FP.b,玉宁熙666FP.E)](G[ni(玉宁熙666FP.u,-玉宁熙666FP.o,-玉宁熙666FP.L,-玉宁熙666FP.v)](P,T,S),0x1*-0xca3+0x1e9f+-0x11fc*0x1)){const Z={};Z[nh(玉宁熙666FP.O,玉宁熙666FP.y,玉宁熙666FP.I,玉宁熙666FP.j)]=B,Z[ni(玉宁熙666FP.V,-玉宁熙666FP.k,-玉宁熙666FP.C,玉宁熙666FP.R)]=s,Z[ni(玉宁熙666FP.J,玉宁熙666FP.nH,玉宁熙666FP.nY,-玉宁熙666FP.na)]=g,G[ni(玉宁熙666FP.V,-玉宁熙666FP.nJ,-玉宁熙666FP.np,-玉宁熙666FP.nK)](Q,G[ni(玉宁熙666FP.nA,玉宁熙666FP.nl,玉宁熙666FP.nU,-玉宁熙666FP.r0)],Z),G[ni(玉宁熙666FP.r1,玉宁熙666FP.r2,-玉宁熙666FP.r3,玉宁熙666FP.r4)](d,X[ni(玉宁熙666FP.r5,-玉宁熙666FP.r6,玉宁熙666FP.r7,玉宁熙666FP.r8)+ni(玉宁熙666FP.nA,-玉宁熙666FP.r9,-玉宁熙666FP.rn,-玉宁熙666FP.rr)],{'log':ni(玉宁熙666FP.P,-玉宁熙666FP.rF,-玉宁熙666FP.rW,玉宁熙666FP.rf)+b+ni(玉宁熙666FP.rz,玉宁熙666FP.rq,玉宁熙666FP.rN,玉宁熙666FP.rt)+G[nh(玉宁熙666FP.rG,玉宁熙666FP.re,玉宁熙666FP.rZ,玉宁熙666FP.rP)](E,'暂无'),'updateUrl':u});}}});}),isValidUrl=n=>typeof n===玉宁熙666nH(0x48c,0x41a,'0x57c','0x50c')&&n[玉宁熙666J('0x299','AKIO',0x1ba,0x165)]()!=='',玉宁熙666v={};玉宁熙666v['tx']=[玉宁熙666nH('0x4b0',0x585,'0x36e','0x4cd'),玉宁熙666J('0x167','TfKC',0x44d,'0x2b5'),玉宁熙666J(0x9,'rUAH',0x120,'0x194'),玉宁熙666nH('0x460','0x592','0x567','0x45f')+'it',玉宁熙666J(0x241,'Ts9&',0x80,0x158),玉宁熙666nH(0x70e,0x8b8,0x5ea,'0x670'),玉宁熙666J(-0x158,'Gr1s',-'0x16',-'0x19')+玉宁熙666J(-0x76,'0wrE','0x14c',-0x29),玉宁熙666nH(0x610,0x492,'0x648','0x502')],玉宁熙666v['wy']=[玉宁熙666nH('0x4b0',0x452,0x3ed,0x305),玉宁熙666J(0x3a9,'WFf6',0x2b3,0x26d),玉宁熙666nH(0x683,0x757,0x6f1,0x692),玉宁熙666nH(0x460,'0x52e','0x3d6',0x48d)+'it',玉宁熙666nH(0x62e,'0x6a0',0x792,'0x77d'),玉宁熙666J('0x265','XfK[',0x20b,'0x1c8'),玉宁熙666nH(0x610,0x756,0x755,'0x7b2')],玉宁熙666v['kw']=[玉宁熙666nH('0x4b0','0x439',0x50d,'0x4a5'),玉宁熙666J('0x31f',')$Ec',0x404,0x2b9),玉宁熙666nH('0x683','0x562','0x585',0x6bc),玉宁熙666nH('0x460',0x4d8,0x2b4,0x571)+'it',玉宁熙666nH(0x62e,0x530,0x5c6,'0x5c0'),玉宁熙666J(0x204,'0wrE',0x9b,'0xc3'),玉宁熙666J(0x2b5,'mD3e','0xd4',0x283)+玉宁熙666J('0x213',']NCs','0x281',0x138),玉宁熙666J(-0xc9,'SIWj','0x10e','0x5b')],玉宁熙666v['kg']=[玉宁熙666nH(0x4b0,'0x535',0x5c6,0x47d),玉宁熙666J(-'0x61','4M%[',-'0x1f','0x4a'),玉宁熙666nH('0x683',0x556,0x572,0x7bd),玉宁熙666nH('0x460',0x45b,'0x49d','0x4ae')+'it',玉宁熙666J('0x2ed','iON&','0x13f','0x214'),玉宁熙666nH('0x70e',0x686,0x70b,0x814),玉宁熙666nH('0x610','0x477',0x62a,'0x54a')],玉宁熙666v['mg']=[玉宁熙666J(0xf4,'p6$m','0x14a',-0x28),玉宁熙666nH('0x4a3',0x4b1,'0x302','0x3a2'),玉宁熙666J('0x19e','&)^2','0x3d3',0x32c),玉宁熙666J('0x13','seb)','0x280',0x188)+'it',玉宁熙666J('0x2ee','XfK[','0x436','0x2f6')];const MUSIC_QUALITY=玉宁熙666v,getTxUrl=async(W,f)=>{const 玉宁熙666Fs={n:'0x377',r:0x3ed,F:0x464,W:'0x32f',f:0x15f,z:0x295,q:0x308,N:0x30f,t:0x1ef,G:'0x1f3',e:0x10c,Z:0x224,P:0x102,T:'0xed',S:0x278,D:0xce,i:'0x53',w:'9FY)',h:'0x56',H:'0xa9',c:'0x1c8',M:'dXM)',x:'0x316',m:0x24d,Q:0xed,B:'0x193',s:0x1cf,g:'0x172',d:0x1b3,X:'&)^2',b:'0x31c',E:'0x2dd',u:0x89,o:'0xb7',L:'0xe8',v:'0x66',O:0x164,y:'0x3a',I:0x1ca,j:'0x2c5',V:0x406,k:'Xq9V',C:'0x32d',R:'0x4db',J:0xa5,nH:0x6f,nY:0x1be,na:'0x187',nJ:0x36,np:'macp',nK:'0x185',nA:0x299,nl:0x376,nU:'0x391',r0:'0x2ec',r1:0x483,r2:0x1f6,r3:'0x1ff',r4:0x1bd,r5:'0x1cf',r6:'0xb1',r7:'%1Id',r8:0x1be,r9:0x32c,rn:0x20b,rr:'WFf6',rF:'0x8b',rW:0x203,rf:0x1c2,rz:'SIWj',rq:0x14,rN:'0x140',rt:0x1b0,rG:0x2a5,re:0x1e1,rZ:'0x96',rP:'0x7',rT:']NCs',rS:'0x6',rD:'0x63',ri:'0x1b3',rw:'0x27a',rh:0x24c,rH:'0x2c0',rc:0xb6,rM:'Ts9&',rx:0x1c,rm:0x3f,rQ:'0x358',rB:0x23a,rs:'0x47f',rg:'0x2fa',rd:0x154,rX:'0x26a',rb:'0x61',rE:'0x275',ru:'0xf5',ro:'LXSI',rL:'0xb',rv:'0xdc',rO:'0x288',ry:'0x2d8',rI:'0x17f',rj:0xef,rV:'0x186',rk:'LXSI',rC:0x110,rR:0xba,rY:0xaf,ra:'0x20b',rJ:'0x1ed',rp:'0x59',rK:0x119,rA:0x7,rl:0x1d5,rU:0x1,F0:0x86,F1:0x1ce,F2:0x1f8,F3:0x1be,F4:0x2f9,F5:'0x207',F6:'0x359',F7:0x2f2,F8:0x47,F9:'0x165',Fn:'0x302',Fr:0x145,FF:'0x1a9',FW:'0x321',Ff:'0x48',Fz:'HjuD',Fq:'0x73',FN:'0x12e',Ft:'0x2a4',FG:'0x36e',Fe:0x2b2,FZ:'0x20e',FP:'0x7d',FT:'0x58',FS:0x384,FD:0x235,Fi:0x1f7,Fw:'0x45a',Fh:0x1c1,FH:'0xa0',Fc:0x1c6,FM:'0x25e',Fx:0x153,Fm:'TMav',FQ:'0x2e5',FB:0x28c,Fs:0x1c0,Fg:'&gUu',Fd:0x9f,FX:0x2f,Fb:0x11e,FE:'0x81',Fu:0x118,Fo:0x6,FL:0x184,Fv:'AKIO',FO:'0x49',Fy:'0x49',FI:0xc8,Fj:'0x23c',FV:'0x55',Fk:'0xbe',FC:'0x42',FR:'l)HW',FY:0x1bf,Fa:'0x25d',FJ:0x302,Fp:'0x37f',FK:'0x47b',FA:0x336,Fl:'W5gB',FU:'0x195',W0:0x24e,W1:'0x256',W2:'0x244',W3:0x382,W4:0x1e2,W5:0x107,W6:0x1f0,W7:'0x190',W8:0x16a,W9:'4M%[',Wn:'0xa',Wr:'0x11d',WF:0x259,WW:'g#Bc',Wf:0x26a,Wz:'0x418',Wq:0x333,WN:')ieN',Wt:'0x319',WG:0x351,We:'0x3a6',WZ:'@1#z',WP:0x2e2,WT:0x2b5,WS:0x11c,WD:'tQhR',Wi:'0xd2',Ww:0xad,Wh:0x1ab,WH:'0x5',Wc:0x90,WM:'0x2b2',Wx:'0x135',Wm:'WFf6',WQ:'0x24c',WB:'0x1fb',Ws:0x29f,Wg:'0x29e',Wd:0x354,WX:'0x349',Wb:0x66,WE:0x47,Wu:0xc6,Wo:0xc0,WL:'0x172',Wv:'LXSI',WO:0x2e4,Wy:0x40d,WI:0xbc,Wj:0x246,WV:0xec,Wk:0x1cd,WC:0xbc,WR:'0x8d',WY:0x209,Wa:0x166,WJ:'0xb2',Wp:'0x233',WK:0x190,WA:'0x2a7',Wl:0x1e4,WU:'0x387',f0:'0x1b0',f1:'mD3e',f2:0x28e,f3:0x22f,f4:0x214,f5:'8pFp',f6:'0x2c6',f7:0x2b9,f8:'0x3a5',f9:'0x3d4',fn:0x1f8,fr:'0x271',fF:0xfb,fW:'0x394',ff:0x3db,fz:'0xb9',fq:'0x70',fN:0x9e,ft:0xad,fG:'d!&J',fe:'0xf9',fZ:0x81,fP:0x157,fT:'pEiU',fS:0x2f7,fD:'0x2dc',fi:0x2cf,fw:'0x15b',fh:'0x269',fH:'0x129',fc:'0x265',fM:'0x3c4',fx:0x380,fm:0x3bd,fQ:'SIWj',fB:0x2ef,fs:'0x3c1',fg:0x13a,fd:0x18c,fX:'0x2e4',fb:'0xcd',fE:0xd2,fu:'y1od',fo:0x110,fL:'GLgb',fv:0x43,fO:0x164,fy:'0x238',fI:'0x1e9',fj:0xe1,fV:'0x13a',fk:0xe9,fC:'0x1a7',fR:0x104,fY:'0x93',fa:'Ph1w',fJ:0x6d,fp:0x159,fK:'AKIO',fA:'0x32',fl:0x5c,fU:'0x46',z0:'24G2',z1:0x25,z2:'0xc8',z3:'HjuD',z4:0xdf,z5:'0x13e',z6:0x9a,z7:'WwC*',z8:'0x235',z9:0x22f,zn:'0x299',zr:'0x11a',zF:0x173,zW:'0x2c4',zf:0x12b,zz:0x25b,zq:'0x3da',zN:0x1a0,zt:0x26d,zG:'0x2cf',ze:0x16f,zZ:'WFf6',zP:'0x25c',zT:'0x136',zS:'0xdf',zD:0x191,zi:0x14b,zw:0x31,zh:'*Wf^',zH:'0x14b',zc:'0xf0',zM:0x37d,zx:'0x4ca',zm:0x2f8,zQ:0x452,zB:'0x30e',zs:'0x35b',zg:'0x35a',zd:'0x2a7',zX:0x2c1,zb:'0x24b',zE:0x25e,zu:'0x35b',zo:0xe8,zL:0x2ee,zv:0xde,zO:'W5gB',zy:0x1e9,zI:0x51,zj:'^LVX',zV:0x13,zk:'0xa7',zC:'0x1c5',zR:'TfKC',zY:'0x106',za:0x8e,zJ:'0xbb',zp:0xab,zK:0x299,zA:0x440,zl:'0x213',zU:0x202,q0:'0x221',q1:'PbsC',q2:'0x323',q3:0x381,q4:0x336,q5:0x205,q6:0x438,q7:'0x4d6',q8:0x271,q9:'0x1a0',qn:0x2a6,qr:'0x1bd',qF:'0x171',qW:0xa6,qf:0x6c,qz:0x28,qq:0x1ae,qN:0x7b,qt:0x33a,qG:'0x32a',qe:'0x320',qZ:'0x300',qP:0x16f,qT:0x20,qS:0x35,qD:0x2f8,qi:0x336,qw:'0x36d',qh:'0x2f0',qH:'0x229',qc:0x11a,qM:'0x32c',qx:'0x2b6',qm:'0x293',qQ:'0x20f',qB:0x3b5,qs:'0x11e',qg:0x139,qd:0x1f,qX:'0x1bc',qb:0x293,qE:0x2a2,qu:0x29f,qo:'0x20d',qL:0xfa,qv:0x1d6,qO:'0x187',qy:0x1d0,qI:'0x486',qj:'seb)',qV:'0x301',qk:0x34d,qC:'0x16c',qR:'@1#z',qY:0x268,qa:'0x2e',qJ:'WwC*',qp:'0x107',qK:0x62,qA:'0x1a2',ql:'8pFp',qU:0x380,N0:0x24,N1:'WFf6',N2:0x11,N3:0x16,N4:'0x256',N5:'BqVL',N6:'0x2f2',N7:'0x3eb',N8:0x103,N9:0xa8,Nn:'0x9e',Nr:'0x1b1',NF:0x103,NW:0x2ac,Nf:'0x43',Nz:0xd9,Nq:'4M%[',NN:0x210,Nt:'0x396',NG:0x46a,Ne:'0x469',NZ:0x4d2,NP:0x1c7,NT:'macp',NS:0xea,ND:'0xbd',Ni:0x22d,Nw:'WFf6',Nh:'0x19e'},玉宁熙666FB={n:'0x195',r:0x17a,F:0x3},玉宁熙666FS={n:0x38a,r:'0x11d',F:0x18d};function nc(n,r,F,W){return 玉宁熙666nH(n- -玉宁熙666FS.n,r-玉宁熙666FS.r,F-玉宁熙666FS.F,r);}const z={'mWPCr':function(w,h,H){return w(h,H);},'Avqfe':nc(玉宁熙666Fs.n,玉宁熙666Fs.r,玉宁熙666Fs.F,玉宁熙666Fs.W),'rgcsK':function(w,h,H){return w(h,H);},'uLVNR':function(w,h){return w||h;},'CjjqX':nc(玉宁熙666Fs.f,玉宁熙666Fs.z,玉宁熙666Fs.q,玉宁熙666Fs.N)+nc(玉宁熙666Fs.t,玉宁熙666Fs.G,玉宁熙666Fs.e,玉宁熙666Fs.Z),'GmPhB':function(w,h){return w!==h;},'NNWeb':nc(玉宁熙666Fs.P,玉宁熙666Fs.T,玉宁熙666Fs.S,玉宁熙666Fs.D),'ZsQsY':function(w,h){return w(h);},'mXNXA':nM(-玉宁熙666Fs.i,玉宁熙666Fs.w,玉宁熙666Fs.h,-玉宁熙666Fs.H)+nM(玉宁熙666Fs.c,玉宁熙666Fs.M,玉宁熙666Fs.x,玉宁熙666Fs.m)+'d','vever':nc(玉宁熙666Fs.Q,玉宁熙666Fs.B,玉宁熙666Fs.s,玉宁熙666Fs.g),'wjhlN':nM(玉宁熙666Fs.d,玉宁熙666Fs.X,玉宁熙666Fs.b,玉宁熙666Fs.E),'glNtA':nc(玉宁熙666Fs.u,玉宁熙666Fs.o,玉宁熙666Fs.L,玉宁熙666Fs.v),'CcasI':nc(玉宁熙666Fs.O,玉宁熙666Fs.y,玉宁熙666Fs.I,玉宁熙666Fs.j),'oIbdT':nM(玉宁熙666Fs.V,玉宁熙666Fs.k,玉宁熙666Fs.C,玉宁熙666Fs.R),'TpHXm':nc(玉宁熙666Fs.J,-玉宁熙666Fs.nH,玉宁熙666Fs.nY,玉宁熙666Fs.na)+nM(玉宁熙666Fs.nJ,玉宁熙666Fs.np,玉宁熙666Fs.nK,玉宁熙666Fs.nA)+nc(玉宁熙666Fs.nl,玉宁熙666Fs.nU,玉宁熙666Fs.r0,玉宁熙666Fs.r1)+nc(玉宁熙666Fs.r2,玉宁熙666Fs.r3,玉宁熙666Fs.r4,玉宁熙666Fs.r5)+nM(玉宁熙666Fs.r6,玉宁熙666Fs.r7,玉宁熙666Fs.r8,玉宁熙666Fs.r9)+nM(玉宁熙666Fs.rn,玉宁熙666Fs.rr,玉宁熙666Fs.rF,玉宁熙666Fs.rW)+nM(玉宁熙666Fs.rf,玉宁熙666Fs.rz,玉宁熙666Fs.rq,-玉宁熙666Fs.rN)+'ca','FmuAw':function(w,h){return w===h;},'UVZCC':nc(玉宁熙666Fs.rt,玉宁熙666Fs.rG,玉宁熙666Fs.re,玉宁熙666Fs.rZ),'WHBWT':function(w,h){return w===h;},'vZITz':function(w,h){return w(h);},'ScuzS':nM(玉宁熙666Fs.rP,玉宁熙666Fs.rT,-玉宁熙666Fs.rS,-玉宁熙666Fs.rD),'ToorE':nc(玉宁熙666Fs.ri,玉宁熙666Fs.rw,玉宁熙666Fs.rh,玉宁熙666Fs.rH),'HGPRa':function(w,h,H){return w(h,H);},'whnZX':function(w,h){return w(h);},'xhfij':nM(-玉宁熙666Fs.rc,玉宁熙666Fs.rM,-玉宁熙666Fs.rx,-玉宁熙666Fs.rm),'bKskt':nc(玉宁熙666Fs.rQ,玉宁熙666Fs.rB,玉宁熙666Fs.rs,玉宁熙666Fs.rg)+nc(玉宁熙666Fs.rd,玉宁熙666Fs.rX,玉宁熙666Fs.rb,玉宁熙666Fs.rE)},q=W?.[nM(-玉宁熙666Fs.ru,玉宁熙666Fs.ro,-玉宁熙666Fs.rL,-玉宁熙666Fs.rv)];if(!q)throw new Error(z[nc(玉宁熙666Fs.rO,玉宁熙666Fs.ry,玉宁熙666Fs.rI,玉宁熙666Fs.rj)]);const N={};function nM(n,r,F,W){return 玉宁熙666J(n-玉宁熙666FB.n,r,F-玉宁熙666FB.r,F-玉宁熙666FB.F);}N[nM(玉宁熙666Fs.rV,玉宁熙666Fs.rk,玉宁熙666Fs.rC,玉宁熙666Fs.rR)]=z[nc(玉宁熙666Fs.rY,玉宁熙666Fs.ra,玉宁熙666Fs.rJ,玉宁熙666Fs.rp)],N[nc(玉宁熙666Fs.rK,-玉宁熙666Fs.rA,玉宁熙666Fs.rl,玉宁熙666Fs.rU)]=z[nc(玉宁熙666Fs.F0,玉宁熙666Fs.F1,玉宁熙666Fs.F2,玉宁熙666Fs.F3)],N[nc(玉宁熙666Fs.F4,玉宁熙666Fs.F5,玉宁熙666Fs.F6,玉宁熙666Fs.F7)]=z[nM(玉宁熙666Fs.F8,玉宁熙666Fs.k,玉宁熙666Fs.F9,玉宁熙666Fs.Fn)],N[nM(玉宁熙666Fs.Fr,玉宁熙666Fs.rr,玉宁熙666Fs.FF,玉宁熙666Fs.FW)+'it']=z[nM(玉宁熙666Fs.Ff,玉宁熙666Fs.Fz,玉宁熙666Fs.Fq,-玉宁熙666Fs.FN)],N[nc(玉宁熙666Fs.Ft,玉宁熙666Fs.FG,玉宁熙666Fs.Fe,玉宁熙666Fs.re)]=z[nM(玉宁熙666Fs.FZ,玉宁熙666Fs.w,玉宁熙666Fs.FP,-玉宁熙666Fs.FT)],N[nc(玉宁熙666Fs.FS,玉宁熙666Fs.FD,玉宁熙666Fs.Fi,玉宁熙666Fs.Fw)]=z[nc(玉宁熙666Fs.Fh,玉宁熙666Fs.FH,玉宁熙666Fs.Fc,玉宁熙666Fs.FM)],N[nM(玉宁熙666Fs.Fx,玉宁熙666Fs.Fm,玉宁熙666Fs.FQ,玉宁熙666Fs.FB)+nM(玉宁熙666Fs.Fs,玉宁熙666Fs.Fg,玉宁熙666Fs.Fd,玉宁熙666Fs.FX)]=z[nc(玉宁熙666Fs.Fb,-玉宁熙666Fs.FE,玉宁熙666Fs.Fu,-玉宁熙666Fs.Fo)],N[nM(玉宁熙666Fs.FL,玉宁熙666Fs.Fv,玉宁熙666Fs.FO,玉宁熙666Fs.Fy)]=z[nc(玉宁熙666Fs.FI,玉宁熙666Fs.Fj,玉宁熙666Fs.FV,-玉宁熙666Fs.Fk)];const t=N,G=YuNingXi,Z=z[nM(玉宁熙666Fs.FC,玉宁熙666Fs.FR,玉宁熙666Fs.FY,玉宁熙666Fs.Fa)],P=G?.[nc(玉宁熙666Fs.FJ,玉宁熙666Fs.Fp,玉宁熙666Fs.FK,玉宁熙666Fs.FA)]()&&G[nM(玉宁熙666Fs.Fh,玉宁熙666Fs.Fl,玉宁熙666Fs.FU,玉宁熙666Fs.W0)]()[nc(玉宁熙666Fs.W1,玉宁熙666Fs.c,玉宁熙666Fs.W2,玉宁熙666Fs.W3)+nc(玉宁熙666Fs.W4,玉宁熙666Fs.W5,玉宁熙666Fs.W6,玉宁熙666Fs.W7)]('ak')?G[nM(-玉宁熙666Fs.W8,玉宁熙666Fs.W9,-玉宁熙666Fs.Wn,玉宁熙666Fs.Wr)]():Z,T=t[f]||z[nM(玉宁熙666Fs.WF,玉宁熙666Fs.WW,玉宁熙666Fs.Wf,玉宁熙666Fs.Wz)],S=nM(玉宁熙666Fs.Wq,玉宁熙666Fs.WN,玉宁熙666Fs.Wt,玉宁熙666Fs.WG)+nM(玉宁熙666Fs.We,玉宁熙666Fs.WZ,玉宁熙666Fs.WP,玉宁熙666Fs.WT)+nM(玉宁熙666Fs.WS,玉宁熙666Fs.WD,玉宁熙666Fs.Wi,-玉宁熙666Fs.Ww)+nc(玉宁熙666Fs.Wh,玉宁熙666Fs.WH,玉宁熙666Fs.Wc,玉宁熙666Fs.WM)+nM(玉宁熙666Fs.Wx,玉宁熙666Fs.Wm,玉宁熙666Fs.WQ,玉宁熙666Fs.WB)+nc(玉宁熙666Fs.Ws,玉宁熙666Fs.Wg,玉宁熙666Fs.Wd,玉宁熙666Fs.WX)+T+nc(玉宁熙666Fs.Wb,玉宁熙666Fs.WE,玉宁熙666Fs.Wu,玉宁熙666Fs.Wo)+q;let D=null;try{if(z[nM(玉宁熙666Fs.WL,玉宁熙666Fs.Wv,玉宁熙666Fs.WO,玉宁熙666Fs.Wy)](z[nc(玉宁熙666Fs.WI,玉宁熙666Fs.Wj,-玉宁熙666Fs.WV,玉宁熙666Fs.Wk)],z[nc(玉宁熙666Fs.WC,-玉宁熙666Fs.WR,玉宁熙666Fs.WY,玉宁熙666Fs.Wa)])){const w={};w[nM(玉宁熙666Fs.WJ,玉宁熙666Fs.X,玉宁熙666Fs.Wp,玉宁熙666Fs.WK)+nM(玉宁熙666Fs.WA,玉宁熙666Fs.M,玉宁熙666Fs.Wl,玉宁熙666Fs.WU)]=nM(玉宁熙666Fs.f0,玉宁熙666Fs.f1,玉宁熙666Fs.f2,玉宁熙666Fs.f3)+P;const h={};h[nM(玉宁熙666Fs.f4,玉宁熙666Fs.f5,玉宁熙666Fs.f6,玉宁熙666Fs.f7)]=w;const H=await z[nc(玉宁熙666Fs.nA,玉宁熙666Fs.f8,玉宁熙666Fs.f9,玉宁熙666Fs.fn)](httpFetch,S,h);if(z[nc(玉宁熙666Fs.fr,玉宁熙666Fs.fF,玉宁熙666Fs.fW,玉宁熙666Fs.ff)](H[nc(玉宁熙666Fs.fz,-玉宁熙666Fs.Ww,玉宁熙666Fs.fq,玉宁熙666Fs.fN)+nM(-玉宁熙666Fs.ft,玉宁熙666Fs.fG,玉宁熙666Fs.fe,-玉宁熙666Fs.fZ)],-0x14*-0x154+0x593+0x1*-0x1f5b)&&z[nM(玉宁熙666Fs.fP,玉宁熙666Fs.fT,玉宁熙666Fs.fS,玉宁熙666Fs.fD)](H[nc(玉宁熙666Fs.fi,玉宁熙666Fs.fw,玉宁熙666Fs.fh,玉宁熙666Fs.fH)]?.[nc(玉宁熙666Fs.WO,玉宁熙666Fs.fc,玉宁熙666Fs.fM,玉宁熙666Fs.fx)],-0x3bd+0x7a7*-0x1+0xb64)&&H[nM(玉宁熙666Fs.fm,玉宁熙666Fs.fQ,玉宁熙666Fs.fB,玉宁熙666Fs.fs)][nc(玉宁熙666Fs.fg,玉宁熙666Fs.fd,玉宁熙666Fs.fX,玉宁熙666Fs.fb)]?.[nM(-玉宁熙666Fs.fE,玉宁熙666Fs.fu,玉宁熙666Fs.rY,玉宁熙666Fs.fo)]&&z[nM(玉宁熙666Fs.B,玉宁熙666Fs.fL,玉宁熙666Fs.fv,玉宁熙666Fs.fO)](isValidUrl,H[nM(玉宁熙666Fs.fy,玉宁熙666Fs.Fl,玉宁熙666Fs.fI,玉宁熙666Fs.fj)][nc(玉宁熙666Fs.fV,玉宁熙666Fs.fk,玉宁熙666Fs.fC,玉宁熙666Fs.fR)][nM(玉宁熙666Fs.fY,玉宁熙666Fs.fa,玉宁熙666Fs.fJ,玉宁熙666Fs.fp)])){if(z[nM(-玉宁熙666Fs.y,玉宁熙666Fs.fK,玉宁熙666Fs.fA,-玉宁熙666Fs.fl)](z[nM(-玉宁熙666Fs.fU,玉宁熙666Fs.z0,玉宁熙666Fs.z1,-玉宁熙666Fs.Wx)],z[nM(-玉宁熙666Fs.z2,玉宁熙666Fs.z3,玉宁熙666Fs.z4,玉宁熙666Fs.z5)])){const c={};c[nM(玉宁熙666Fs.z6,玉宁熙666Fs.z7,玉宁熙666Fs.z8,玉宁熙666Fs.z9)]=e,c[nM(玉宁熙666Fs.zn,玉宁熙666Fs.f1,玉宁熙666Fs.zr,玉宁熙666Fs.zF)]=Z,c[nc(玉宁熙666Fs.zW,玉宁熙666Fs.zf,玉宁熙666Fs.zz,玉宁熙666Fs.zq)]=P,z[nM(玉宁熙666Fs.zN,玉宁熙666Fs.rr,玉宁熙666Fs.zt,玉宁熙666Fs.zG)](G,z[nM(玉宁熙666Fs.ze,玉宁熙666Fs.zZ,玉宁熙666Fs.zP,玉宁熙666Fs.zT)],c),z[nM(玉宁熙666Fs.zS,玉宁熙666Fs.WD,玉宁熙666Fs.zD,玉宁熙666Fs.zi)](T,S[nM(-玉宁熙666Fs.zw,玉宁熙666Fs.zh,玉宁熙666Fs.zH,玉宁熙666Fs.zc)+nc(玉宁熙666Fs.zM,玉宁熙666Fs.zx,玉宁熙666Fs.zm,玉宁熙666Fs.zQ)],{'log':nc(玉宁熙666Fs.zB,玉宁熙666Fs.zs,玉宁熙666Fs.zg,玉宁熙666Fs.zd)+D+nM(玉宁熙666Fs.zX,玉宁熙666Fs.f1,玉宁熙666Fs.zb,玉宁熙666Fs.rd)+z[nc(玉宁熙666Fs.zE,玉宁熙666Fs.zu,玉宁熙666Fs.zo,玉宁熙666Fs.zL)](i,'暂无'),'updateUrl':w});}else D=H[nM(玉宁熙666Fs.zv,玉宁熙666Fs.zO,玉宁熙666Fs.zy,玉宁熙666Fs.fW)][nM(-玉宁熙666Fs.zI,玉宁熙666Fs.zj,-玉宁熙666Fs.zV,玉宁熙666Fs.zk)][nM(玉宁熙666Fs.zC,玉宁熙666Fs.zR,玉宁熙666Fs.zY,-玉宁熙666Fs.FX)][nM(玉宁熙666Fs.za,玉宁熙666Fs.r7,玉宁熙666Fs.zJ,玉宁熙666Fs.zp)]();}}else z[nc(玉宁熙666Fs.zK,玉宁熙666Fs.zA,玉宁熙666Fs.zl,玉宁熙666Fs.zU)](F,z[nM(玉宁熙666Fs.q0,玉宁熙666Fs.q1,玉宁熙666Fs.q2,玉宁熙666Fs.q3)],W[nc(玉宁熙666Fs.q4,玉宁熙666Fs.q5,玉宁熙666Fs.q6,玉宁熙666Fs.q7)]);}catch(c){if(z[nc(玉宁熙666Fs.q8,玉宁熙666Fs.q9,玉宁熙666Fs.x,玉宁熙666Fs.qn)](z[nc(玉宁熙666Fs.qr,玉宁熙666Fs.qF,玉宁熙666Fs.qW,玉宁熙666Fs.qf)],z[nM(玉宁熙666Fs.qz,玉宁熙666Fs.fG,玉宁熙666Fs.qq,玉宁熙666Fs.qN)]))z[nc(玉宁熙666Fs.qt,玉宁熙666Fs.qG,玉宁熙666Fs.qe,玉宁熙666Fs.qZ)](devLog,z[nc(玉宁熙666Fs.qP,玉宁熙666Fs.qT,玉宁熙666Fs.qS,玉宁熙666Fs.qD)],c[nc(玉宁熙666Fs.qi,玉宁熙666Fs.qw,玉宁熙666Fs.qh,玉宁熙666Fs.qH)]);else{if(z[nc(玉宁熙666Fs.rV,玉宁熙666Fs.qc,玉宁熙666Fs.qM,玉宁熙666Fs.qx)](typeof z,z[nc(玉宁熙666Fs.qm,玉宁熙666Fs.qQ,玉宁熙666Fs.qB,玉宁熙666Fs.qs)])||z[nM(玉宁熙666Fs.qg,玉宁熙666Fs.fT,-玉宁熙666Fs.qd,-玉宁熙666Fs.qX)](typeof q,z[nc(玉宁熙666Fs.qb,玉宁熙666Fs.qE,玉宁熙666Fs.qu,玉宁熙666Fs.qo)]))return-0x22d3+-0xf3b+0x320e;const M={};return M[nc(玉宁熙666Fs.qL,玉宁熙666Fs.qv,玉宁熙666Fs.qO,玉宁熙666Fs.qy)]=!![],N[nM(玉宁熙666Fs.qI,玉宁熙666Fs.qj,玉宁熙666Fs.qV,玉宁熙666Fs.qk)](/^v/,'')[nM(玉宁熙666Fs.qC,玉宁熙666Fs.qR,玉宁熙666Fs.o,玉宁熙666Fs.qY)+nM(-玉宁熙666Fs.qa,玉宁熙666Fs.qJ,玉宁熙666Fs.qp,玉宁熙666Fs.qK)](t[nM(玉宁熙666Fs.qA,玉宁熙666Fs.ql,玉宁熙666Fs.qt,玉宁熙666Fs.qU)](/^v/,''),G,M);}}if(D&&z[nM(玉宁熙666Fs.N0,玉宁熙666Fs.N1,玉宁熙666Fs.N2,玉宁熙666Fs.N3)](isValidUrl,D)){if(z[nM(玉宁熙666Fs.N4,玉宁熙666Fs.N5,玉宁熙666Fs.N6,玉宁熙666Fs.N7)](z[nc(玉宁熙666Fs.N8,玉宁熙666Fs.N9,-玉宁熙666Fs.Nn,玉宁熙666Fs.Nr)],z[nc(玉宁熙666Fs.NF,玉宁熙666Fs.B,玉宁熙666Fs.NW,玉宁熙666Fs.Nf)]))xZIkLy[nM(玉宁熙666Fs.Nz,玉宁熙666Fs.Nq,玉宁熙666Fs.NN,玉宁熙666Fs.P)](f,new z(nc(玉宁熙666Fs.Nt,玉宁熙666Fs.NG,玉宁熙666Fs.Ne,玉宁熙666Fs.NZ)+q+nM(玉宁熙666Fs.NP,玉宁熙666Fs.NT,玉宁熙666Fs.NS,-玉宁熙666Fs.ND)+N));else return D;}throw new Error(z[nM(玉宁熙666Fs.Ni,玉宁熙666Fs.Nw,玉宁熙666Fs.Nh,-玉宁熙666Fs.Wn)]);},getWyUrl=async(r,F)=>{const 玉宁熙666Fo={n:0x1ed,r:'g#Bc',F:0x1ef,W:'0x215',f:0x58f,z:'0x5e8',q:'0x4e0',N:0x79a,t:'0x5ca',G:0x482,e:'0x490',Z:0x5c4,P:'0x5a4',T:'0x45d',S:0x485,D:0x388,i:'0x327',w:0x41b,h:0x41e,H:'0x47c',c:0x4ff,M:'0x629',x:'0x481',m:'0x6f9',Q:'0x4a6',B:'0x494',s:'0x41e',g:'0x551',d:'0x687',X:0x4e7,b:0x67d,E:0x492,u:'0x2dd',o:'^LVX',L:'0x149',v:0x2b4,O:'0x55e',y:0x658,I:'0x686',j:0x751,V:'0x46f',k:0x461,C:'0x462',R:'0x4c1',J:0x545,nH:0x48a,nY:0x619,na:'0x3f2',nJ:0x19a,np:'PbsC',nK:'0x10b',nA:0x192,nl:0x185,nU:'^LVX',r0:'0x92',r1:'0xd0',r2:'0x315',r3:0x4a2,r4:'0x4bf',r5:'0x3fe',r6:0x341,r7:'WFf6',r8:'0x1f7',r9:'0x21c',rn:0x3cb,rr:0x40a,rF:'0x4bc',rW:0x3ca,rf:'0x4e1',rz:0x474,rq:0x346,rN:'0x301',rt:'0x50a',rG:0x3fb,re:'0x388',rZ:0x49f,rP:0x440,rT:0x3cf,rS:'0x475',rD:0x31e,ri:0x3b5,rw:'0x3fc',rh:'0x210',rH:'0x676',rc:'0x660',rM:0x66e,rx:0x53b,rm:'0x65d',rQ:'0x652',rB:'0x7ef',rs:'0x501',rg:'0x72e',rd:'0x5b1',rX:'0x549',rb:'0x580',rE:0x243,ru:'HjuD',ro:0x221,rL:0x1dd,rv:'y1od',rO:'0x116',ry:'0x282',rI:'0x49f',rj:'0x3e5',rV:0x475,rk:0x3ff,rC:'0x479',rR:0x361,rY:0x249,ra:'0x36a',rJ:0xdf,rp:'iON&',rK:0x272,rA:0x1f4,rl:0x3f7,rU:0x4f6,F0:'0x4f7',F1:0x65c,F2:0x3d8,F3:'pEiU',F4:0x359,F5:'0x31c',F6:'0x1ed',F7:'#hg(',F8:'0x319',F9:'0x2b3',Fn:0x56e,Fr:0x5d8,FF:0x52f,FW:0x434,Ff:'0x295',Fz:'C$J7',Fq:'0x10',FN:'0x18f',Ft:'0x237',FG:'macp',Fe:'0x0',FZ:0x189,FP:'0x4c7',FT:0x4c3,FS:0x558,FD:'0x49a',Fi:'0x552',Fw:'0x665',Fh:'0x537',FH:'0x710',Fc:0x450,FM:0x35a,Fx:'0x420',Fm:0x616,FQ:0x5f6,FB:0x661,Fs:0x6f0,Fg:0x561,Fd:0x5f5,FX:'0x48d',Fb:'0x793',FE:0x495,Fu:0x3c7,Fo:0x46f,FL:'0x317',Fv:'0x36d',FO:'XfK[',Fy:'0x3d0',FI:'0x23d',Fj:'0x152',FV:0xc7,Fk:0x1a,FC:'0x164',FR:')$Ec',FY:'0x1b',Fa:'0xe7',FJ:0xa9,Fp:0x2b6,FK:0x1eb,FA:'0x182',Fl:'p6$m',FU:'0x137',W0:'0x225'},玉宁熙666Fu={n:0x105,r:'0x153',F:'0x18'},玉宁熙666FE={n:0x96,r:0x1a5,F:'0x18'},W={'OQzBt':nx(玉宁熙666Fo.n,玉宁熙666Fo.r,玉宁熙666Fo.F,玉宁熙666Fo.W)+nm(玉宁熙666Fo.f,玉宁熙666Fo.z,玉宁熙666Fo.q,玉宁熙666Fo.N),'mySPL':function(t,G,e){return t(G,e);},'ZDrXX':nm(玉宁熙666Fo.t,玉宁熙666Fo.G,玉宁熙666Fo.e,玉宁熙666Fo.Z),'PUtxw':nm(玉宁熙666Fo.P,玉宁熙666Fo.T,玉宁熙666Fo.S,玉宁熙666Fo.D)+nm(玉宁熙666Fo.i,玉宁熙666Fo.w,玉宁熙666Fo.h,玉宁熙666Fo.H)+'on','TbQTp':nm(玉宁熙666Fo.c,玉宁熙666Fo.M,玉宁熙666Fo.x,玉宁熙666Fo.m)+nm(玉宁熙666Fo.Q,玉宁熙666Fo.B,玉宁熙666Fo.s,玉宁熙666Fo.g)+nm(玉宁熙666Fo.d,玉宁熙666Fo.X,玉宁熙666Fo.b,玉宁熙666Fo.E),'QLxgZ':function(t,G){return t(G);},'TFojS':function(t,G){return t(G);},'SMRdE':nx(玉宁熙666Fo.u,玉宁熙666Fo.o,玉宁熙666Fo.L,玉宁熙666Fo.v)+nm(玉宁熙666Fo.O,玉宁熙666Fo.y,玉宁熙666Fo.I,玉宁熙666Fo.j),'WgfFQ':function(t,G){return t(G);},'yUaUq':nm(玉宁熙666Fo.V,玉宁熙666Fo.k,玉宁熙666Fo.C,玉宁熙666Fo.R)+nm(玉宁熙666Fo.J,玉宁熙666Fo.nH,玉宁熙666Fo.nY,玉宁熙666Fo.na),'MTYhq':nx(玉宁熙666Fo.nJ,玉宁熙666Fo.np,玉宁熙666Fo.nK,玉宁熙666Fo.nA),'MReio':nx(玉宁熙666Fo.nl,玉宁熙666Fo.nU,玉宁熙666Fo.r0,玉宁熙666Fo.r1),'ZYiEF':nm(玉宁熙666Fo.r2,玉宁熙666Fo.r3,玉宁熙666Fo.r4,玉宁熙666Fo.r5)},f=r?.[nx(玉宁熙666Fo.r6,玉宁熙666Fo.r7,玉宁熙666Fo.r8,玉宁熙666Fo.r9)];if(!f)throw new Error(W[nm(玉宁熙666Fo.rn,玉宁熙666Fo.rr,玉宁熙666Fo.rF,玉宁熙666Fo.rW)]);const z={};z[nm(玉宁熙666Fo.rf,玉宁熙666Fo.rz,玉宁熙666Fo.rq,玉宁熙666Fo.rN)]='wy',z[nm(玉宁熙666Fo.rt,玉宁熙666Fo.rG,玉宁熙666Fo.re,玉宁熙666Fo.rZ)]=f;function nm(n,r,F,W){return 玉宁熙666nH(r- -玉宁熙666FE.n,r-玉宁熙666FE.r,F-玉宁熙666FE.F,W);}z[nm(玉宁熙666Fo.rP,玉宁熙666Fo.rT,玉宁熙666Fo.rS,玉宁熙666Fo.rD)]=F;const q=await W[nm(玉宁熙666Fo.rN,玉宁熙666Fo.ri,玉宁熙666Fo.rw,玉宁熙666Fo.rh)](httpFetch,nm(玉宁熙666Fo.rH,玉宁熙666Fo.rc,玉宁熙666Fo.rM,玉宁熙666Fo.rx)+nm(玉宁熙666Fo.rm,玉宁熙666Fo.rQ,玉宁熙666Fo.rB,玉宁熙666Fo.rs)+nm(玉宁熙666Fo.rg,玉宁熙666Fo.rd,玉宁熙666Fo.rX,玉宁熙666Fo.rb)+nx(玉宁熙666Fo.rE,玉宁熙666Fo.ru,玉宁熙666Fo.ro,玉宁熙666Fo.rL)+'rl',{'method':W[nx(玉宁熙666Fo.D,玉宁熙666Fo.rv,玉宁熙666Fo.rO,玉宁熙666Fo.ry)],'headers':{'Content-Type':W[nm(玉宁熙666Fo.rI,玉宁熙666Fo.rj,玉宁熙666Fo.rV,玉宁熙666Fo.rk)],'User-Agent':W[nm(玉宁熙666Fo.rC,玉宁熙666Fo.rR,玉宁熙666Fo.rY,玉宁熙666Fo.ra)],'X-Api-Key':''},'body':z,'follow_max':0x5,'timeout':0x2710}),{body:N}=q;function nx(n,r,F,W){return 玉宁熙666J(n-玉宁熙666Fu.n,r,F-玉宁熙666Fu.r,W- -玉宁熙666Fu.F);}if(!N||W[nx(玉宁熙666Fo.rJ,玉宁熙666Fo.rp,玉宁熙666Fo.rK,玉宁熙666Fo.rA)](isNaN,W[nm(玉宁熙666Fo.rl,玉宁熙666Fo.rU,玉宁熙666Fo.F0,玉宁熙666Fo.F1)](Number,N[nx(玉宁熙666Fo.F2,玉宁熙666Fo.F3,玉宁熙666Fo.F4,玉宁熙666Fo.F5)])))throw new Error(W[nx(玉宁熙666Fo.F6,玉宁熙666Fo.F7,玉宁熙666Fo.F8,玉宁熙666Fo.F9)]);switch(N[nm(玉宁熙666Fo.Fn,玉宁熙666Fo.Fr,玉宁熙666Fo.FF,玉宁熙666Fo.FW)]){case-0x664+-0x1*-0xf38+-0x80c:if(!N[nx(玉宁熙666Fo.Ff,玉宁熙666Fo.Fz,玉宁熙666Fo.Fq,玉宁熙666Fo.FN)]||!W[nx(玉宁熙666Fo.Ft,玉宁熙666Fo.FG,玉宁熙666Fo.Fe,玉宁熙666Fo.FZ)](isValidUrl,N[nm(玉宁熙666Fo.FP,玉宁熙666Fo.FT,玉宁熙666Fo.FS,玉宁熙666Fo.FD)]))throw new Error(W[nm(玉宁熙666Fo.Fi,玉宁熙666Fo.Fw,玉宁熙666Fo.Fh,玉宁熙666Fo.FH)]);return N[nm(玉宁熙666Fo.Fc,玉宁熙666Fo.FT,玉宁熙666Fo.FM,玉宁熙666Fo.Fx)][nm(玉宁熙666Fo.Fm,玉宁熙666Fo.FQ,玉宁熙666Fo.FB,玉宁熙666Fo.Fs)]();case 0x1f85+0x20*0xc9+0x1*-0x3712:throw new Error(W[nm(玉宁熙666Fo.Fg,玉宁熙666Fo.Fd,玉宁熙666Fo.FX,玉宁熙666Fo.Fb)]);case 0x1ca8+0x1*-0x23c5+0x8ca:throw new Error(W[nm(玉宁熙666Fo.FE,玉宁熙666Fo.Fu,玉宁熙666Fo.Fo,玉宁熙666Fo.FL)]);case 0x634+0x13c0+0x600*-0x4:throw new Error(nx(玉宁熙666Fo.Fv,玉宁熙666Fo.FO,玉宁熙666Fo.Fy,玉宁熙666Fo.FI)+',\x20'+(N[nx(-玉宁熙666Fo.Fj,玉宁熙666Fo.np,-玉宁熙666Fo.FV,玉宁熙666Fo.Fk)]??W[nx(玉宁熙666Fo.FC,玉宁熙666Fo.FR,玉宁熙666Fo.FY,玉宁熙666Fo.Fa)]));default:throw new Error(N[nx(玉宁熙666Fo.FJ,玉宁熙666Fo.Fz,玉宁熙666Fo.Fp,玉宁熙666Fo.FK)]??W[nx(玉宁熙666Fo.FA,玉宁熙666Fo.Fl,玉宁熙666Fo.FU,玉宁熙666Fo.W0)]);}},getKwUrl=async(r,F)=>{const 玉宁熙666FJ={n:'0x69a',r:0x65f,F:0x557,W:0x606,f:'4M%[',z:0xee,q:'0x94',N:'0x28',t:'faMn',G:'0x23',e:0xb5,Z:'0x64',P:'0x50d',T:'0x603',S:0x62d,D:0x74d,i:'0x3a3',w:'0x615',h:0x539,H:'0x3b3',c:'0x59c',M:'0x48a',x:'0x572',m:'0x52a',Q:0x3bb,B:0x5e5,s:0x542,g:0x478,d:0x4e5,X:'0x63a',b:0x4f3,E:0x530,u:0x5b1,o:'0x666',L:'0x744',v:0x606,O:0x77a,y:0x674,I:'0x6ed',j:'0x5b5',V:'0x5f7',k:0x7eb,C:'0x6d6',R:'0x67d',J:'XfK[',nH:'0x1d0',nY:'0x14d',na:'0x3a',nJ:'Xq9V',np:0x1c1,nK:'0x156',nA:0x1b,nl:'seb)',nU:0x1a0,r0:'0x4',r1:0x8a,r2:'0x803',r3:'0x6f4',r4:0x732,r5:'0x784',r6:0x633,r7:'0x74c',r8:0x6f3,r9:0x86a,rn:'4M%[',rr:0x135,rF:'0x193',rW:0xe5,rf:0x4a8,rz:'0x669',rq:0x4d0,rN:'0x4b0',rt:0x6a4,rG:0x6cd,re:0x729,rZ:0x60b,rP:'iON&',rT:0x18,rS:0x6,rD:'0x63',ri:'0x5f0',rw:'0x584',rh:0x729,rH:'0x5e0',rc:0x86f,rM:0x831,rx:'0x77e',rm:0x5f6,rQ:'BqVL',rB:0x103,rs:'0x144',rg:0x4a,rd:'@1#z',rX:0x1f1,rb:0xc,rE:0xd3,ru:'0x6b9',ro:'0x837',rL:0x786,rv:0x6eb,rO:'(QBM',ry:'0x2b',rI:'0x1cb',rj:0x17a,rV:'^LVX',rk:'0xca',rC:'0x20d',rR:0x109,rY:'0x8b5',ra:'0x6c9',rJ:'0x729',rp:0x6f8,rK:'%1Id',rA:'0x149',rl:'0x277',rU:0x170,F0:'%1Id',F1:0x3e,F2:'0x1b4',F3:'0xa3',F4:'8pFp',F5:0xdd,F6:0xea,F7:0x195,F8:'Gr1s',F9:0xf5,Fn:'0x2d',Fr:'0x7a',FF:'0x7b7',FW:'0x7f7',Ff:'0x6f7',Fz:'0x648',Fq:'0x6fe',FN:'0x492',Ft:'0x556',FG:0x55d,Fe:'0x5c6',FZ:'0x58a',FP:'0x4b5',FT:'0x5f7',FS:'AKIO',FD:'0x8f',Fi:0x16d,Fw:0xc3,Fh:'0x33',FH:0x1e5,Fc:'0x5f',FM:')ieN',Fx:0x24,Fm:0x9f,FQ:0x17,FB:'Ts9&',Fs:0x25,Fg:0x16c,Fd:'0xbc',FX:0x644,Fb:'0x620',FE:0x678,Fu:'0x7b4',Fo:0x739,FL:'0x63d',Fv:0x7b8,FO:0x3df,Fy:0x3e1,FI:'0x4ae',Fj:0x5fb,FV:0x6ec,Fk:0x585,FC:0x70b,FR:'0x778',FY:0x4bc,Fa:'0x52d',FJ:0x54f,Fp:'0x58f',FK:'0x5db',FA:'0x6f6',Fl:'0x668',FU:0x5a3,W0:'0x47e',W1:'0x51f',W2:'0x61a',W3:0x488,W4:'seb)',W5:0x153,W6:'0x74',W7:0x75,W8:']NCs',W9:'0xaf',Wn:'0x1',Wr:'0x45d',WF:'0x3d5',WW:0x461,Wf:0x46d,Wz:'^LVX',Wq:'0x258',WN:'0x321',Wt:0x178,WG:0x4d7,We:'0x707',WZ:0x66e,WP:'0x81e',WT:'0x37e',WS:'0x436',WD:0x502,Wi:0x464,Ww:0x45f,Wh:0x535,WH:'0x4ef',Wc:'0x4c1',WM:'0x5f8',Wx:'0x824',Wm:0x6c9,WQ:'0x5c7',WB:'0x859',Ws:'0x588',Wg:0x6de,Wd:0x75a,WX:'TMav',Wb:0xc6,WE:'0xe7',Wu:0x172,Wo:0x4c,WL:0x126,Wv:0x134,WO:0x2d9,Wy:'0x4c5',WI:'0x476',Wj:0x61b,WV:'24G2',Wk:'0xa4',WC:'0xf6',WR:'0x173',WY:'tQhR',Wa:'0x4f',WJ:0x27,Wp:'0x678',WK:0x621,WA:'0x5c9',Wl:'0x73c',WU:0x3bf,f0:'0x323',f1:0x477,f2:0x37f,f3:')ieN',f4:0xa3,f5:0xbe,f6:'0x13a',f7:'0x21a',f8:0x172},玉宁熙666Fa={n:'0x117',r:0x112,F:'0x1b1'},玉宁熙666FY={n:'0x25b',r:'0x2f1',F:0x169,W:'tQhR',f:0x631,z:0x498,q:'0x330',N:'0x567',t:'0x284',G:0x16c,e:'0x1d6',Z:'rUAH',P:0x6c7,T:0x519,S:0x63c,D:0x500,i:'0x4dd',w:0x372,h:0x1cd,H:'0x3f9',c:0x546,M:0x397,x:0x30f,m:0x324,Q:'0x55c',B:'0x4fa',s:'0x3dc',g:0x402,d:0x66b,X:'0x60d',b:'0x6e4',E:'0x54c',u:'0x176',o:'0x78',L:'0x25',v:'0wrE',O:0x116,y:0x93,I:0xef,j:'&gUu',V:'0x113',k:'0x13a',C:0x87,R:'%1Id',J:'0x495',nH:0x399,nY:'0x4d6',na:0x522,nJ:0x778,np:'0x5f0',nK:0x505,nA:'0x55f',nl:'0x64',nU:'0x8f',r0:'0x6e',r1:'y1od',r2:0x2c,r3:'0x2d',r4:'0x121',r5:'Gr1s',r6:'0x489',r7:'0x456',r8:'0x4ee',r9:0x52b,rn:0x157,rr:0x9,rF:0xb7,rW:'XfK['},玉宁熙666Fk={n:'0x70',r:0x43,F:0x35},W={'IrZNb':function(D,i){return D(i);},'wyphM':function(D,i){return D===i;},'EeeqL':nQ(玉宁熙666FJ.n,玉宁熙666FJ.r,玉宁熙666FJ.F,玉宁熙666FJ.W),'oWxSj':function(D,i){return D<=i;},'aztMJ':function(D,i){return D-i;},'jdjKA':function(D,i){return D*i;},'ZipBh':nB(玉宁熙666FJ.f,-玉宁熙666FJ.z,玉宁熙666FJ.q,玉宁熙666FJ.N)+'存在','FqSdl':nB(玉宁熙666FJ.t,玉宁熙666FJ.G,玉宁熙666FJ.e,-玉宁熙666FJ.Z),'sHhqw':nQ(玉宁熙666FJ.P,玉宁熙666FJ.T,玉宁熙666FJ.S,玉宁熙666FJ.D),'jIPtz':nQ(玉宁熙666FJ.i,玉宁熙666FJ.w,玉宁熙666FJ.h,玉宁熙666FJ.H)+'ac','UWYsg':nQ(玉宁熙666FJ.c,玉宁熙666FJ.M,玉宁熙666FJ.x,玉宁熙666FJ.m)+'ac','DNLRl':function(D,i){return D(i);},'QtxRE':function(D,i){return D!==i;},'hvmoT':nQ(玉宁熙666FJ.Q,玉宁熙666FJ.B,玉宁熙666FJ.s,玉宁熙666FJ.g)+'败','BazMc':nQ(玉宁熙666FJ.d,玉宁熙666FJ.X,玉宁熙666FJ.b,玉宁熙666FJ.E)+nQ(玉宁熙666FJ.u,玉宁熙666FJ.o,玉宁熙666FJ.L,玉宁熙666FJ.v)},f=r?.[nQ(玉宁熙666FJ.O,玉宁熙666FJ.y,玉宁熙666FJ.I,玉宁熙666FJ.j)];if(!f)throw new Error(W[nQ(玉宁熙666FJ.V,玉宁熙666FJ.k,玉宁熙666FJ.C,玉宁熙666FJ.R)]);const z={};z[nB(玉宁熙666FJ.J,-玉宁熙666FJ.nH,玉宁熙666FJ.nY,-玉宁熙666FJ.na)]=W[nB(玉宁熙666FJ.nJ,玉宁熙666FJ.np,-玉宁熙666FJ.nK,玉宁熙666FJ.nA)],z[nB(玉宁熙666FJ.nl,玉宁熙666FJ.nU,玉宁熙666FJ.r0,玉宁熙666FJ.r1)]=W[nQ(玉宁熙666FJ.r2,玉宁熙666FJ.r3,玉宁熙666FJ.r4,玉宁熙666FJ.r5)],z[nQ(玉宁熙666FJ.r6,玉宁熙666FJ.r7,玉宁熙666FJ.r8,玉宁熙666FJ.r9)]=W[nB(玉宁熙666FJ.rn,玉宁熙666FJ.rr,玉宁熙666FJ.rF,玉宁熙666FJ.rW)];function nQ(n,r,F,W){return 玉宁熙666nH(F-玉宁熙666Fk.n,r-玉宁熙666Fk.r,F-玉宁熙666Fk.F,W);}z[nQ(玉宁熙666FJ.rf,玉宁熙666FJ.rz,玉宁熙666FJ.rq,玉宁熙666FJ.rN)+'it']=W[nQ(玉宁熙666FJ.rt,玉宁熙666FJ.rG,玉宁熙666FJ.re,玉宁熙666FJ.rZ)],z[nB(玉宁熙666FJ.rP,玉宁熙666FJ.rT,-玉宁熙666FJ.rS,玉宁熙666FJ.rD)]=W[nQ(玉宁熙666FJ.ri,玉宁熙666FJ.rw,玉宁熙666FJ.rh,玉宁熙666FJ.rH)],z[nQ(玉宁熙666FJ.rc,玉宁熙666FJ.rM,玉宁熙666FJ.rx,玉宁熙666FJ.rm)]=W[nB(玉宁熙666FJ.rQ,-玉宁熙666FJ.rB,玉宁熙666FJ.rs,-玉宁熙666FJ.rg)],z[nB(玉宁熙666FJ.rd,玉宁熙666FJ.rX,-玉宁熙666FJ.rb,玉宁熙666FJ.rE)+nQ(玉宁熙666FJ.ru,玉宁熙666FJ.ro,玉宁熙666FJ.rL,玉宁熙666FJ.rv)]=W[nB(玉宁熙666FJ.rO,玉宁熙666FJ.ry,玉宁熙666FJ.rI,玉宁熙666FJ.rj)],z[nB(玉宁熙666FJ.rV,玉宁熙666FJ.rk,玉宁熙666FJ.rC,玉宁熙666FJ.rR)]=W[nQ(玉宁熙666FJ.rY,玉宁熙666FJ.ra,玉宁熙666FJ.rJ,玉宁熙666FJ.rp)];const q=z,N=q[F];if(!N)throw new Error(nB(玉宁熙666FJ.rK,-玉宁熙666FJ.rA,-玉宁熙666FJ.rl,-玉宁熙666FJ.rU)+'\x20'+F);const t=(D=-0x6b3+0x1*-0xaa9+0x1160)=>{const 玉宁熙666FR={n:'0x12e',r:0x8e,F:'0xf2'},玉宁熙666FC={n:0xd2,r:'0x17c',F:'0xcc'};function ns(n,r,F,W){return nB(W,r-玉宁熙666FC.n,F-玉宁熙666FC.r,F-玉宁熙666FC.F);}function ng(n,r,F,W){return nQ(n-玉宁熙666FR.n,r-玉宁熙666FR.r,r- -玉宁熙666FR.F,W);}if(W[ns(玉宁熙666FY.n,玉宁熙666FY.r,玉宁熙666FY.F,玉宁熙666FY.W)](W[ng(玉宁熙666FY.f,玉宁熙666FY.z,玉宁熙666FY.q,玉宁熙666FY.N)],W[ns(玉宁熙666FY.t,玉宁熙666FY.G,玉宁熙666FY.e,玉宁熙666FY.Z)])){if(W[ng(玉宁熙666FY.P,玉宁熙666FY.T,玉宁熙666FY.S,玉宁熙666FY.D)](D,-0x1433+-0x1f*-0x11b+-0xe12))return 0x5bf*0x3+-0x3*0xb8d+0x8b5*0x2;const w=Math[ng(玉宁熙666FY.i,玉宁熙666FY.w,玉宁熙666FY.h,玉宁熙666FY.H)](W[ng(玉宁熙666FY.c,玉宁熙666FY.M,玉宁熙666FY.x,玉宁熙666FY.m)](Math[ng(玉宁熙666FY.Q,玉宁熙666FY.B,玉宁熙666FY.s,玉宁熙666FY.g)](-0xf*0x16b+0x1*-0x349+0x198e,D),-0x1dc5+0x1c*0x11+0x1bea),Number[ng(玉宁熙666FY.d,玉宁熙666FY.X,玉宁熙666FY.b,玉宁熙666FY.E)+ns(-玉宁熙666FY.u,-玉宁熙666FY.o,-玉宁熙666FY.L,玉宁熙666FY.v)+'ER']);return Math[ns(-玉宁熙666FY.O,-玉宁熙666FY.y,-玉宁熙666FY.I,玉宁熙666FY.j)](W[ns(-玉宁熙666FY.V,玉宁熙666FY.k,玉宁熙666FY.C,玉宁熙666FY.R)](Math[ng(玉宁熙666FY.J,玉宁熙666FY.nH,玉宁熙666FY.nY,玉宁熙666FY.na)](),w));}else return XuHqrm[ng(玉宁熙666FY.nJ,玉宁熙666FY.np,玉宁熙666FY.nK,玉宁熙666FY.nA)](F,new W(ns(-玉宁熙666FY.nl,-玉宁熙666FY.nU,-玉宁熙666FY.r0,玉宁熙666FY.r1)+ns(玉宁熙666FY.r2,玉宁熙666FY.r3,玉宁熙666FY.r4,玉宁熙666FY.r5)+ng(玉宁熙666FY.r6,玉宁熙666FY.r7,玉宁熙666FY.r8,玉宁熙666FY.r9)+ns(-玉宁熙666FY.rn,玉宁熙666FY.rr,-玉宁熙666FY.rF,玉宁熙666FY.rW)));},G=W[nB(玉宁熙666FJ.F0,玉宁熙666FJ.F1,-玉宁熙666FJ.F2,-玉宁熙666FJ.F3)](t,0x86e+0x3*-0xbec+-0x2*-0xdad),e=W[nB(玉宁熙666FJ.F4,-玉宁熙666FJ.F5,-玉宁熙666FJ.F6,-玉宁熙666FJ.F7)](t,0x419+0xd51+0x2*-0x8b3),Z=nB(玉宁熙666FJ.F8,玉宁熙666FJ.F9,-玉宁熙666FJ.Fn,玉宁熙666FJ.Fr)+nQ(玉宁熙666FJ.FF,玉宁熙666FJ.FW,玉宁熙666FJ.Ff,玉宁熙666FJ.Fz)+nQ(玉宁熙666FJ.Fq,玉宁熙666FJ.FN,玉宁熙666FJ.Ft,玉宁熙666FJ.FG)+nQ(玉宁熙666FJ.Fe,玉宁熙666FJ.FZ,玉宁熙666FJ.FP,玉宁熙666FJ.FT)+nB(玉宁熙666FJ.FS,-玉宁熙666FJ.FD,-玉宁熙666FJ.Fi,-玉宁熙666FJ.Fw)+nB(玉宁熙666FJ.F0,玉宁熙666FJ.Fh,玉宁熙666FJ.FH,玉宁熙666FJ.Fc)+nB(玉宁熙666FJ.FM,-玉宁熙666FJ.Fx,-玉宁熙666FJ.Fm,-玉宁熙666FJ.FQ)+nB(玉宁熙666FJ.FB,玉宁熙666FJ.Fs,-玉宁熙666FJ.Fg,-玉宁熙666FJ.Fd)+nQ(玉宁熙666FJ.FX,玉宁熙666FJ.g,玉宁熙666FJ.Fb,玉宁熙666FJ.FE)+nQ(玉宁熙666FJ.Fu,玉宁熙666FJ.Fo,玉宁熙666FJ.FL,玉宁熙666FJ.Fv)+nQ(玉宁熙666FJ.FO,玉宁熙666FJ.Fy,玉宁熙666FJ.FI,玉宁熙666FJ.Fj)+nQ(玉宁熙666FJ.FV,玉宁熙666FJ.Fk,玉宁熙666FJ.FC,玉宁熙666FJ.FR)+nQ(玉宁熙666FJ.FY,玉宁熙666FJ.Fa,玉宁熙666FJ.FJ,玉宁熙666FJ.Fp)+nQ(玉宁熙666FJ.FK,玉宁熙666FJ.FA,玉宁熙666FJ.Fl,玉宁熙666FJ.FU)+nQ(玉宁熙666FJ.W0,玉宁熙666FJ.W1,玉宁熙666FJ.W2,玉宁熙666FJ.W3)+nB(玉宁熙666FJ.W4,-玉宁熙666FJ.W5,玉宁熙666FJ.W6,-玉宁熙666FJ.W7)+'='+f+nB(玉宁熙666FJ.W8,玉宁熙666FJ.z,-玉宁熙666FJ.W9,-玉宁熙666FJ.Wn)+N+nQ(玉宁熙666FJ.Wr,玉宁熙666FJ.WF,玉宁熙666FJ.WW,玉宁熙666FJ.Wf)+G+(nB(玉宁熙666FJ.Wz,-玉宁熙666FJ.Wq,-玉宁熙666FJ.WN,-玉宁熙666FJ.Wt)+nQ(玉宁熙666FJ.WG,玉宁熙666FJ.We,玉宁熙666FJ.WZ,玉宁熙666FJ.WP))+e,P=await W[nQ(玉宁熙666FJ.WT,玉宁熙666FJ.WS,玉宁熙666FJ.WD,玉宁熙666FJ.Wi)](httpFetch,Z);if(W[nQ(玉宁熙666FJ.Ww,玉宁熙666FJ.Wh,玉宁熙666FJ.WH,玉宁熙666FJ.Wc)](P?.[nQ(玉宁熙666FJ.WM,玉宁熙666FJ.Wx,玉宁熙666FJ.Wm,玉宁熙666FJ.WQ)]?.[nQ(玉宁熙666FJ.WB,玉宁熙666FJ.Ws,玉宁熙666FJ.Wg,玉宁熙666FJ.Wd)],0x1622+0x1*0x206d+-0xd*0x423))throw new Error(P?.[nB(玉宁熙666FJ.WX,-玉宁熙666FJ.Wb,-玉宁熙666FJ.WE,-玉宁熙666FJ.Wu)]?.[nB(玉宁熙666FJ.J,玉宁熙666FJ.Wo,玉宁熙666FJ.WL,玉宁熙666FJ.Wv)]||W[nQ(玉宁熙666FJ.WO,玉宁熙666FJ.Wy,玉宁熙666FJ.WI,玉宁熙666FJ.Wj)]);function nB(n,r,F,W){return 玉宁熙666J(n-玉宁熙666Fa.n,n,F-玉宁熙666Fa.r,W- -玉宁熙666Fa.F);}const T=P?.[nB(玉宁熙666FJ.WV,玉宁熙666FJ.Wk,玉宁熙666FJ.WC,玉宁熙666FJ.WR)]?.[nB(玉宁熙666FJ.WY,-玉宁熙666FJ.Wa,-玉宁熙666FJ.W6,玉宁熙666FJ.WJ)]?.[nQ(玉宁熙666FJ.Wp,玉宁熙666FJ.WK,玉宁熙666FJ.WA,玉宁熙666FJ.Wl)];if(!T)throw new Error(W[nQ(玉宁熙666FJ.WU,玉宁熙666FJ.f0,玉宁熙666FJ.f1,玉宁熙666FJ.f2)]);const S=T[nB(玉宁熙666FJ.f3,-玉宁熙666FJ.f4,玉宁熙666FJ.Fn,-玉宁熙666FJ.f5)+'s']('?')?T[nB(玉宁熙666FJ.FB,玉宁熙666FJ.f6,玉宁熙666FJ.f7,玉宁熙666FJ.f8)]('?')[-0x20b3*-0x1+0xa*0x212+-0x3567]:T;return S;},getKgUrl=async(n,r)=>{const 玉宁熙666W4={n:'0x736',r:0x8b2,F:'0x78b',W:0x7dc,f:'0x2b9',z:0x1a9,q:'0x9',N:'Ph1w',t:'0x510',G:'0x373',e:0x426,Z:0x5a4,P:0x190,T:0x253,S:0x315,D:'pEiU',i:0x38f,w:0x1e1,h:'0x1af',H:'WFf6',c:'0x25d',M:'0x1c5',x:'0x2bc',m:'C#NM',Q:'0x255',B:0x2b0,s:'0x1f0',g:'TfKC',d:'0x7e4',X:'0x693',b:0x745,E:'0x951',u:0x50c,o:0x6a0,L:'0x4a8',v:'0x48d',O:'0x513',y:'0x4aa',I:'0x59e',j:'0x54b',V:0x7ad,k:0x6cc,C:'0x6c3',R:0x906,J:0x5be,nH:0x482,nY:'0x60f',na:'0x538',nJ:'0x5c3',np:'0x607',nK:'0x5fd',nA:0x69b,nl:0x207,nU:0x28d,r0:'0x18f',r1:'tQhR',r2:'0x2cf',r3:'0x16c',r4:0x315,r5:']NCs',r6:'0x75b',r7:0x8e9,r8:'0x744',r9:0x887,rn:'0x798',rr:0x8f8,rF:0x760,rW:0x82b,rf:'0x2a4',rz:0x237,rq:0x34e,rN:'#hg(',rt:'0x75',rG:'0xa2',re:'0x79',rZ:'^LVX',rP:0x21e,rT:0x112,rS:0xde,rD:'l)HW',ri:'0x14e',rw:'0x5e',rh:'0x195',rH:0x28b,rc:0xa8,rM:'&)^2',rx:0x440,rm:0x313,rQ:0x3c3,rB:'@1#z',rs:'0x100',rg:'0x1e0',rd:0x10b,rX:'mD3e',rb:0x168,rE:'0x20b',ru:0x5a,ro:'dXM)',rL:'0x67b',rv:'0x611',rO:'0x527',ry:'0x53b',rI:0x32c,rj:0x1cc,rV:'0x9f',rk:'0xde',rC:'0x9b',rR:'PbsC',rY:0x3b4,ra:'0x342',rJ:0x2ba,rp:'Gr1s',rK:'0x49b',rA:'0x3cf',rl:'AKIO',rU:'0x27f',F0:'0x2c5',F1:0x448,F2:'&gUu',F3:'0x780',F4:'0x8f7',F5:0x8bb,F6:'0x66f',F7:'0x40b',F8:'0x2d9',F9:0x1d2,Fn:'d!&J',Fr:'0xdf',FF:0x3a,FW:'0x4',Ff:'rUAH',Fz:'0x507',Fq:0x608,FN:0x545,Ft:'0x4c0',FG:'0x5ad',Fe:0x582,FZ:'0x684',FP:0x5d0,FT:'0x673',FS:'0x522',FD:'0x594',Fi:'0x730',Fw:0x1a5,Fh:0x22a,FH:0xdd,Fc:'p6$m',FM:'0x6a1',Fx:0x727,Fm:'0x5b6',FQ:'0x6a8',FB:'0x740',Fs:0x892,Fg:'0x823',Fd:0x6a8,FX:'0x10a',Fb:'0x9d',FE:0xb8,Fu:'0x31c',Fo:'0x1a5',FL:'0x193',Fv:'XfK[',FO:0x126,Fy:0xec,FI:0x9d,Fj:'C#NM',FV:0x637,Fk:0x70b,FC:0x571,FR:0x565,FY:0x6a1,Fa:0x5b6,FJ:'0x539',Fp:'0x75f',FK:'0x737',FA:0x5aa,Fl:'0x80d',FU:0x84d,W0:'0x1d2',W1:'0x21c',W2:'0x31e',W3:'0x2fb',W4:'0x18e',W5:'0xe7',W6:'0x101',W7:'0xa3',W8:'0x2d',W9:'Xq9V',Wn:0x5c,Wr:0xc,WF:0xb1,WW:'LXSI',Wf:'0x144',Wz:'0x27',Wq:'0x7f',WN:'%1Id',Wt:'0x1b2',WG:'0x256',We:'0x35f',WZ:'0x76a',WP:0x71b,WT:0x66d,WS:0x7ed,WD:'0x3ab',Wi:0x29b,Ww:'0x407',Wh:'(QBM',WH:'0x3a7',Wc:0x243,WM:0x394,Wx:'0x511',Wm:'0x45a',WQ:'0x3f1',WB:0x3bd,Ws:'0x80b',Wg:0x727,Wd:'0x65d',WX:0x7c7,Wb:'0x231',WE:0x80,Wu:0x9e,Wo:'AKIO',WL:'0x600',Wv:0x455,WO:0x4d4,Wy:0x77f,WI:0x21c,Wj:'0x78',WV:0xf7,Wk:']NCs',WC:'0x181',WR:0x2ae,WY:'0x1f1',Wa:'y1od',WJ:0x2b4,Wp:'0x285',WK:0x20b,WA:'24G2',Wl:'0x590',WU:'0x563',f0:0x57a,f1:0x422},玉宁熙666W3={n:0x129,r:'0x7f',F:'0x12'},玉宁熙666W2={n:'0xde',r:'0x122',F:'0x12b'},F={'Wznjo':function(G,Z){return G>Z;},'tmjuk':function(G,Z,P){return G(Z,P);},'dsIdW':nd(玉宁熙666W4.n,玉宁熙666W4.r,玉宁熙666W4.F,玉宁熙666W4.W),'CtBUI':nX(玉宁熙666W4.f,玉宁熙666W4.z,玉宁熙666W4.q,玉宁熙666W4.N)+nd(玉宁熙666W4.t,玉宁熙666W4.G,玉宁熙666W4.e,玉宁熙666W4.Z),'HSyiZ':nX(玉宁熙666W4.P,玉宁熙666W4.T,玉宁熙666W4.S,玉宁熙666W4.D)+'存在','xGpjN':function(G,Z){return G!==Z;},'KKaTa':nX(玉宁熙666W4.i,玉宁熙666W4.w,玉宁熙666W4.h,玉宁熙666W4.H),'lrkfO':function(G,Z){return G(Z);},'VTvGc':function(G,Z){return G===Z;},'mwwat':function(G,Z){return G===Z;},'BlkSh':nX(玉宁熙666W4.c,玉宁熙666W4.M,玉宁熙666W4.x,玉宁熙666W4.m),'SoDXk':function(G,Z){return G!==Z;},'yvxFp':nX(玉宁熙666W4.Q,玉宁熙666W4.B,玉宁熙666W4.s,玉宁熙666W4.g),'tRGHV':nd(玉宁熙666W4.d,玉宁熙666W4.X,玉宁熙666W4.b,玉宁熙666W4.E),'dheXm':nd(玉宁熙666W4.u,玉宁熙666W4.o,玉宁熙666W4.L,玉宁熙666W4.v),'hlXNl':nd(玉宁熙666W4.O,玉宁熙666W4.y,玉宁熙666W4.I,玉宁熙666W4.j)+nd(玉宁熙666W4.V,玉宁熙666W4.k,玉宁熙666W4.C,玉宁熙666W4.R)},W=n?.[nd(玉宁熙666W4.J,玉宁熙666W4.nH,玉宁熙666W4.nY,玉宁熙666W4.na)]?.[nd(玉宁熙666W4.nJ,玉宁熙666W4.np,玉宁熙666W4.nK,玉宁熙666W4.nA)+nX(玉宁熙666W4.nl,玉宁熙666W4.nU,玉宁熙666W4.r0,玉宁熙666W4.r1)]?.()||'';if(!W)throw new Error(F[nX(玉宁熙666W4.r2,玉宁熙666W4.r3,玉宁熙666W4.r4,玉宁熙666W4.r5)]);function nd(n,r,F,W){return 玉宁熙666nH(n-玉宁熙666W2.n,r-玉宁熙666W2.r,F-玉宁熙666W2.F,r);}const f=n[nd(玉宁熙666W4.r6,玉宁熙666W4.r7,玉宁熙666W4.r8,玉宁熙666W4.r9)]||n['id']||'',z=n[nd(玉宁熙666W4.rn,玉宁熙666W4.rr,玉宁熙666W4.rF,玉宁熙666W4.rW)]||'';let q='';const N=n[nX(玉宁熙666W4.rf,玉宁熙666W4.rz,玉宁熙666W4.rq,玉宁熙666W4.rN)]||{};if(N[r]?.[nX(-玉宁熙666W4.rt,玉宁熙666W4.rG,-玉宁熙666W4.re,玉宁熙666W4.rZ)])q=nX(玉宁熙666W4.rP,玉宁熙666W4.rT,玉宁熙666W4.rS,玉宁熙666W4.rD)+N[r][nX(玉宁熙666W4.ri,玉宁熙666W4.rw,玉宁熙666W4.rh,玉宁熙666W4.H)];try{if(F[nX(玉宁熙666W4.rH,玉宁熙666W4.r0,玉宁熙666W4.rc,玉宁熙666W4.rM)](F[nX(玉宁熙666W4.rx,玉宁熙666W4.rm,玉宁熙666W4.rQ,玉宁熙666W4.rB)],F[nX(玉宁熙666W4.rs,玉宁熙666W4.rg,玉宁熙666W4.rd,玉宁熙666W4.rX)])){if(aOKPoq[nX(玉宁熙666W4.rb,玉宁熙666W4.rE,玉宁熙666W4.ru,玉宁熙666W4.ro)](f,z[nd(玉宁熙666W4.rL,玉宁熙666W4.rv,玉宁熙666W4.rO,玉宁熙666W4.ry)]))q[nX(玉宁熙666W4.rI,玉宁熙666W4.rj,玉宁熙666W4.rd,玉宁熙666W4.g)](N);}else{const G=nX(-玉宁熙666W4.rV,玉宁熙666W4.rk,-玉宁熙666W4.rC,玉宁熙666W4.rR)+nX(玉宁熙666W4.rY,玉宁熙666W4.ra,玉宁熙666W4.rJ,玉宁熙666W4.rp)+nX(玉宁熙666W4.rK,玉宁熙666W4.S,玉宁熙666W4.rA,玉宁熙666W4.rl)+nX(玉宁熙666W4.rU,玉宁熙666W4.F0,玉宁熙666W4.F1,玉宁熙666W4.F2)+nd(玉宁熙666W4.F3,玉宁熙666W4.F4,玉宁熙666W4.F5,玉宁熙666W4.F6)+nX(玉宁熙666W4.F7,玉宁熙666W4.F8,玉宁熙666W4.F9,玉宁熙666W4.Fn)+nX(玉宁熙666W4.Fr,玉宁熙666W4.FF,玉宁熙666W4.FW,玉宁熙666W4.Ff)+r+(nd(玉宁熙666W4.Fz,玉宁熙666W4.Fq,玉宁熙666W4.FN,玉宁熙666W4.Ft)+nd(玉宁熙666W4.FG,玉宁熙666W4.Fe,玉宁熙666W4.FZ,玉宁熙666W4.FP))+W+(nd(玉宁熙666W4.FT,玉宁熙666W4.FS,玉宁熙666W4.FD,玉宁熙666W4.Fi)+'d=')+f+(nX(玉宁熙666W4.Fw,玉宁熙666W4.Fh,玉宁熙666W4.FH,玉宁熙666W4.Fc)+'d=')+z+q,Z=await F[nd(玉宁熙666W4.FM,玉宁熙666W4.Fx,玉宁熙666W4.Fm,玉宁熙666W4.FQ)](httpFetch,G);if(F[nd(玉宁熙666W4.FB,玉宁熙666W4.Fs,玉宁熙666W4.Fg,玉宁熙666W4.Fd)](Z?.[nX(玉宁熙666W4.FX,玉宁熙666W4.Fb,玉宁熙666W4.FE,玉宁熙666W4.rN)]?.[nX(玉宁熙666W4.Fu,玉宁熙666W4.Fo,玉宁熙666W4.FL,玉宁熙666W4.Fv)],0x1031+0x2099+-0x3002)&&Z[nX(玉宁熙666W4.FO,玉宁熙666W4.Fy,玉宁熙666W4.FI,玉宁熙666W4.Fj)]?.[nd(玉宁熙666W4.FV,玉宁熙666W4.Fk,玉宁熙666W4.FC,玉宁熙666W4.FR)]&&F[nd(玉宁熙666W4.FY,玉宁熙666W4.Fa,玉宁熙666W4.FJ,玉宁熙666W4.Fp)](isValidUrl,Z[nd(玉宁熙666W4.FK,玉宁熙666W4.FA,玉宁熙666W4.Fl,玉宁熙666W4.FU)][nX(玉宁熙666W4.W0,玉宁熙666W4.W1,玉宁熙666W4.W2,玉宁熙666W4.rD)]))return F[nX(玉宁熙666W4.W3,玉宁熙666W4.W4,玉宁熙666W4.W5,玉宁熙666W4.g)](F[nX(-玉宁熙666W4.W6,玉宁熙666W4.W7,玉宁熙666W4.W8,玉宁熙666W4.W9)],F[nX(玉宁熙666W4.Wn,玉宁熙666W4.Wr,-玉宁熙666W4.WF,玉宁熙666W4.WW)])?Z[nX(玉宁熙666W4.Wf,玉宁熙666W4.Wz,玉宁熙666W4.Wq,玉宁熙666W4.WN)][nX(玉宁熙666W4.Wt,玉宁熙666W4.WG,玉宁熙666W4.We,玉宁熙666W4.rR)][nd(玉宁熙666W4.WZ,玉宁熙666W4.WP,玉宁熙666W4.WT,玉宁熙666W4.WS)]():(F[nX(玉宁熙666W4.WD,玉宁熙666W4.Wi,玉宁熙666W4.Ww,玉宁熙666W4.Wh)](W,F[nX(玉宁熙666W4.WH,玉宁熙666W4.Wc,玉宁熙666W4.WM,玉宁熙666W4.rZ)],f),z);}}catch(P){if(F[nd(玉宁熙666W4.Wx,玉宁熙666W4.Wm,玉宁熙666W4.WQ,玉宁熙666W4.WB)](F[nd(玉宁熙666W4.Ws,玉宁熙666W4.Wg,玉宁熙666W4.Wd,玉宁熙666W4.WX)],F[nX(玉宁熙666W4.Wb,玉宁熙666W4.WE,-玉宁熙666W4.Wu,玉宁熙666W4.Wo)]))F[nd(玉宁熙666W4.WL,玉宁熙666W4.Wv,玉宁熙666W4.WO,玉宁熙666W4.Wy)](devLog,F[nX(玉宁熙666W4.WI,玉宁熙666W4.Wj,-玉宁熙666W4.WV,玉宁熙666W4.Wk)],P[nX(玉宁熙666W4.WC,玉宁熙666W4.WR,玉宁熙666W4.WY,玉宁熙666W4.Wa)]);else throw new r(F[nX(玉宁熙666W4.WJ,玉宁熙666W4.Wp,玉宁熙666W4.WK,玉宁熙666W4.WA)]);}function nX(n,r,F,W){return 玉宁熙666J(n-玉宁熙666W3.n,W,F-玉宁熙666W3.r,r-玉宁熙666W3.F);}throw new Error(F[nd(玉宁熙666W4.Wl,玉宁熙666W4.WU,玉宁熙666W4.f0,玉宁熙666W4.f1)]);},getMgUrl=async(n,r)=>{const 玉宁熙666WQ={n:'0x8ff',r:0x7e2,F:'0x6d6',W:0x866,f:'0x86b',z:'0x756',q:0x61b,N:0x70a,t:'0x112',G:0xd9,e:'4M%[',Z:'0x204',P:0x5f6,T:'0x69f',S:'0x759',D:0x593,i:'0x5f',w:'0xa3',h:'@1#z',H:'0x5e6',c:'0x657',M:'0x541',x:0x5ea,m:'0x14',Q:0x2b,B:'8pFp',s:'0x102',g:'0x1d5',d:'0xd7',X:'iON&',b:0xe,E:'0x84f',u:'0x717',o:0x817,L:0x658,v:'0xaa',O:0x4b,y:'097#',I:'0x54',j:'0x7cd',V:0x7f9,k:'0x924',C:'0x7c8',R:0x6f2,J:0x76d,nH:'0x888',nY:0x736,na:0x4cd,nJ:'0x5e7',np:0x4e0,nK:0x699,nA:'0x3e',nl:0x10,nU:'%1Id',r0:'0x138',r1:'0x6ae',r2:'0x79f',r3:0x6a4,r4:'0x6ad',r5:'0x2d',r6:'0x55',r7:'Ts9&',r8:0xca,r9:0x78,rn:'tQhR',rr:0x18d,rF:'0x453',rW:'0x54e',rf:'0x5db',rz:'0x421',rq:0x59d,rN:'0x72b',rt:'0x5f6',rG:0x74b,re:'0x9be',rZ:'0x889',rP:'0xa1f',rT:'0x86a',rS:0xab,rD:'0x87',ri:'BqVL',rw:0x29,rh:'0x69d',rH:'0x7d1',rc:0x6ba,rM:'0x772',rx:'0x477',rm:'0x557',rQ:'0x61c',rB:0x4ce,rs:'0x511',rg:0x5d8,rd:0x635,rX:0x54f,rb:0x5a4,rE:'0x555',ru:'0x4e4',ro:'0x41d',rL:0x566,rv:0x5ae,rO:'0x472',ry:'0x5fc',rI:0xb1,rj:'0x78',rV:'dXM)',rk:'0x38',rC:0x20,rR:'0x4',rY:'Ph1w',ra:0x120,rJ:'0x5c0',rp:0x57e,rK:0x63b,rA:0x705,rl:'0x8ad',rU:0x807,F0:'0x8ac',F1:0x8f6,F2:'0x76c',F3:0x638,F4:0x7a4,F5:0x5d1,F6:0x9b7,F7:0x855,F8:0x7df,F9:'0x8c5',Fn:'0x62a',Fr:0x70c,FF:0x671,FW:0x594,Ff:0x6b6,Fz:0x603,Fq:0x59e,FN:'0x622',Ft:0x237,FG:0xf2,Fe:'C$J7',FZ:0x65,FP:'0x1e7',FT:'0x11c',FS:'0x79',FD:0x6cb,Fi:0x79f,Fw:'0x7d7',Fh:0x8a1,FH:0x6a7,Fc:'0x7fa',FM:0x7da,Fx:'0x7e5',Fm:0xf5,FQ:'0x167',FB:')ieN',Fs:0x3f,Fg:'0x5e8',Fd:0x54e,FX:0x50c,Fb:0x5df,FE:'0x1e7',Fu:'0x162',Fo:'pEiU',FL:0x87,Fv:'0x191',FO:'0xd6',Fy:'l)HW',FI:'0x196',Fj:0xa2,FV:0xaf,Fk:'&)^2',FC:'0x5a',FR:0x291,FY:'0x127',Fa:'PbsC',FJ:'0x25a',Fp:'0x996',FK:0x87c,FA:0x748,Fl:'0x6dc',FU:'0x7ef',W0:'0x680',W1:0x6e2,W2:'0x743',W3:'0x7bc',W4:0x6ce,W5:'0x6b6',W6:'0x750',W7:'0xd2',W8:0x7a,W9:'tQhR',Wn:0xa,Wr:0x738,WF:'0x6bd',WW:0x518,Wf:'0x6e5',Wz:'0x6d5',Wq:'0x77d',WN:0x6a5,Wt:0x6d0,WG:0x85a,We:'0x794',WZ:'0x896',WP:'0x4c',WT:'0x14c',WS:'0x96',WD:'0x5a',Wi:'0xc0',Ww:'mD3e',Wh:'0x23',WH:'0xf5',Wc:0x64,WM:'macp',Wx:'0x132',Wm:'0x47d',WQ:'0x600',WB:'0x51d',Ws:0x688,Wg:0x5d7,Wd:'0x64b',WX:'0x6ec',Wb:'0x67f',WE:'0x137',Wu:'0x15d',Wo:'faMn',WL:0x66,Wv:0x793,WO:0x682,Wy:0x82b,WI:'0x68f',Wj:0x2a,WV:0x48,Wk:'C#NM',WC:'0x9c',WR:0x5c,WY:0x1b6,Wa:'rUAH',WJ:0x14c,Wp:'0xa2',WK:'0x66',WA:'0x144',Wl:0x767,WU:'0x711',f0:'0x607',f1:'0x58b',f2:0x6b0,f3:'0x614',f4:0x56d,f5:0x6e0,f6:'0x173',f7:0x4a,f8:'LXSI',f9:0x57,fn:0x16e,fr:'0xa3',fF:'0x50',fW:0x137,ff:'0xd5',fz:0x1e3,fq:'0x90',fN:'0x117',ft:'Gr1s',fG:'0xd5',fe:0x7d,fZ:'0x13d',fP:'HjuD',fT:0x18,fS:0x1b,fD:0x10a,fi:'Gr1s',fw:'0x9b',fh:'0x783',fH:0x7c8,fc:'0x8af',fM:'0x7d8',fx:0xe7,fm:'0xa1',fQ:'0xc7',fB:'0x205',fs:0x12b,fg:'0x1b3',fd:'0x6cc',fX:0x6d5,fb:0x681,fE:0x544,fu:0x960,fo:'0x81f',fL:0x704,fv:'0x6ee',fO:'0x660',fy:0x5ac,fI:0x57d,fj:0x56e,fV:0x5ea,fk:'0x77a',fC:0x8b2,fR:0x85c,fY:0x676,fa:'0x6d5',fJ:0x549,fp:0x760,fK:0x176,fA:'0x18e',fl:0x1b6,fU:'0x79e',z0:'0x770',z1:0x72a,z2:'0x6ac',z3:'0x434',z4:'0x5aa',z5:'0x67a',z6:0x541,z7:0x690,z8:'0x6b7',z9:'0x765',zn:0x6c4,zr:0x7ce,zF:'0x6d2',zW:0x6b7,zf:'0x5d0',zz:0x259,zq:'0xc9',zN:'097#',zt:0x69,zG:0x13a,ze:0xea,zZ:0x788,zP:'0x791',zT:'0x8d9',zS:0x756,zD:'0x10f',zi:'g#Bc',zw:'0x1e2',zh:0x178,zH:'0x6d',zc:'*Wf^',zM:'0x172',zx:'0x882',zm:'0x806',zQ:'0x6ce',zB:'0x4e7',zs:0x53e,zg:'0x67f',zd:'0x550',zX:0x84e,zb:0x75f,zE:'0x856',zu:'0x841',zo:'0x7e4',zL:0x75f,zv:0x910,zO:'0x84c',zy:'0x258',zI:'0x10a',zj:'BqVL',zV:0x178,zk:'0x20d',zC:'0x16a',zR:'d!&J',zY:0x240,za:0x59,zJ:'0x1ba',zp:')$Ec',zK:0x214,zA:'0x900',zl:0x7d8,zU:'0x699',q0:0x672,q1:0x93e,q2:0x842,q3:0x763,q4:0x8e7,q5:0x10,q6:0x51,q7:'d!&J',q8:0x18c,q9:0x85e,qn:0x909,qr:'0xa18',qF:0x206,qW:0xff,qf:'0x289',qz:0x1,qq:'PbsC',qN:0x4e4,qt:'0x549',qG:'0x58d',qe:'0x68c',qZ:0xe8,qP:'0xbf',qT:'p6$m',qS:'0x7',qD:0x277,qi:'0x104',qw:'^LVX',qh:0x82,qH:'0x287',qc:0x151,qM:'%1Id',qx:0xf,qm:'0x152',qQ:'0x18c',qB:'AKIO',qs:0x331,qg:'0x0',qd:0x54,qX:'GLgb',qb:0x13,qE:0x13e,qu:0xc8,qo:'Gr1s',qL:'0xb0',qv:0x6b2,qO:'0x6f8',qy:'0x6fd',qI:0x6ab,qj:0x278,qV:'0xcd',qk:'SIWj',qC:0x1bc,qR:'pEiU',qY:0x138,qa:0x713,qJ:0x762,qp:'0x865',qK:'0xd',qA:0x1a,ql:0xdc,qU:'0x1bb',N0:'0x121',N1:0x1d4,N2:0x227,N3:'0x13f',N4:'24G2',N5:0x27f,N6:'0x8a6',N7:0x7bd,N8:0x82b,N9:0x6b8,Nn:0x8f5,Nr:0x94d,NF:0x70b,NW:'0x838',Nf:0x8d3,Nz:0x8e0,Nq:0x6ec,NN:0x6bb,Nt:'0x682',NG:0x62f,Ne:0x6f0,NZ:'0x63d',NP:'0x586',NT:0x764,NS:0x2b7,ND:'0x13e',Ni:'pEiU',Nw:'0x92',Nh:0x7e8,NH:0x6ae,Nc:0x678,NM:0x7fa,Nx:'0x63a',Nm:0x5f0,NQ:'0x547',NB:0x6e9,Ns:'0x803',Ng:'0x6e9',Nd:0x592,NX:'0x5bd',Nb:'0x29e',NE:'0x12f',Nu:0x1d3,No:0x2c,NL:0x129,Nv:'Ph1w',NO:0x165,Ny:'0x3',NI:0x193,Nj:0x19,NV:'0xc',Nk:'0x14d',NC:0x173,NR:'0x193',NY:'HjuD',Na:'0x314',NJ:0x9,Np:'0x6b',NK:'@1#z',NA:0x6b,Nl:'0x5da',NU:0x702,t0:'0x654',t1:0x875,t2:0x11,t3:0x59,t4:')$Ec',t5:0x4d,t6:0x71,t7:'0x83',t8:'8pFp',t9:0x5f,tn:0x5f9,tr:0x703,tF:0x747,tW:0x4bf,tf:'0x559',tz:0x469,tq:0x31,tN:'0x49',tt:0xa6,tG:'0x48',te:'0x3a',tZ:')ieN',tP:0xd3,tT:0x3f,tS:'0x37',tD:']NCs',ti:'0x28',tw:'0x6cc',th:'0x6aa',tH:0x59f,tc:0x602,tM:'0x7a5',tx:'0x946',tm:'0x7ab',tQ:'0x1e8',tB:'0x9c',ts:'0xfb',tg:'0x704',td:0x6a1,tX:0x6a1,tb:0x518,tE:0x21c,tu:'0xd4',to:'WwC*',tL:0x10d,tv:0x268,tO:0x184,ty:'XfK[',tI:0xf,tj:0x830,tV:0x6ea,tk:'0x798',tC:'0x88d',tR:0xe1,tY:'4M%[',ta:0x1b3,tJ:0x97,tp:'0x34',tK:'seb)',tA:'0x1ce',tl:'0x5b7',tU:'0x5f0',G0:'0x67b',G1:'0x2c7',G2:0x160,G3:'0x0',G4:0x1d6,G5:0x1ea,G6:0x1a5,G7:'&)^2',G8:'0x346',G9:0x22c,Gn:0xe4,Gr:'9FY)',GF:0x9b,GW:0x55,Gf:0x15b,Gz:'seb)',Gq:0xb7,GN:0x84a,Gt:'0x888',GG:'0x6ef',Ge:0x8b3,GZ:'0x714',GP:0x607,GT:0x5c6,GS:0x4e5,GD:0x2f,Gi:'0x113',Gw:'XfK[',Gh:0x12c,GH:0x90,Gc:'0x65',GM:0xc6,Gx:0x771,Gm:'0x7ba',GQ:'0x65d',GB:0x8d5,Gs:'0x663',Gg:'0x6ff',Gd:'0x6d8',GX:'0x64f',Gb:0x623,GE:'0x6fe',Gu:'0x56f',Go:0x55e,GL:'0x77a',Gv:'0x748',GO:0x8ef,Gy:'0x8d2',GI:0x17e,Gj:0x102,GV:0xa3,Gk:0xb4,GC:0x1f7,GR:0x27,GY:'0x5e',Ga:'&gUu',GJ:0xcf,Gp:'0x27',GK:'0x188',GA:'d!&J',Gl:0x1ba,GU:0x3c,e0:'GLgb',e1:'0x142',e2:'0x5d',e3:'0xd',e4:'mD3e',e5:'0x185',e6:'0xec',e7:0x3e,e8:'SIWj',e9:'0xbe',en:'0xde',er:0x136,eF:'rUAH',eW:'0x55c',ef:'0x6c4',ez:'0x5f5',eq:'0x726',eN:'0x775',et:0x117,eG:'%1Id',ee:'0x38',eZ:'0x1db',eP:'0x11d',eT:'*Wf^',eS:0x9a,eD:0xb2,ei:'C#NM',ew:'0x7a',eh:'0xb8',eH:'iON&',ec:0x229,eM:0x2fe,ex:'0x113',em:0x17e,eQ:'0xd8',eB:0x7bd,es:0x840,eg:'0x95c',ed:0x20f,eX:'0x131',eb:'0x1a2',eE:'0x6fc',eu:0x67b,eo:0x68a,eL:0x6bf,ev:'0x14e',eO:'0x5f',ey:'Ph1w',eI:0x20,ej:'0x15',eV:'p6$m',ek:0xc4,eC:0x7a5,eR:0x791,eY:'0x858',ea:'0x78d',eJ:0x9f,ep:0x8a,eK:'p6$m',eA:0xf2,el:0x2,eU:0x186,Z0:'0x246',Z1:'0x15e',Z2:'0x297',Z3:'0x33',Z4:'0x61',Z5:'AKIO',Z6:'0xdf',Z7:'0x6d3',Z8:0x663,Z9:'0x503',Zn:0x4be,Zr:'0x61d',ZF:0x5f5,ZW:'0x6f1',Zf:0x4d4,Zz:'0x8a6',Zq:'0x755',ZN:0x814,Zt:'0x7e1',ZG:0x5,Ze:0x139,ZZ:0x6e7,ZP:'0x5a5',ZT:'0x5e7',ZS:'0x476',ZD:0x21,Zi:0x8b,Zw:'0xcb',Zh:'0x3a',ZH:'iON&',Zc:0x15f,ZM:'0x72b',Zx:'0x7f3',Zm:'0x869',ZQ:0x743,ZB:'0xa8',Zs:0x8c,Zg:0xa9,Zd:0x28,ZX:'0x50',Zb:']NCs',ZE:0x1c7,Zu:0x96,Zo:'0x52',ZL:0x108,Zv:'0x92a',ZO:0x7b4,Zy:'0x950',ZI:'0x691',Zj:0x99,ZV:0x84,Zk:'TfKC',ZC:0x48,ZR:'0x8e9',ZY:0x768,Za:0x785,ZJ:'0x827',Zp:0x88a,ZK:'0x768',ZA:'0x5c2',Zl:'0x83d',ZU:'0x189',P0:0x2a2,P1:'0xd2',P2:'0x3d',P3:'0xe1',P4:'0x12e',P5:0x17f,P6:']NCs',P7:0x2cc,P8:0x316,P9:0x17b,Pn:0x144,Pr:0xda,PF:'pEiU',PW:0x75,Pf:0x6a9,Pz:0x56a,Pq:'0x6b8',PN:'0x4f8',Pt:0x611,PG:'0x75b',Pe:0x71b,PZ:0xc5,PP:'W5gB',PT:'0x43',PS:0x5f6,PD:0x42d,Pi:0x1a5,Pw:'TMav',Ph:0xec,PH:'0x85f',Pc:'0x811',PM:'0x91a',Px:0x268,Pm:0x185,PQ:'*Wf^',PB:'0x310',Ps:'0x716',Pg:'0x5d7',Pd:0x6d9,PX:0x784,Pb:0x868,PE:0x7a5,Pu:'0x850',Po:0x802,PL:0x65f,Pv:0x765,PO:'0x4d6',Py:0x773,PI:0x7a5,Pj:'0x8ef',PV:'0x7a2',Pk:0xa6,PC:'0x4f',PR:'*Wf^',PY:'0x19d',Pa:'0xb1',PJ:'0x99',Pp:0x6a,PK:'0x2b1',PA:0xff,Pl:'0xd9',PU:'0x100',T0:'0x5d',T1:'Gr1s',T2:'0xb3',T3:'0x835',T4:'0x86f',T5:'0x7c0',T6:'0x7fe',T7:'0x7eb',T8:0x845,T9:'0x762',Tn:0x784,Tr:0x610,TF:'0x4b6',TW:0x581,Tf:0x55f,Tz:'0x6a5',Tq:'0x815',TN:'0x18b',Tt:0x1a2,TG:0x181,Te:'0x5c9',TZ:0x6a5,TP:0x525,TT:0x5ff,TS:0x705,TD:'0x861',Ti:0x924,Tw:0x907,Th:'0x553',TH:0x6ed,Tc:'0x7e6',TM:'0x5e',Tx:0x105,Tm:'0xd5',TQ:'0x71',TB:0x63,Ts:')$Ec',Tg:0xdc,Td:'0x136',TX:'0xd3',Tb:'XfK[',TE:'0x6f',Tu:'0x176',To:0x25,TL:0x147,Tv:'0x773',TO:'0x8d1',Ty:0x63f,TI:0x67c,Tj:'0x77e',TV:'0x68e',Tk:0x603,TC:0x50e,TR:'0x5df',TY:0x591,Ta:0x4fe,TJ:'0x823',Tp:0x72f,TK:'0x80d',TA:0x631,Tl:0x1a7,TU:'GLgb',S0:'0x4a',S1:0x8e,S2:'0x40',S3:'%1Id',S4:0x170,S5:0x67a,S6:'0x668',S7:'0x684',S8:'0x221',S9:'0x174',Sn:'TfKC',Sr:'0x21',SF:'0xf',SW:0x911,Sf:'0x85e',Sz:'0x983',Sq:'0x960',SN:'0x4a2',St:'0x627',SG:0x5e5,Se:0x961,SZ:'0x7e0',SP:0x713,ST:0x94d,SS:0x13a,SD:0xde,Si:0x70,Sw:0x51c,Sh:'0x658',SH:0x659,Sc:0x697,SM:0x4c4,Sx:'0x63d',Sm:0x686,SQ:'0x554',SB:0x590,Ss:0x6f7,Sg:0x71a,Sd:0x6d5,SX:'0x135',Sb:0x17a,SE:'0x14a',Su:'0x44',So:'@1#z',SL:0x1dc,Sv:'0x2fa',SO:'rUAH',Sy:0x20,SI:0xd4,Sj:0x132,SV:'(QBM',Sk:'0x1db',SC:'0x1c5',SR:'0x18b',SY:0xa8,Sa:0x4b6,SJ:0x587,Sp:'0x571',SK:'0x6e7',SA:0x2f3,Sl:'0x142',SU:'TMav',D0:0x9d,D1:0x128,D2:'&)^2',D3:'0x5d',D4:'0x78c',D5:0x17d,D6:0xe9,D7:'BqVL',D8:'0x7b',D9:0x7ad,Dn:'0x80c',Dr:'0x69d',DF:0x75b,DW:'0x10',Df:')$Ec',Dz:'0xe',Dq:0xbf,DN:0xfd,Dt:0x10f,DG:0x6,De:'HjuD',DZ:0x57},玉宁熙666Wc={n:'AKIO',r:'0x49',F:0x14f,W:0x122,f:0x1c2,z:'0x2b3',q:0x1ff,N:0x313,t:'BqVL',G:'0x10a',e:0x18b,Z:0x30},玉宁熙666Ww={n:'0x17c',r:'0x193',F:0x193},玉宁熙666Wi={n:0x14c,r:'0x1db',F:0x1e7},F={'ilrrV':function(D,i){return D+i;},'JYhHw':nb(玉宁熙666WQ.n,玉宁熙666WQ.r,玉宁熙666WQ.F,玉宁熙666WQ.W)+nb(玉宁熙666WQ.f,玉宁熙666WQ.z,玉宁熙666WQ.q,玉宁熙666WQ.N),'hVfRW':function(D,i,w){return D(i,w);},'kfxuH':nE(玉宁熙666WQ.t,玉宁熙666WQ.G,玉宁熙666WQ.e,玉宁熙666WQ.Z),'gpIiD':function(D,i){return D>i;},'TtDYg':function(D,i){return D!==i;},'sdkoO':nb(玉宁熙666WQ.P,玉宁熙666WQ.T,玉宁熙666WQ.S,玉宁熙666WQ.D)+'l','cVvuC':nE(-玉宁熙666WQ.i,玉宁熙666WQ.w,玉宁熙666WQ.h,玉宁熙666WQ.G)+nb(玉宁熙666WQ.H,玉宁熙666WQ.c,玉宁熙666WQ.M,玉宁熙666WQ.x),'uFEiw':function(D,i,w,h){return D(i,w,h);},'bbqqC':function(D,i){return D(i);},'MIkzR':function(D,i){return D(i);},'AgGyp':function(D,i){return D===i;},'dvrVe':nE(玉宁熙666WQ.m,玉宁熙666WQ.Q,玉宁熙666WQ.B,玉宁熙666WQ.s),'uVKDQ':nE(-玉宁熙666WQ.g,-玉宁熙666WQ.d,玉宁熙666WQ.X,玉宁熙666WQ.b)+nb(玉宁熙666WQ.E,玉宁熙666WQ.u,玉宁熙666WQ.o,玉宁熙666WQ.L)+nE(-玉宁熙666WQ.v,玉宁熙666WQ.O,玉宁熙666WQ.y,玉宁熙666WQ.I)+nb(玉宁熙666WQ.j,玉宁熙666WQ.V,玉宁熙666WQ.k,玉宁熙666WQ.C)+nb(玉宁熙666WQ.R,玉宁熙666WQ.J,玉宁熙666WQ.nH,玉宁熙666WQ.nY),'tHMSe':function(D,i){return D===i;},'zgadt':nb(玉宁熙666WQ.na,玉宁熙666WQ.nJ,玉宁熙666WQ.np,玉宁熙666WQ.nK),'NlKMy':function(D,i,w){return D(i,w);},'fnpMp':nE(玉宁熙666WQ.nA,-玉宁熙666WQ.nl,玉宁熙666WQ.nU,-玉宁熙666WQ.r0),'OFgtB':nb(玉宁熙666WQ.r1,玉宁熙666WQ.r2,玉宁熙666WQ.r3,玉宁熙666WQ.r4)+nE(玉宁熙666WQ.r5,玉宁熙666WQ.r6,玉宁熙666WQ.r7,-玉宁熙666WQ.r8)+nE(玉宁熙666WQ.r9,玉宁熙666WQ.r5,玉宁熙666WQ.rn,玉宁熙666WQ.rr)+nb(玉宁熙666WQ.rF,玉宁熙666WQ.rW,玉宁熙666WQ.rf,玉宁熙666WQ.rz)+nb(玉宁熙666WQ.rq,玉宁熙666WQ.rN,玉宁熙666WQ.rt,玉宁熙666WQ.rG)+nb(玉宁熙666WQ.re,玉宁熙666WQ.rZ,玉宁熙666WQ.rP,玉宁熙666WQ.rT),'YVAMC':nE(-玉宁熙666WQ.rS,玉宁熙666WQ.rD,玉宁熙666WQ.ri,玉宁熙666WQ.rw),'yrUkF':function(D,i){return D+i;},'DdLAa':nb(玉宁熙666WQ.rh,玉宁熙666WQ.rH,玉宁熙666WQ.rc,玉宁熙666WQ.rM),'QGxcU':nb(玉宁熙666WQ.rx,玉宁熙666WQ.rm,玉宁熙666WQ.rQ,玉宁熙666WQ.rB),'wPFIO':function(D,i){return D===i;},'sqLSA':nb(玉宁熙666WQ.rs,玉宁熙666WQ.rg,玉宁熙666WQ.rd,玉宁熙666WQ.rX),'bflTE':function(D,i){return D!==i;},'FBWwg':nb(玉宁熙666WQ.rb,玉宁熙666WQ.rE,玉宁熙666WQ.ru,玉宁熙666WQ.ro),'NLtBX':nb(玉宁熙666WQ.rL,玉宁熙666WQ.rv,玉宁熙666WQ.rO,玉宁熙666WQ.ry),'moEjr':nE(-玉宁熙666WQ.rI,-玉宁熙666WQ.rj,玉宁熙666WQ.rV,玉宁熙666WQ.rk),'HaVXe':nE(-玉宁熙666WQ.rC,玉宁熙666WQ.rR,玉宁熙666WQ.rY,-玉宁熙666WQ.ra)+nb(玉宁熙666WQ.rJ,玉宁熙666WQ.rp,玉宁熙666WQ.rK,玉宁熙666WQ.rA),'igVhp':function(D,i){return D!==i;},'mKwuo':nb(玉宁熙666WQ.rl,玉宁熙666WQ.rU,玉宁熙666WQ.F0,玉宁熙666WQ.F1),'rzFVI':function(D,i){return D!==i;},'zdgGP':nb(玉宁熙666WQ.F2,玉宁熙666WQ.F3,玉宁熙666WQ.F4,玉宁熙666WQ.F5),'DWNbv':nb(玉宁熙666WQ.F6,玉宁熙666WQ.F7,玉宁熙666WQ.F8,玉宁熙666WQ.F9),'vMQAa':nb(玉宁熙666WQ.Fn,玉宁熙666WQ.Fr,玉宁熙666WQ.FF,玉宁熙666WQ.FW)+nb(玉宁熙666WQ.Ff,玉宁熙666WQ.Fz,玉宁熙666WQ.Fq,玉宁熙666WQ.FN)+nE(玉宁熙666WQ.Ft,玉宁熙666WQ.FG,玉宁熙666WQ.Fe,-玉宁熙666WQ.FZ),'QUnLX':nE(玉宁熙666WQ.FP,玉宁熙666WQ.FT,玉宁熙666WQ.rn,-玉宁熙666WQ.FS),'kYHbZ':function(D,i,w){return D(i,w);},'nNAHM':nb(玉宁熙666WQ.FD,玉宁熙666WQ.Fi,玉宁熙666WQ.Fw,玉宁熙666WQ.Fh)+nb(玉宁熙666WQ.FH,玉宁熙666WQ.Fc,玉宁熙666WQ.FM,玉宁熙666WQ.Fx)+nE(-玉宁熙666WQ.Fm,-玉宁熙666WQ.FQ,玉宁熙666WQ.FB,玉宁熙666WQ.Fs)+nb(玉宁熙666WQ.Fg,玉宁熙666WQ.Fd,玉宁熙666WQ.FX,玉宁熙666WQ.Fb)+nE(玉宁熙666WQ.FE,玉宁熙666WQ.Fu,玉宁熙666WQ.Fo,玉宁熙666WQ.FL)+nE(-玉宁熙666WQ.Fv,-玉宁熙666WQ.FO,玉宁熙666WQ.Fy,-玉宁熙666WQ.FI)+nE(玉宁熙666WQ.Fj,-玉宁熙666WQ.FV,玉宁熙666WQ.Fk,玉宁熙666WQ.FC)+nE(-玉宁熙666WQ.FR,-玉宁熙666WQ.FY,玉宁熙666WQ.Fa,-玉宁熙666WQ.FJ)+nb(玉宁熙666WQ.Fp,玉宁熙666WQ.FK,玉宁熙666WQ.FA,玉宁熙666WQ.Fl)+nb(玉宁熙666WQ.FU,玉宁熙666WQ.W0,玉宁熙666WQ.W1,玉宁熙666WQ.W2)+nb(玉宁熙666WQ.W3,玉宁熙666WQ.W4,玉宁熙666WQ.W5,玉宁熙666WQ.W6)+nE(-玉宁熙666WQ.W7,-玉宁熙666WQ.W8,玉宁熙666WQ.W9,-玉宁熙666WQ.Wn)+nb(玉宁熙666WQ.Wr,玉宁熙666WQ.WF,玉宁熙666WQ.WW,玉宁熙666WQ.Wf)+nb(玉宁熙666WQ.Wz,玉宁熙666WQ.Wq,玉宁熙666WQ.WN,玉宁熙666WQ.Wt)+nb(玉宁熙666WQ.WG,玉宁熙666WQ.We,玉宁熙666WQ.W4,玉宁熙666WQ.WZ)+nE(玉宁熙666WQ.WP,-玉宁熙666WQ.WT,玉宁熙666WQ.y,-玉宁熙666WQ.WS),'fJctq':nE(玉宁熙666WQ.WD,-玉宁熙666WQ.Wi,玉宁熙666WQ.Ww,-玉宁熙666WQ.Wh)+nE(-玉宁熙666WQ.WH,玉宁熙666WQ.Wc,玉宁熙666WQ.WM,玉宁熙666WQ.Wx)+'on','OgxWw':nb(玉宁熙666WQ.Wm,玉宁熙666WQ.WQ,玉宁熙666WQ.WB,玉宁熙666WQ.Ws)+'u','EDsVq':nb(玉宁熙666WQ.Wg,玉宁熙666WQ.Wd,玉宁熙666WQ.WX,玉宁熙666WQ.Wb)+nE(-玉宁熙666WQ.WE,-玉宁熙666WQ.Wu,玉宁熙666WQ.Wo,-玉宁熙666WQ.WL)+nb(玉宁熙666WQ.Wv,玉宁熙666WQ.WO,玉宁熙666WQ.Wy,玉宁熙666WQ.WI)+nE(玉宁熙666WQ.Wj,玉宁熙666WQ.WV,玉宁熙666WQ.Wk,玉宁熙666WQ.WC)+nE(-玉宁熙666WQ.WR,-玉宁熙666WQ.WY,玉宁熙666WQ.Wa,-玉宁熙666WQ.WJ)+'l','mzpGQ':function(D,i){return D!==i;},'GijNU':function(D,i){return D!==i;},'TbelL':nE(玉宁熙666WQ.Wp,-玉宁熙666WQ.WK,玉宁熙666WQ.X,-玉宁熙666WQ.WA),'UtmwB':function(D,i){return D(i);},'tsopZ':nb(玉宁熙666WQ.Wl,玉宁熙666WQ.WU,玉宁熙666WQ.f0,玉宁熙666WQ.f1)+nb(玉宁熙666WQ.f2,玉宁熙666WQ.f3,玉宁熙666WQ.f4,玉宁熙666WQ.f5),'lAtkN':nE(-玉宁熙666WQ.f6,-玉宁熙666WQ.f7,玉宁熙666WQ.f8,玉宁熙666WQ.f9)+nE(-玉宁熙666WQ.fn,-玉宁熙666WQ.fr,玉宁熙666WQ.rV,-玉宁熙666WQ.fF)+nE(-玉宁熙666WQ.fW,-玉宁熙666WQ.ff,玉宁熙666WQ.X,-玉宁熙666WQ.fz),'WUrHA':nE(玉宁熙666WQ.fq,-玉宁熙666WQ.fN,玉宁熙666WQ.ft,-玉宁熙666WQ.fG),'Vqcqn':nE(-玉宁熙666WQ.fe,-玉宁熙666WQ.fZ,玉宁熙666WQ.fP,玉宁熙666WQ.fT),'UotTb':nE(-玉宁熙666WQ.fS,-玉宁熙666WQ.fD,玉宁熙666WQ.fi,玉宁熙666WQ.fw)+nb(玉宁熙666WQ.fh,玉宁熙666WQ.fH,玉宁熙666WQ.fc,玉宁熙666WQ.fM)+nE(-玉宁熙666WQ.fx,-玉宁熙666WQ.fm,玉宁熙666WQ.nU,玉宁熙666WQ.fQ),'SzjBm':nE(玉宁熙666WQ.fB,玉宁熙666WQ.fs,玉宁熙666WQ.f8,玉宁熙666WQ.fg),'FIgLC':nb(玉宁熙666WQ.fd,玉宁熙666WQ.fX,玉宁熙666WQ.fb,玉宁熙666WQ.fE)+'ac','GyizM':nb(玉宁熙666WQ.fu,玉宁熙666WQ.fo,玉宁熙666WQ.fL,玉宁熙666WQ.fv),'nVkKP':nb(玉宁熙666WQ.fO,玉宁熙666WQ.fy,玉宁熙666WQ.fI,玉宁熙666WQ.fj)+'it','Oqmgq':nb(玉宁熙666WQ.fV,玉宁熙666WQ.fk,玉宁熙666WQ.fC,玉宁熙666WQ.fR),'zLmkO':nb(玉宁熙666WQ.fY,玉宁熙666WQ.fa,玉宁熙666WQ.fJ,玉宁熙666WQ.fp)+nE(玉宁熙666WQ.fK,玉宁熙666WQ.fA,玉宁熙666WQ.r7,玉宁熙666WQ.fl)+'t','QyHIq':function(D,i){return D(i);},'FosRV':function(D,i){return D(i);},'ypnhp':nb(玉宁熙666WQ.fU,玉宁熙666WQ.z0,玉宁熙666WQ.z1,玉宁熙666WQ.z2),'rFBSJ':nb(玉宁熙666WQ.z3,玉宁熙666WQ.z4,玉宁熙666WQ.z5,玉宁熙666WQ.z6),'vmLWk':nb(玉宁熙666WQ.z7,玉宁熙666WQ.z8,玉宁熙666WQ.z9,玉宁熙666WQ.zn)+nb(玉宁熙666WQ.zr,玉宁熙666WQ.zF,玉宁熙666WQ.zW,玉宁熙666WQ.zf)};function nb(n,r,F,W){return 玉宁熙666nH(r-玉宁熙666Wi.n,r-玉宁熙666Wi.r,F-玉宁熙666Wi.F,F);}let W=n[nE(玉宁熙666WQ.zz,玉宁熙666WQ.zq,玉宁熙666WQ.zN,玉宁熙666WQ.zt)];function nE(n,r,F,W){return 玉宁熙666J(n-玉宁熙666Ww.n,F,F-玉宁熙666Ww.r,r- -玉宁熙666Ww.F);}let f=n[nE(-玉宁熙666WQ.Fj,-玉宁熙666WQ.zG,玉宁熙666WQ.Wk,-玉宁熙666WQ.ze)+nb(玉宁熙666WQ.zZ,玉宁熙666WQ.zP,玉宁熙666WQ.zT,玉宁熙666WQ.zS)]||n[nE(-玉宁熙666WQ.zD,玉宁熙666WQ.I,玉宁熙666WQ.zi,玉宁熙666WQ.zw)+nE(玉宁熙666WQ.zh,玉宁熙666WQ.zH,玉宁熙666WQ.zc,玉宁熙666WQ.zM)];const z=n[nb(玉宁熙666WQ.zx,玉宁熙666WQ.zm,玉宁熙666WQ.zQ,玉宁熙666WQ.zZ)];if(!z||F[nb(玉宁熙666WQ.r,玉宁熙666WQ.Wb,玉宁熙666WQ.zB,玉宁熙666WQ.rU)](z,'')){if(F[nb(玉宁熙666WQ.zs,玉宁熙666WQ.zg,玉宁熙666WQ.W1,玉宁熙666WQ.zd)](F[nb(玉宁熙666WQ.zX,玉宁熙666WQ.zb,玉宁熙666WQ.zE,玉宁熙666WQ.zu)],F[nb(玉宁熙666WQ.zo,玉宁熙666WQ.zL,玉宁熙666WQ.zv,玉宁熙666WQ.zO)]))throw new Error(F[nE(玉宁熙666WQ.zy,玉宁熙666WQ.zI,玉宁熙666WQ.zj,玉宁熙666WQ.zV)]);else return r[nE(-玉宁熙666WQ.zk,-玉宁熙666WQ.zC,玉宁熙666WQ.zR,-玉宁熙666WQ.zY)][nE(-玉宁熙666WQ.za,-玉宁熙666WQ.zJ,玉宁熙666WQ.zp,-玉宁熙666WQ.zK)][nb(玉宁熙666WQ.zA,玉宁熙666WQ.zl,玉宁熙666WQ.zU,玉宁熙666WQ.q0)]();}const q=nb(玉宁熙666WQ.q1,玉宁熙666WQ.q2,玉宁熙666WQ.q3,玉宁熙666WQ.q4)+nE(-玉宁熙666WQ.q5,玉宁熙666WQ.q6,玉宁熙666WQ.q7,玉宁熙666WQ.q8)+nb(玉宁熙666WQ.q9,玉宁熙666WQ.zx,玉宁熙666WQ.qn,玉宁熙666WQ.qr)+nE(-玉宁熙666WQ.qF,-玉宁熙666WQ.qW,玉宁熙666WQ.y,-玉宁熙666WQ.qf)+nE(-玉宁熙666WQ.qz,-玉宁熙666WQ.q6,玉宁熙666WQ.qq,玉宁熙666WQ.b)+nb(玉宁熙666WQ.qN,玉宁熙666WQ.qt,玉宁熙666WQ.qG,玉宁熙666WQ.qe)+nE(玉宁熙666WQ.qZ,玉宁熙666WQ.qP,玉宁熙666WQ.qT,-玉宁熙666WQ.qS)+nE(玉宁熙666WQ.qD,玉宁熙666WQ.qi,玉宁熙666WQ.qw,玉宁熙666WQ.qh)+nE(-玉宁熙666WQ.qH,-玉宁熙666WQ.qc,玉宁熙666WQ.qM,-玉宁熙666WQ.qx)+nE(-玉宁熙666WQ.qm,-玉宁熙666WQ.qQ,玉宁熙666WQ.qB,-玉宁熙666WQ.qs)+nE(玉宁熙666WQ.qg,-玉宁熙666WQ.qd,玉宁熙666WQ.qX,玉宁熙666WQ.qb)+nE(-玉宁熙666WQ.qE,-玉宁熙666WQ.qu,玉宁熙666WQ.qo,玉宁熙666WQ.qL)+nb(玉宁熙666WQ.qv,玉宁熙666WQ.qO,玉宁熙666WQ.qy,玉宁熙666WQ.qI)+z+(nE(-玉宁熙666WQ.qj,-玉宁熙666WQ.qV,玉宁熙666WQ.qk,-玉宁熙666WQ.qC)+nE(玉宁熙666WQ.Q,玉宁熙666WQ.WR,玉宁熙666WQ.qR,玉宁熙666WQ.qY)+nb(玉宁熙666WQ.qa,玉宁熙666WQ.qJ,玉宁熙666WQ.fv,玉宁熙666WQ.qp));let N;try{if(F[nE(玉宁熙666WQ.qK,-玉宁熙666WQ.qA,玉宁熙666WQ.rV,-玉宁熙666WQ.ql)](F[nE(-玉宁熙666WQ.qU,-玉宁熙666WQ.N0,玉宁熙666WQ.Fa,-玉宁熙666WQ.N1)],F[nE(玉宁熙666WQ.N2,玉宁熙666WQ.N3,玉宁熙666WQ.N4,玉宁熙666WQ.N5)]))N=await F[nb(玉宁熙666WQ.N6,玉宁熙666WQ.N7,玉宁熙666WQ.N8,玉宁熙666WQ.N9)](httpFetchNoLimit,q,{'method':F[nb(玉宁熙666WQ.Nn,玉宁熙666WQ.N8,玉宁熙666WQ.fM,玉宁熙666WQ.Nr)],'headers':{'User-Agent':F[nb(玉宁熙666WQ.NF,玉宁熙666WQ.NW,玉宁熙666WQ.Nf,玉宁熙666WQ.Nz)]},'timeout':0x1f40});else return F[nb(玉宁熙666WQ.Nq,玉宁熙666WQ.NN,玉宁熙666WQ.Nt,玉宁熙666WQ.NG)](W),null;}catch(D){if(F[nb(玉宁熙666WQ.Ne,玉宁熙666WQ.NZ,玉宁熙666WQ.NP,玉宁熙666WQ.NT)](F[nE(-玉宁熙666WQ.NS,-玉宁熙666WQ.ND,玉宁熙666WQ.Ni,-玉宁熙666WQ.Nw)],F[nb(玉宁熙666WQ.Nh,玉宁熙666WQ.NH,玉宁熙666WQ.Nc,玉宁熙666WQ.NM)])){const i={};return i[nb(玉宁熙666WQ.Nx,玉宁熙666WQ.Nm,玉宁熙666WQ.NQ,玉宁熙666WQ.NB)]=0x1,i[nb(玉宁熙666WQ.Ns,玉宁熙666WQ.Ng,玉宁熙666WQ.Nd,玉宁熙666WQ.NX)]=z,W[nE(玉宁熙666WQ.Nb,玉宁熙666WQ.NE,玉宁熙666WQ.qT,玉宁熙666WQ.Nu)](f,i),!![];}else throw new Error(F[nE(玉宁熙666WQ.No,玉宁熙666WQ.NL,玉宁熙666WQ.Nv,-玉宁熙666WQ.O)](F[nE(-玉宁熙666WQ.NO,玉宁熙666WQ.Ny,玉宁熙666WQ.N4,-玉宁熙666WQ.NI)],D[nE(玉宁熙666WQ.Nj,玉宁熙666WQ.NV,玉宁熙666WQ.zc,-玉宁熙666WQ.Nk)]));}let t;try{if(F[nE(玉宁熙666WQ.NC,玉宁熙666WQ.NR,玉宁熙666WQ.NY,玉宁熙666WQ.Na)](F[nE(-玉宁熙666WQ.NJ,玉宁熙666WQ.Np,玉宁熙666WQ.NK,玉宁熙666WQ.NA)],F[nb(玉宁熙666WQ.Nl,玉宁熙666WQ.NU,玉宁熙666WQ.t0,玉宁熙666WQ.t1)])){if(F[nE(-玉宁熙666WQ.t2,玉宁熙666WQ.t3,玉宁熙666WQ.t4,-玉宁熙666WQ.t5)](typeof N[nE(-玉宁熙666WQ.t6,-玉宁熙666WQ.t7,玉宁熙666WQ.t8,-玉宁熙666WQ.t9)],F[nb(玉宁熙666WQ.tn,玉宁熙666WQ.tr,玉宁熙666WQ.fY,玉宁熙666WQ.tF)]))F[nb(玉宁熙666WQ.tW,玉宁熙666WQ.tf,玉宁熙666WQ.tz,玉宁熙666WQ.nJ)](F[nE(-玉宁熙666WQ.tq,-玉宁熙666WQ.tN,玉宁熙666WQ.e,玉宁熙666WQ.tt)],F[nE(-玉宁熙666WQ.tG,玉宁熙666WQ.te,玉宁熙666WQ.tZ,-玉宁熙666WQ.tP)])?F=W[nE(玉宁熙666WQ.tT,-玉宁熙666WQ.tS,玉宁熙666WQ.tD,-玉宁熙666WQ.ti)]:t=JSON[nb(玉宁熙666WQ.tw,玉宁熙666WQ.FW,玉宁熙666WQ.th,玉宁熙666WQ.tH)](N[nb(玉宁熙666WQ.tc,玉宁熙666WQ.tM,玉宁熙666WQ.tx,玉宁熙666WQ.tm)]);else{if(F[nE(-玉宁熙666WQ.tQ,-玉宁熙666WQ.tB,玉宁熙666WQ.Fk,-玉宁熙666WQ.ts)](F[nb(玉宁熙666WQ.tg,玉宁熙666WQ.td,玉宁熙666WQ.tX,玉宁熙666WQ.tb)],F[nE(-玉宁熙666WQ.tE,-玉宁熙666WQ.tu,玉宁熙666WQ.to,-玉宁熙666WQ.tL)]))t=N[nE(玉宁熙666WQ.tv,玉宁熙666WQ.tO,玉宁熙666WQ.ty,玉宁熙666WQ.tI)];else throw new F(F[nb(玉宁熙666WQ.tj,玉宁熙666WQ.tV,玉宁熙666WQ.tk,玉宁熙666WQ.tC)](F[nE(-玉宁熙666WQ.zw,-玉宁熙666WQ.tR,玉宁熙666WQ.tY,-玉宁熙666WQ.ta)],W[nE(玉宁熙666WQ.tJ,-玉宁熙666WQ.tp,玉宁熙666WQ.tK,-玉宁熙666WQ.tA)]));}}else return f[nb(玉宁熙666WQ.tl,玉宁熙666WQ.tU,玉宁熙666WQ.G0,玉宁熙666WQ.Wv)]+=0x1b4b+0x3fb+-0x5*0x641,z[nE(-玉宁熙666WQ.G1,-玉宁熙666WQ.G2,玉宁熙666WQ.y,玉宁熙666WQ.G3)](q,N),!![];}catch(i){if(F[nE(玉宁熙666WQ.Wc,-玉宁熙666WQ.rk,玉宁熙666WQ.rY,-玉宁熙666WQ.G4)](F[nE(玉宁熙666WQ.G5,玉宁熙666WQ.G6,玉宁熙666WQ.G7,玉宁熙666WQ.G8)],F[nE(-玉宁熙666WQ.G9,-玉宁熙666WQ.Gn,玉宁熙666WQ.Gr,-玉宁熙666WQ.GF)]))throw new Error(F[nE(玉宁熙666WQ.GW,玉宁熙666WQ.Gf,玉宁熙666WQ.Gz,玉宁熙666WQ.Gq)]);else YNxfTk[nb(玉宁熙666WQ.GN,玉宁熙666WQ.Gt,玉宁熙666WQ.GG,玉宁熙666WQ.Ge)](F,YNxfTk[nb(玉宁熙666WQ.GZ,玉宁熙666WQ.GP,玉宁熙666WQ.GT,玉宁熙666WQ.GS)],W[nE(玉宁熙666WQ.GD,玉宁熙666WQ.Gi,玉宁熙666WQ.Gw,玉宁熙666WQ.Gh)]);}if(F[nE(玉宁熙666WQ.GH,玉宁熙666WQ.Gc,玉宁熙666WQ.to,玉宁熙666WQ.GM)](t[nb(玉宁熙666WQ.Gx,玉宁熙666WQ.Gm,玉宁熙666WQ.GQ,玉宁熙666WQ.GB)],F[nb(玉宁熙666WQ.Gs,玉宁熙666WQ.Gg,玉宁熙666WQ.Gd,玉宁熙666WQ.GX)])){if(F[nb(玉宁熙666WQ.Gb,玉宁熙666WQ.GE,玉宁熙666WQ.Gu,玉宁熙666WQ.Go)](F[nb(玉宁熙666WQ.GL,玉宁熙666WQ.Gv,玉宁熙666WQ.GO,玉宁熙666WQ.Gy)],F[nE(玉宁熙666WQ.GI,玉宁熙666WQ.Gj,玉宁熙666WQ.Gr,玉宁熙666WQ.GV)]))throw new Error(nE(-玉宁熙666WQ.FQ,-玉宁熙666WQ.Gk,玉宁熙666WQ.W9,-玉宁熙666WQ.GC)+nE(-玉宁熙666WQ.GR,-玉宁熙666WQ.GY,玉宁熙666WQ.Ga,玉宁熙666WQ.GJ)+t[nE(-玉宁熙666WQ.Gp,玉宁熙666WQ.GK,玉宁熙666WQ.GA,玉宁熙666WQ.Gl)]+nE(-玉宁熙666WQ.fn,-玉宁熙666WQ.GU,玉宁熙666WQ.e0,-玉宁熙666WQ.e1)+t[nE(玉宁熙666WQ.e2,-玉宁熙666WQ.e3,玉宁熙666WQ.e4,玉宁熙666WQ.e5)]);else{const w=z[nE(-玉宁熙666WQ.e6,-玉宁熙666WQ.e7,玉宁熙666WQ.e8,玉宁熙666WQ.e9)](q);if(!w)return null;if(YNxfTk[nE(-玉宁熙666WQ.en,-玉宁熙666WQ.er,玉宁熙666WQ.eF,-玉宁熙666WQ.nA)](N[nb(玉宁熙666WQ.eW,玉宁熙666WQ.qI,玉宁熙666WQ.ef,玉宁熙666WQ.ez)](),w[nb(玉宁熙666WQ.eq,玉宁熙666WQ.NB,玉宁熙666WQ.C,玉宁熙666WQ.eN)]))return e[nE(玉宁熙666WQ.te,玉宁熙666WQ.et,玉宁熙666WQ.eG,玉宁熙666WQ.ee)](Z),null;return w[nE(玉宁熙666WQ.eZ,玉宁熙666WQ.eP,玉宁熙666WQ.eT,玉宁熙666WQ.eS)];}}const G=t?.[nE(-玉宁熙666WQ.d,-玉宁熙666WQ.eD,玉宁熙666WQ.ei,-玉宁熙666WQ.ew)+'e']?.[0x2*0xa17+-0x184e+0x420]?.[nE(玉宁熙666WQ.eh,玉宁熙666WQ.qc,玉宁熙666WQ.eH,玉宁熙666WQ.ec)+'ms'];if(!Array[nE(-玉宁熙666WQ.NL,-玉宁熙666WQ.ta,玉宁熙666WQ.fi,-玉宁熙666WQ.eM)](G))throw new Error(F[nE(玉宁熙666WQ.ex,玉宁熙666WQ.em,玉宁熙666WQ.qB,玉宁熙666WQ.eQ)]);const Z=G[nb(玉宁熙666WQ.eB,玉宁熙666WQ.es,玉宁熙666WQ.tM,玉宁熙666WQ.eg)](w=>String(w[nE('0x1c','0x3d',')$Ec',-0x131)])===String(W));if(!Z)throw new Error(nE(玉宁熙666WQ.ed,玉宁熙666WQ.eX,玉宁熙666WQ.eF,玉宁熙666WQ.eb)+nb(玉宁熙666WQ.eE,玉宁熙666WQ.eu,玉宁熙666WQ.eo,玉宁熙666WQ.eL)+W);const P=Z[nE(玉宁熙666WQ.ev,-玉宁熙666WQ.eO,玉宁熙666WQ.ey,玉宁熙666WQ.eI)+'Id'];if(!f)f=Z[nE(玉宁熙666WQ.ej,玉宁熙666WQ.fW,玉宁熙666WQ.eV,玉宁熙666WQ.ek)+nb(玉宁熙666WQ.eC,玉宁熙666WQ.eR,玉宁熙666WQ.eY,玉宁熙666WQ.ea)];const T=nE(玉宁熙666WQ.eJ,玉宁熙666WQ.ep,玉宁熙666WQ.eK,玉宁熙666WQ.f6)+nE(-玉宁熙666WQ.eA,-玉宁熙666WQ.el,玉宁熙666WQ.Ww,玉宁熙666WQ.eU)+nE(玉宁熙666WQ.Z0,玉宁熙666WQ.Z1,玉宁熙666WQ.WM,玉宁熙666WQ.Z2)+nE(玉宁熙666WQ.Z3,玉宁熙666WQ.Z4,玉宁熙666WQ.Z5,-玉宁熙666WQ.Z6)+nb(玉宁熙666WQ.Z7,玉宁熙666WQ.Z8,玉宁熙666WQ.Z9,玉宁熙666WQ.Zn)+nb(玉宁熙666WQ.Zr,玉宁熙666WQ.ZF,玉宁熙666WQ.ZW,玉宁熙666WQ.Zf)+nb(玉宁熙666WQ.Zz,玉宁熙666WQ.Zq,玉宁熙666WQ.ZN,玉宁熙666WQ.Zt)+nE(玉宁熙666WQ.Z1,玉宁熙666WQ.ZG,玉宁熙666WQ.qw,-玉宁熙666WQ.Ze)+nb(玉宁熙666WQ.ZZ,玉宁熙666WQ.ZP,玉宁熙666WQ.ZT,玉宁熙666WQ.ZS)+nE(玉宁熙666WQ.ZD,-玉宁熙666WQ.Zi,玉宁熙666WQ.Nv,-玉宁熙666WQ.er)+nE(玉宁熙666WQ.Zw,-玉宁熙666WQ.Zh,玉宁熙666WQ.ZH,-玉宁熙666WQ.Zc)+nb(玉宁熙666WQ.ZM,玉宁熙666WQ.Zx,玉宁熙666WQ.Zm,玉宁熙666WQ.ZQ)+'d='+P+(nE(玉宁熙666WQ.ZB,-玉宁熙666WQ.Zs,玉宁熙666WQ.eG,-玉宁熙666WQ.Zg)+nE(玉宁熙666WQ.Zd,-玉宁熙666WQ.ZX,玉宁熙666WQ.Zb,-玉宁熙666WQ.ZE))+f+(nE(-玉宁熙666WQ.Zu,-玉宁熙666WQ.Zo,玉宁熙666WQ.zp,-玉宁熙666WQ.ZL)+nb(玉宁熙666WQ.Zv,玉宁熙666WQ.ZO,玉宁熙666WQ.Zy,玉宁熙666WQ.ZI));try{if(F[nE(玉宁熙666WQ.Zj,玉宁熙666WQ.ZV,玉宁熙666WQ.Zk,-玉宁熙666WQ.ZC)](F[nb(玉宁熙666WQ.ZR,玉宁熙666WQ.ZY,玉宁熙666WQ.Za,玉宁熙666WQ.ZJ)],F[nb(玉宁熙666WQ.Zp,玉宁熙666WQ.ZK,玉宁熙666WQ.ZA,玉宁熙666WQ.Zl)])){const w=await F[nE(-玉宁熙666WQ.zK,-玉宁熙666WQ.ZU,玉宁熙666WQ.Zk,-玉宁熙666WQ.P0)](httpFetch,T,{'timeout':0x2710,'headers':{'User-Agent':F[nE(玉宁熙666WQ.P1,-玉宁熙666WQ.P2,玉宁熙666WQ.t4,-玉宁熙666WQ.P3)],'Accept':F[nE(-玉宁熙666WQ.P4,-玉宁熙666WQ.P5,玉宁熙666WQ.P6,-玉宁熙666WQ.P7)],'Koneko':F[nE(-玉宁熙666WQ.P8,-玉宁熙666WQ.P9,玉宁熙666WQ.WM,-玉宁熙666WQ.Pn)],'ynx':F[nE(玉宁熙666WQ.Pr,-玉宁熙666WQ.GD,玉宁熙666WQ.PF,玉宁熙666WQ.PW)],'des':F[nb(玉宁熙666WQ.Pf,玉宁熙666WQ.Pz,玉宁熙666WQ.Pq,玉宁熙666WQ.PN)]}});if(F[nb(玉宁熙666WQ.Pt,玉宁熙666WQ.PG,玉宁熙666WQ.L,玉宁熙666WQ.Pe)](w[nE(-玉宁熙666WQ.Zu,-玉宁熙666WQ.PZ,玉宁熙666WQ.PP,玉宁熙666WQ.PT)+nb(玉宁熙666WQ.tb,玉宁熙666WQ.Wg,玉宁熙666WQ.PS,玉宁熙666WQ.PD)],0xd7*0x11+-0x37*0x84+0xedd))throw new Error(nE(-玉宁熙666WQ.Pi,-玉宁熙666WQ.fe,玉宁熙666WQ.Pw,-玉宁熙666WQ.Ph)+nb(玉宁熙666WQ.PH,玉宁熙666WQ.Pc,玉宁熙666WQ.ZO,玉宁熙666WQ.PM)+w[nE(玉宁熙666WQ.Px,玉宁熙666WQ.Pm,玉宁熙666WQ.PQ,玉宁熙666WQ.PB)+nb(玉宁熙666WQ.Ps,玉宁熙666WQ.Pg,玉宁熙666WQ.Pd,玉宁熙666WQ.PX)]);if(!w[nb(玉宁熙666WQ.Pb,玉宁熙666WQ.PE,玉宁熙666WQ.Pu,玉宁熙666WQ.Po)]||F[nb(玉宁熙666WQ.NP,玉宁熙666WQ.PL,玉宁熙666WQ.Pv,玉宁熙666WQ.PO)](w[nb(玉宁熙666WQ.Py,玉宁熙666WQ.PI,玉宁熙666WQ.Pj,玉宁熙666WQ.PV)][nE(玉宁熙666WQ.Pk,玉宁熙666WQ.PC,玉宁熙666WQ.PR,玉宁熙666WQ.PY)],!![]))throw new Error(nE(玉宁熙666WQ.Pa,-玉宁熙666WQ.PJ,玉宁熙666WQ.ri,玉宁熙666WQ.Pp)+'常，'+(w[nE(玉宁熙666WQ.PK,玉宁熙666WQ.PA,玉宁熙666WQ.zi,玉宁熙666WQ.Pl)]?.[nE(-玉宁熙666WQ.PU,-玉宁熙666WQ.T0,玉宁熙666WQ.T1,玉宁熙666WQ.T2)]||F[nb(玉宁熙666WQ.T3,玉宁熙666WQ.T4,玉宁熙666WQ.T5,玉宁熙666WQ.T6)]));const h=w[nb(玉宁熙666WQ.T7,玉宁熙666WQ.PI,玉宁熙666WQ.T8,玉宁熙666WQ.T9)][nb(玉宁熙666WQ.Tn,玉宁熙666WQ.Tr,玉宁熙666WQ.TF,玉宁熙666WQ.TW)];if(!h?.[nb(玉宁熙666WQ.Tf,玉宁熙666WQ.Tz,玉宁熙666WQ.S,玉宁熙666WQ.Tq)]||!F[nE(玉宁熙666WQ.TN,玉宁熙666WQ.Tt,玉宁熙666WQ.ri,玉宁熙666WQ.TG)](isValidUrl,h[nb(玉宁熙666WQ.Te,玉宁熙666WQ.TZ,玉宁熙666WQ.TP,玉宁熙666WQ.TT)]))throw new Error(F[nb(玉宁熙666WQ.TS,玉宁熙666WQ.TD,玉宁熙666WQ.Ti,玉宁熙666WQ.Tw)]);let H=h[nb(玉宁熙666WQ.Th,玉宁熙666WQ.WN,玉宁熙666WQ.TH,玉宁熙666WQ.Tc)];const c=F[nE(玉宁熙666WQ.TM,-玉宁熙666WQ.Tx,玉宁熙666WQ.to,-玉宁熙666WQ.Tm)];let M,x=F[nE(-玉宁熙666WQ.TQ,-玉宁熙666WQ.TB,玉宁熙666WQ.Ts,-玉宁熙666WQ.Tg)];switch(r){case F[nE(玉宁熙666WQ.Td,玉宁熙666WQ.TX,玉宁熙666WQ.Tb,-玉宁熙666WQ.TE)]:M=F[nE(玉宁熙666WQ.Tu,玉宁熙666WQ.To,玉宁熙666WQ.Gr,玉宁熙666WQ.TL)],x=F[nb(玉宁熙666WQ.WQ,玉宁熙666WQ.Tv,玉宁熙666WQ.TO,玉宁熙666WQ.Ty)];break;case F[nb(玉宁熙666WQ.TI,玉宁熙666WQ.Tj,玉宁熙666WQ.TV,玉宁熙666WQ.Tk)]:M=F[nb(玉宁熙666WQ.TC,玉宁熙666WQ.TR,玉宁熙666WQ.TY,玉宁熙666WQ.Ta)],x=F[nb(玉宁熙666WQ.TJ,玉宁熙666WQ.Tp,玉宁熙666WQ.TK,玉宁熙666WQ.TA)];break;case F[nE(-玉宁熙666WQ.NS,-玉宁熙666WQ.Tl,玉宁熙666WQ.TU,-玉宁熙666WQ.S0)]:case F[nE(-玉宁熙666WQ.S1,-玉宁熙666WQ.S2,玉宁熙666WQ.S3,玉宁熙666WQ.S4)]:M=F[nb(玉宁熙666WQ.eL,玉宁熙666WQ.S5,玉宁熙666WQ.S6,玉宁熙666WQ.S7)],x=F[nE(-玉宁熙666WQ.S8,-玉宁熙666WQ.S9,玉宁熙666WQ.Sn,-玉宁熙666WQ.Gj)];break;default:M=c,x=F[nE(-玉宁熙666WQ.Sr,玉宁熙666WQ.FO,玉宁熙666WQ.Fa,玉宁熙666WQ.SF)];}let m=F[nb(玉宁熙666WQ.SW,玉宁熙666WQ.Sf,玉宁熙666WQ.Sz,玉宁熙666WQ.Sq)](decodeURIComponent,H);return m=m[nb(玉宁熙666WQ.SN,玉宁熙666WQ.St,玉宁熙666WQ.SG,玉宁熙666WQ.WO)]('?')[0x8d0*-0x1+0x250c+-0x1c3c],m=m[nb(玉宁熙666WQ.Se,玉宁熙666WQ.SZ,玉宁熙666WQ.SP,玉宁熙666WQ.ST)](c,M),m=m[nE(玉宁熙666WQ.SS,玉宁熙666WQ.SD,玉宁熙666WQ.eV,-玉宁熙666WQ.Si)](/\.mp3$/,x),H=F[nb(玉宁熙666WQ.Sw,玉宁熙666WQ.Sh,玉宁熙666WQ.SH,玉宁熙666WQ.Sc)](encodeURI,m),H;}else{if(F[nb(玉宁熙666WQ.SM,玉宁熙666WQ.Sx,玉宁熙666WQ.Sm,玉宁熙666WQ.SQ)](q,F[nb(玉宁熙666WQ.SB,玉宁熙666WQ.Ss,玉宁熙666WQ.Sg,玉宁熙666WQ.Sd)]))return N[nE(玉宁熙666WQ.SX,玉宁熙666WQ.Sb,玉宁熙666WQ.qB,玉宁熙666WQ.tq)](F[nE(-玉宁熙666WQ.SE,-玉宁熙666WQ.Su,玉宁熙666WQ.So,-玉宁熙666WQ.SL)]);return F[nE(-玉宁熙666WQ.Sv,-玉宁熙666WQ.Sb,玉宁熙666WQ.SO,玉宁熙666WQ.Sy)](t,G,e[nE(-玉宁熙666WQ.SI,-玉宁熙666WQ.Sj,玉宁熙666WQ.SV,-玉宁熙666WQ.Sk)+'fo'],Z[nE(玉宁熙666WQ.SC,玉宁熙666WQ.SR,玉宁熙666WQ.NK,玉宁熙666WQ.SY)]);}}catch(Q){if(F[nb(玉宁熙666WQ.Sa,玉宁熙666WQ.SJ,玉宁熙666WQ.Sp,玉宁熙666WQ.SK)](F[nE(-玉宁熙666WQ.SA,-玉宁熙666WQ.Sl,玉宁熙666WQ.SU,玉宁熙666WQ.nl)],F[nE(-玉宁熙666WQ.D0,-玉宁熙666WQ.D1,玉宁熙666WQ.D2,-玉宁熙666WQ.D3)]))throw new Error(F[nb(玉宁熙666WQ.We,玉宁熙666WQ.tV,玉宁熙666WQ.z0,玉宁熙666WQ.D4)](F[nE(-玉宁熙666WQ.D5,-玉宁熙666WQ.D6,玉宁熙666WQ.D7,-玉宁熙666WQ.D8)],Q[nb(玉宁熙666WQ.D9,玉宁熙666WQ.Dn,玉宁熙666WQ.Dr,玉宁熙666WQ.DF)]));else{const 玉宁熙666Wm={n:'PbsC',r:'0x4da',F:'0x622',W:0x48e,f:')$Ec',z:'0x4d4',q:0x4be,N:'0x5d3',t:0x4f8,G:0x63a,e:0x7a3,Z:0x6f5},玉宁熙666Wx={n:0xdd,r:'0x441',F:'0x90'},玉宁熙666WH={n:0x177,r:'0x559',F:'0x198'},玉宁熙666Wh={n:'0x75',r:'0x30',F:0x4e},B=Z[nE(玉宁熙666WQ.fx,玉宁熙666WQ.DW,玉宁熙666WQ.Df,玉宁熙666WQ.Dz)]||0x2*-0x543+0x65e*0x7+-0x2cc*0x1,s=YNxfTk[nE(玉宁熙666WQ.Dq,玉宁熙666WQ.DN,玉宁熙666WQ.WM,玉宁熙666WQ.Dt)](P,()=>{function nu(n,r,F,W){return nE(n-玉宁熙666Wh.n,r- -玉宁熙666Wh.r,n,W-玉宁熙666Wh.F);}function no(n,r,F,W){return nb(n-玉宁熙666WH.n,W- -玉宁熙666WH.r,r,W-玉宁熙666WH.F);}YNxfTk[nu(玉宁熙666Wc.n,-玉宁熙666Wc.r,-玉宁熙666Wc.F,-玉宁熙666Wc.W)](B,new s(no(玉宁熙666Wc.f,玉宁熙666Wc.z,玉宁熙666Wc.q,玉宁熙666Wc.N)+B+nu(玉宁熙666Wc.t,玉宁熙666Wc.G,玉宁熙666Wc.e,-玉宁熙666Wc.Z)+Q));},B);YNxfTk[nE(-玉宁熙666WQ.DG,玉宁熙666WQ.WP,玉宁熙666WQ.De,-玉宁熙666WQ.DZ)](i,w,h,(g,d)=>{const 玉宁熙666WM={n:0x85,r:0x4b,F:'0x0'};function nv(n,r,F,W){return nb(n-玉宁熙666WM.n,r- -玉宁熙666WM.r,n,W-玉宁熙666WM.F);}YNxfTk[nL(玉宁熙666Wm.n,玉宁熙666Wm.r,玉宁熙666Wm.F,玉宁熙666Wm.W)](B,s);function nL(n,r,F,W){return nE(n-玉宁熙666Wx.n,r-玉宁熙666Wx.r,n,W-玉宁熙666Wx.F);}if(g)return YNxfTk[nL(玉宁熙666Wm.f,玉宁熙666Wm.z,玉宁熙666Wm.q,玉宁熙666Wm.N)](s,g);YNxfTk[nv(玉宁熙666Wm.t,玉宁熙666Wm.G,玉宁熙666Wm.e,玉宁熙666Wm.Z)](Q,d);});}}},handleGetMusicUrl=async(r,F,W)=>{const 玉宁熙666WO={n:0x492,r:0x4e6,F:'0x31d',W:'0x536',f:'0x66b',z:'0x75e',q:'0x4ce',N:'0x75e',t:'0x6f7',G:'0x5f3',e:'AKIO',Z:0x735,P:0x6fc,T:'0x77f',S:'0x876',D:'0x621',i:'0x5a9',w:0x6c6,h:0x431,H:0x6d6,c:'0x5fc',M:'0x3d3',x:'mD3e',m:'0x462',Q:'0x79b',B:'0x68f',s:'HjuD',g:'0x6c1',d:0x4b9,X:'0x3bf',b:0x483,E:'0x56d',u:'0x6e2',o:0x642,L:'0x759',v:0x5e5,O:'0x6fb',y:'0x630',I:0x6ae,j:0x6e6,V:'0x697',k:0x608,C:'LXSI',R:'0x613',J:'0x49b',nH:0x46d,nY:'y1od',na:0x4c6,nJ:0x536,np:'0x5d9',nK:0x623,nA:0x3ac,nl:0x433,nU:'24G2',r0:'0x4e0',r1:'0x6c7',r2:0x594,r3:'0x738',r4:'0x7ac',r5:0x626,r6:'XfK[',r7:'0x6ae',r8:0x467,r9:'0x6e5',rn:'BqVL',rr:0x5d2,rF:0x3ef,rW:'0x3d2',rf:0x324,rz:'0x262',rq:0x44e,rN:0x357,rt:'0x5ae',rG:'0x3cb',re:0x422,rZ:0x551,rP:'0x5d2',rT:'0x46f',rS:'0x69b',rD:'WwC*',ri:'0x5a5',rw:'0x8ce',rh:'0x5c3',rH:'iON&',rc:0x71c,rM:'0x69e',rx:0x651,rm:'GLgb',rQ:0x624,rB:'0x6d3',rs:0x780,rg:0x66a,rd:0x7d0,rX:'0x510',rb:'0x69c',rE:'l)HW',ru:0x5cf,ro:0x339,rL:0x5d5,rv:'0x451',rO:0x690,ry:'0x7f6',rI:0x6fa,rj:0x670,rV:0x3c0,rk:'0x41b',rC:'#hg(',rR:'0x4f6',rY:0x574,ra:0x613,rJ:0x6cd,rp:'0x5ab',rK:'0x6ac',rA:'0x599',rl:'0x578',rU:0x717,F0:0x6ac,F1:0x70c,F2:'0x5b6',F3:'0x7ad',F4:'0x8a4',F5:0x693,F6:'seb)',F7:0x708,F8:'0x41c',F9:'0x4fa',Fn:'*Wf^',Fr:'0x557',FF:0x71e,FW:0x78c,Ff:0x765,Fz:'0x78f',Fq:'0x582',FN:0x597,Ft:'0x5c0',FG:'0x65a',Fe:0x48a,FZ:'l)HW',FP:'0x570',FT:0x495,FS:0x638,FD:'(QBM',Fi:0x4bd,Fw:'0x520',Fh:']NCs',FH:'0x583',Fc:0x5c2,FM:0x5d0,Fx:0x55f,Fm:0x473,FQ:'0x391',FB:0x4c0,Fs:'%1Id',Fg:'0x526',Fd:'0x79c',FX:'0x5a8',Fb:'d!&J',FE:'0x727',Fu:'0x57c',Fo:0x3ed,FL:'0x5ee',Fv:'0x4e9',FO:0x3fc,Fy:'0x53a',FI:0x2e7,Fj:0x352,FV:'0x3fc',Fk:'0x495',FC:'0x363',FR:0x405,FY:0x5c3,Fa:'0x59a',FJ:'LXSI',Fp:'0x4f8',FK:0x3db,FA:0x551,Fl:'Ts9&',FU:0x4e6,W0:'0x359',W1:'0x440',W2:'W5gB',W3:'0x4c1',W4:0x739,W5:0x829,W6:'0x6e3',W7:0x728,W8:0x427,W9:0x338,Wn:'0x592',Wr:0x4d0},玉宁熙666Wv={n:0x6,r:0x1a8,F:'0x18d'},玉宁熙666WL={n:0x85,r:'0x3f',F:0x45f},f={'tdftX':function(G,e){return G===e;},'mCrEX':nO(玉宁熙666WO.n,玉宁熙666WO.r,玉宁熙666WO.F,玉宁熙666WO.W),'MnMZH':function(G,e){return G<=e;},'QKNLE':function(G,e){return G-e;},'gNcqP':function(G,e){return G*e;},'VIMVk':nO(玉宁熙666WO.f,玉宁熙666WO.z,玉宁熙666WO.q,玉宁熙666WO.N),'pZdUh':ny(玉宁熙666WO.t,玉宁熙666WO.G,玉宁熙666WO.e,玉宁熙666WO.Z),'qLWjw':function(G,e,Z){return G(e,Z);},'jOAEI':nO(玉宁熙666WO.P,玉宁熙666WO.T,玉宁熙666WO.S,玉宁熙666WO.D)+nO(玉宁熙666WO.i,玉宁熙666WO.w,玉宁熙666WO.h,玉宁熙666WO.H)+ny(玉宁熙666WO.c,玉宁熙666WO.M,玉宁熙666WO.x,玉宁熙666WO.m)+ny(玉宁熙666WO.Q,玉宁熙666WO.B,玉宁熙666WO.s,玉宁熙666WO.g)+nO(玉宁熙666WO.d,玉宁熙666WO.X,玉宁熙666WO.b,玉宁熙666WO.E)+nO(玉宁熙666WO.u,玉宁熙666WO.o,玉宁熙666WO.L,玉宁熙666WO.v)+nO(玉宁熙666WO.O,玉宁熙666WO.y,玉宁熙666WO.I,玉宁熙666WO.j),'XOlCF':function(G,e){return G(e);},'LZSip':function(G,e){return G!==e;},'YEyFJ':ny(玉宁熙666WO.V,玉宁熙666WO.k,玉宁熙666WO.C,玉宁熙666WO.R),'ltghV':ny(玉宁熙666WO.J,玉宁熙666WO.nH,玉宁熙666WO.nY,玉宁熙666WO.na),'pgOXH':function(G,e,Z){return G(e,Z);},'cxtzy':function(G,e,Z){return G(e,Z);}};function ny(n,r,F,W){return 玉宁熙666J(n-玉宁熙666WL.n,F,F-玉宁熙666WL.r,W-玉宁熙666WL.F);}function nO(n,r,F,W){return 玉宁熙666nH(n-玉宁熙666Wv.n,r-玉宁熙666Wv.r,F-玉宁熙666Wv.F,W);}try{if(f[ny(玉宁熙666WO.nJ,玉宁熙666WO.np,玉宁熙666WO.s,玉宁熙666WO.nK)](f[ny(玉宁熙666WO.nA,玉宁熙666WO.nl,玉宁熙666WO.nU,玉宁熙666WO.r0)],f[ny(玉宁熙666WO.r1,玉宁熙666WO.r2,玉宁熙666WO.e,玉宁熙666WO.r3)]))qhgMju[ny(玉宁熙666WO.r4,玉宁熙666WO.r5,玉宁熙666WO.r6,玉宁熙666WO.r7)](typeof q[ny(玉宁熙666WO.r8,玉宁熙666WO.r9,玉宁熙666WO.rn,玉宁熙666WO.rr)],qhgMju[nO(玉宁熙666WO.rF,玉宁熙666WO.rW,玉宁熙666WO.rf,玉宁熙666WO.rz)])?P=T[nO(玉宁熙666WO.rq,玉宁熙666WO.rN,玉宁熙666WO.rt,玉宁熙666WO.rG)](S[ny(玉宁熙666WO.re,玉宁熙666WO.rZ,玉宁熙666WO.rn,玉宁熙666WO.rP)]):D=i[ny(玉宁熙666WO.rT,玉宁熙666WO.rS,玉宁熙666WO.rD,玉宁熙666WO.ri)];else{const G={};G[ny(玉宁熙666WO.rw,玉宁熙666WO.rh,玉宁熙666WO.rH,玉宁熙666WO.rc)]=0xbb8,await f[ny(玉宁熙666WO.rM,玉宁熙666WO.rx,玉宁熙666WO.rm,玉宁熙666WO.rQ)](httpFetchNoLimit,f[nO(玉宁熙666WO.rB,玉宁熙666WO.rs,玉宁熙666WO.rg,玉宁熙666WO.rd)],G);}}catch{}const z=r+'_'+(F?.[ny(玉宁熙666WO.rX,玉宁熙666WO.rb,玉宁熙666WO.rE,玉宁熙666WO.ru)]||F?.[ny(玉宁熙666WO.ro,玉宁熙666WO.rL,玉宁熙666WO.C,玉宁熙666WO.rv)]||F?.[nO(玉宁熙666WO.rO,玉宁熙666WO.ry,玉宁熙666WO.rI,玉宁熙666WO.rj)])+'_'+W,q=f[ny(玉宁熙666WO.rV,玉宁熙666WO.rk,玉宁熙666WO.rC,玉宁熙666WO.rR)](getCache,z);if(q){if(f[nO(玉宁熙666WO.rY,玉宁熙666WO.ra,玉宁熙666WO.rJ,玉宁熙666WO.rp)](f[nO(玉宁熙666WO.rK,玉宁熙666WO.rA,玉宁熙666WO.rl,玉宁熙666WO.rU)],f[nO(玉宁熙666WO.F0,玉宁熙666WO.F1,玉宁熙666WO.F2,玉宁熙666WO.F3)])){if(qhgMju[ny(玉宁熙666WO.F4,玉宁熙666WO.F5,玉宁熙666WO.F6,玉宁熙666WO.F7)](N,-0x2*0x76d+0x1624+-0x26e*0x3))return-0x74e+0x1f29+-0x17db;const e=t[ny(玉宁熙666WO.F8,玉宁熙666WO.F9,玉宁熙666WO.Fn,玉宁熙666WO.Fr)](qhgMju[nO(玉宁熙666WO.FF,玉宁熙666WO.FW,玉宁熙666WO.Ff,玉宁熙666WO.Fz)](G[nO(玉宁熙666WO.Fq,玉宁熙666WO.FN,玉宁熙666WO.Ft,玉宁熙666WO.FG)](-0x248+-0x3*0x8ab+0x1d49,e),0x3*0x55b+-0x1*-0x1f5f+-0x2f6f),Z[ny(玉宁熙666WO.F1,玉宁熙666WO.Fe,玉宁熙666WO.FZ,玉宁熙666WO.FP)+ny(玉宁熙666WO.FT,玉宁熙666WO.FS,玉宁熙666WO.FD,玉宁熙666WO.Fi)+'ER']);return P[ny(玉宁熙666WO.na,玉宁熙666WO.Fw,玉宁熙666WO.Fh,玉宁熙666WO.FH)](qhgMju[nO(玉宁熙666WO.Fc,玉宁熙666WO.FM,玉宁熙666WO.Fx,玉宁熙666WO.Fm)](T[ny(玉宁熙666WO.FQ,玉宁熙666WO.FB,玉宁熙666WO.Fs,玉宁熙666WO.Fg)](),e));}else return f[ny(玉宁熙666WO.Fd,玉宁熙666WO.FX,玉宁熙666WO.Fb,玉宁熙666WO.FE)](devLog,f[nO(玉宁熙666WO.Fu,玉宁熙666WO.Fo,玉宁熙666WO.FL,玉宁熙666WO.Fv)],z),q;}let N=null;switch(r){case'tx':N=await f[nO(玉宁熙666WO.FO,玉宁熙666WO.Fy,玉宁熙666WO.FI,玉宁熙666WO.Fj)](getTxUrl,F,W);break;case'wy':N=await f[nO(玉宁熙666WO.FV,玉宁熙666WO.Fk,玉宁熙666WO.FC,玉宁熙666WO.FR)](getWyUrl,F,W);break;case'kw':N=await f[ny(玉宁熙666WO.FY,玉宁熙666WO.Fa,玉宁熙666WO.FJ,玉宁熙666WO.Fp)](getKwUrl,F,W);break;case'kg':N=await f[ny(玉宁熙666WO.FK,玉宁熙666WO.FA,玉宁熙666WO.Fl,玉宁熙666WO.FU)](getKgUrl,F,W);break;case'mg':N=await f[ny(玉宁熙666WO.W0,玉宁熙666WO.W1,玉宁熙666WO.W2,玉宁熙666WO.W3)](getMgUrl,F,W);break;default:throw new Error(nO(玉宁熙666WO.W4,玉宁熙666WO.W5,玉宁熙666WO.W6,玉宁熙666WO.W7)+r);}if(N)f[nO(玉宁熙666WO.W8,玉宁熙666WO.W9,玉宁熙666WO.Wn,玉宁熙666WO.Wr)](setCache,z,N);return N;};on(EVENT_NAMES[玉宁熙666J('0xfc','WwC*','0x15e','0x2a')],({action:n,source:r,info:F})=>{const 玉宁熙666Wk={n:0x5ad,r:0x599,F:0x637,W:'0x5c9',f:'0xe1',z:'0x5c',q:'0x23',N:'W5gB',t:0x262,G:0xc4,e:0xb9,Z:'faMn',P:'0x190',T:'0x10e',S:0x107,D:'WFf6',i:'0x543',w:'0x77a',h:'0x695',H:0x5d4,c:0x7c6,M:0x842,x:0x828,m:0x7ab,Q:0x684,B:0x667,s:'0x64e',g:'0x728',d:'0x17a',X:0x1f7,b:0xb9,E:'g#Bc',u:0x90,o:0x269,L:'0xe9',v:'PbsC',O:'0x946',y:0x682,I:0x7cb,j:'0x7a0'},玉宁熙666WI={n:'0x76',r:'0x53',F:'0x13c'},玉宁熙666Wy={n:'0x124',r:'0x1b3',F:0x1a8};function nj(n,r,F,W){return 玉宁熙666J(n-玉宁熙666Wy.n,W,F-玉宁熙666Wy.r,F- -玉宁熙666Wy.F);}function nI(n,r,F,W){return 玉宁熙666nH(W-玉宁熙666WI.n,r-玉宁熙666WI.r,F-玉宁熙666WI.F,r);}const W={'nMhKh':function(f,z){return f!==z;},'wfoAN':nI(玉宁熙666Wk.n,玉宁熙666Wk.r,玉宁熙666Wk.F,玉宁熙666Wk.W)+'l','eBXlC':nj(-玉宁熙666Wk.f,玉宁熙666Wk.z,玉宁熙666Wk.q,玉宁熙666Wk.N)+nj(玉宁熙666Wk.t,-玉宁熙666Wk.G,玉宁熙666Wk.e,玉宁熙666Wk.Z),'CrMIF':function(f,z,q,N){return f(z,q,N);}};if(W[nj(-玉宁熙666Wk.P,-玉宁熙666Wk.T,-玉宁熙666Wk.S,玉宁熙666Wk.D)](n,W[nI(玉宁熙666Wk.i,玉宁熙666Wk.w,玉宁熙666Wk.h,玉宁熙666Wk.H)]))return Promise[nI(玉宁熙666Wk.c,玉宁熙666Wk.M,玉宁熙666Wk.x,玉宁熙666Wk.m)](W[nI(玉宁熙666Wk.Q,玉宁熙666Wk.B,玉宁熙666Wk.s,玉宁熙666Wk.g)]);return W[nj(-玉宁熙666Wk.d,-玉宁熙666Wk.X,-玉宁熙666Wk.b,玉宁熙666Wk.E)](handleGetMusicUrl,r,F[nj(-玉宁熙666Wk.u,玉宁熙666Wk.o,玉宁熙666Wk.L,玉宁熙666Wk.v)+'fo'],F[nI(玉宁熙666Wk.O,玉宁熙666Wk.y,玉宁熙666Wk.I,玉宁熙666Wk.j)]);});const 玉宁熙666O={};玉宁熙666O[玉宁熙666nH(0x5ee,0x573,'0x607','0x79a')]=玉宁熙666J('0x8e','pEiU',0x111,0x229),玉宁熙666O[玉宁熙666nH(0x72a,'0x6d8',0x5a6,0x683)]=玉宁熙666J(0x259,'rUAH',0x2da,0x181),玉宁熙666O[玉宁熙666J(-'0x75','097#','0x264','0xb7')]=[玉宁熙666nH('0x553',0x5f0,0x68e,'0x68f')+'l'],玉宁熙666O[玉宁熙666J(0x230,'AKIO','0x250',0x1a0)+'s']=MUSIC_QUALITY['tx'];const 玉宁熙666y={};玉宁熙666y[玉宁熙666J(-0x10f,'GLgb',0x2a,-'0x10')]=玉宁熙666nH(0x530,'0x407','0x64e','0x494'),玉宁熙666y[玉宁熙666J(0x32f,'TfKC','0x1d7',0x256)]=玉宁熙666nH('0x688',0x4ea,0x6c1,0x7e3),玉宁熙666y[玉宁熙666nH('0x52d',0x3a2,'0x655',0x483)]=[玉宁熙666nH(0x553,'0x44b','0x551',0x3b2)+'l'],玉宁熙666y[玉宁熙666nH(0x465,'0x5f4',0x3e5,0x4cb)+'s']=MUSIC_QUALITY['wy'];function 玉宁熙666J(n,r,F,W){const 玉宁熙666WC={n:0x1ab};return 玉宁熙666F(W- -玉宁熙666WC.n,r);}const 玉宁熙666I={};function 玉宁熙666r(n,r){n=n-(-0x1f*-0x115+-0x773+-0x1898);const F=玉宁熙666n();let W=F[n];if(玉宁熙666r['DficWR']===undefined){var f=function(t){const G='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';let e='',Z='';for(let P=0xf*-0x185+0xeb*0x1d+-0x3d4,T,S,D=-0x77b+0x3*0x8ba+-0x12b3*0x1;S=t['charAt'](D++);~S&&(T=P%(0x23d9+-0x22c5*-0x1+-0x469a)?T*(0x21f0+-0x2*0xe4a+-0x51c)+S:S,P++%(-0x1e16*0x1+0x35f*-0x8+0x3912))?e+=String['fromCharCode'](-0xe52+-0x132f*-0x1+-0x2*0x1ef&T>>(-(0x6df*0x3+-0x1512+0x1*0x77)*P&0x18d9*-0x1+-0x1*-0xd2a+-0x25*-0x51)):0x6ad*-0x1+-0x21b0+-0x1*-0x285d){S=G['indexOf'](S);}for(let i=-0x1*-0x599+-0x563*0x1+-0x1b*0x2,w=e['length'];i<w;i++){Z+='%'+('00'+e['charCodeAt'](i)['toString'](-0x3b*-0x38+-0x1eec+0x1214))['slice'](-(-0x1*0x7dd+-0x21d7+0x29b6));}return decodeURIComponent(Z);};玉宁熙666r['yiTvHO']=f,玉宁熙666r['YIkHle']={},玉宁熙666r['DficWR']=!![];}const z=F[0xd*0x1f5+-0x244a+0xad9],q=n+z,N=玉宁熙666r['YIkHle'][q];return!N?(W=玉宁熙666r['yiTvHO'](W),玉宁熙666r['YIkHle'][q]=W):W=N,W;}玉宁熙666I[玉宁熙666J('0x1dc','8pFp',0x15e,0x2ff)]=玉宁熙666nH(0x583,'0x5f2','0x41b',0x56e),玉宁熙666I[玉宁熙666J(-'0xaf',']NCs','0x57',0xb5)]=玉宁熙666J(-0x74,'BqVL',0x253,'0x13a'),玉宁熙666I[玉宁熙666J(0x1c8,'y1od','0x148','0x82')]=[玉宁熙666nH('0x553','0x3e2','0x67b','0x6fa')+'l'],玉宁熙666I[玉宁熙666nH('0x465','0x36b',0x484,0x34e)+'s']=MUSIC_QUALITY['kw'];function 玉宁熙666nH(n,r,F,W){const 玉宁熙666WR={n:0x263};return 玉宁熙666r(n-玉宁熙666WR.n,W);}const 玉宁熙666j={};玉宁熙666j[玉宁熙666J('0x172',')ieN',0x126,0x2a1)]=玉宁熙666J('0x418','*Wf^',0x2ea,'0x2fc'),玉宁熙666j[玉宁熙666J(0x3d6,'@1#z',0x207,0x31e)]=玉宁熙666J(-'0x4a','24G2','0x24a',0x11e),玉宁熙666j[玉宁熙666nH(0x52d,'0x442','0x4b9','0x42d')]=[玉宁熙666nH('0x553','0x411',0x682,'0x464')+'l'],玉宁熙666j[玉宁熙666J('0x276','&gUu',0x21a,0x27f)+'s']=MUSIC_QUALITY['kg'];const 玉宁熙666V={};玉宁熙666V[玉宁熙666nH('0x5ee','0x6e5',0x67e,0x4e2)]=玉宁熙666nH(0x456,'0x3c7','0x459','0x4c4'),玉宁熙666V[玉宁熙666J(-'0xdd','C#NM','0x83','0x6')]=玉宁熙666nH(0x688,0x6fe,0x548,0x51f),玉宁熙666V[玉宁熙666J('0x30d','GLgb',0x3b5,'0x32d')]=[玉宁熙666J('0x49f','Gr1s','0x332','0x336')+'l'],玉宁熙666V[玉宁熙666nH(0x465,'0x38d',0x3dd,0x44e)+'s']=MUSIC_QUALITY['mg'];function 玉宁熙666F(n,r){n=n-(-0x1f*-0x115+-0x773+-0x1898);const F=玉宁熙666n();let W=F[n];if(玉宁熙666F['UkSpgc']===undefined){var f=function(G){const e='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';let Z='',P='';for(let T=0xf*-0x185+0xeb*0x1d+-0x3d4,S,D,i=-0x77b+0x3*0x8ba+-0x12b3*0x1;D=G['charAt'](i++);~D&&(S=T%(0x23d9+-0x22c5*-0x1+-0x469a)?S*(0x21f0+-0x2*0xe4a+-0x51c)+D:D,T++%(-0x1e16*0x1+0x35f*-0x8+0x3912))?Z+=String['fromCharCode'](-0xe52+-0x132f*-0x1+-0x2*0x1ef&S>>(-(0x6df*0x3+-0x1512+0x1*0x77)*T&0x18d9*-0x1+-0x1*-0xd2a+-0x25*-0x51)):0x6ad*-0x1+-0x21b0+-0x1*-0x285d){D=e['indexOf'](D);}for(let w=-0x1*-0x599+-0x563*0x1+-0x1b*0x2,h=Z['length'];w<h;w++){P+='%'+('00'+Z['charCodeAt'](w)['toString'](-0x3b*-0x38+-0x1eec+0x1214))['slice'](-(-0x1*0x7dd+-0x21d7+0x29b6));}return decodeURIComponent(P);};const t=function(G,e){let Z=[],P=0xd*0x1f5+-0x244a+0xad9,T,S='';G=f(G);let D;for(D=0x10*0x239+0x15f5+0x3985*-0x1;D<0x31*0x9+0x77*0x21+-0x1010;D++){Z[D]=D;}for(D=-0x217e+0xda1*0x1+0x13dd;D<-0x22bd+-0x3*-0x547+0x13e8;D++){P=(P+Z[D]+e['charCodeAt'](D%e['length']))%(-0xc30+-0x15*0x93+0x193f),T=Z[D],Z[D]=Z[P],Z[P]=T;}D=0x1bde+-0x10c*-0x25+-0x429a,P=-0x1*-0x15b6+-0x1182+0x21a*-0x2;for(let w=-0x215f+0x1039*-0x1+0x3198;w<G['length'];w++){D=(D+(-0x4*-0x8f6+0x157d+0x131c*-0x3))%(-0x16e4+-0x1bfe+0x3a*0xe5),P=(P+Z[D])%(0x1997+0x1e0b+-0x36a2),T=Z[D],Z[D]=Z[P],Z[P]=T,S+=String['fromCharCode'](G['charCodeAt'](w)^Z[(Z[D]+Z[P])%(0x24e0+0x2*-0xdc9+-0x84e*0x1)]);}return S;};玉宁熙666F['ZPkNqg']=t,玉宁熙666F['VrrhRw']={},玉宁熙666F['UkSpgc']=!![];}const z=F[-0x3*-0xb14+-0x20ac+0x4*-0x24],q=n+z,N=玉宁熙666F['VrrhRw'][q];return!N?(玉宁熙666F['EPoSPj']===undefined&&(玉宁熙666F['EPoSPj']=!![]),W=玉宁熙666F['ZPkNqg'](W,r),玉宁熙666F['VrrhRw'][q]=W):W=N,W;}const 玉宁熙666k={};function 玉宁熙666n(){const fF=['B21WyxjL','xSkA6z2J5lQd','WP4/nCoLW58','BSoIdSkYW6pcTuW','xSovmmkxra','57265PIc5lMz5QYf5PUEWPOO','zvzyCvC','y2HHqMK','WPDkWRmHWR7dJxe','mSo3BZWX','W4POuCkSW4mF','y1Hyzva','gWP4W6LIlCoj','WRyDnmk0sMBcPG','5lQg5PAF5O6255MGW4JdISkk','Ahrjza','W7SZW6DKBW','zwiUDg9WlW','ywzHCMKVnq','WORdL8oxWOq','6k+C5RcZ6lwk5PE/WP7dRq','cZNdGCk7WPO','pZuhCY0E','wMrsrfm','DxbSB2C','6yw454IC5Q+C5PIHwCkY5lQK','y3vYCMvUDa','W57cGmkt','zSoUnW','tw96AwXSyq','DCobdCkAW7i','Bw13ugS','77+3W4JMMBpML6VLHPhLROxVVP0','hrz/W60Wmmou','w+E8K+wTMowrVEs4Rv0','yM9KEq','5yQG6l2977Ym546V5AkdoG','qNngwvm','rs0TWQFdMq','xXxcQx3dPG','er1MW7xcG8os','Au5bsuK','jqxdHSkkW7pcP8kL','W6e5psPf','vLr2r2m','6i6C5y6NWPPBW7lLP7tOT7u','xdHsW54','AenjC0C','wMLWqMG','krnNW6HQ','ywC9ufe','xfmcW5DMpmoG','WRW+WQWerCkVda','W6e/W6HzxG','l2X4lEEoIEwUGEEgMq','r8oCamkOW6G','y29Kzq','WQ0Cc8oH','W7ldOYnwD0yn','tMXltxK','sxjAtMi','aN3dG8oL','FqdcRhJdKa','xxtcVIXE','zhPru1K','rmojkCkLvW','btjgW419','CgrHDguVBa','6ysc54U75O6D5yY+5AEf6lwQ','w1CMW6u','m18ZmJbFmq','C29Uz21Pza','5lIn5A2y5zYO','iWxdMmksWR3cTSkL','WOFcPtbBvq','BSktW4XZWPa','ALxcJcvE','zMXHyW','BgXyqMq','zMDHrxm','wKL1rgu','l25TB2jPlG','BxvZAwm','CtuUWQO','C29Uz0LK','tvrzAhe','DhjPBq','W6qzW5/dKfRcVMO','kcVdM8kjWP0','tufyx1nbrG','huJdUZNcI8oXWPVcNsJdVSodW6O','WPFcTSoQngDJW7C','W6RdHmoAWOVcM8o0WPK','w+AxKEE6Rq','CMvWBgfJzq','ymo5lW','6k+35Rgc5zkQ5zkv5lIt6l6r5O6L','FLNdRmonxq','5y+r546W5PAW54Mi5PYSia','WRtcP8oMkxfoWQC','DLHAEMG','lMfWAYz0Eq','mbjAW63cUa','qs9lW4/dUIq','W6OalHzM','FSoPkmkeDwhcIG','sx7cRda','wxvUys9Yyq','p3nVDxjJzq','fG0REdC','h2vOWQNcJG','jCoRuYOfW6il','wuv5rKO','B250zw50sq','W4iyW6bsqW','z3LwEvO','W7u5W6f5ESkzW64','W6FcQxHdW4y','qcXBW7xdJq','5lI656M677Ym5PEG5Rov6lcd55sO','lZuUmcaOvW','W6z8W55o','Be9Jt0u','DSoKk8keze0','zujyBem','DCoRD8kbmW','rHtcVhRdN8kIWRu','uvjSzLu','q2HhC0C','W7tcI8kQWRxcQW','eHzYxfRdTW','vvDzC2C','ywXIDw1jza','mdaWmdaW','Bgf0zxn0','CZGwWQldPa','bxpdK8oH','BhGTBxvZAq','BwvZC2fNzq','W7KuWPhdNupcOZW','C0HOCxC','g3msW5a','seDquMe','5Ocb56cboG','l2DPDgvLlG','W53dLvzk','o8oLvsWdW7u','W7PeWPChW6u','fr51l8oA','s1ucWP1emmo6','vmoYC8kB','AK9bruK','C2v0','5yIW5PYj5Pwi5PkT5Ps+6zo+5O6L','iGxdNa','f10GW6ftmmku','5lQS6l6W5Q6+5yYJ5OUx5lUc5yMn','lMzSywm','5Ps+6zo+5O6L','sq5XWRRcGmocCW','bsLbW7BcHG','CvfIv0O','mG/dMmkhWQ7cVmkN','WO0KeSkGFa','i8oQttyjW7bc','W7/cJbO9WRC','BhGTExvUAq','W73dVCo2WQRcOq','ewHEWPtcKG','zM5Wtxa','v8kaW69cWQ0','sSomrCk2aG','uvhPN7pKUzdMJQxLJ6pML6a','W512c1ZcHG','WQCGWO/dKGa','g8kiW4FcPIi','DCoZdG','WPKGWP/dPae','l2mUD3D3DW','5B+W5AEV5Qor5P+w5PUv5PsH','W4ZcLCklWOdcHa','zKDqsNa','t0zNDei','WQtdHSkzWP3cNCokWO8','zxjYB3i','DmoZz8k5jq','W5z9zmkJjhfJ','WPe8hCkBW7WaWRBdOa0','tfmbWP9ImCoR','rGlcQa','zMLUza','BMD4Aq','Ahr0Chm6lW','WPxcPCoZc2y','Ehrvufa','n8kU54+z5AkB5P+K5Bcx57Mi','eSkfW7tcPG','EvvHvxe','W7hcHmkXWRFcHG','W5xcKMnVW5u','W5Plea','WRf4Exaizr8','ngeZyteYna','5y+r546W5PAW54Mi5PYS','wmkdW5lcHeq','nmoRW4FcNeFdGmkD','qXJcVwZdJq','d8okFG','DM5TAwK','BgvYDa','z0nHEwu','rfjovuK','6ysw54Uf6z2u5lUq','5zgd5zoV5lUO6lYG5O+m5y6D5BYP','W4VcGmkxWOpcGSonWQq','evKSW6a','yxrTB3m','W4ddU8owWRdcIq','DwrrEgi','WPaiW5xdHqyoba','uxLisxe','re9rDhO','pKbHWPJcUG','DhnVCfO','BhvZ','zw50CMLLCW','uuToteu','B1vNA3e','W4iquMjfW5rlW6u','WPSFWPhdLaOk','WQ7cSSkzW4W0WPiI','AuXLvMW','DY9nwu5FDq','WP83WQRdSaG','6k+35Rgc6lAf5PE2icG','W5bxFL1gW7Xa','gdPymSoV','vgjLBeW','W6bPW4DBcbFcUW','sr7cQ3a','eMBdHSo0k8oIWP4','5lU75zo+6lEV','77+ow+AyTUAxK+wgREwTV++9SG','fWPYW7K','DhLWzq','qNfnze8','W7/dICohWOe','Exz4rNa','umo2mCkCtG','WR3cTmk2WPjHWPmU','keTive1mla','WQ/cP8kfW4KH','t8kiW6PF','5lIn5PsV5OYb55Qe6z+Z5RQq77YA','WONdTaH6FG','CMvQzwn0','BMyUBwLNDq','gJX9DMS','6isT5zc15Q6R5BIx','x2pdN8oluq','WRbtWQyQ','nCoTaNhcOuJdKq','AfzMuLC','oYb4nJqP','kCoVa8oSW6RdQWC','EhfJzhK','oNmkW7f9','ySk9eMWVW70XW4hcTLK','BmkKW7tcTG','W4FcI15WW5u','A8oJcCkRW7pdMHe','dv0XW6LxiCkc','WRTqWOiJWQm','Bwf4tgLTAq','5yAf5lUf5ywb6k64noASOEAsRq','W4vBfW','yflcKmkv','WPVcLqO','5lUC6l+a5O2N5y6a','BunYrvG','pY8wCYi','W7bsWOitW4RcPHW','smkMW4dcU1i','mMzPWRFcGG','B8oLo8kWW6ldRHO','WPdcHCk9W5C3','jM1Pzd0','jNvZzxi9','WOBcKXjrbmkgW5K','W5PzWOiFW5VcQG','BwLU','z8oIf8kTW6pdKbm','CuXxANC','vgjrvha','mSoLuJK','WO87lmkIBa','oSoyhvpcNG','zMjRAxO','W6RdNmovWPhcHCoIWO0','ms4Wl2nVBG','oSoVg30','pCoTp3BcQeNLHkC','qCoXFmkFpWft','av5rWRa','tLqGmtaUma','5ysS5lUR5ysL6k68W5FMRyxMKRa','W7maW5hdK0e','W7eyW5XKWPG','AhzTB1q','qMf6twm','CmoYECkRoG','u2LczwG','wgzuuvu','ruDOC2G','zCo5f8oTW53dTG0','yMzSveu','W41pegu','y1rry3a','D2POBe4','WPFcOmoKDxDtW6O','yY17W77dKq','u1hML6dMJz8','W4ORW6H8','WOCFWP7dLtOxrG','WRe6j8omW58','yxnZAwDU','qXHQW5NdHq','yxP0tuO','pYLmige','CMfUzg9T','hW14W5rx','s3nUCMG','rurZvNe','fCoDWQBcVd5KWQG','y8kQW6tcTMpcGG','y3H0ENK','W783W7b/WRW','fbX6qa','r8ozgmkSxW','W5P3WQOhW74','W40Xmbng','W4PNWRCFW54','tLrZteK','jM1HAw5iyq','nKOBW4Tu','z2v0','W59qqSkzjG','BZHlW4hdKG','6yw354Ux5O6L5y+J5AsX6lsL','ywTFn2nMoq','FSkeW7TCWOO','DgLTzw91Da','u09o6kEJ5P6q5AsX6lsL','u29ewgS','W6JcNv9XW4C','6yw354Ux5O6L5y+J5PYQ6i635y+w','W5niWOypWPq','fGPYW6u','W5rSvmk8W5uyWRm','DMv2zxi','W6fZW5Dedf7cTa','AwDwAha','56IM5zg/5ywc6k+C','WQ4xWQVdMsS','A29Uz192Aa','uxHrDM0','FSo5kmkED0/cGq','WRW0WRy','zflcMSoiW6ZdOCo4AN0quGnE','C3rHDhvZqW','WQ8qhCoGW5W/kq','l21VyMKUCW','vvzAq0m','CmoOst8pW6K3','CgfYC2u','44cq5zkQ5zkv44crBxvZ','dHjZW6r5','BxLtueW','6k+f5Rcw6lEy5Ps5WRrF','W5vMBCk1','iSoup0ZcTa','5lM75PwC5OYF55Q96z+D6lA6WO4','gbvXf0RdVCkl','qwXJywu','B0LIzfq','z1DKshe','WOqBWOJdHqWm','W7XMW6XqhG','5zkQ5zkv6z+Z5lMq','v8oMySkria0','rH4iWRy','DMv5B3vamG','aarLW6y','nZG3mdy2t3rREez5','odG3nZK4nhDPEePkrW','tvjLAw8','wKzMtxG','W455z8kKjW','zMXHyZi0yG','6i+L5y6m5Awu6ls/772B572b5BoX','BKnTDhq','vSkDW5hcNLm','W67cSNXi','CxvHBgL0Eq','dupdQCoUfG','W509W6HGvmkHvW','l2X4lMPZBW','hCklW6pcQZ1W','W4RcKCkVWQhcOG','W5HrWRSFW60','t2VdJ8o2yH/dKq','W7VcJebfW7i','tfzjsMe','z0hdTCorvrpdUa','DmoiiSoQhq','WO4qW4u5W4tcVsOJja','zbKcW7BdQJpdNa','W5LpW59nlG','W70vW7ztWQa','W4pNVy/LR4RLKBFKUlBcOW','q3jzt0C','5l2o5zob6lsO','arLtlCo/','WQr5WOuAWPS','jSkVBmodjr7dHa','ufv0EhC','WP0OWRZdUt8','tK1SCwC','WP7dOY1qua','uxr4uKu','ACo7oSkjyG','r0PrANy','qMvJwxm','5PYQ6i635y+w5yIW5PYj5Pwi5PkT','BNvTzxjPyW','6k2V5RcE6zUc5Rwl77YbW4ZNPzK','CxbIBK8','WQjuWONcJaxdVfZcHMJcMSklCG','ntyRBGa','DgrkzeC','kmo7cSoX','B2rL','C3rYAw5N','EgHMAwO','mJrduwrfyNm','E8kUW4nWWRi','W7K/W6zJDmkqW7G','BxvZAwnjza','re5muMW','rKLNtem','w1Lowc1erq','WQ3cM8k+W4OI','cLaLWRO3j8kE','5Qcb5RQt6AQI5RUhWR/dGJm','nJK0mdu0s1bjv0nT','WRWgjmk9','vg9VBhm','wefeCLm','W4PiuCkIW74','W4fSE8k/pKf9','pSoLvta','WPtcMa1IEG','t1f6qNq','xZeVtwfVxW','W6eYWQXmzCkplW','mZiWAW','y291BNq','WOyMlmkhFW','rSoohG','qSo5xCkGgG','q2nHC0K','nxyYlJq/Da','W7KzW40','tXtcO2ZdISkG','CMvmCwK','WOmWpCo4hLraa07cRa','W47dO8oXWQhcSG','bIH+W4vN','mti4AW','DgLVBI9QCW','AgXytMW','CgHWp2LKpq','swXVDMv5BW','W7JdHmofWO3cHSom','iSkTBmkIE1RcS8ohtW','B25NsxrLBq','W6tcKN9qW7W','hZz7Bwe','W7uPW6fJEa','A2z4DuG','tNb0EeO','pZuGCdm','gGbMwfy','W7npkeBcHq','p3vqWPxcGW','e1CM','W6FdN8ouWOxcHmooWQO','W60eW6nU','zgf0yq','WQ4YWRykr8kOgW','aGf3va','efSgWOXoimkG','5PYj5Pwi5PkT5Ps+6zo+5O6L','mJaWmgTMBa','44cV5zkw5zo644oPrJddVq','WPddSmkchZNcOSkp','cwm8WOXon8oH','W6HfuCklW6G','W6XXluRcTYfA','C2G9','uJVcRLddVW','W4HAcwVcKa','6yw35OIr6z+Z5lMq6kEJ5P6q5AsX','WOmEWRacxG','vSkyW7xcRdD3W6i','bbjWxuhdVW','WRxcKmkSW60C','WROAeCoHW50','5Ps+6kEJ5P6q6k+35Rgc77Ym6k+3','DmoZcCkTW6xdVqa','E8oOl8kDzrldIW','C3bSAxq','D8oBdmogimo9WP0','vZO6W6hdTXNdTW','5y+V55sO5zYW5z2a','Cgu9y29UDG','AgfZAa','WPFcSSo3n31FW6y','duOMW51h','772TzUABLoAxToweMEwTHU+9PW','C2fJt2G','Dg9vChbLCG','A3v3BY5JBG','wwnxzuC','W5W9W7XG','uvhPN7pKUzdMJQxLJ6pOR7C','WO7dOZLzsG','6k+35Rgc6zMq5Rwb77YAmUENKG','uufTse8','5zky5zob5lMo6l2E5OYX5y6u5B+A','6iE75zob5ywO5PMV5AoW','W4W3W6T2u8k6uW','t2PRshG','vhrewwC','WOfAWQucWRJdIZC','yxbWBgLJyq','W7RdLaTcDxC','W68Lyx4r','6k6H5Rog6l+H6ygh','6kEJ5P6q5OIq5yQF5l2g5PEG5PkT','rMfvvuC','q2PQCvG','bKnnWQ/cLYRcKa','WR9rWQeM','W5yCW4BdHGWCdq','AgpcHqbQ','W4n7iaezW44y','mJaYnKLSBW','qcXntuVdOmoB','W6fZW5bhdKNdSq','ndaWmgTMBa','WQ7cTmkiW5ikWPa1','gWfZ','WPDyWOaWWQe','dhVdIq','W6GnW7fLWOi','5zc45zgQ5zc956UO5lQn5yMA5BYx','W798s8kOWP8zWQy','C291CMnL','DgLVBG','rM9ZuLy','WRtcVG9Kmq','WP/cUmkIhchdSW','wMToz2G','r21qAei','rtrrW5ldVa','W4LKvCkOW4io','r2LQtLu','rc5NW43dQW','ubbXsvFdOmoD','xf4wASkYW5ft','Ds91CMWVAa','ue9tva','hrvYW697iCoS','rwvLCuW','a8kSkSkt','pWfeD0W','wNnwr1e','hvCLW7W','W7tcKCkBmbRcJ8kS','5Ps+5zYW5z2a','5y+m56UV6ycA55sO6isA5PYS5BEY','Dg1QDwS','BfvuA08','5zk556UMqCkya37NIQu','WPxcT8o1kxfsW7m','kdddVSkrWOG','wIyYWQldSvJdRG','WO7dOSo2x3RdVSkUimovWPXEWQW','WOPvv35Y','yY1Yzxf1zq','WPjlDuO','qmksW71pWRO','ywn0Aw9UCW','EKXTA08','C29Uz0LKpq','572r5PIt5lQr6z+Z5lMq','i8kMW6xcLqi','W78rW7XKWR8','qwDhExa','igXPA2uGrW','yxbPl3fXBq','yw50otLjDa','W5HBbw3cPG','5PYQ55+L6zsz6k+V','tuLRELi','zhbQtK4','5PEF5RA05Oca','sZrqW4NdUI7dGq','DNLAvwS','WRNcSHrPnG','bbzUvu/dSCor','B3bLBKrLDG','Ec1TDxnPyW','dWnommo5WPej','5BQTtmoDW5nxWQ8P','A8oZcCkXW7hdQay','W4qUcIPh','W7uiW6a','vg9VCKu','W7/cIKbUW7q','AuDftuK','W5dcGSkjW4NcKCohWQu','z2XoDee','z0j3Dwy','jmoIeYxdVHFcHa','hctdSbTGWRGDe3i','W4JcKWLpeSo6WPO','rSorACodjGFcKG','W74vW6DcWQLW','W6pdHLqhiNLVpGhcVmoeuCoo','BxvZAwnvCG','W4rMqCkW','tKX0qLG','fgldG8oHkSo0WPW','5Qc15RQB6AUk5RU9FsvN','m25VWQRcKW','DxjS','6k6b5RcX6lAB5PEpdSk6','W6HhxmoKW4qgBq','sb7cUMFdIG','W6JdPSobWPhcQW','D2zVqu4','BM93','mZC0ode1ugDkwvHN','oqjZxL8','wvzbtum','f8kpW6q','WOdcQsDPoG','EmkUg2VcQrW','WRtcVSkBW4uM','eqvwW5v0y8oT','W5eUW6PIWPC','gZXMdCot','W7SsW7DY','5zkQ5zkv6z+Z5RQq6i635y+w5zYW','AxrO','W5tcGmkuWPZcGSojWQq','tfPtAxa','zgvSzxrL','WRhcMcHfuW','os4WlJm0oq','qmkSW6JcHgC','WP0iWPldNa','WO49WQaozG','W4FcQgP0W7a','BhrNAfy','z8oRb8o2bW','BxmPoIa','5Rgc5AsX6lsL77YA','hbD0CM8','qwXIBu4','Cg93','C3qVDJi2','W5hcSCkWbW','EvbwB1q','odrMyZHJoq','W7dcKfD+','zwnRBYKGqW','6yw35OIr6z+Z5lMq','WPRcP8o1lW','gKpdT2i','5z2a5AsX6lsL77YA','WOrSxgbe','WOSyWORdGcO','5Q2m5PUY5lIl6l29l2zS','rtzvW5RdQW','WQ54WRCJWP8','vezVALm','W48Kzmk5jeDW','DxbKyxrLqq','W5juWOeFW4O','W6y3F3WgoXK','mtzk','5y24546E5PEu54Mm5P+pra','DMDtsgW','WP/cRmoHna','jNnVBMDTAq','W5/cICkgWOZdKCkAWQm','DK1btKK','nZi1mdmWrefZy0r6','n3T6WRtcUW','l0HQWPNcPW','B1D4u2O','qdm+WRZdNW','zxHWAxjL','AwXYCLy','W4FdTCk2DsWmWQK','CmoDbmoF','sb7cQ2W','W5LnWPmv','l3D3DY45nW','z8k+W6zUWQ4','5zog5zo55lIZ6l+v5OY55yYCnW','omoHttCVW6Sn','pdeOtWG','W6nQW4nhgLtdSq','cI5LW6v7','x3DPDgHFCW','C2rRB08','zuLKpq','dhFdLmoZp8o2WRG','WPGpWPRdNqakuG','W5uXlGjG','xZyUmc4WlG','WPRcJGTegmojWOi','CNPgvKK','BuT3Dw8','dGL3W609Cmop','xCotbq','uuD4y1u','C3fmu0e','6yMN5P+F5AwQ6lEi','iaP5W67cTa','WR3cHZ9cya','u05AtKW','z05JCva','mZiWA21WmW','WR8FW6e2','W5eMAmkqW740WRi','5lIt6l6r5zon5BQu5RkH5PYjCW','W6OAW7bvtq','ASoeFSk9pa','BhjRzK8','C3rHDhvZ','5zkQ5zkv5zco56UV5PYQ6l+u5zUE','bZurtIm','jJmiFY4oWPq','tcroW57dQYu','rbeSdHFcPmor','W63cOmklnYq','AwnjBMzV5yAf','dwWRW7jY','ov9cx2PPyq','wZO5WQddOWtdUa','WRKqfSk9yW','EfjxtLa','fra0CdC','WQNdPcPxqq','jCocixlcUq','5yYn542N5Pwz54UO5P25','W5xcV8kGdIxcQ8kP','sGxcOMBdJq','WOdcJcT0pG','DMLvquC','5lIj5PAa5O2S55I2DCoVWR0','WPdcHtvvFG','W45FW6rCha','WR3cICoMd3u','lsbgW71R','WP3cIaHgpSoy','oYbxAw42na','C3rHCNrZvW','WQtcO8kbW64f','w3xcQt1jW7Wa','r3LPEK0','lMPZ','rJ0WWQRdUWlcRa','vJuPWQ4','6ysc5OI95Q205PIVWR0l5lUU','DuXwtLi','WPKHW4TwACkhFW','yuFdN8olra','rMneAvC','WQ49WQawrCkpda','WQJdHGLkBG','BMfTzq','WOPfzvPoW78','eMFdHmoJo8oIWQ4','y0rQrfi','wWrMW6ZdN8oupa','WPWxkSo2W6C','zSoacCol','sh7cUdbEWROl','W7pdOSohWPb1W5Kq','ww1Rugu','zxj0x3vYBa','De9hv1q','WPNcTYbOoa','rM11qxC','EMrNr1a','BmkUW4tcQMdcK8ku','Awq9','W5qtW6bRBq','yGjLW7JdSa','56In5zco5yAn6k+v','W5LjW4ZcNGqxta','WRddTt9kEH1w','EuTZD0e','W7y/jYOEnv8','W49UC8kHW4a','WQDEF1Lo','Ae9dq3y','B2TLBJ1lBW','5y+J5AsX6lsL77YA','rvngrvO','W4/dLmo7WQxcIq','ASo5hq','cwBdJSoK','BxPWr1e','BwfZDgvY','rCoegKNdO2yJ','BvHowee','zhzYvMu','5yAd5lMt5ys76k26WQtMRQ7MK44','B3jPChq','mJaWmW','WQe+WRu','W4ZcOSkV','5BI4ignVzgu6','BNaxWP9X','l19PWQ7cRq','uvvUtfG','tK5xzwi','brXRs03dT8kj','W7OgW5bDya','wu5y','5lIt6l6r5O6L5y+J','v1uDWP1y','BvDqq3i','A3jjzKK','xXfKW7ldKa','DWhdHmkCWQNcUmkj','v1vYsee','W6JcL1vEW5G','Cgu9','ad5FD2C','ortdNmkoW6BdUSoV','s2nsDNu','fdSWtWy','AgLYzxm','uwfKsNO','fsDpwL4','nY4XmdaGuW','u3PQqM0','WOeDoCk0xc8','WQpcRG1Bjq','EwXZAfq'];玉宁熙666n=function(){return fF;};return 玉宁熙666n();}玉宁熙666k['tx']=玉宁熙666O,玉宁熙666k['wy']=玉宁熙666y,玉宁熙666k['kw']=玉宁熙666I,玉宁熙666k['kg']=玉宁熙666j,玉宁熙666k['mg']=玉宁熙666V;const 玉宁熙666C={};玉宁熙666C[玉宁熙666nH('0x540','0x611','0x660',0x5b1)+玉宁熙666nH('0x49a',0x4f6,0x4ab,0x41a)]=![],玉宁熙666C[玉宁熙666J('0x26b','4M%[','0x1c9',0xec)]=玉宁熙666k;const initConfig=玉宁熙666C;if(isMobile){const 玉宁熙666R={};玉宁熙666R[玉宁熙666nH('0x5c4',0x42a,'0x5bc','0x74c')]=!![],玉宁熙666R[玉宁熙666nH(0x3e3,'0x262',0x595,0x484)+'t']=0x5,玉宁熙666R[玉宁熙666nH('0x431',0x537,0x28e,'0x5b1')]=0x2710,Object[玉宁熙666nH(0x417,'0x518',0x527,'0x2be')](initConfig,玉宁熙666R);}send(EVENT_NAMES[玉宁熙666J('0x3b8','TfKC',0x39d,0x28f)],initConfig),devLog(玉宁熙666nH('0x521',0x495,0x58b,0x6a2)+玉宁熙666nH(0x65a,0x574,'0x4b0','0x7e9'),env);const compareVersion=(F,W)=>{const 玉宁熙666Wp={n:'%1Id',r:'0x65',F:'0x4b',W:0x1f2,f:'0x344',z:0x91,q:'0x2ab',N:0x1da,t:'@1#z',G:0x110,e:'0x7d',Z:0x118,P:0x79,T:'0x182',S:'0x3b',D:'0x21f',i:0x88,w:'0x231',h:'0x83',H:0x274,c:'0x135',M:'rUAH',x:'0x1a0',m:0x2cd,Q:0x234,B:'0x141',s:0x2a,g:'0x67',d:0x22,X:'Ts9&',b:'0x157',E:0x244,u:'0x21d',o:'l)HW',L:'0x10',v:'0x14d',O:0xd7,y:'0x1a6',I:0x127,j:0x27d,V:0x1d4,k:'%1Id',C:0x86,R:0x21e,J:'0x5c'},玉宁熙666WJ={n:'0xb1',r:'0x30',F:0x1b7},玉宁熙666WY={n:'0x462',r:0x7a,F:0x170},f={};function nk(n,r,F,W){return 玉宁熙666nH(W- -玉宁熙666WY.n,r-玉宁熙666WY.r,F-玉宁熙666WY.F,r);}f[nV(玉宁熙666Wp.n,玉宁熙666Wp.r,-玉宁熙666Wp.F,玉宁熙666Wp.W)]=function(N,t){return N!==t;},f[nk(玉宁熙666Wp.f,玉宁熙666Wp.z,玉宁熙666Wp.q,玉宁熙666Wp.N)]=nV(玉宁熙666Wp.t,-玉宁熙666Wp.G,-玉宁熙666Wp.e,-玉宁熙666Wp.q);const z=f;if(z[nV(玉宁熙666Wp.t,玉宁熙666Wp.Z,-玉宁熙666Wp.P,玉宁熙666Wp.T)](typeof F,z[nk(玉宁熙666Wp.S,玉宁熙666Wp.D,玉宁熙666Wp.i,玉宁熙666Wp.N)])||z[nk(玉宁熙666Wp.w,玉宁熙666Wp.h,玉宁熙666Wp.H,玉宁熙666Wp.c)](typeof W,z[nV(玉宁熙666Wp.M,-玉宁熙666Wp.x,-玉宁熙666Wp.m,-玉宁熙666Wp.Q)]))return-0x47*0x6+-0x7f*0x2e+0x187c;const q={};function nV(n,r,F,W){return 玉宁熙666J(n-玉宁熙666WJ.n,n,F-玉宁熙666WJ.r,r- -玉宁熙666WJ.F);}return q[nk(-玉宁熙666Wp.B,-玉宁熙666Wp.s,玉宁熙666Wp.g,玉宁熙666Wp.d)]=!![],W[nV(玉宁熙666Wp.X,玉宁熙666Wp.b,玉宁熙666Wp.E,玉宁熙666Wp.u)](/^v/,'')[nV(玉宁熙666Wp.o,玉宁熙666Wp.L,-玉宁熙666Wp.v,-玉宁熙666Wp.O)+nk(玉宁熙666Wp.y,玉宁熙666Wp.I,玉宁熙666Wp.j,玉宁熙666Wp.V)](F[nV(玉宁熙666Wp.k,-玉宁熙666Wp.C,-玉宁熙666Wp.R,玉宁熙666Wp.J)](/^v/,''),undefined,q);},CHECK_URL=玉宁熙666J('0x13c',')$Ec',-0x4,-'0x1c')+玉宁熙666J(-0x81,'iON&',-'0x9c',0xb9)+玉宁熙666J(-0x2e,'Gr1s',-0xfd,-'0x2')+玉宁熙666nH('0x4a1','0x366',0x596,'0x5aa')+玉宁熙666J(0x79,'WwC*',0x110,'0xfb')+玉宁熙666J(0x331,'WwC*',0x1e0,'0x1b1')+玉宁熙666J(0x2a9,'g#Bc','0x1f0','0x1d4')+玉宁熙666J(0xd3,'TMav',0x250,'0x17f')+玉宁熙666nH(0x468,'0x34d',0x3fd,0x5a0)+'n',UPDATE_URL=玉宁熙666J(0x267,'#hg(',0x3a7,0x235)+玉宁熙666nH(0x6c6,0x5e3,0x7f1,'0x60a')+玉宁熙666J(0x24e,'iON&','0x22d',0x25b)+玉宁熙666nH(0x4a1,'0x331','0x5dc',0x63e)+玉宁熙666nH('0x6a1','0x60e',0x7d9,0x62d)+玉宁熙666nH('0x71e',0x5ce,0x6c6,'0x636')+玉宁熙666nH('0x679',0x68e,'0x5ad','0x7ff')+玉宁熙666nH('0x541','0x4b0',0x496,0x5b1)+玉宁熙666nH('0x66c','0x5cf','0x4ed',0x652)+玉宁熙666nH('0x5e4',0x647,0x4eb,0x61b),checkLatestVersion=async()=>{const 玉宁熙666fr={n:'0x4c7',r:0x644,F:0x57c,W:'0x645',f:0x2be,z:'0x4c9',q:'0x3e5',N:'0x2fb',t:'0x577',G:'dXM)',e:0x412,Z:0x4c6,P:0x298,T:'0x551',S:0x3e8,D:'0x3b9',i:'0x39d',w:0x318,h:0x379,H:0x1d1,c:0x27f,M:'0x488',x:'0x366',m:0x30a,Q:'0x78d',B:'0x735',s:'0x687',g:'0x7d5',d:0x5a8,X:'0x5d3',b:0x65d,E:'0x5a0',u:0x6b5,o:'0x5ac',L:0x612,v:'0x4e0',O:'0x2ed',y:'#hg(',I:0x2f8,j:'0x486',V:'0x5fd',k:0x602,C:0x605,R:'0x5f0',J:'0x315',nH:0x463,nY:0x357,na:0x243,nJ:'0x454',np:0x77f,nK:0x5e2,nA:'0x582',nl:'0x257',nU:'TfKC',r0:0x23d,r1:'0x140',r2:0x24e,r3:'%1Id',r4:0x14c,r5:'0x31',r6:'0x331',r7:'TMav',r8:'0x1c6',r9:0xf7,rn:0x702,rr:0x3e4,rF:0x571,rW:0x516,rf:'0x5a4',rz:0x53a,rq:0x612,rN:0x4a5,rt:0x5cd,rG:'0x3cb',re:0x46b,rZ:0x3a8,rP:'0x79a',rT:'0x612',rS:0x6f0,rD:'0x53a',ri:'0x399',rw:'0x46b',rh:'0x485',rH:0x3ab,rc:0x5ed,rM:0x555,rx:0x566,rm:'0x5bf',rQ:'0x6d3',rB:0x664,rs:0x584,rg:0x43a,rd:'0x37b',rX:0x44c,rb:0x511,rE:0x4ae,ru:0x36c,ro:0x4db,rL:0x543,rv:0x46e,rO:')$Ec',ry:'0x300',rI:'0x445',rj:0x3b7,rV:'SIWj',rk:0x40e,rC:'0x289',rR:0x124,rY:'Ts9&',ra:'0x1ff',rJ:0x321,rp:0x55b,rK:'0x59a',rA:'0x4a5',rl:0x3c9,rU:'0x2e8',F0:'AKIO',F1:'0x434',F2:'0x59b',F3:0x506,F4:'0x4c5',F5:0x575,F6:'0x5ab',F7:0x2bc,F8:'*Wf^',F9:0x39c,Fn:'0x53d',Fr:0x2e6,FF:'Xq9V',FW:0x21d,Ff:'0x27b',Fz:'0x74',Fq:'&)^2',FN:0x224,Ft:0x378,FG:0x222,Fe:'pEiU',FZ:0x149,FP:'0x8b',FT:'0x41a',FS:0x4ac,FD:'0x646',Fi:0x476,Fw:0x4c6,Fh:'0x5aa',FH:0x67f,Fc:'0x3b7',FM:'9FY)',Fx:0x2d0,Fm:'0x3cd',FQ:'0x6e9',FB:0x6ba,Fs:0x553,Fg:'0x3c7',Fd:0x524,FX:0x29e,Fb:0x384,FE:0x405,Fu:0x561,Fo:'0x667',FL:'0x4ea',Fv:'0x421',FO:0x6c6,Fy:'0x617',FI:'0x663',Fj:0x679,FV:'0x4f1',Fk:'0x6e2',FC:0x5f4,FR:0x64c,FY:'0x3a2',Fa:'Ph1w',FJ:'0x20c',Fp:'0x259',FK:0x528,FA:'Gr1s',Fl:'0x37d',FU:'0x29f',W0:0x343,W1:'0wrE',W2:'0x427',W3:0x568,W4:'0x1b3',W5:'W5gB',W6:'0x2a0',W7:0x2ef,W8:'0x570',W9:'0x4bb',Wn:'0x593',Wr:'0x7f',WF:'0x1e7',WW:'0x256',Wf:0x628,Wz:'0x5c8',Wq:'0x4bb',WN:'0x53b',Wt:0x4c4,WG:'0x6b0',We:'0x673',WZ:'0x611',WP:'0x64b',WT:0x333,WS:0x4db,WD:0x5dc,Wi:0x1f4,Ww:'rUAH',Wh:'0x11c',WH:'0x87',Wc:'0x48a',WM:0x4cb,Wx:0x570,Wm:'0x46d',WQ:'0x3f5',WB:0x54d,Ws:0x4a3,Wg:0x27c,Wd:'y1od',WX:'0x394',Wb:'0x382',WE:'0x215',Wu:'0x531',Wo:'0x387',WL:0x3a6,Wv:0x360,WO:'p6$m',Wy:0x24f,WI:'0xd6',Wj:'0x636',WV:0x4ee,Wk:'0x4f9',WC:'0x3be',WR:'0x48f',WY:0x2ee,Wa:0x400,WJ:'0x3f1',Wp:0x25b,WK:'d!&J',WA:0x387,Wl:0x219,WU:'0x6fa',f0:'0x62a',f1:0x61f,f2:0x255,f3:'Ts9&',f4:0x30a,f5:'0x357',f6:0x506,f7:0x544,f8:0x400,f9:0x339,fn:0xfc,fr:'faMn',fF:0x200,fW:'0x1ca',ff:0x14,fz:'097#',fq:'0x16a',fN:0x12c},玉宁熙666WA={n:0x1aa,r:0x117,F:'0x137'},玉宁熙666WK={n:'0xa4',r:0x16f,F:'0x163'};function nC(n,r,F,W){return 玉宁熙666nH(F- -玉宁熙666WK.n,r-玉宁熙666WK.r,F-玉宁熙666WK.F,W);}function nR(n,r,F,W){return 玉宁熙666J(n-玉宁熙666WA.n,r,F-玉宁熙666WA.r,F-玉宁熙666WA.F);}const r={'cDjDR':function(W,f){return W+f;},'lsxax':nC(玉宁熙666fr.n,玉宁熙666fr.r,玉宁熙666fr.F,玉宁熙666fr.W),'yPVoT':function(W,f){return W>f;},'yczSE':function(W,f){return W*f;},'xthNP':function(W,f){return W<f;},'ChGsG':function(W,f){return W===f;},'gyVyZ':nC(玉宁熙666fr.f,玉宁熙666fr.z,玉宁熙666fr.q,玉宁熙666fr.N),'fbkiz':function(W,f){return W(f);},'ZIuDe':nR(玉宁熙666fr.t,玉宁熙666fr.G,玉宁熙666fr.e,玉宁熙666fr.Z),'loEvt':function(W,f){return W(f);},'oript':function(W,f){return W&&f;},'ZkNgh':nC(玉宁熙666fr.P,玉宁熙666fr.T,玉宁熙666fr.S,玉宁熙666fr.D),'tOGWT':function(W,f){return W!==f;},'gCaye':nC(玉宁熙666fr.i,玉宁熙666fr.w,玉宁熙666fr.h,玉宁熙666fr.H),'OjkHx':nC(玉宁熙666fr.c,玉宁熙666fr.M,玉宁熙666fr.x,玉宁熙666fr.m),'nkMUI':function(W,f,z){return W(f,z);},'kbWyz':function(W,f){return W!==f;},'iGEMI':nC(玉宁熙666fr.Q,玉宁熙666fr.B,玉宁熙666fr.s,玉宁熙666fr.g),'YmkPe':nC(玉宁熙666fr.d,玉宁熙666fr.X,玉宁熙666fr.b,玉宁熙666fr.E),'NTsLI':function(W,f,z){return W(f,z);},'sWwXb':function(W,f){return W||f;}};try{if(r[nC(玉宁熙666fr.u,玉宁熙666fr.o,玉宁熙666fr.L,玉宁熙666fr.v)](r[nR(玉宁熙666fr.O,玉宁熙666fr.y,玉宁熙666fr.I,玉宁熙666fr.j)],r[nC(玉宁熙666fr.V,玉宁熙666fr.k,玉宁熙666fr.C,玉宁熙666fr.R)])){r[nC(玉宁熙666fr.J,玉宁熙666fr.nH,玉宁熙666fr.nY,玉宁熙666fr.na)](devLog,r[nC(玉宁熙666fr.nJ,玉宁熙666fr.np,玉宁熙666fr.nK,玉宁熙666fr.nA)]);const W=await r[nR(玉宁熙666fr.nl,玉宁熙666fr.nU,玉宁熙666fr.r0,玉宁熙666fr.r1)](httpFetchNoLimit,CHECK_URL),f=W?.[nR(玉宁熙666fr.r2,玉宁熙666fr.r3,玉宁熙666fr.r4,-玉宁熙666fr.r5)];if(!f)return;const {latest:z,log:q}=f,N=currentScriptInfo?.[nR(玉宁熙666fr.r6,玉宁熙666fr.r7,玉宁熙666fr.r8,玉宁熙666fr.r9)];if(r[nC(玉宁熙666fr.rn,玉宁熙666fr.rr,玉宁熙666fr.rF,玉宁熙666fr.rW)](z,N)&&r[nC(玉宁熙666fr.rf,玉宁熙666fr.rz,玉宁熙666fr.rq,玉宁熙666fr.rN)](typeof z,r[nC(玉宁熙666fr.rt,玉宁熙666fr.rG,玉宁熙666fr.re,玉宁熙666fr.rZ)])&&r[nC(玉宁熙666fr.rP,玉宁熙666fr.t,玉宁熙666fr.rT,玉宁熙666fr.rS)](typeof N,r[nC(玉宁熙666fr.rD,玉宁熙666fr.ri,玉宁熙666fr.rw,玉宁熙666fr.rh)])){if(r[nC(玉宁熙666fr.rH,玉宁熙666fr.rc,玉宁熙666fr.rM,玉宁熙666fr.rx)](r[nC(玉宁熙666fr.rm,玉宁熙666fr.rQ,玉宁熙666fr.rB,玉宁熙666fr.rs)],r[nC(玉宁熙666fr.rg,玉宁熙666fr.rd,玉宁熙666fr.rX,玉宁熙666fr.rb)])){if(r[nC(玉宁熙666fr.rE,玉宁熙666fr.ru,玉宁熙666fr.ro,玉宁熙666fr.rL)](r[nR(玉宁熙666fr.rv,玉宁熙666fr.rO,玉宁熙666fr.ry,玉宁熙666fr.rI)](compareVersion,N,z),0x8a4+0x5b+0x2f*-0x31)){if(r[nR(玉宁熙666fr.rj,玉宁熙666fr.rV,玉宁熙666fr.rk,玉宁熙666fr.rC)](r[nR(玉宁熙666fr.rR,玉宁熙666fr.rY,玉宁熙666fr.ra,玉宁熙666fr.rJ)],r[nC(玉宁熙666fr.rp,玉宁熙666fr.rK,玉宁熙666fr.rA,玉宁熙666fr.rl)]))throw new W(nR(玉宁熙666fr.rU,玉宁熙666fr.F0,玉宁熙666fr.F1,玉宁熙666fr.F2)+nC(玉宁熙666fr.F3,玉宁熙666fr.F4,玉宁熙666fr.F5,玉宁熙666fr.F6)+f[nR(玉宁熙666fr.F7,玉宁熙666fr.F8,玉宁熙666fr.F9,玉宁熙666fr.Fn)]+nR(玉宁熙666fr.Fr,玉宁熙666fr.FF,玉宁熙666fr.FW,玉宁熙666fr.Ff)+z[nR(玉宁熙666fr.Fz,玉宁熙666fr.Fq,玉宁熙666fr.FN,玉宁熙666fr.Ft)]);else{const t={};t[nR(玉宁熙666fr.FG,玉宁熙666fr.Fe,玉宁熙666fr.FZ,玉宁熙666fr.FP)]=z,t[nC(玉宁熙666fr.FT,玉宁熙666fr.FS,玉宁熙666fr.o,玉宁熙666fr.FD)]=N,t[nC(玉宁熙666fr.Fi,玉宁熙666fr.Fw,玉宁熙666fr.Fh,玉宁熙666fr.FH)]=q,r[nR(玉宁熙666fr.Fc,玉宁熙666fr.FM,玉宁熙666fr.Fx,玉宁熙666fr.Fm)](devLog,r[nC(玉宁熙666fr.FQ,玉宁熙666fr.FB,玉宁熙666fr.Fs,玉宁熙666fr.Fg)],t),r[nC(玉宁熙666fr.Fd,玉宁熙666fr.FX,玉宁熙666fr.Fb,玉宁熙666fr.FE)](send,EVENT_NAMES[nC(玉宁熙666fr.Fu,玉宁熙666fr.Fo,玉宁熙666fr.FL,玉宁熙666fr.Fv)+nC(玉宁熙666fr.FO,玉宁熙666fr.Fy,玉宁熙666fr.FI,玉宁熙666fr.Fj)],{'log':nC(玉宁熙666fr.FV,玉宁熙666fr.Fk,玉宁熙666fr.FC,玉宁熙666fr.FR)+z+nR(玉宁熙666fr.FY,玉宁熙666fr.Fa,玉宁熙666fr.FJ,玉宁熙666fr.Fp)+r[nR(玉宁熙666fr.FK,玉宁熙666fr.FA,玉宁熙666fr.Fl,玉宁熙666fr.FU)](q,'暂无'),'updateUrl':UPDATE_URL});}}}else z[nR(玉宁熙666fr.W0,玉宁熙666fr.W1,玉宁熙666fr.W2,玉宁熙666fr.W3)](q,{'data':N,'expire':fNPMtj[nR(玉宁熙666fr.W4,玉宁熙666fr.W5,玉宁熙666fr.W6,玉宁熙666fr.W7)](t[nC(玉宁熙666fr.r6,玉宁熙666fr.W8,玉宁熙666fr.W9,玉宁熙666fr.Wn)](),G)});}}else{const G=fNPMtj[nR(玉宁熙666fr.Wr,玉宁熙666fr.r3,玉宁熙666fr.WF,玉宁熙666fr.WW)],e=q[nC(玉宁熙666fr.Wf,玉宁熙666fr.Wz,玉宁熙666fr.Wq,玉宁熙666fr.WN)]();for(const [T,S]of P[nC(玉宁熙666fr.Wt,玉宁熙666fr.WG,玉宁熙666fr.We,玉宁熙666fr.WZ)]()){if(fNPMtj[nC(玉宁熙666fr.WP,玉宁熙666fr.WT,玉宁熙666fr.WS,玉宁熙666fr.WD)](e,S[nR(玉宁熙666fr.Wi,玉宁熙666fr.Ww,玉宁熙666fr.Wh,玉宁熙666fr.WH)]))S[nC(玉宁熙666fr.Wc,玉宁熙666fr.nA,玉宁熙666fr.WM,玉宁熙666fr.Wx)](T);}const Z=fNPMtj[nC(玉宁熙666fr.Wm,玉宁熙666fr.WQ,玉宁熙666fr.WB,玉宁熙666fr.Ws)](e,fNPMtj[nR(玉宁熙666fr.Wg,玉宁熙666fr.Wd,玉宁熙666fr.WX,玉宁熙666fr.Wb)](0x181*-0x3+0x1*-0x59d+0x2*0x511,-0x1955+0x12e8+-0x1*-0xa55)),P=G[nC(玉宁熙666fr.WE,玉宁熙666fr.Wu,玉宁熙666fr.Wo,玉宁熙666fr.WL)](G);if(!P||fNPMtj[nR(玉宁熙666fr.Wv,玉宁熙666fr.WO,玉宁熙666fr.Wy,玉宁熙666fr.WI)](e,P[nC(玉宁熙666fr.Wj,玉宁熙666fr.WV,玉宁熙666fr.Wk,玉宁熙666fr.WC)])){const D={};return D[nC(玉宁熙666fr.WR,玉宁熙666fr.WY,玉宁熙666fr.Wa,玉宁熙666fr.WJ)]=0x1,D[nR(玉宁熙666fr.Wp,玉宁熙666fr.WK,玉宁熙666fr.WA,玉宁熙666fr.Wl)]=Z,D[nC(玉宁熙666fr.WU,玉宁熙666fr.rA,玉宁熙666fr.f0,玉宁熙666fr.f1)](G,D),!![];}if(fNPMtj[nR(玉宁熙666fr.f2,玉宁熙666fr.f3,玉宁熙666fr.f4,玉宁熙666fr.f5)](P[nC(玉宁熙666fr.f6,玉宁熙666fr.f7,玉宁熙666fr.f8,玉宁熙666fr.f9)],0x3*-0x9f+0x18a*-0x2+-0x4f5*-0x1))return P[nR(玉宁熙666fr.fn,玉宁熙666fr.fr,玉宁熙666fr.fF,玉宁熙666fr.fW)]+=0x1e5c+-0x903*-0x4+-0x4267,i[nR(-玉宁熙666fr.ff,玉宁熙666fr.fz,玉宁熙666fr.fq,玉宁熙666fr.fN)](G,P),!![];return![];}}catch{}};setTimeout(checkLatestVersion,0xef3+-0xe09*-0x2+-0x2335);
/* ===== END yuningxi ===== */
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
    id: "changqing",
    name: "长青SVIP",
    fn: function (globalThis, document) {
/* ===== BEGIN changqing (长青SVIP) ===== */
/**
 * @name 长青SVIP音源
 * @description 音源更新，关注微信公众号: 元力菌
 * @version 1.3.0
 * @author SVIP
 * @mail 微信公众号: 元力菌
 * @homepage 微信公众号: 元力菌
 * @update_url https://13413.kstore.vip/lxmusic/changqing.json
 */
const{EVENT_NAMES:_pVHY,request:_Upx,on:_ej,send:_MBDf}=globalThis.lx,_jd=((r,e,t)=>{let n="",l=18306;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([-12019,35139,4763,23612,-13317],[20096,49526,19164,38015,1087,41218,5281,59913],14374),_qw=(((r,e,t)=>[-27579,-3624,-3882,36109,-28559,-7248,-28915,-3615,-3953,-29284,-28547,-7246,35795,-3613,-3947,36171,35430,-7187,35801,-3613,-3949,36170,35438,14073,35737,10481,10831,-29226,-28512].reduce((r,n,l)=>{let o=(n+t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:1944}).r)(0,[65121,25714,40152,65497,781,22080],29328)+((r,e,t)=>[69612,48089,64052,73976,34653,45699,70685,41529,66949,48101,64047,73981,78385,45701,42342,71558,46147,64930,64051,73978,34662,45678].reduce((r,n,l)=>{let o=(n-t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:58586}).r)(0,[43195,41191,40293,15311,54624,43590,18586,17734],23751)).slice(3,-1),_dab={kg:{"128k":((r,e,t)=>{let n="",l=47683;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([31797,60625,58683,34324,60622,58667,34328,60610],[41858,51551,49319],9607),"320k":((r,e,t)=>[31045,28879,-1487,-14968,-19240,32122].map((r,n)=>String.fromCharCode(r+t^e[n%e.length])).join(""))(0,[57176,54975,24641,11241,6839,58138,3164],26104),flac:(((r,e,t)=>[73700,23627,31143].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:32851}).r)(0,[23876,6610,14103,63412,49477,60840,13412],17063)+((r,e,t)=>[4294905653,4294939500,4294918863,4294905650,4294939503].reduce((r,n,l)=>r+String.fromCharCode((n^e[l%e.length])+t),""))(0,[41845,16175,61064],21548)+((r,e,t)=>[22590,4294927095,4294906889].reduce((r,n,l)=>{let o=(n^e[l%e.length])+t+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:5305}).r)(0,[53275,65136,34928],25479)+((r,e,t)=>{let n="",l=51147;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([33112,71248,61986,56634],[38660,58829,49577,44214],12402)).slice(3,-4)},tx:{"128k":(((r,e,t)=>[4294922051].map((r,n)=>String.fromCharCode((r^e[n%e.length])+t)).join(""))(0,[52227,59698,55782,25548],32051)+((r,e,t)=>{let n="",l=63249;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([40126,13180,74737,2529],[57164,2541,6540,13180,23298,58683,57616,19692],14992)+((r,e,t)=>[4294960094,4294923457].reduce((r,n,l)=>{let o=(n^e[l%e.length])+t^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:19364}).r)(0,[6815,63815,49021,18185],21119)+((r,e,t)=>{let n="",l=57991;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([29404,29665,-14194,25318,13319],[56083,14351,58180,46894,30712,44966,53656,52753],21532)).slice(1,-3),"320k":((r,e,t)=>[30663,76028,61114,23378,74765,76046].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:62881}).r)(0,[53523,54801,39898,2147],21232),flac:(((r,e,t)=>[4294918722,4294946746].reduce((r,n,l)=>{let o=(n^e[l%e.length])+t^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:2560}).r)(0,[52456,11040,3634,56489,62954],31643)+((r,e,t)=>{let n="",l=63658;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([82647,23994,27675,62380],[59681,2456,6107,40845,23632],21534)+((r,e,t)=>{let n="",l=44229;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([38643,721,82180,114339,59996,50501],[59713,11989,27385,38238,50766],11268)+((r,e,t)=>[26266,27769].reduce((r,n,l)=>r+String.fromCharCode((n^e[l%e.length])-t),""))(0,[31060,29695,33776,33010,41746,42701,58592],8036)).slice(4,-2)},wy:{"128k":(((r,e,t)=>{let n="",l=40217;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([65043,27202],[56732,43585,2593,56471,54840,12229,5327],16317)+((r,e,t)=>[29351,71575].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:27251}).r)(0,[20794,57389,20702],14189)+((r,e,t)=>{let n="",l=38146;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([57625,15971,55368],[33022,18662,7462,54883,10988,18224],2696)+((r,e,t)=>[29033,53620,88915,28998].reduce((r,n,l)=>r+String.fromCharCode(n-t^e[l%e.length]),""))(0,[4697,29233,64582],24369)).slice(2,-1),"320k":((r,e,t)=>[23780,40257,41692,23792,40258,41692].reduce((r,n,l)=>r+String.fromCharCode(n+t^e[l%e.length]),""))(0,[40439,56727,58338],16558),flac:(((r,e,t)=>{let n="",l=53812;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([50615,41360,40555,16902,1285],[6364,42678,41836,18179,2531,12484,25837,11223],1274)+((r,e,t)=>{let n="",l=42276;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([60691,47880,15946],[63078,31511,65109],16346)+((r,e,t)=>{let n="",l=44818;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([40785,14487,57518],[16679,6018,53222,25206,22006],12053)+((r,e,t)=>[28405,37293,57994].reduce((r,n,l)=>{let o=(n+t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:51150}).r)(0,[20068,39348,5441,36239,7639],2055)).slice(2,-4)},kw:{"128k":(((r,e,t)=>[4294919150,4294962251,4294903905,4294922233,4294919125,4294962264,4294903884,4294922198,4294919131].map((r,n)=>String.fromCharCode((r^e[n%e.length])+t)).join(""))(0,[42873,2298,60627,43878],7106)+((r,e,t)=>{let n="",l=1499;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([43686],[48896,8215,3707,49407,50059,37576],4100)).slice(1,-1),"320k":((r,e,t)=>{let n="",l=14379;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([55440,34383,84049,67139,54932,79326],[17072,10400,60079,43184,30988,55363,51058],23954),flac:(((r,e,t)=>[38404,62944,31330].reduce((r,n,l)=>r+String.fromCharCode(n-t^e[l%e.length]),""))(0,[27962,52550,20975,44438],10403)+((r,e,t)=>[66130,36049,64579,2285,40921,31356].reduce((r,n,l)=>{let o=(n^e[l%e.length])-t^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:55198}).r)(0,[10839,56518,44108,22725,53205],20492)+((r,e,t)=>[44163,-10439].reduce((r,n,l)=>{let o=n+t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:14399}).r)(0,[50365,10123,6043],20580)+((r,e,t)=>{let n="",l=54868;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([70616,799,39740],[7501,15321,41952,11570,10594,4446,39281,41419],14446)).slice(4,-2)},mg:{"128k":(((r,e,t)=>{let n="",l=54823;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([33114,62707,76910],[10540,35150,20936,733,22769,34334],32329)+((r,e,t)=>{let n="",l=8063;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([13792,45367,28051,6885],[652,39167,21824],6220)+((r,e,t)=>{let n="",l=3720;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([59182,34742,77996,82258],[38985,62913,19664,50114,52730],32127)+((r,e,t)=>[64141,71780,40004].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:52641}).r)(0,[1199,59209,27419,40875],12579)).slice(4,-2),"320k":((r,e,t)=>[41370,12309,41204,34636,140,5825].reduce((r,n,l)=>{let o=(n+t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:44670}).r)(0,[33950,25575,11043,47914,52117,19105],13279),flac:((r,e,t)=>{let n="",l=53828;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([15491,48974,48603,7593,50957,29454,3090,4659],[46061,58515,58113,17131,60496,39001,12610,14197],9538)}},_ru={kg:{musicUrl(r,e){let t="";const n=r.hash;return console.log(e,n),t=`http://yinyue.haitangw.net/kg/kg_song_kw.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},tx:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/qq/qq_kw.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},wy:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/wy/wy.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},kw:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/kw/kw.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},mg:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/mg/migu.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}}},_nzi=(r,e)=>{const t=r.split(((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode(r[n]+t^e[n%e.length])+l;return l})([28528],[43730,50390,36764,24934,6264,37200],15244)).map(Number),n=e.split(((r,e,t)=>{let n="",l=26716;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([13822],[62765,57060,16736,31878,17439],26465)).map(Number);for(let r=0;r<Math.max(t.length,n.length);r++){const e=t[r]||0,l=n[r]||0;if(e>l)return 1;if(e<l)return-1}return 0},_ui=async()=>new Promise((r,e)=>{var t,n;_Upx(_qw,{method:(t=[5984,46691,64106,18135,43054,24446,64421],n=675,[40449,111810,63704].reduce((r,e,l)=>{let o=(e^t[l%t.length])-n+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:31113}).r),timeout:3e3},(e,t)=>{if(e||t.statusCode!==99924+99724-99724)return console.log((n=[31241,50954,25722,36285],l=26134,[4294946959,4294929925,4294966913,4294906003,4294945890,43764,17267].reduce((r,e,t)=>{let o=(e^n[t%n.length])+l^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:22620}).r),e||t.statusMessage),void r(null);var n,l,o,g;try{const e=t.body;_nzi(_jd,e.version)<0?r({version:e.version,updateUrl:e.updateUrl,description:e.description||""}):r(null)}catch(e){console.log((((r,e,t)=>{let n="",l=14636;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([18506,19041,11183,-6585],[27388,20491,28406,49785],25983)+((r,e,t)=>{let n="",l=617;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([6806,35855,79494],[39149,41987,9406,15004,54244,53500,4002,5596],7508)+(o=[32034,43333,50685,62558,40048,30532,31340,38983],g=20720,[32566,26843,-5041,30394].reduce((r,e,t)=>{let n=(e+g^o[t%o.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:41693}).r)+((r,e,t)=>{let n="",l=29273;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([16290,10773,24328],[34705,27682,6871,27245,13958],17872)).slice(3,-2),e),r(null)}})});_ej(_pVHY.request,({source:r,action:e,info:t})=>{if(e===((r,e,t)=>{let n="",l=50602;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([4811,-5508,-24438,-22566,-10332,10550,29479,-22578],[45619,24745,59729,57865],30245))return console.log(_ru[r].musicUrl(t.musicInfo,_dab[r][t.type]),r),_ru[r].musicUrl(t.musicInfo,_dab[r][t.type])}),_ui().then(r=>{if(r){const e=`发现新版本 v${r.version}\n${r.description?(E=[1197,22908,59164,138,34923],z=17761,[29078,5335,36296,-15019,36487,-16554].reduce((r,e,t)=>{let n=e+z^E[t%E.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:54446}).r+r.description+(N=[663,47639,44837,35575,53319,17753,22587,20151],T=15611,[2474].reduce((r,e,t)=>{let n=(e^N[t%N.length])+T^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:18482}).r)):""}请更新后使用`;return _MBDf(_pVHY.updateAlert,{log:e,updateUrl:r.updateUrl}),void console.log(((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode((r[n]^e[n%e.length])+t)+l;return l})([4294922338,37571,4294927335,45803,4294927951,4294908011,38227,34962,4294926627,4294920067,4294909775,34653,4294919439,4294933269,4294920778,4294929721,4294930814,4294934028,4294922533,4294909785],[45931,36907,38671],28872),r)}var e,t,n,l,o,g,h,C,i,u,p,d,f,a,m,c,S,s,y,_,w,k,q,v,U,j,$,x,b,M,D,P,V,H,Y,B,N,T,E,z;console.log(((r,e,t)=>{let n="",l=47455;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([-2975,48916,26137,57241,944,12197,2226,24794,20086,12170,11074,48669,29220,-4561],[46412,10641,35285,62413,8406],7255)),_MBDf(_pVHY.inited,{openDevTools:!1,sources:{kg:{name:((r,e,t)=>{let n="",l=2179;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([5087,32601,16900,19657],[35771,6193,15860,864,57452,22072],26740),type:((r,e,t)=>{let n="",l=40859;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([33168,5644,81914,85549,95007],[20629,26167,20427,15876,818,64896,4186],28723),actions:[(Y=[22202,7893,59220,31302,453,32352,32317],B=18724,[32653,-10846,40531,12537,-18310].reduce((r,e,t)=>{let n=e+B^Y[t%Y.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:40534}).r+(V=[57088,17587,17563,8324,14802],H=3398,[53947,18698,18740,11565,13385].map((r,e)=>String.fromCharCode((r^V[e%V.length])-H)).join(""))+(D=[17093,29549,5096,44939],P=14853,[52053,50844,75316,59795].reduce((r,e,t)=>{let n=(e-P^D[t%D.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:11485}).r)).slice(4,-2)],qualitys:[(b=[41970,51754,22874,61137,17831,11705,37907,61704],M=25490,[5459,43455,15046,36148].reduce((r,e,t)=>{let n=(e^b[t%b.length])-M^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:21310}).r),($=[6158,14165,51602],x=20876,[18865,26347,38958,18937].reduce((r,e,t)=>r+String.fromCharCode((e^$[t%$.length])-x),"")),((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode((r[n]^e[n%e.length])+t)+l;return l})([4294933143,4294913668,4294906080,4294907723],[37411,50750,63567,65530],6066)]},tx:{name:(U=[15377,6279,25210,32031,45765,51640,33772,13165],j=8981,[77162,15262,55530,42093].reduce((r,e,t)=>{let n=(e^U[t%U.length])-j+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:4622}).r),type:(q=[26104,17983,35047,10188,2076,55945,12952],v=26992,[4294940094,4294955175,7785,45386,40598].reduce((r,e,t)=>{let n=(e^q[t%q.length])+v+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:42679}).r),actions:[(((r,e,t)=>{let n="",l=51681;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([4294960211,4294947929,24038,4294936818,4294961938],[22873,12971,56143,3632,28157],31038)+(w=[5221,63017,42253,50061,2278],k=23114,[25891,86137,65377,73169].reduce((r,e,t)=>{let n=e-k^w[t%w.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:7881}).r)+((r,e,t)=>{let n="",l=31703;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([25459,15376],[64075,8653,63392,10667,37637],7606)+(y=[41981,43205,8928,60917,17968,7485,50432,49699],_=32333,[120960,120532,23739].reduce((r,e,t)=>{let n=(e^y[t%y.length])-_+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:828}).r)).slice(4,-2)],qualitys:[((r,e,t)=>{let n="",l=28001;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([33389,4294935672,4294903649,4294907758],[60217,30847,64367],1020),(S=[51141,49905,57530,17853],s=24095,[34595,4294927123,4294918489,4294961025].reduce((r,e,t)=>{let n=(e^S[t%S.length])+s^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:40758}).r),((r,e,t)=>{let n="",l=4300;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([8609,35084,45461,48242],[28989,46832,36458,33670],16370)]},wy:{name:(m=[48059,17075,11103],c=32742,[81958,49827,81083,57854].reduce((r,e,t)=>{let n=e-c^m[t%m.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:31628}).r),type:((r,e,t)=>{let n="",l=60889;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([127920,40746,55785,33034,40740],[51163,55781,40788],18103),actions:[(f=[19947,42042,38308,7584,62495,60256],a=24177,[4294962199,4294903358,4294916006,4294949976,4294923757,4294920836,4294963178,4294903233].reduce((r,e,t)=>r+String.fromCharCode((e^f[t%f.length])+a),""))],qualitys:[((r,e,t)=>{let n="",l=50307;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([32995,23896,41586,51516],[21783,28185,45886,55725,20478,26410],4290),((r,e,t)=>{let n="";for(let l=0;l<r.length;l++)n+=String.fromCharCode((r[l]^e[l%e.length])+t);return n})([4294911217,4294963169,4294954569,4294940379],[55571,4608,13206,26817,23617,57555,53321,34621],593),(p=[25091,9227,11163,44421,33020,3831],d=12485,[70570,21702,23643,56908].reduce((r,e,t)=>{let n=e-d^p[t%p.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:32896}).r)]},kw:{name:(i=[27591,44663,48145,16848,8007,27851,17059,54975],u=29386,[-4172,15281,-18269,33987].reduce((r,e,t)=>{let n=(e+u^i[t%i.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:63154}).r),type:((r,e,t)=>{let n="",l=16404;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([-11448,10271,38459,-1211,19647],[52473,24959,12397,52075,31213],14680),actions:[(((r,e,t)=>{let n="",l=56957;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([12255,114565,37172,431,114675],[18426,63928,55105],17997)+((r,e,t)=>{let n="",l=5849;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([29857,34912,62334,66253,50878,25128],[8720,18517,45899,49899,34467],16385)).slice(2,-1)],qualitys:[(h=[59013,6162,54928,53646,10398,45580],C=18863,[44901,20979,40823,39828].reduce((r,e,t)=>r+String.fromCharCode((e^h[t%h.length])-C),"")),((r,e,t)=>{let n="",l=16380;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([70684,67544,11828,24170],[50965,60567,4848,17267,48781,19709,13771,61750],6978),((r,e,t)=>{let n="",l=42792;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([7110,51208,65786,20857],[17572,52770,1763,22367],1572)]},mg:{name:((r,e,t)=>{let n="",l=49946;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([4294953710,30939,11618,32036],[11249,56093,5690,9997,44343,11217,41749],23604),type:(o=[57564,16906,25676,46886,58549,4092,12729,31147],g=11242,[37028,28140,51100,29882,18233].reduce((r,e,t)=>{let n=(e-g^o[t%o.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:31751}).r),actions:[(n=[20412,21624,16334,40850,36569,9549,31935],l=10237,[10986,31837,26565,51077,46800,19832,42133,30623].reduce((r,e,t)=>{let o=e-l^n[t%n.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:19772}).r)],qualitys:[((r,e,t)=>{let n="",l=57688;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([27504,4294932571,4294966196,4294950395],[7232,60817,28261,11233],27193),(e=[43211,36068,237,59257,15722,41839],t=9914,[39943,26155,-9675,49256].reduce((r,n,l)=>{let o=n+t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:27193}).r),((r,e,t)=>{let n="",l=40800;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([50075,-1090,40817,-3433],[40297,13460,10160,11113,14576,30864,25256,54556],14548)]}}})}).catch(r=>{var e,t,n,l,o,g,h,C,i,u,p,d,f,a,m,c,S,s,y,_,w,k,q,v,U,j,$,x,b,M,D,P,V,H,Y,B,N,T,E,z,A,I,F,G,J,K,L,O;console.log((o=[45837,23739,18260],g=31773,[26309,-18252,15444,-12315,9706,12033,29685,-17525].reduce((r,e,t)=>{let n=(e+g^o[t%o.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:44647}).r+(n=[33381,38695,53139,49225,42375,62148],l=1159,[5998,31081,8397,50030,20803].reduce((r,e,t)=>{let o=(e^n[t%n.length])+l+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:53713}).r)+(e=[13654,61443,23050],t=4263,[43482,65731,27319,17873,65821].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:44127}).r)).slice(1,-4),r),_MBDf(_pVHY.inited,{openDevTools:!1,sources:{kg:{name:((r,e,t)=>{let n="",l=6113;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([23582,4294931535,12889,60596],[22766,39229,46755,11197,38891,64431,43736],4762),type:(L=[44199,12099,58697],O=19020,[4408,25895,44827,59073,25877].reduce((r,e,t)=>{let n=(e^L[t%L.length])-O^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:29502}).r),actions:[(J=[26388,24997,6376,46403,21217,13117],K=16661,[25388,23891,-10315,29750,27658,35766].reduce((r,e,t)=>{let n=(e+K^J[t%J.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:15657}).r+((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode(r[n]+t^e[n%e.length])+l;return l})([40982,-855,16296,7414,54897],[49118,7173,24381,15601,63098,32982,46146,15046],8103)).slice(2,-1)],qualitys:[(F=[9028,50131,31067,59037,62523,27123,7076,11092],G=19286,[-10209,30859,11789,39840].map((r,e)=>String.fromCharCode(r+G^F[e%F.length])).join("")),(A=[33332,30142,34456,4286,883],I=1803,[32830,31946,36261,6128].reduce((r,e,t)=>{let n=e-I^A[t%A.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:64308}).r),(E=[17029,40490,65453],z=18499,[47324,54887,47101,2752].reduce((r,e,t)=>{let n=(e^E[t%E.length])-z^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:45680}).r)]},tx:{name:(N=[7997,22428,16710,56258,37545,17503],T=11544,[70776,33960,66533,12153].reduce((r,e,t)=>{let n=e-T^N[t%N.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:63529}).r),type:((r,e,t)=>{let n="",l=6133;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([-23330,16115,13136,-1077,1909],[258,45239,42250,28061,31035],29116),actions:[(Y=[31965,51510,64256,49804,55230],B=6296,[44697,53717,58304,55879,53030,25709].reduce((r,e,t)=>{let n=(e^Y[t%Y.length])-B^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:47505}).r+((r,e,t)=>{let n="",l=48162;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([67012,61265,36004,38331,16830],[7703,45261,54056,51715],24450)+((r,e,t)=>{let n="",l=43706;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([57111,23699,37988,57051,71217],[61131,50981,36648,47879,62090,16733,15926,18906],9118)).slice(4,-4)],qualitys:[((r,e,t)=>{let n="";for(let l=0;l<r.length;l++)n+=String.fromCharCode((r[l]^e[l%e.length])-t);return n})([17442,18385,60889,46933],[24788,25382,51492,37477,47151,3306,24121,8622],9413),(V=[15359,2197,40988,58094],H=20632,[32733,22828,61622,78669].reduce((r,e,t)=>{let n=e-H^V[t%V.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:5257}).r),((r,e,t)=>{let n="",l=59758;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([14268,59218,67450,31301],[28602,42566,18041,15189,40038,42029,22629,5830],16654)]},wy:{name:(D=[53125,53408,6484,56475,43458,37471],P=21424,[74658,74889,57943,59003].map((r,e)=>String.fromCharCode(r-P^D[e%D.length])).join("")),type:((r,e,t)=>{let n="",l=61615;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([28161,919,77467,77499,118352],[61278,29246,24324,24364,49099,40868,23382],29089),actions:[((r,e,t)=>{let n="",l=19068;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([2985,-18177,-7030,-11868,-18195,-7014,-11913,-18175],[15597,9290,20443],27475)],qualitys:[(b=[55567,50824,21258,27683,34858],M=28747,[83117,79574,49995,56507].reduce((r,e,t)=>{let n=e-M^b[t%b.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:3420}).r),($=[16988,97,9508,62330],x=23621,[4294959538,4294943628,4294936271,4294924124].map((r,e)=>String.fromCharCode((r^$[e%$.length])+x)).join("")),((r,e,t)=>{let n="",l=54159;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([50927,4294947141,4294921769,4294939334],[31473,22906,42603],6091)]},kw:{name:((r,e,t)=>{let n="",l=42934;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([92795,18825,50263,85266],[24951,10946,16100,29120,39328,56544],25391),type:(U=[61967,44729,53995],j=20410,[2261,24295,33587,41563,24313].reduce((r,e,t)=>{let n=e+j^U[t%U.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:43757}).r),actions:[(((r,e,t)=>{let n="";for(let l=0;l<r.length;l++)n+=String.fromCharCode((r[l]^e[l%e.length])+t);return n})([4294906562,4294907206,4294939390,4294966210],[56577,55979,23819,13361,49343,19421,38884,24743],12416)+(q=[49550,44795,57346,52494,20012,49897],v=5851,[36077,38934,51545].reduce((r,e,t)=>{let n=e+v^q[t%q.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:25135}).r)+(w=[33387,24883,48770,11476,27179],k=30657,[4294904538,4294961560,4294915617].map((r,e)=>String.fromCharCode((r^w[e%w.length])+k)).join(""))+((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode(r[n]+t^e[n%e.length])+l;return l})([31287,13699],[32187,14605,53799],934)).slice(1,-3)],qualitys:[((r,e,t)=>{let n="",l=15964;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([3621,26364,8320,28386],[54128,27517,9478,29521],1152),(y=[32549,48063,56664,55870,30393,57738,46022,42247],_=24249,[78332,124167,99311,33994].reduce((r,e,t)=>{let n=(e^y[t%y.length])-_+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:4115}).r),(S=[33625,12343,59474,44e3,62822,7675,28302],s=31519,[83768,43856,37574,75521].reduce((r,e,t)=>{let n=(e-s^S[t%S.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:45350}).r)]},mg:{name:(m=[19185,62375,43949,48169,32195,39354,33394],c=5713,[38988,4294908446,10990,32635].reduce((r,e,t)=>{let n=(e^m[t%m.length])+c^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:59747}).r),type:(f=[60801,57556,60860,65417,61394,50092],a=6850,[21801,50698,54008,58577,54550].reduce((r,e,t)=>{let n=e+a^f[t%f.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:33287}).r),actions:[(((r,e,t)=>{let n="",l=26019;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([40772,-7123,41530,6149,31095],[43035,4780,53468,18057],11914)+(p=[61464,31919,9590],d=23207,[35558,8690,-13654,38239,8686].reduce((r,e,t)=>{let n=e+d^p[t%p.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:5622}).r)+((r,e,t)=>{let n="",l=24775;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([11859],[22844,3758,859],5745)).slice(1,-2)],qualitys:[(i=[40527,25030,42478,20812,47441,8919],u=23333,[45035,4294952218,4294902031,4294964290].reduce((r,e,t)=>{let n=(e^i[t%i.length])+u+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:29544}).r),(h=[61043,54563,38322,54106,63803,26877,15889,44568],C=19816,[18993,4294928314,4294911784,4294926761].reduce((r,e,t)=>{let n=(e^h[t%h.length])+C^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:61849}).r),((r,e,t)=>{let n="",l=2372;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([22140,35199,41279,54397],[14448,60811,50632,45201,4460,27755],25834)]}}})});
/* ===== END changqing ===== */
    },
  },
  {
    id: "qingliang",
    name: "轻量音源",
    fn: function (globalThis, document) {
/* ===== BEGIN qingliang (轻量音源) ===== */
/**
 * @name 轻量音源（四平台多源并行）
 * @description QQ/网易/酷狗/酷我多线路并发取链，谁先通过音频头校验用谁；含超时取消与冷却。
 * @version 2.1.0
 * @author 本地定制
 * @license MIT
 */
(function () {
  'use strict';
  var lx = globalThis.lx;
  if (!lx || !lx.request || !lx.on || !lx.send) throw new Error('播放器未提供 LX 音源接口');

  // 当前默认只显示 QQ/网易，并关闭跨平台换歌。
  // 需要旧版的五平台同曲兜底时，可将下面两项分别改为 false / true。
  var DEFAULTS = {
    focusQQWY: false,
    allowSameSongFallback: true,
    requestTimeoutMs: 3000,
    headTimeoutMs: 1500,
    totalTimeoutMs: 6000,
    hedgeDelayMs: 0,
    cooldownMs: 45000,
    cacheTtlMs: 75000,
    cacheRecheckMs: 20000,
    maxCacheEntries: 96,
    maxHttpRequests: 5,
    maxResolverJobs: 3,
    disabledProviders: [],
    // wy-ffapi 与 wy-bileizhen 已适配，但本次有超时样本，默认不排入队列。
    extraProviders: ['qq-lzm', 'wy-yutang', 'wy-kangqi', 'wy-qjqq', 'wy-lzm']
  };
  // 可选的宿主配置，仅覆盖已知键；不使用浏览器或 Node API。
  var CONFIG = Object.assign({}, DEFAULTS);
  var override = globalThis.__QINGLIU_CONFIG__;
  if (override) Object.keys(DEFAULTS).forEach(function (key) {
    if (override[key] !== undefined) CONFIG[key] = override[key];
  });

  var UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36';
  var aliases = { qq: 'tx', tencent: 'tx', netease: 'wy', kuwo: 'kw', kugou: 'kg', migu: 'mg' };
  var names = { tx: 'QQ音乐', wy: '网易云音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐' };
  var cache = new Map(), pending = new Map(), health = new Map();
  var httpActive = 0, httpQueue = [], gdTimes = [];

  function fail(message, kind) {
    var error = new Error(message);
    error.kind = kind || 'network';
    return error;
  }
  function first(info, fields) {
    for (var i = 0; i < fields.length; i++) {
      var value = info[fields[i]];
      if ((typeof value === 'string' || typeof value === 'number') && String(value).trim()) return String(value).trim();
      if (info.meta) {
        value = info.meta[fields[i]];
        if ((typeof value === 'string' || typeof value === 'number') && String(value).trim()) return String(value).trim();
      }
    }
    return '';
  }
  function getId(source, info) {
    var fields = source === 'kg' ? ['hash', 'songmid', 'id'] :
      source === 'mg' ? ['copyrightId', 'songmid', 'id'] :
      source === 'kw' ? ['rid', 'songmid', 'id', 'hash'] : ['songmid', 'mid', 'id', 'hash'];
    return first(info, fields).replace(source === 'kw' ? /^MUSIC_/ : /$^/, '');
  }
  function duration(info) {
    var value = info.interval || info.duration || info.DURATION || 0;
    if (typeof value === 'string' && value.indexOf(':') >= 0) {
      return value.split(':').reduce(function (a, b) { return a * 60 + Number(b); }, 0) || 0;
    }
    value = Number(value) || 0;
    return value > 10000 ? value / 1000 : value;
  }
  function normalized(value) {
    return String(value || '').toLowerCase().replace(/&nbsp;/gi, '').replace(/（/g, '(').replace(/）/g, ')').replace(/\s+/g, '');
  }
  function singerKey(value) {
    return String(value || '').split(/\s*[、/&＆;,，]\s*/).map(normalized).filter(Boolean).sort().join('|');
  }
  function query(values) {
    return Object.keys(values).map(function (key) { return encodeURIComponent(key) + '=' + encodeURIComponent(values[key]); }).join('&');
  }
  function json(value) {
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch (_) { throw fail('接口未返回 JSON', 'business'); }
    }
    return value;
  }
  function searchJson(text) {
    if (typeof text !== 'string') return text;
    try { return JSON.parse(text); } catch (_) {}
    // 旧搜索 API 使用单引号字符串；逐字符转义为 JSON，绝不 eval。
    var out = '', i = 0;
    while (i < text.length) {
      var ch = text[i++];
      if (ch === "'" || ch === '"') {
        var quote = ch, value = '', closed = false;
        while (i < text.length) {
          ch = text[i++];
          if (ch === quote) { closed = true; break; }
          if (ch !== '\\') { value += ch; continue; }
          ch = text[i++];
          var simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '\\': '\\', "'": "'", '"': '"', '/': '/' };
          if (Object.prototype.hasOwnProperty.call(simple, ch)) value += simple[ch];
          else if ((ch === 'u' && /^[0-9a-f]{4}$/i.test(text.slice(i, i + 4))) || (ch === 'x' && /^[0-9a-f]{2}$/i.test(text.slice(i, i + 2)))) {
            var length = ch === 'u' ? 4 : 2;
            value += String.fromCharCode(parseInt(text.slice(i, i + length), 16));
            i += length;
          } else value += '\\' + ch;
        }
        if (!closed) throw fail('备用搜索返回不完整', 'business');
        out += JSON.stringify(value);
      } else if (/[A-Za-z_]/.test(ch)) {
        var word = ch;
        while (i < text.length && /[A-Za-z_]/.test(text[i])) word += text[i++];
        out += ({ True: 'true', False: 'false', None: 'null' })[word] || word;
      } else out += ch;
    }
    try { return JSON.parse(out); } catch (_) { throw fail('备用搜索格式无法解析', 'business'); }
  }
  function urlFrom(data) {
    data = json(data);
    if (!data || typeof data !== 'object') throw fail('接口返回空数据', 'business');
    if (data.code === 429 || data.code === 401 || data.code === 403 || data.code === 'APP_UPGRADE_REQUIRED') {
      throw fail('接口限流或需要授权', 'limited');
    }
    var url = data.url || (data.data && data.data.url);
    if (typeof url !== 'string' || !/^https?:\/\/[^\s]+$/i.test(url.trim())) throw fail('该接口无可用歌曲', 'business');
    return url.trim();
  }
  function makeContext() {
    var listeners = [];
    return {
      stopped: false,
      deadline: Date.now() + CONFIG.totalTimeoutMs,
      add: function (fn) { listeners.push(fn); return fn; },
      remove: function (fn) { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
      stop: function () {
        if (this.stopped) return;
        this.stopped = true;
        listeners.slice().forEach(function (fn) { fn(); });
        listeners = [];
      }
    };
  }
  function drain() {
    while (httpActive < CONFIG.maxHttpRequests && httpQueue.length) {
      var item = httpQueue.shift();
      if (!item.done()) item.start();
    }
  }
  function http(ctx, url, options, timeout) {
    return new Promise(function (resolve, reject) {
      var settled = false, started = false, abort = null;
      var remaining = ctx.deadline - Date.now();
      var wanted = timeout || CONFIG.requestTimeoutMs;
      var wait = Math.min(wanted, remaining);
      var deadlineLimited = remaining <= wanted;
      var timer;
      function finish(error, response, cancel) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        ctx.remove(onCancel);
        if (cancel && typeof abort === 'function') { try { abort(); } catch (_) {} }
        if (started) httpActive--;
        if (error) reject(error); else resolve(response);
        drain();
      }
      function onCancel() { finish(fail('请求已取消', 'cancel'), null, true); }
      var item = {
        done: function () { return settled || ctx.stopped; },
        start: function () {
          started = true;
          httpActive++;
          try {
            abort = lx.request(url, Object.assign({ method: 'GET', headers: { 'User-Agent': UA }, timeout: wait }, options || {}), function (error, response, body) {
              if (error) return finish(fail('网络请求失败', 'network'));
              response = response || {};
              if (response.body === undefined) response.body = body;
              if (Number(response.statusCode) === 429) return finish(fail('接口限流', 'limited'));
              if (Number(response.statusCode) >= 400) return finish(fail('HTTP ' + response.statusCode, Number(response.statusCode) >= 500 ? 'network' : 'business'));
              finish(null, response);
            });
          } catch (_) { finish(fail('宿主请求异常', 'network')); }
          // 兼容同步 callback 以及宿主随后才返回取消句柄的情况。
          if (settled && ctx.stopped && typeof abort === 'function') { try { abort(); } catch (_) {} }
        }
      };
      if (ctx.stopped || wait <= 0) return reject(fail('总等待时间已用完', 'cancel'));
      ctx.add(onCancel);
      timer = setTimeout(function () {
        if (deadlineLimited) ctx.stop();
        else finish(fail('接口超时', started ? 'network' : 'cancel'), null, true);
      }, wait);
      httpQueue.push(item);
      drain();
    });
  }
  function header(headers, name) {
    headers = headers || {};
    var keys = Object.keys(headers);
    for (var i = 0; i < keys.length; i++) if (keys[i].toLowerCase() === name) return String(headers[keys[i]]);
    return '';
  }
  function verify(ctx, url, info) {
    return http(ctx, url, { method: 'HEAD', headers: { 'User-Agent': UA } }, CONFIG.headTimeoutMs).then(function (response) {
      if (![200, 206].includes(Number(response.statusCode))) throw fail('音频链接状态异常', 'media');
      var type = header(response.headers, 'content-type').toLowerCase();
      if (!/audio|octet-stream|application\/ogg/.test(type) || /html|json|text\//.test(type)) throw fail('返回的不是音频', 'media');
      var size = Number(header(response.headers, 'content-length')) || 0;
      var seconds = duration(info);
      // 阻止错误提示音及明显短于目标曲目的试听片段；这不是完整音轨/编码校验。
      var minimum = Math.max(128000, seconds * 3000);
      if (size > 0 && size < minimum) throw fail('返回的是短片段或提示音', 'media');
      return url;
    }).catch(function (error) {
      if (error.kind === 'business' && /HTTP 40[13]/.test(error.message)) error.kind = 'media';
      throw error;
    });
  }
  function post(ctx, url, body) {
    return http(ctx, url, { method: 'POST', headers: { 'User-Agent': 'lx-music-mobile/2.0.0', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return urlFrom(r.body); });
  }
  function wwwweb(ctx, source, info, quality) {
    return post(ctx, 'https://c.wwwweb.top/music/url', { source: source, musicId: getId(source, info), quality: quality });
  }
  function qqResolve(ctx, info) {
    return http(ctx, 'https://api.xunhuisi.store/API/QQMusic/Song.php?' + query({ mid: getId('tx', info), type: 'json' })).then(function (r) {
      var data = json(r.body);
      if (!data || Number(data.code) !== 200 || typeof data.music_url !== 'string') throw fail('QQ 专用接口没有可播音频', 'business');
      var url = data.music_url.trim();
      if (!/^https?:\/\/[^\s]+$/i.test(url)) throw fail('QQ 音频地址无效', 'business');
      return url;
    });
  }
  function pathValue(data, path) {
    var keys = path.split('.');
    for (var i = 0; i < keys.length; i++) {
      if (data === null || data === undefined) return undefined;
      data = data[keys[i]];
    }
    return data;
  }
  function apiUrl(response, paths) {
    var data = json(response.body);
    if (!data || typeof data !== 'object') throw fail('备用接口无歌曲数据', 'business');
    var code = data.code === undefined ? data.status : data.code;
    if ([401, 403, 429].indexOf(Number(code)) >= 0) throw fail('备用接口需要授权或被限流', 'limited');
    for (var i = 0; i < paths.length; i++) {
      var value = pathValue(data, paths[i]);
      if (typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value.trim())) return value.trim();
    }
    throw fail('备用接口没有音频地址', 'business');
  }
  function formRequest(ctx, url, values, referer) {
    var headers = { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' };
    if (referer) headers.Referer = referer;
    return http(ctx, url, { method: 'POST', headers: headers, body: query(values) });
  }
  // 不使用共享账号卡密；每个接口只读取明确的音频字段。
  var EXTRA = {
    'qq-lzm': { source: 'tx', qualities: ['128k', '320k'], run: function (ctx, info) {
      return formRequest(ctx, 'https://music.lzmhhh.com/api/music/url', { id: getId('tx', info), type: 'qq' }, 'https://music.lzmhhh.com/').then(function (r) { return apiUrl(r, ['data', 'data.url']); });
    } },
    'wy-yutang': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return http(ctx, 'https://api.yutangxiaowu.cn/api/music/Song_V1?' + query({ url: getId('wy', info), level: level(quality), type: 'json' })).then(function (r) { return apiUrl(r, ['url', 'data.url']); });
    } },
    'wy-kangqi': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return formRequest(ctx, 'https://ncm.kangqiovo.com/Song_V1', { url: getId('wy', info), level: level(quality), type: 'json' }, 'https://ncm.kangqiovo.com/').then(function (r) { return apiUrl(r, ['data.url', 'url']); });
    } },
    'wy-qjqq': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return formRequest(ctx, 'https://metings.qjqq.cn/Song_V1', { url: getId('wy', info), level: level(quality), type: 'json' }).then(function (r) { return apiUrl(r, ['data.url', 'url']); });
    } },
    'wy-ffapi': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return http(ctx, 'https://ffapi.cn/int/v1/netease_url?' + query({ id: getId('wy', info), quality: level(quality) })).then(function (r) { return apiUrl(r, ['url', 'data.url']); });
    } },
    'wy-bileizhen': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      // 这是音频流型接口；直接交给统一 HEAD 校验，不能先下载整首再当 JSON 解析。
      return Promise.resolve('https://api.bileizhen.top/api/netease?' + query({ id: getId('wy', info), level: level(quality) }));
    } },
    'wy-lzm': { source: 'wy', qualities: ['320k'], run: function (ctx, info) {
      // 该接口固定返回其服务端音质，不把它当作 FLAC 或低码率专线。
      return formRequest(ctx, 'https://music.lzmhhh.com/api/music/url', { id: getId('wy', info), type: 'wy' }, 'https://music.lzmhhh.com/').then(function (r) { return apiUrl(r, ['data', 'data.url']); });
    } }
  };
  function level(quality) { return { '128k': 'standard', '320k': 'exhigh', flac: 'lossless' }[quality]; }

  // ==== 酷狗（kg）直连通道 ====
  function kugouMobile(ctx, info) {
    var hash = getId('kg', info);
    if (!hash) return Promise.reject(fail('酷狗歌曲缺少 hash', 'business'));
    return http(ctx, 'https://m.kugou.com/app/i/getSongInfo.php?' + query({ cmd: 'playInfo', hash: hash }), {
      headers: { 'User-Agent': UA, 'Referer': 'https://m.kugou.com/' }
    }).then(function (r) {
      var data = json(r.body);
      var url = data && (data.url || (data.data && data.data.url));
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw fail('酷狗 playInfo 没有返回播放地址', 'business');
      return url;
    });
  }
  function kugouWebApi(ctx, info) {
    var hash = getId('kg', info);
    if (!hash) return Promise.reject(fail('酷狗歌曲缺少 hash', 'business'));
    var mid = ''; for (var i = 0; i < 32; i++) mid += '0123456789abcdef'[Math.floor(Math.random() * 16)];
    var dfid = '1' + Math.random().toString(16).slice(2, 10) + '9';
    var albumId = first(info, ['albumId', 'album_id', 'albumid']);
    return http(ctx, 'https://wwwapi.kugou.com/yy/index.php?' + query({ r: 'play/getdata', hash: hash, album_id: albumId, dfid: dfid, mid: mid, platid: '4' }), {
      headers: { 'User-Agent': UA, 'Referer': 'https://www.kugou.com/', 'Cookie': 'kg_mid=' + mid + '; kg_dfid=' + dfid + ';' }
    }).then(function (r) {
      var data = json(r.body);
      var url = data && data.data && (data.data.play_url || data.data.play_backup_url);
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw fail('酷狗接口没有返回播放地址', 'business');
      return url;
    });
  }
  function kuwoDirect(ctx, info, quality) {
    var br = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac' }[quality];
    return http(ctx, 'http://nmobi.kuwo.cn/mobi.s?' + query({ f: 'web', user: 0, source: 'kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: getId('kw', info), br: br })).then(function (r) { return urlFrom(r.body); });
  }
  function gd(ctx, info, quality) {
    var now = Date.now();
    gdTimes = gdTimes.filter(function (t) { return now - t < 300000; });
    if (gdTimes.length >= 40) return Promise.reject(fail('GD 公共接口暂缓请求', 'limited'));
    gdTimes.push(now);
    return http(ctx, 'https://music-api.gdstudio.xyz/api.php?' + query({ types: 'url', source: 'netease', id: getId('wy', info), br: { '128k': 128, '320k': 320, flac: 740 }[quality] })).then(function (r) { return urlFrom(r.body); });
  }
  function sameSong(info, candidate) {
    var title = normalized(info.name || info.songname || info.songName);
    var artist = singerKey(info.singer || info.artist);
    // 使用 SONGNAME 保留伴奏/现场/片段标记，不能只看接口的通用 NAME 字段。
    if (!title || !artist || title !== normalized(candidate.SONGNAME || candidate.NAME) || artist !== singerKey(candidate.ARTIST)) return false;
    var targetDuration = duration(info), candidateDuration = duration(candidate);
    if (targetDuration && candidateDuration && Math.abs(targetDuration - candidateDuration) > 4) return false;
    var album = normalized(info.albumName || info.album);
    var candidateAlbum = normalized(candidate.ALBUM);
    if (album && candidateAlbum && album !== candidateAlbum) return false;
    // 没有时长可交叉核对时，必须有相同专辑。
    if (!(targetDuration && candidateDuration) && !(album && candidateAlbum && album === candidateAlbum)) return false;
    return true;
  }
  function matchKuwo(ctx, info) {
    var title = info.name || info.songname || info.songName;
    var artist = info.singer || info.artist;
    if (!title || !artist) return Promise.reject(fail('缺少歌名或歌手，未启用同曲换源', 'business'));
    return http(ctx, 'https://search.kuwo.cn/r.s?' + query({ all: title + ' ' + artist, ft: 'music', itemset: 'web_2013', client: 'kt', pn: 0, rn: 8, rformat: 'json', encoding: 'utf8' })).then(function (r) {
      var data = searchJson(r.body);
      var candidates = data && data.abslist || [];
      var found = candidates.filter(function (item) { return sameSong(info, item); })[0];
      if (!found) throw fail('没有找到歌名、歌手和版本一致的备用歌曲', 'business');
      return Object.assign({}, info, { rid: String(found.MUSICRID).replace(/^MUSIC_/, ''), hash: '', songmid: '', id: '' });
    });
  }
  function state(key) {
    if (!health.has(key)) health.set(key, { failures: 0, until: 0 });
    return health.get(key);
  }
  function note(key, error) {
    var s = state(key);
    if (!error) { s.failures = 0; s.until = 0; return; }
    if (error.kind === 'cancel' || error.kind === 'business') return;
    s.failures++;
    if (error.kind === 'limited' || s.failures >= 2) s.until = Date.now() + CONFIG.cooldownMs;
  }
  function jobs(ctx, source, info, quality) {
    var result = [], gdAdded = false;
    function add(key, run) {
      var disabled = Array.isArray(CONFIG.disabledProviders) && CONFIG.disabledProviders.some(function (id) { return key === id || key.indexOf(id + ':') === 0; });
      if (disabled) return;
      if (state(key).until <= Date.now()) result.push({ key: key, run: run });
    }
    if (source === 'tx' && quality === '128k') add('qq-dedicated', function () { return qqResolve(ctx, info); });
    if (source !== 'mg' && source !== 'tx') add('wwwweb:' + source + ':' + quality, function () { return wwwweb(ctx, source, info, quality); });
    // 快速候选排在旧的公共备用之前。这里只是候选队列，不会同时请求全部接口。
    (Array.isArray(CONFIG.extraProviders) ? CONFIG.extraProviders : []).forEach(function (id) {
      var provider = EXTRA[id];
      if (provider && provider.source === source && provider.qualities.indexOf(quality) >= 0) {
        add(id + ':' + quality, function () { return provider.run(ctx, info, quality); });
        if (source === 'wy' && !gdAdded) {
          add('gd:' + quality, function () { return gd(ctx, info, quality); });
          gdAdded = true;
        }
      }
    });
    if (source === 'tx') add('wwwweb:' + source + ':' + quality, function () { return wwwweb(ctx, source, info, quality); });
    if (source === 'kw') add('kuwo-direct:' + quality, function () { return kuwoDirect(ctx, info, quality); });
    if (source === 'kg') {
      add('kg-mobile:' + quality, function () { return kugouMobile(ctx, info); });
      add('kg-webapi:' + quality, function () { return kugouWebApi(ctx, info); });
    }
    if (source === 'wy') {
      if (!gdAdded) add('gd:' + quality, function () { return gd(ctx, info, quality); });
      if (quality === '128k') add('netease-free', function () { return Promise.resolve('https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(getId('wy', info)) + '.mp3'); });
    }
    if (source !== 'kw' && CONFIG.allowSameSongFallback) {
      var match;
      function matched() { if (!match) match = matchKuwo(ctx, info); return match; }
      add('same-song:wwwweb:' + quality, function () { return matched().then(function (candidate) { return wwwweb(ctx, 'kw', candidate, quality); }); });
      add('same-song:kuwo-direct:' + quality, function () { return matched().then(function (candidate) { return kuwoDirect(ctx, candidate, quality); }); });
    }
    return result;
  }
  function race(ctx, candidates, info) {
    return new Promise(function (resolve, reject) {
      var count = candidates.length, complete = false, errors = [], timers = [];
      var next = 0, active = 0, hedged = false;
      if (!count) return reject(fail('没有可用候选：接口已停用或冷却中', 'business'));
      function finish(error, url) {
        if (complete) return;
        complete = true;
        timers.forEach(clearTimeout);
        ctx.stop();
        if (error) reject(error); else resolve(url);
      }
      timers.push(setTimeout(function () { finish(fail('取链超过 ' + (CONFIG.totalTimeoutMs / 1000) + ' 秒，已停止等待')); }, Math.max(1, ctx.deadline - Date.now())));
      function pump() {
        if (complete) return;
        var limit = hedged ? Math.max(1, Math.min(2, CONFIG.maxResolverJobs)) : 1;
        while (active < limit && next < candidates.length) launch(candidates[next++]);
      }
      function launch(candidate) {
          if (complete) return;
          active++;
          Promise.resolve().then(candidate.run).then(function (url) { return verify(ctx, url, info); }).then(function (url) {
            if (complete) return;
            note(candidate.key, null);
            finish(null, url);
          }, function (error) {
            if (complete) return;
            if (ctx.stopped) return finish(fail('取链超过 ' + (CONFIG.totalTimeoutMs / 1000) + ' 秒，已停止等待'));
            active--;
            note(candidate.key, error);
            errors.push(candidate.key + ': ' + error.message);
            if (--count === 0) finish(fail('当前歌曲未找到可播链接：' + errors.join('；'), 'business'));
            else pump();
          });
      }
      // 解析任务包括取链和 HEAD 校验。最多两条任务占位，避免大量 API 请求把已拿到的音频校验堵在队尾。
      timers.push(setTimeout(function () { hedged = true; pump(); }, CONFIG.hedgeDelayMs));
      pump();
    });
  }
  function store(key, url) {
    cache.delete(key);
    cache.set(key, { url: url, at: Date.now() });
    while (cache.size > CONFIG.maxCacheEntries) cache.delete(cache.keys().next().value);
  }
  function resolveMusic(source, info, quality) {
    source = aliases[source] || source;
    if (!names[source] || (CONFIG.focusQQWY && source !== 'tx' && source !== 'wy')) return Promise.reject(fail('本版重点支持 QQ 和网易云', 'business'));
    if (['128k', '320k', 'flac'].indexOf(quality) < 0) return Promise.reject(fail('请使用标准、320k 或 FLAC 音质', 'business'));
    var id = getId(source, info);
    if (!id) return Promise.reject(fail('歌曲缺少平台 ID，请重新搜索', 'business'));
    var key = [source, id, quality, info.name || '', info.singer || ''].join('|');
    if (pending.has(key)) return pending.get(key);
    var ctx = makeContext(), cached = cache.get(key);
    var work, fresh = false;
    if (cached && Date.now() - cached.at < CONFIG.cacheTtlMs) {
      work = Date.now() - cached.at < CONFIG.cacheRecheckMs ? Promise.resolve(cached.url) : verify(ctx, cached.url, info).then(function (url) { fresh = true; return url; });
      work = work.catch(function () { cache.delete(key); return race(ctx, jobs(ctx, source, info, quality), info).then(function (url) { fresh = true; return url; }); });
    } else work = race(ctx, jobs(ctx, source, info, quality), info).then(function (url) { fresh = true; return url; });
    work = work.then(function (url) { ctx.stop(); if (fresh) store(key, url); pending.delete(key); return url; }, function (error) { ctx.stop(); pending.delete(key); cache.delete(key); throw error; });
    pending.set(key, work);
    return work;
  }
  lx.on(lx.EVENT_NAMES.request, function (event) {
    if (!event || event.action !== 'musicUrl') return Promise.reject(fail('仅支持歌曲播放取链', 'business'));
    return resolveMusic(event.source, event.info && event.info.musicInfo || {}, event.info && event.info.type || '128k');
  });
  var sources = {};
  (CONFIG.focusQQWY ? ['tx', 'wy'] : ['tx', 'wy', 'kw', 'kg']).forEach(function (source) {
    sources[source] = { name: names[source], type: 'music', actions: ['musicUrl'], qualitys: source === 'tx' ? ['128k'] : ['128k', '320k', 'flac'] };
  });
  lx.send(lx.EVENT_NAMES.inited, { status: true, sources: sources });
})();

/* ===== END qingliang ===== */
    },
  },
  {
    id: "feichangdao",
    name: "非常刀",
    fn: function (globalThis, document) {
/* ===== BEGIN feichangdao (非常刀) ===== */
/*!
 * @name 非常刀
 * @description 聚合音源，进群链接 https://t.me/gydjlfk
 * @version v5
 * @author 群主要进去
 */

const { EVENT_NAMES, request, on, send } = globalThis.lx

// ========== API 端点 ==========
const CHKSZ_API = 'https://api.chksz.top/api'
const XINGHAI_API = 'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light'
const SUYIN_QQ_API = 'https://oiapi.net/api/QQ_Music'
const SUYIN_QQ_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575'
const SUYIN_163_API = 'https://oiapi.net/api/Music_163'
const SUYIN_KW_API = 'https://oiapi.net/api/Kuwo'
const SUYIN_MG_API = 'https://api.xcvts.cn/api/music/migu'
const QISHUI_SEARCH_API = 'https://api-vehicle.volcengine.com/v2/search/type'
const QISHUI_H5_API = 'https://api.qishui.com/luna/h5/track'

// ========== 音质映射 ==========
const CHKSZ_LEVEL = { '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'jymaster' }
const CHKSZ_FALLBACK = {
  jymaster: ['jymaster', 'lossless', 'exhigh', 'standard'],
  lossless: ['lossless', 'exhigh', 'standard'],
  exhigh: ['exhigh', 'standard'],
  standard: ['standard'],
}
const XINGHAI_BR = { '128k': '128', '192k': '192', '320k': '320', 'flac': '740', 'flac24bit': '999' }
const XINGHAI_SRC = { wy: 'netease', tx: 'tencent', kw: 'kuwo', kg: 'kugou', mg: 'migu' }
const SUYIN_QQ_BR = { '128k': 7, '320k': 5, 'flac': 4, 'hires': 3, 'flac24bit': 1, 'master': 1 }
const SUYIN_KW_BR = { 'flac': 1, '320k': 5, '128k': 7 }

// ========== 长青/念心 URL 模板 ==========
const CHANGQING = {
  tx: 'http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}',
  wy: 'http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}',
  kw: 'https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}',
  kg: 'https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}',
  mg: 'https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}',
}
const NIANXIN = {
  tx: 'https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3',
  wy: 'http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3',
  kw: 'http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3',
  kg: 'https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3',
  mg: 'http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3',
}

// ========== 缓存 ==========
const cache = new Map()
const CACHE_TTL = 300000
const CACHE_MAX = 200

function cacheGet(key) {
  const c = cache.get(key)
  if (!c) return null
  if (Date.now() - c.ts > CACHE_TTL) { cache.delete(key); return null }
  return c.val
}

function cacheSet(key, val) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value)
  cache.set(key, { val, ts: Date.now() })
}

// ========== 工具函数 ==========
function httpGet(url, { timeout = 10000, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    request(url, { method: 'GET', timeout, headers: { Accept: 'application/json', ...headers } }, (err, resp) => {
      if (err) return reject(new Error(err.message))
      try {
        resolve(typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body)
      } catch { reject(new Error('响应解析失败')) }
    })
  })
}

function validateUrl(url) {
  if (typeof url === 'string' && /^https?:\/\//.test(url)) return url
  throw new Error('无效URL')
}

function getSongId(info) {
  return (info.hash || info.songmid || info.id || info.rid || info.songId || '').toString()
}

function getQqSongId(info) {
  const mid = info.meta?.qq?.mid || info.meta?.mid || info.songmid || (typeof info.id === 'string' && !/^\d+$/.test(info.id) ? info.id : null)
  if (mid) return { type: 'mid', value: mid }
  const songid = info.meta?.qq?.songid || info.meta?.songid || info.id
  if (songid) return { type: 'songid', value: songid }
  return null
}

function qualityToLevel(q) {
  if (['flac', 'flac24bit', '24bit', 'hires', 'master'].includes(q)) return 'lossless'
  if (['320k', '192k'].includes(q)) return 'exhigh'
  return 'standard'
}

function cleanText(text) {
  if (!text) return ''
  return text.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').replace(/\[[^\]]*\]/g, '')
    .replace(/\s+/g, '').replace(/[【】《》"""'''·,，。!！?？:：;；/\\|\-]/g, '').trim().toLowerCase()
}

function formatDuration(ms) {
  const sec = typeof ms === 'number' ? Math.floor(ms > 1000 ? ms / 1000 : ms) : 0
  if (sec <= 0) return '00:00'
  return `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`
}

function buildSearchKeywords(info) {
  const kws = []
  if (info.singer) kws.push({ kw: `${info.name} ${info.singer}`, strict: true })
  if (info.albumName || info.album) kws.push({ kw: `${info.name} ${info.albumName || info.album}`, strict: true })
  kws.push({ kw: info.name, strict: false })
  return kws
}

function checkSongMatch(apiName, apiArtist, musicInfo) {
  const a = cleanText(apiName), b = cleanText(musicInfo.name || '')
  if (!a || !b || (!a.includes(b) && !b.includes(a))) return false
  const singer = cleanText(musicInfo.singer || '')
  if (singer) {
    const c = cleanText(apiArtist || '')
    if (c && !c.includes(singer) && !singer.includes(c)) return false
  }
  return true
}

// ========== Provider: CHKSZ (网易云) ==========
async function chkszGetUrl(info, quality) {
  const level = CHKSZ_LEVEL[quality] || 'standard'
  const levels = CHKSZ_FALLBACK[level] || ['standard']
  const id = getSongId(info)
  if (!id) throw new Error('缺少ID')
  for (const lv of levels) {
    try {
      const body = await httpGet(`${CHKSZ_API}/163_music?id=${id}&level=${lv}`, { headers: { Referer: 'https://cp.chksz.top/' } })
      if (body?.code === 200 && body.data?.url) return body.data.url
    } catch { continue }
  }
  throw new Error('CHKSZ失败')
}

// ========== Provider: 星海 (全平台) ==========
async function xinghaiGetUrl(platform, info, quality) {
  const source = XINGHAI_SRC[platform]
  const br = XINGHAI_BR[quality] || '320'
  const id = getSongId(info)
  if (!source || !id) throw new Error('参数缺失')
  const body = await httpGet(`${XINGHAI_API}&types=url&source=${source}&id=${encodeURIComponent(id)}&br=${br}`)
  return validateUrl(body?.url)
}

// ========== Provider: 溯音QQ ==========
async function suyinQQGetUrl(info, quality) {
  const qqId = getQqSongId(info)
  if (!qqId) throw new Error('缺少QQ歌曲ID')
  const startBr = SUYIN_QQ_BR[quality] || 5
  const brs = [...new Set([startBr, 4, 5, 7])]
  for (const br of brs) {
    try {
      const params = `key=${SUYIN_QQ_KEY}&type=json&br=${br}&n=1&${qqId.type}=${qqId.value}`
      const body = await httpGet(`${SUYIN_QQ_API}?${params}`)
      const url = body?.data?.music || body?.data?.url || extractUrlFromMsg(body?.data?.message || body?.message)
      if (url) return validateUrl(url)
    } catch { continue }
  }
  throw new Error('溯音QQ失败')
}

function extractUrlFromMsg(msg) {
  if (!msg) return null
  const m = msg.match(/https?:\/\/[^\s"'<>]+/)
  return m ? m[0] : null
}

// ========== Provider: 溯音163 ==========
async function suyin163GetUrl(info) {
  const id = getSongId(info)
  if (!id) throw new Error('缺少ID')
  const body = await httpGet(`${SUYIN_163_API}?id=${id}`)
  const data = Array.isArray(body?.data) ? body.data[0] : body?.data
  return validateUrl(data?.url)
}

// ========== Provider: 溯音酷我 (搜索式) ==========
async function suyinKwGetUrl(info, quality) {
  const br = SUYIN_KW_BR[quality] || 5
  for (const { kw, strict } of buildSearchKeywords(info)) {
    try {
      const body = await httpGet(`${SUYIN_KW_API}?msg=${encodeURIComponent(kw)}&n=1&br=${br}`)
      const url = body?.data?.url || extractUrlFromMsg(body?.data?.message || body?.message)
      if (url && (!strict || checkSongMatch(body?.data?.song || '', body?.data?.singer || '', info)))
        return validateUrl(url)
    } catch { continue }
  }
  throw new Error('溯音酷我失败')
}

// ========== Provider: 溯音咪咕 (搜索式) ==========
async function suyinMgGetUrl(info) {
  for (const { kw, strict } of buildSearchKeywords(info)) {
    try {
      const body = await httpGet(`${SUYIN_MG_API}?gm=${encodeURIComponent(kw)}&n=1&num=1&type=json`)
      if (body?.code === 200 && body?.music_url) {
        if (!strict || checkSongMatch(body.title || '', body.artist || '', info))
          return validateUrl(body.music_url)
      }
    } catch { continue }
  }
  throw new Error('溯音咪咕失败')
}

// ========== Provider: 模板URL (长青/念心) ==========
async function templateGetUrl(platform, info, quality, templates) {
  const tpl = templates[platform]
  if (!tpl) throw new Error('模板不支持该平台')
  const id = getSongId(info)
  if (!id) throw new Error('缺少ID')
  const level = qualityToLevel(quality)
  const url = tpl.replace('{id}', encodeURIComponent(id)).replace('{level}', level)
  const body = await httpGet(url)
  return validateUrl(body?.url || body?.data?.url || extractUrlFromMsg(typeof body === 'string' ? body : JSON.stringify(body)))
}

// ========== Provider: 汽水H5 (免费直链) ==========
async function qishuiH5GetUrl(info) {
  const id = getSongId(info)
  if (!id) throw new Error('缺少ID')
  const body = await httpGet(`${QISHUI_H5_API}?track_id=${id}`)
  const songStr = body?.track_player?.video_model
  if (!songStr) throw new Error('汽水H5无数据')
  const song = JSON.parse(songStr).video_list?.[0]
  if (!song?.main_url) throw new Error('汽水H5无链接')
  return validateUrl(song.main_url)
}

// ========== 回退链 ==========
const CHAINS = {
  wy: [
    { name: 'CHKSZ', fn: (si, q) => chkszGetUrl(si, q) },
    { name: '星海', fn: (si, q) => xinghaiGetUrl('wy', si, q) },
    { name: '溯音163', fn: (si, q) => suyin163GetUrl(si) },
    { name: '长青', fn: (si, q) => templateGetUrl('wy', si, q, CHANGQING) },
    { name: '念心', fn: (si, q) => templateGetUrl('wy', si, q, NIANXIN) },
  ],
  tx: [
    { name: '溯音QQ', fn: (si, q) => suyinQQGetUrl(si, q) },
    { name: '星海', fn: (si, q) => xinghaiGetUrl('tx', si, q) },
    { name: '长青', fn: (si, q) => templateGetUrl('tx', si, q, CHANGQING) },
    { name: '念心', fn: (si, q) => templateGetUrl('tx', si, q, NIANXIN) },
  ],
  kw: [
    { name: '星海', fn: (si, q) => xinghaiGetUrl('kw', si, q) },
    { name: '溯音酷我', fn: (si, q) => suyinKwGetUrl(si, q) },
    { name: '长青', fn: (si, q) => templateGetUrl('kw', si, q, CHANGQING) },
    { name: '念心', fn: (si, q) => templateGetUrl('kw', si, q, NIANXIN) },
  ],
  kg: [
    { name: '星海', fn: (si, q) => xinghaiGetUrl('kg', si, q) },
    { name: '长青', fn: (si, q) => templateGetUrl('kg', si, q, CHANGQING) },
    { name: '念心', fn: (si, q) => templateGetUrl('kg', si, q, NIANXIN) },
  ],
  mg: [
    { name: '星海', fn: (si, q) => xinghaiGetUrl('mg', si, q) },
    { name: '溯音咪咕', fn: (si, q) => suyinMgGetUrl(si) },
    { name: '长青', fn: (si, q) => templateGetUrl('mg', si, q, CHANGQING) },
    { name: '念心', fn: (si, q) => templateGetUrl('mg', si, q, NIANXIN) },
  ],
  qs: [
    { name: '汽水H5', fn: (si, q) => qishuiH5GetUrl(si) },
  ],
}

async function getUrlWithFallback(platform, songInfo, quality) {
  const chain = CHAINS[platform]
  if (!chain) throw new Error('不支持的平台')

  const key = `url_${platform}_${getSongId(songInfo)}_${quality}`
  const cached = cacheGet(key)
  if (cached) return cached

  // Phase 1: 前3个源并发竞速
  const concurrent = chain.slice(0, 3)
  try {
    const url = await Promise.any(concurrent.map(s => s.fn(songInfo, quality).then(validateUrl)))
    cacheSet(key, url)
    return url
  } catch {}

  // Phase 2: 剩余源顺序尝试
  for (const s of chain.slice(3)) {
    try {
      const url = validateUrl(await s.fn(songInfo, quality))
      cacheSet(key, url)
      return url
    } catch { continue }
  }

  throw new Error('所有音源均失败')
}

// ========== 事件处理 ==========
on(EVENT_NAMES.request, async ({ action, source, info }) => {
  try {
    switch (action) {
      case 'musicUrl': return await handleMusicUrl(source, info)
      case 'search': return await handleSearch(source, info)
      case 'lyric': return await handleLyric(source, info)
      default: throw new Error('不支持的操作')
    }
  } catch (error) {
    console.error(`[非常刀] ${source} ${action} 错误:`, error.message)
    throw error
  }
})

async function handleMusicUrl(source, info) {
  if (!info?.musicInfo) throw new Error('需要歌曲信息')
  return await getUrlWithFallback(source, info.musicInfo, info.type || '128k')
}

// ========== 搜索 ==========
async function handleSearch(source, info) {
  if (!info?.keyword) throw new Error('需要搜索关键词')
  const keyword = info.keyword.trim()
  const limit = Math.min(info.limit || 20, 30)

  switch (source) {
    case 'wy': return await searchChksz(keyword, limit)
    case 'kw': return await searchKuwo(keyword, limit)
    case 'mg': return await searchMigu(keyword, limit)
    case 'qs': return await searchQishui(keyword, limit)
    default: throw new Error('该平台不支持搜索')
  }
}

async function searchChksz(keyword, limit) {
  const body = await httpGet(`${CHKSZ_API}/163_search?keyword=${encodeURIComponent(keyword)}&limit=${limit}`, { headers: { Referer: 'https://cp.chksz.top/' } })
  if (body?.code !== 200) throw new Error('搜索失败')
  const items = Array.isArray(body.data) ? body.data : (body.data?.songs || [])
  if (!items.length) throw new Error('未找到相关歌曲')
  return items.slice(0, limit).map(s => ({
    name: s.name || '', singer: s.artists || '',
    albumName: typeof s.album === 'string' ? s.album : (s.album?.name || ''),
    id: s.id, source: 'wy', interval: formatDuration(s.duration),
    meta: { picture: s.picUrl || '', wy: { id: s.id, url_id: s.id, lyric_id: s.id } }
  }))
}

async function searchKuwo(keyword, limit) {
  const results = []
  for (let page = 1; results.length < limit && page <= 3; page++) {
    try {
      const body = await httpGet(`${SUYIN_KW_API}?msg=${encodeURIComponent(keyword)}&n=${page}`)
      const d = body?.data
      if (!d?.song) break
      results.push({
        name: d.song || '', singer: d.singer || '', albumName: d.album || '',
        id: d.rid || `kw_${Date.now()}_${page}`, source: 'kw',
        interval: formatDuration(d.duration || d.time),
        meta: { kw: { id: d.rid || d.id } }
      })
    } catch { break }
  }
  if (!results.length) throw new Error('未找到相关歌曲')
  return results
}

async function searchMigu(keyword, limit) {
  const results = []
  for (let page = 1; results.length < limit && page <= 3; page++) {
    try {
      const body = await httpGet(`${SUYIN_MG_API}?gm=${encodeURIComponent(keyword)}&n=${page}&num=1&type=json`)
      if (body?.code !== 200 || !body.title) break
      results.push({
        name: body.title || '', singer: body.artist || '', albumName: body.album || '',
        id: `mg_${Date.now()}_${page}`, source: 'mg', interval: body.duration || '00:00',
        meta: { mg: { id: body.id || '' } }
      })
    } catch { break }
  }
  if (!results.length) throw new Error('未找到相关歌曲')
  return results
}

// ========== 歌词 ==========
async function handleLyric(source, info) {
  if (source !== 'qs') throw new Error('该平台不支持歌词')
  const id = getSongId(info?.musicInfo || {})
  if (!id) throw new Error('缺少ID')
  const body = await httpGet(`${QISHUI_H5_API}?track_id=${id}`)
  const raw = body?.lyric?.content || ''
  if (!raw) throw new Error('无歌词')
  return { lyric: krcToLrc(raw) }
}

function krcToLrc(krc) {
  const lines = krc.split('\n')
  const result = []
  for (const line of lines) {
    const m = line.match(/^\[(\d+),(\d+)\](.*)$/)
    if (!m) continue
    const startMs = parseInt(m[1])
    const min = Math.floor(startMs / 60000)
    const sec = Math.floor((startMs % 60000) / 1000)
    const ms = Math.floor((startMs % 1000) / 10)
    const text = m[3].replace(/<\d+,\d+,\d+>/g, '')
    if (text.trim()) result.push(`[${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(ms).padStart(2,'0')}]${text}`)
  }
  return result.join('\n')
}

async function searchQishui(keyword, limit) {
  const body = await httpGet(`${QISHUI_SEARCH_API}?keyword=${encodeURIComponent(keyword)}&search_type=music&limit=${limit}&real_offset=0&search_source=qishui`)
  const items = body?.data?.list
  if (!Array.isArray(items) || !items.length) throw new Error('未找到相关歌曲')
  return items.slice(0, limit).map(s => ({
    name: s.title || '', singer: s.author_info?.name || '', albumName: '',
    id: s.item_id, source: 'qs', interval: formatDuration(s.duration),
    img: s.cover_url || '',
    meta: { picture: s.cover_url || '', qs: { id: s.item_id } }
  }))
}

// ========== 初始化 ==========
send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: {
    wy: { name: '网易云音乐', type: 'music', actions: ['musicUrl', 'search'], qualitys: ['128k', '320k', 'flac', 'flac24bit'], defaultQuality: 'flac' },
    tx: { name: 'QQ音乐', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] },
    kw: { name: '酷我音乐', type: 'music', actions: ['musicUrl', 'search'], qualitys: ['128k', '320k', 'flac'] },
    kg: { name: '酷狗音乐', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] },
    mg: { name: '咪咕音乐', type: 'music', actions: ['musicUrl', 'search'], qualitys: ['128k', '320k', 'flac'] },
    qs: { name: '汽水音乐', type: 'music', actions: ['musicUrl', 'search', 'lyric'], qualitys: ['128k'] },
  }
})

console.log('[非常刀] v4 已加载 - 网易/QQ/酷我/酷狗/咪咕/汽水 多源聚合')
/* ===== END feichangdao ===== */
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
    id: "suyin",
    name: "溯音音源",
    fn: function (globalThis, document) {
/* ===== BEGIN suyin (溯音音源) ===== */
/*!
 * @name 溯音音源
 * @description 集成QQ、网易、酷我、咪咕音乐平台 ，QQ群1078955749
 * @version v1
 * @author 竹佀
 */

const { EVENT_NAMES, request, on, send } = globalThis.lx

// ========== 全局配置 ==========
let QQ_API_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575'

// ========== 缓存配置 ==========
const cache = new Map()
const CACHE_TTL = 300000 // 5分钟缓存

// ========== QQ音乐配置 ==========
const QQ_QUALITY_MAP = {
    '128k': { br: 7, format: 'mp3' },
    '320k': { br: 5, format: 'mp3' },
    'flac': { br: 4, format: 'flac' },
    'hires': { br: 3, format: 'flac' },
    'atmos': { br: 2, format: 'flac' },
    'master': { br: 1, format: 'flac' }
}

// ========== 主事件处理器 ==========
on(EVENT_NAMES.request, async ({ action, source, info }) => {
    try {
        switch (action) {
            case 'musicUrl':
                return await handleMusicUrl(source, info)
            case 'search':
                return await handleSearch(source, info)
            default:
                throw new Error('不支持的操作')
        }
    } catch (error) {
        console.error(`[溯音音源] ${source} ${action} 错误:`, error.message)
        throw error
    }
})

// ========== 获取音乐URL ==========
async function handleMusicUrl(source, info) {
    if (!info?.musicInfo) throw new Error('需要歌曲信息')
    
    const musicInfo = info.musicInfo
    const quality = info.type || '128k'
    
    switch (source) {
        case 'tx':
            return await getQqMusicUrl(musicInfo, quality)
        case 'wy':
            return await getWyMusicUrl(musicInfo)
        case 'kw':
            return await getKwMusicUrl(musicInfo, quality)
        case 'mg':
            return await getMgMusicUrl(musicInfo)
        default:
            throw new Error('不支持的平台')
    }
}

// ========== QQ音乐模块 ==========
async function getQqMusicUrl(musicInfo, quality) {
    if (!QQ_API_KEY) throw new Error('请先配置QQ音乐API Key')
    
    const songId = getQqSongId(musicInfo)
    if (!songId) throw new Error('歌曲缺少ID信息')
    
    const qualityConfig = QQ_QUALITY_MAP[quality] || QQ_QUALITY_MAP['128k']
    
    try {
        const params = {
            key: QQ_API_KEY,
            type: 'json',
            br: qualityConfig.br,
            n: 1
        }
        
        if (songId.type === 'mid') {
            params.mid = songId.value
        } else {
            params.songid = songId.value
        }
        
        const data = await sendRequest('https://oiapi.net/api/QQ_Music', params)
        return extractQqAudioUrl(data)
    } catch (error) {
        return await tryQqQualityFallback(songId, qualityConfig.br)
    }
}

function getQqSongId(musicInfo) {
    const mid = musicInfo.meta?.qq?.mid || 
               musicInfo.meta?.mid || 
               musicInfo.songmid ||
               (musicInfo.id && typeof musicInfo.id === 'string' && !/^\d+$/.test(musicInfo.id) ? musicInfo.id : null)
    
    if (mid) return { type: 'mid', value: mid }
    
    const songid = musicInfo.meta?.qq?.songid || 
                  musicInfo.meta?.songid || 
                  (musicInfo.id && /^\d+$/.test(musicInfo.id) ? parseInt(musicInfo.id) : null)
    
    if (songid) return { type: 'songid', value: songid }
    
    return null
}

function extractQqAudioUrl(data) {
    if (data?.music) return data.music
    if (data?.url) return data.url
    if (data?.message) {
        const match = data.message.match(/音频链接：(.+?)(?:\n|$)/)
        if (match && match[1]) return match[1]
    }
    throw new Error('未找到音频链接')
}

async function tryQqQualityFallback(songId, originalBr) {
    const brValues = [1, 2, 3, 4, 5, 7]
    
    for (const br of brValues) {
        if (br === originalBr) continue
        
        try {
            const params = {
                key: QQ_API_KEY,
                type: 'json',
                br: br,
                n: 1
            }
            
            if (songId.type === 'mid') {
                params.mid = songId.value
            } else {
                params.songid = songId.value
            }
            
            const data = await sendRequest('https://oiapi.net/api/QQ_Music', params)
            return extractQqAudioUrl(data)
        } catch (error) {
            continue
        }
    }
    
    throw new Error('所有音质尝试均失败')
}

// ========== 网易云音乐模块 ==========
async function getWyMusicUrl(musicInfo) {
    const songId = musicInfo.songmid || musicInfo.id
    if (!songId) throw new Error('缺少ID')
    
    const data = await sendRequest(`https://oiapi.net/api/Music_163?id=${songId}`)
    
    if (data.code === 0 && data.data) {
        const song = Array.isArray(data.data) ? data.data[0] : data.data
        if (song.url) return song.url
    }
    throw new Error('获取失败')
}

// ========== 酷我音乐模块 ==========
const KW_QUALITY_MAP = {
    'flac': 1,   // 无损
    '320k': 2,   // 高品质
    '128k': 3    // 标准
}

async function getKwMusicUrl(musicInfo, quality) {
    if (!musicInfo.name) throw new Error('需要歌曲名')
    
    const cacheKey = `kw_${musicInfo.name}_${musicInfo.albumName || ''}_${musicInfo.singer || ''}_${quality}`
    if (cache.has(cacheKey)) {
        const cached = cache.get(cacheKey)
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.url
        }
    }
    
    const br = KW_QUALITY_MAP[quality] || 3
    const searchPriority = getSearchPriority(musicInfo)
    
    for (const term of searchPriority) {
        try {
            console.log(`[溯音音源-酷我] 尝试搜索: ${term.keyword} (严格: ${term.strict}) 音质: ${quality}`)
            const url = await fetchKwAudio(term.keyword, br, term.strict ? musicInfo : null)
            if (url) {
                cache.set(cacheKey, { url, timestamp: Date.now() })
                return url
            }
        } catch (error) {
            console.log(`[溯音音源-酷我] 搜索失败: ${term.keyword} - ${error.message}`)
        }
    }
    
    throw new Error('无法获取音频链接')
}

async function fetchKwAudio(keyword, br, checkInfo = null) {
    const data = await sendRequest('https://oiapi.net/api/Kuwo', {
        msg: keyword,
        n: 1,
        br: br
    })
    
    if (data.data?.url) {
        if (checkInfo && !checkKwMatch(data, checkInfo)) {
            throw new Error('歌曲信息不匹配')
        }
        return data.data.url
    }
    
    if (data.message) {
        const match = data.message.match(/音乐链接：(\S+)/)
        if (match) {
            if (checkInfo) {
                const songInfo = parseKwFromMessage(data.message)
                if (songInfo && !checkKwMatch(songInfo, checkInfo)) {
                    throw new Error('歌曲信息不匹配')
                }
            }
            return match[1]
        }
    }
    
    throw new Error('未找到链接')
}

function checkKwMatch(apiData, musicInfo) {
    const apiTitle = (apiData.song || apiData.data?.song || '').toLowerCase()
    const apiArtist = (apiData.singer || apiData.data?.singer || '').toLowerCase()
    const apiAlbum = (apiData.album || apiData.data?.album || '').toLowerCase()
    
    const songName = (musicInfo.name || '').toLowerCase()
    const singer = (musicInfo.singer || '').toLowerCase()
    const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
    
    if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) {
        return false
    }
    
    if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) {
        return false
    }
    
    if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) {
        return false
    }
    
    return true
}

function parseKwFromMessage(message) {
    if (!message) return null
    
    const lines = message.split('\n')
    const result = {}
    
    for (const line of lines) {
        if (line.includes('歌名：')) {
            result.song = line.replace('歌名：', '').trim()
        } else if (line.includes('歌手：')) {
            result.singer = line.replace('歌手：', '').trim()
        } else if (line.includes('专辑：')) {
            result.album = line.replace('专辑：', '').trim()
        }
    }
    
    return result.song ? result : null
}

// ========== 咪咕音乐模块 ==========
async function getMgMusicUrl(musicInfo) {
    if (!musicInfo.name) throw new Error('需要歌曲名称')
    
    const cacheKey = `mg_${musicInfo.name}_${musicInfo.albumName || ''}_${musicInfo.singer || ''}`
    if (cache.has(cacheKey)) {
        const cached = cache.get(cacheKey)
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.url
        }
    }
    
    const searchPriority = getSearchPriority(musicInfo)
    
    for (const term of searchPriority) {
        try {
            console.log(`[溯音音源-咪咕] 尝试搜索: ${term.keyword} (严格: ${term.strict})`)
            const data = await sendRequest('https://api.xcvts.cn/api/music/migu', {
                gm: term.keyword,
                n: 1,
                num: 1,
                type: 'json'
            })
            
            if (data.code === 200 && data.music_url) {
                if (term.strict && !checkMgMatch(data, musicInfo)) {
                    console.log(`[溯音音源-咪咕] 信息不匹配: ${data.title} vs ${musicInfo.name}`)
                    throw new Error('歌曲信息不匹配')
                }
                
                cache.set(cacheKey, { url: data.music_url, timestamp: Date.now() })
                return data.music_url
            }
        } catch (error) {
            console.log(`[溯音音源-咪咕] 搜索失败: ${term.keyword} - ${error.message}`)
        }
    }
    
    throw new Error('未找到咪咕音乐链接')
}

function checkMgMatch(apiData, musicInfo) {
    const apiTitle = (apiData.title || '').toLowerCase()
    const apiArtist = (apiData.artist || '').toLowerCase()
    const apiAlbum = (apiData.album || '').toLowerCase()
    
    const songName = (musicInfo.name || '').toLowerCase()
    const singer = (musicInfo.singer || '').toLowerCase()
    const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
    
    if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) {
        return false
    }
    
    if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) {
        return false
    }
    
    if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) {
        return false
    }
    
    return true
}

// ========== 搜索功能 ==========
async function handleSearch(source, info) {
    if (!info?.keyword) throw new Error('需要搜索关键词')
    
    const keyword = info.keyword.trim()
    const page = info.page || 1
    const limit = Math.min(info.limit || 20, 30)
    
    switch (source) {
        case 'kw':
            return await searchKwMusic(keyword, page, limit)
        case 'mg':
            return await searchMgMusic(keyword, page, limit)
        default:
            throw new Error('该平台不支持搜索')
    }
}

async function searchKwMusic(keyword, page, limit) {
    const results = []
    const maxPages = Math.ceil(limit / 5)
    
    for (let i = page; i <= maxPages && results.length < limit; i++) {
        try {
            const data = await sendRequest('https://oiapi.net/api/Kuwo', {
                msg: keyword,
                n: i
            })
            
            const song = parseKwSong(data)
            if (song) {
                results.push(song)
            }
        } catch {}
    }
    
    if (results.length === 0) throw new Error('未找到相关歌曲')
    return results
}

async function searchMgMusic(keyword, page, limit) {
    const results = []
    
    for (let i = page; i <= page + 2 && results.length < limit; i++) {
        try {
            const data = await sendRequest('https://api.xcvts.cn/api/music/migu', {
                gm: keyword,
                n: i,
                num: 1,
                type: 'json'
            })
            
            if (data.code === 200) {
                results.push({
                    name: data.title || keyword,
                    singer: data.artist || '',
                    albumName: data.album || '',
                    id: `mg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
                    source: 'mg',
                    interval: data.duration || '00:00'
                })
            }
        } catch {}
    }
    
    if (results.length === 0) throw new Error('未找到相关歌曲')
    return results
}

// ========== 核心工具函数 ==========
function getSearchPriority(musicInfo) {
    const priority = []
    
    // 第一优先级：歌名 + 专辑
    if (musicInfo.albumName || musicInfo.album) {
        const album = musicInfo.albumName || musicInfo.album
        const keyword = cleanText(musicInfo.name + album)
        if (keyword) {
            priority.push({
                keyword: keyword,
                strict: true,
                type: 'name+album'
            })
        }
    }
    
    // 第二优先级：歌名 + 歌手
    if (musicInfo.singer) {
        const keyword = cleanText(musicInfo.name + musicInfo.singer)
        if (keyword) {
            priority.push({
                keyword: keyword,
                strict: true,
                type: 'name+singer'
            })
        }
    }
    
    // 第三优先级：仅歌名
    const keyword = cleanText(musicInfo.name)
    if (keyword) {
        priority.push({
            keyword: keyword,
            strict: false,
            type: 'name'
        })
    }
    
    return priority
}

function parseKwSong(data) {
    const songInfo = data.data || data
    if (!songInfo?.song) {
        if (data.message) {
            const parsed = parseKwFromMessage(data.message)
            if (parsed?.song) {
                songInfo.song = parsed.song
                songInfo.singer = parsed.singer
                songInfo.album = parsed.album
            }
        }
    }
    
    if (!songInfo?.song) return null
    
    const duration = parseInt(songInfo.time) || 0
    const minutes = Math.floor(duration / 60)
    const seconds = duration % 60
    
    return {
        name: songInfo.song,
        singer: songInfo.singer || '',
        albumName: songInfo.album || '',
        id: songInfo.rid || `kw_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        source: 'kw',
        interval: `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`,
        meta: {
            picture: songInfo.picture || ''
        }
    }
}

function sendRequest(baseUrl, params = {}) {
    return new Promise((resolve, reject) => {
        const query = Object.keys(params)
            .map(k => `${k}=${encodeURIComponent(params[k])}`)
            .join('&')
        const url = `${baseUrl}${query ? '?' + query : ''}`
        
        request(url, {
            method: 'GET',
            timeout: 8000
        }, (err, resp) => {
            if (err) {
                reject(new Error(`请求失败: ${err.message}`))
                return
            }
            
            try {
                const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
                resolve(data)
            } catch (e) {
                reject(new Error('响应格式错误'))
            }
        })
    })
}

function cleanText(text) {
    if (!text) return ''
    return text
        .replace(/\(\s*Live\s*\)/gi, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/\s+/g, '')
        .replace(/[^\w\u4e00-\u9fa5]/g, '')
        .trim()
}

// ========== 配置界面 ==========
on(EVENT_NAMES.showConfigView, () => {
    const view = {
        title: '溯音音源配置',
        width: 450,
        height: 200,
        config: [{
            key: 'qq_api_key',
            type: 'input',
            title: 'QQ音乐API Key',
            placeholder: '输入oiapi密钥',
            value: QQ_API_KEY,
            description: '用于获取QQ音乐的高品质音源'
        }],
        onSave: (config) => {
            QQ_API_KEY = config.qq_api_key.trim()
            return {
                result: true,
                message: QQ_API_KEY ? '密钥已保存' : '密钥已清空'
            }
        }
    }
    
    send(EVENT_NAMES.showConfigView, view)
})

// ========== 初始化 ==========
const registeredSources = {
    tx: {
        name: 'QQ音乐',
        type: 'music',
        actions: ['musicUrl'],
        qualitys: Object.keys(QQ_QUALITY_MAP),
        features: ['idOnly'],
        defaultQuality: '128k'
    },
    wy: {
        name: '网易云音乐',
        type: 'music',
        actions: ['musicUrl'],
        qualitys: ['128k', '320k', 'flac']
    },
    kw: {
        name: '酷我音乐',
        type: 'music',
        actions: ['musicUrl', 'search'],
        qualitys: ['128k', '320k', 'flac'],
        supportSearchSuggestions: true
    },
    mg: {
        name: '咪咕音乐',
        type: 'music',
        actions: ['musicUrl', 'search'],
        qualitys: ['128k', '320k'],
        supportSearchSuggestions: false
    }
}

send(EVENT_NAMES.inited, {
    openDevTools: false,
    sources: registeredSources
})

console.log('[溯音音源] v1 已加载 - 支持QQ、网易、酷我、咪咕音乐')
/* ===== END suyin ===== */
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
    id: "huibq",
    name: "Huibq",
    fn: function (globalThis, document) {
/* ===== BEGIN huibq (Huibq) ===== */
/*!
 * @name Huibq_lxmusic源
 * @description Github搜索“洛雪音乐音源”，禁止批量下载！
 * @version v1.2.0
 * @author Huibq
 */
const DEV_ENABLE = false
const API_URL = 'https://lxmusicapi.onrender.com'
const API_KEY = 'share-v3'
const MUSIC_QUALITY = {
  kw: ['128k', '320k'],
  kg: ['128k', '320k'],
  tx: ['128k', '320k'],
  wy: ['128k', '320k'],
  mg: ['128k', '320k'],
}
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)
const { EVENT_NAMES, request, on, send, utils, env, version } = globalThis.lx
const httpFetch = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    request(url, options, (err, resp) => {
      if (err) return reject(err)
      resolve(resp)
    })
  })
}
const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const songId = musicInfo.hash ?? musicInfo.songmid

  const request = await httpFetch(`${API_URL}/url/${source}/${songId}/${quality}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-usic-request/${version}`}`,
      'X-Request-Key': API_KEY,
    },
  })
  const { body } = request
  if (!body || isNaN(Number(body.code))) throw new Error('unknow error')
  switch (body.code) {
    case 0:
      return body.url
    case 1:
      throw new Error('block ip')
    case 2:
      throw new Error('get music url failed')
    case 4:
      throw new Error('internal server error')
    case 5:
      throw new Error('too many requests')
    case 6:
      throw new Error('param error')
    default:
      throw new Error(body.msg ?? 'unknow error')
  }
}
const musicSources = {}
MUSIC_SOURCE.forEach(item => {
  musicSources[item] = {
    name: item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})
on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      if (env != 'mobile') {
        console.group(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
        console.groupEnd()
      } else {
        console.log(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      }
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    default:
      console.error(`action(${action}) not support`)
      return Promise.reject('action not support')
  }
})
send(EVENT_NAMES.inited, { status: true, openDevTools: DEV_ENABLE, sources: musicSources })

/* ===== END huibq ===== */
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
const CHIYAN_KEY = '199c87dfb00e56ff8fd604c8adadafcece8f08d490a327ba78067bc1a3736663';
const NKI_KEY    = 'ed34917b6e3ca97d609a82e73c82599c176a07a4bcad5f5f7ab4ee95b3fa90ba';
const HYW_KEY    = '6C1F-53W0-GRKI-EVFG';
const CUNYU_TOKEN= 'mwu4zgfLyMiYmMzIzdm5mZiYnZbLzwm4';
const MIGU_KEY   = '60b0413e3e00aecbd56257f60e803e02';
const IKUN_KEY   = 'IKM-P18300001-HBtJk8EzMwCBW1v6-t4';
const IKUN_KEY2  = 'IKM-P79900001-787LKHVGzFxOQFIc-vM';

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
    id: "kulao",
    name: "裤佬SVIP",
    fn: function (globalThis, document) {
/* ===== BEGIN kulao (裤佬SVIP) ===== */
/*!
 * @name         👖裤佬SVIP音源(二改整合版)
 * @description  基于安妮独家音源v4 + 星海音乐源v3.2.12 重构，v3.1.0 起按墨澜聚合音源 + 星海音乐源架构重写代码组织
 * @description  官网 https://Jsnzkpg.github.io
 * @version      v3.1.0
 * @author       裤佬 | 安妮 | 星海 | 墨澜
 * @homepage     https://Jsnzkpg.github.io
 * @license      仅供学习交流，请支持正版
 * @update       2026-12-01
 * @changelog
 *    1. 按墨澜 + 星海架构重写：用户配置区 / URL_CONFIG / 集中消息表 / 工具层 / 缓存层 / 网络层 / 核心层 / 事件层 / 启动层
 *    2. 引入 buildUrl、requestWithFallback、safeParseBody、processKwEncryptedUrl、extraCache 等公共能力
 *    3. 事件分发改为 switch(action)，启动改为 IIFE 并输出诊断日志
 *    4. 完整保留五平台覆盖、全部取流回退链、QSVIP 搜索与 SVIP 高音质能力
 */

const { EVENT_NAMES, request, on, send, env, version } = globalThis.lx;

// ==================== 用户配置区域 ====================
// 若需使用 ChKSz 接口（网易 SVIP / QQ 高音质），填入 apikey；留空则自动跳过该通道
const CHKSZ_CONFIG = {
    apikey: '',
    enableNetease: true,
    enableQQ: true,
};

// 酷我加密无损链接代理解密配置
const KW_DECRYPT_PROXY = {
    url: '',
    allowEncryptedLossless: false,
    urlParamName: 'url',
    ekeyParamName: 'ekey',
};

// ==================== URL 配置（星海式域名 / 路径分离） ====================
const URL_CONFIG = {
    domains: {
        kgAnnie: 'https://api.music.lerd.dpdns.org',
        txVkeys: 'https://api.vkeys.cn',
        kwMobi: 'http://nmobi.kuwo.cn',
        wyWeb: 'https://c.wwwweb.top',
        xhPrimary: 'https://yy.zddyr.top',
        xhFallback: 'https://zrcdy.dpdns.org',
        gdStudio: 'https://music-api.gdstudio.xyz',
        chksz: 'https://api.chksz.com',
        qsVip: 'https://api.qs.vip',
        qsVipFallback: 'https://api.qs.la',
    },
    paths: {
        kgAnnie: '/kg',
        txVkeys: '/v2/music/tencent/geturl',
        kwMobi: '/mobi.s',
        wyWeb: '/music/url',
        backend: '/lx/api/',
        gdApi: '/api.php',
        chkszWy: '/api/163_music',
        chkszTx: '/api/qq_music',
        qsVip: '/music/',
    },
    gdParams: 'use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light',
};

const buildUrl = (domainKey, pathKey, extraQuery = '') => {
    const domain = URL_CONFIG.domains[domainKey];
    const path = URL_CONFIG.paths[pathKey] || '';
    if (!domain) throw new Error(`URL配置错误: ${domainKey}`);
    let url = domain + path;
    if (extraQuery) url += (url.includes('?') ? '&' : '?') + extraQuery.replace(/^[?&]/, '');
    return url;
};

// 主域名被 DNS 污染 / 5xx 时按序回退（仅用于搜索接口，取流链仍显式列出各后端）
const fallbackChain = (urls) => [...new Set(urls.filter(Boolean))];

const requestWithFallback = (urls, options, callback) => {
    const chain = fallbackChain(urls);
    if (chain.length <= 1) return request(chain[0] || '', options, callback);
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

// ==================== 常量定义 ====================
const SCRIPT_VERSION = 'v3.1.0';
const SCRIPT_NAME = 'KuLaoSVIPSource';

const PLATFORMS = ['wy', 'tx', 'kw', 'kg', 'mg'];
const PLATFORM_NAMES = {
    wy: '网易云音乐', tx: 'QQ音乐', kw: '酷我音乐', kg: '酷狗音乐', mg: '咪咕音乐',
};
const SOURCE_MAP = { wy: 'netease', tx: 'qq', kw: 'kw', kg: 'kg', mg: 'migu' };

const MUSIC_QUALITIES = {
    wy: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'jyeffect', 'sky', 'jymaster'],
    tx: ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
    kw: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
    kg: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
    mg: ['128k', '320k', 'flac', 'flac24bit'],
};

const QUALITY_ORDER = ['jymaster', 'sky', 'jyeffect', 'master', 'hires', 'flac24bit', 'atmos', 'flac', '320k', '192k', '128k'];

const QUALITY_MAP = {
    kg: { '128k': '128k', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac24bit', 'hires': 'flac24bit' },
    tx: { '128k': '6', '192k': '7', '320k': '8', 'flac': '10', 'flac24bit': '11', 'hires': '11', 'atmos': '13', 'master': '14' },
    kw: { '128k': '128kmp3', '320k': '320kmp3', 'flac': '2000kflac', 'flac24bit': '4000kflac', 'hires': '4000kflac' },
    wy: { '128k': '128k', '192k': '128k', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac24bit', 'hires': 'hires', 'jyeffect': 'hires', 'sky': 'atmos', 'jymaster': 'master' },
    mg: { '128k': '128k', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac24bit' },
};
const GD_BR_MAP = { '128k': '128', '192k': '192', '320k': '320', 'flac': '740', 'flac24bit': '999', 'hires': '999' };
const CHKSZ_WY_LEVEL = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'hires', 'hires': 'hires', 'jyeffect': 'jyeffect', 'sky': 'sky', 'jymaster': 'jymaster' };
const CHKSZ_TX_SIZE = { '128k': '128k', '192k': '320k', '320k': '320k', 'flac': 'flac', 'flac24bit': 'hires', 'hires': 'hires', 'atmos': 'master', 'master': 'master' };

// ==================== 集中消息表（墨澜式字符串集中管理） ====================
const MSG = {
    unsupportedSource: (s) => `不支持的音乐源: ${s}`,
    unsupportedPlatform: (p) => `不支持的平台: ${p}`,
    unsupportedAction: (a) => `不支持的操作: ${a}`,
    incompleteParams: '参数不完整',
    missingKgHash: '缺少酷狗歌曲hash',
    missingTxMid: '缺少QQ songmid',
    missingKwId: '缺少酷我歌曲ID',
    missingWyId: '缺少网易歌曲ID',
    missingSongId: '缺少歌曲标识符',
    missingQqMid: '缺少QQ mid',
    noKwQuality: '不支持的酷我音质',
    chkszNoKey: 'ChKSz未配置apikey',
    chkszWyNoQuality: (q) => `ChKSz不支持网易音质:${q}`,
    chkszTxNoQuality: (q) => `ChKSz不支持QQ音质:${q}`,
    allFailed: (e) => `所有接口均失败: ${e}`,
    searchFailed: 'QSVIP搜索全部失败',
    searchError: 'QSVIP搜索异常',
    invalidUrl: '返回无效URL',
    inited: '音源初始化完成',
};

// ==================== 工具函数层 ====================
function isBuffer(obj) {
    return obj && typeof obj === 'object' &&
        ((typeof Buffer !== 'undefined' && Buffer.isBuffer(obj)) ||
        (typeof obj.constructor === 'function' && obj.constructor.name === 'Buffer'));
}

function safeParseBody(body) {
    if (typeof body === 'string') {
        const t = body.trim();
        if (/^[{["]/.test(t)) { try { return JSON.parse(t); } catch (e) {} }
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
        const t = body.trim();
        if (/^[{["]/.test(t)) { try { return JSON.parse(t); } catch (e) {} }
    }
    return body;
}

const httpFetch = (url, options = {}) => new Promise((resolve, reject) => {
    request(url, { timeout: 5000, ...options }, (err, resp) => {
        if (err) return reject(err);
        resolve({ statusCode: resp.statusCode, headers: resp.headers || {}, body: safeParseBody(resp.body) });
    });
});

function buildQuery(params) {
    return Object.keys(params)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
        .join('&');
}

function mapQuality(quality, avail) {
    if (avail.includes(quality)) return quality;
    for (const q of QUALITY_ORDER) if (avail.includes(q)) return q;
    return avail[0] || '128k';
}

function getSongId(info) {
    return info?.hash || info?.songmid || info?.id || info?.rid || '';
}

function simpleGetQueryParam(url, key) {
    if (typeof url !== 'string' || !url) return null;
    const qIdx = url.indexOf('?');
    if (qIdx < 0) return null;
    let query = url.substring(qIdx + 1);
    const hashIdx = query.indexOf('#');
    if (hashIdx >= 0) query = query.substring(0, hashIdx);
    for (const p of query.split('&')) {
        const eq = p.indexOf('=');
        if (eq < 0) continue;
        if (p.substring(0, eq) === key) {
            try { return decodeURIComponent(p.substring(eq + 1)); } catch (e) { return p.substring(eq + 1); }
        }
    }
    return null;
}

// 酷我加密无损链接处理（星海式独立工具）
function processKwEncryptedUrl(data, source) {
    if (source !== 'kw' || !KW_DECRYPT_PROXY.allowEncryptedLossless) return data?.url || '';
    let ekey = null;
    if (data?.ekey) ekey = (typeof data.ekey === 'string' ? data.ekey : String(data.ekey)).trim();
    if (!ekey && typeof data?.url === 'string') ekey = simpleGetQueryParam(data.url, 'ekey');
    if (!ekey || !KW_DECRYPT_PROXY.url) return data?.url || '';
    const rawUrl = typeof data.url === 'string' ? data.url : String(data.url);
    try {
        return `${KW_DECRYPT_PROXY.url}?${KW_DECRYPT_PROXY.urlParamName}=${encodeURIComponent(rawUrl)}&${KW_DECRYPT_PROXY.ekeyParamName}=${encodeURIComponent(ekey)}`;
    } catch (e) {
        return rawUrl;
    }
}

// ==================== 缓存层 ====================
const cache = new Map();
const extraCache = new Map();
const CACHE_TTL = 6 * 60 * 60 * 1000;
const MAX_CACHE_SIZE = 500;

function getCache(key) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.time > CACHE_TTL) { cache.delete(key); return null; }
    return entry.data;
}

function setCache(key, data) {
    cache.set(key, { data, time: Date.now() });
    if (cache.size > MAX_CACHE_SIZE) {
        const first = cache.keys().next().value;
        if (first) cache.delete(first);
    }
}

// ==================== 网络接口层：各平台 URL 解析器 ====================

/* ---- 酷狗（安妮代理） ---- */
async function resolveKgAnnie(info, quality) {
    const hash = info.SQFileHash || info.HQFileHash || info.FileHash || info.hash || info.songmid;
    if (!hash) throw new Error(MSG.missingKgHash);
    const type = QUALITY_MAP.kg[quality] || '128k';
    const resp = await httpFetch(buildUrl('kgAnnie', 'kgAnnie'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, musicInfo: { source: 'kg', hash } }),
    });
    if (resp.body?.code === 200 && resp.body?.data?.url) return resp.body.data.url;
    throw new Error(resp.body?.message || `酷狗安妮获取失败(code:${resp.body?.code})`);
}

/* ---- QQ（安妮 vkeys） ---- */
async function resolveTxVkeys(info, quality) {
    const mid = info.songmid;
    if (!mid) throw new Error(MSG.missingTxMid);
    const qc = QUALITY_MAP.tx[quality] || '6';
    const resp = await httpFetch(`${buildUrl('txVkeys', 'txVkeys')}?mid=${mid}&quality=${qc}`);
    if (resp.body?.code === 200 && resp.body?.data?.url) return resp.body.data.url;
    throw new Error(resp.body?.message || `QQ vkeys获取失败(code:${resp.body?.code})`);
}

/* ---- 酷我（安妮 mobi） ---- */
async function resolveKwMobi(info, quality) {
    const rid = info.rid || info.hash || info.songmid || info.id;
    if (!rid) throw new Error(MSG.missingKwId);
    const br = QUALITY_MAP.kw[quality];
    if (!br) throw new Error(MSG.noKwQuality);
    const params = {
        f: 'web', user: '0',
        source: 'kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk',
        type: 'convert_url_with_sign', rid, br,
    };
    const resp = await httpFetch(`${buildUrl('kwMobi', 'kwMobi')}?${buildQuery(params)}`);
    if (resp.body?.code === 200 && resp.body?.data?.url) return resp.body.data.url;
    throw new Error(resp.body?.msg || `酷我mobi获取失败(code:${resp.body?.code})`);
}

/* ---- 网易（安妮 c.wwwweb.top） ---- */
async function resolveWyWeb(info, quality) {
    const id = info.songmid || info.id || info.hash;
    if (!id) throw new Error(MSG.missingWyId);
    const level = QUALITY_MAP.wy[quality] || 'flac';
    const resp = await httpFetch(buildUrl('wyWeb', 'wyWeb'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { source: 'wy', musicId: id, quality: level },
    });
    const b = resp.body;
    if (b?.code === 200 && b?.url) return b.url;
    throw new Error(b?.message || `网易web获取失败(code:${b?.code})`);
}

/* ---- 星海后端接口（多平台通用） ---- */
async function resolveXhBackend(platform, info, quality, baseUrl) {
    const source = SOURCE_MAP[platform] || platform;
    const params = { source, quality: quality || '' };
    params.songmid = info.songmid || info.id || '';
    params.name = info.name || '';
    params.singer = info.singer || '';
    params.albumName = info.albumName || info.album || '';
    params.interval = info.interval || '';

    if (platform === 'kg') {
        const types = info._types || {};
        params.mainHash = info.hash || '';
        if (types[quality]?.hash) params.hash = types[quality].hash;
        params.albumId = info.albumId || '';
    }

    const resp = await httpFetch(`${baseUrl}?${buildQuery(params)}`);
    const data = resp.body;
    if (data?.code === 200 && data?.url) {
        if (platform === 'kw') return processKwEncryptedUrl(data, 'kw');
        return data.url;
    }
    throw new Error(data?.msg || `星海后端获取失败(code:${data?.code})`);
}

/* ---- 星海 GD Studio（网易高音质） ---- */
async function resolveWyGdStudio(info, quality) {
    const id = info.songmid || info.id || info.hash;
    if (!id) throw new Error(MSG.missingWyId);
    const br = GD_BR_MAP[quality] || '320';
    const base = buildUrl('gdStudio', 'gdApi');
    const url = `${base}?${URL_CONFIG.gdParams}&types=url&source=netease&id=${id}&br=${br}`;
    const resp = await httpFetch(url);
    if (resp.body?.url) return resp.body.url;
    if (quality === 'hires' || quality === 'flac24bit') {
        const fallbackUrl = `${base}?${URL_CONFIG.gdParams}&types=url&source=netease&id=${id}&br=740`;
        const resp2 = await httpFetch(fallbackUrl);
        if (resp2.body?.url) return resp2.body.url;
    }
    throw new Error(resp.body?.msg || 'GD Studio获取失败');
}

/* ---- 星海 ChKSz（网易 SVIP / QQ 高音质） ---- */
async function resolveWyChksz(info, quality) {
    const apikey = CHKSZ_CONFIG.apikey;
    if (!apikey) throw new Error(MSG.chkszNoKey);
    const id = info.songmid || info.id || info.hash;
    if (!id) throw new Error(MSG.missingWyId);
    const level = CHKSZ_WY_LEVEL[quality];
    if (!level) throw new Error(MSG.chkszWyNoQuality(quality));
    const resp = await httpFetch(`${buildUrl('chksz', 'chkszWy')}?id=${id}&level=${level}&apikey=${encodeURIComponent(apikey)}`);
    if (resp.body?.code === 200 && resp.body?.data?.url) return resp.body.data.url;
    throw new Error(resp.body?.msg || 'ChKSz网易获取失败');
}

async function resolveTxChksz(info, quality) {
    const apikey = CHKSZ_CONFIG.apikey;
    if (!apikey) throw new Error(MSG.chkszNoKey);
    const mid = info.songmid || info.id;
    if (!mid) throw new Error(MSG.missingQqMid);
    const size = CHKSZ_TX_SIZE[quality];
    if (!size) throw new Error(MSG.chkszTxNoQuality(quality));
    const resp = await httpFetch(`${buildUrl('chksz', 'chkszTx')}?mid=${mid}&size=${size}&type=json&apikey=${encodeURIComponent(apikey)}`);
    if (resp.body?.code === 200 && resp.body?.url) return resp.body.url;
    throw new Error(resp.body?.msg || 'ChKSz QQ获取失败');
}

/* ---- 裤佬 QSVIP 搜索（主备域名自动回退） ---- */
async function searchQsVip(keywords, page = 1, pageSize = 30) {
    if (!keywords) return { isEnd: true, list: [] };
    const urls = [
        `${buildUrl('qsVip', 'qsVip')}?act=search&keywords=${encodeURIComponent(keywords)}&page=${page}&pagesize=${pageSize}&type=music`,
        `${buildUrl('qsVipFallback', 'qsVip')}?act=search&keywords=${encodeURIComponent(keywords)}&page=${page}&pagesize=${pageSize}&type=music`,
    ];
    let lastErr = null;
    for (const url of urls) {
        try {
            const resp = await httpFetch(url);
            const data = resp.body;
            if (data?.code === 200 && Array.isArray(data?.data?.list)) {
                const list = data.data.list.map((item) => ({
                    id: item.id || '',
                    songmid: item.id || '',
                    hash: item.id || '',
                    name: item.name || '',
                    singer: item.singer || item.artist || '',
                    albumName: item.albumName || item.album || '',
                    duration: item.duration || 0,
                    pic: item.pic || item.cover || '',
                }));
                const total = Number(data.data.total) || list.length;
                return { isEnd: list.length < pageSize, list, total };
            }
            lastErr = new Error(data?.msg || MSG.searchError);
        } catch (e) {
            lastErr = e;
        }
    }
    throw lastErr || new Error(MSG.searchFailed);
}

// ==================== 核心层：获取音乐 URL（按平台回退链） ====================
const BACKEND_PRIMARY = buildUrl('xhPrimary', 'backend');
const BACKEND_FALLBACK = buildUrl('xhFallback', 'backend');

const FALLBACK_CHAINS = {
    wy: [
        { name: 'ChKSz网易', fn: (info, q) => resolveWyChksz(info, q) },
        { name: 'GD Studio', fn: (info, q) => resolveWyGdStudio(info, q) },
        { name: 'c.wwwweb.top', fn: (info, q) => resolveWyWeb(info, q) },
        { name: '星海后端', fn: (info, q) => resolveXhBackend('wy', info, q, BACKEND_PRIMARY) },
        { name: '星海后端(备)', fn: (info, q) => resolveXhBackend('wy', info, q, BACKEND_FALLBACK) },
    ],
    tx: [
        { name: 'ChKSz QQ', fn: (info, q) => resolveTxChksz(info, q) },
        { name: 'vkeys QQ', fn: (info, q) => resolveTxVkeys(info, q) },
        { name: '星海后端', fn: (info, q) => resolveXhBackend('tx', info, q, BACKEND_PRIMARY) },
        { name: '星海后端(备)', fn: (info, q) => resolveXhBackend('tx', info, q, BACKEND_FALLBACK) },
    ],
    kw: [
        { name: '星海后端', fn: (info, q) => resolveXhBackend('kw', info, q, BACKEND_PRIMARY) },
        { name: '酷我mobi', fn: (info, q) => resolveKwMobi(info, q) },
        { name: '星海后端(备)', fn: (info, q) => resolveXhBackend('kw', info, q, BACKEND_FALLBACK) },
    ],
    kg: [
        { name: '酷狗安妮', fn: (info, q) => resolveKgAnnie(info, q) },
        { name: '星海后端', fn: (info, q) => resolveXhBackend('kg', info, q, BACKEND_PRIMARY) },
        { name: '星海后端(备)', fn: (info, q) => resolveXhBackend('kg', info, q, BACKEND_FALLBACK) },
    ],
    mg: [
        { name: '星海后端', fn: (info, q) => resolveXhBackend('mg', info, q, BACKEND_PRIMARY) },
        { name: '星海后端(备)', fn: (info, q) => resolveXhBackend('mg', info, q, BACKEND_FALLBACK) },
    ],
};

async function fetchMusicUrl(platform, info, quality) {
    const actualQuality = mapQuality(quality, MUSIC_QUALITIES[platform] || ['128k', '320k', 'flac']);
    const id = info.hash || info.songmid || info.id;
    if (!id) throw new Error(MSG.missingSongId);

    const chain = FALLBACK_CHAINS[platform];
    if (!chain) throw new Error(MSG.unsupportedPlatform(platform));

    const errors = [];
    for (const provider of chain) {
        try {
            const url = await provider.fn(info, actualQuality);
            if (typeof url === 'string' && /^https?:\/\//i.test(url.trim())) {
                setCache(id, { provider: provider.name });
                extraCache.set(id, { provider: provider.name });
                return url.trim();
            }
            errors.push(`${provider.name}: ${MSG.invalidUrl}`);
        } catch (e) {
            errors.push(`${provider.name}: ${e.message}`);
        }
    }
    throw new Error(MSG.allFailed(errors.join('; ')));
}

// ==================== 事件层：请求分发 ====================
on(EVENT_NAMES.request, async ({ action, source, info }) => {
    if (!source || !PLATFORMS.includes(source)) throw new Error(MSG.unsupportedSource(source));

    switch (action) {
        case 'search': {
            const keywords = info?.text || '';
            const page = info?.page || 1;
            const pageSize = info?.limit || 30;
            return searchQsVip(keywords, page, pageSize);
        }
        case 'musicUrl': {
            if (!info?.musicInfo || !info?.type) throw new Error(MSG.incompleteParams);
            return fetchMusicUrl(source, info.musicInfo, info.type);
        }
        case 'lyric':
            return { lyric: '', tlyric: '' };
        case 'pic':
            return null;
        default:
            throw new Error(MSG.unsupportedAction(action));
    }
});

// ==================== 启动层（IIFE + 诊断日志） ====================
(async () => {
    const sources = {};
    PLATFORMS.forEach((p) => {
        sources[p] = {
            name: PLATFORM_NAMES[p],
            type: 'music',
            actions: ['search', 'musicUrl', 'lyric', 'pic'],
            qualitys: MUSIC_QUALITIES[p],
        };
    });
    send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources });

    try {
        console.log(`[${SCRIPT_NAME} ${SCRIPT_VERSION}] ${MSG.inited}`);
        console.log(`[${SCRIPT_NAME}] 平台 ${PLATFORMS.length} 个: ${PLATFORMS.join(', ')}`);
        console.log(`[${SCRIPT_NAME}] 动作 4 种: search / musicUrl / lyric / pic`);
        console.log(`[${SCRIPT_NAME}] 回退链 ${Object.keys(FALLBACK_CHAINS).length} 组，接口合计 ${Object.values(FALLBACK_CHAINS).reduce((n, c) => n + c.length, 0)} 条`);
        console.log(`[${SCRIPT_NAME}] ChKSz ${CHKSZ_CONFIG.apikey ? '已配置' : '未配置'}，酷我解密代理 ${KW_DECRYPT_PROXY.allowEncryptedLossless ? '已开启' : '未开启'}`);
    } catch (e) {}
})();

/* ===== END kulao ===== */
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
    id: "yuxi",
    name: "屿溪终章",
    fn: function (globalThis, document) {
/* ===== BEGIN yuxi (屿溪终章) ===== */
/*!
 * @name 屿溪-终章（修复版）
 * @description 山水两相离，此篇至终章
 * @version 0.1.0
 * @author 屿溪（接口修复：Kodi）
 * @homepage https://www.97abc.com/
 * 原版解析服务已停服（APP_UPGRADE_REQUIRED / sign+ticket），本版改为多通路容灾：
 *   主通路 星海音乐源公开聚合接口（按其公告要求标注来源、控制频率）
 *   备用通路 各平台公开取流接口（网易/GD API、QQ vkey、酷狗 playInfo、酷我 mobi）
 * 咪咕（mg）通路在本次实测中取流失败，已从音源列表中移除。
 * 仅做接口适配，不内置任何账号或密钥。
 */

const { EVENT_NAMES, request, on, send } = globalThis.lx;

const PLATFORM_NAME = {
  wy: '网易云音乐',
  tx: 'QQ音乐',
  kg: '酷狗音乐',
  kw: '酷我音乐'
};

const SOURCE_QUALITY_LIST = {
  wy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
  tx: ['128k', '320k', 'flac', 'flac24bit', 'atmos', 'atmos_plus', 'master'],
  kg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
  kw: ['128k', '320k', 'flac', 'flac24bit', 'atmos', 'atmos_plus', 'master']
};

const LX_LEVELS = ['master', 'atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'];

// 星海后端接受的档位名
const BACKEND_LEVEL = {
  master: 'master',
  atmos_plus: 'atmos',
  atmos: 'atmos',
  hires: 'hires',
  flac24bit: 'hires',
  flac: 'flac',
  '320k': '320k',
  '128k': '128k'
};

// 酷我 mobi 档位（br + format）
const KW_LEVEL = {
  master: ['320kmp3', 'mp3'],
  atmos_plus: ['320kmp3', 'mp3'],
  atmos: ['320kmp3', 'mp3'],
  hires: ['4000kflac', 'flac'],
  flac24bit: ['4000kflac', 'flac'],
  flac: ['2000kflac', 'flac'],
  '320k': ['320kmp3', 'mp3'],
  '128k': ['128kmp3', 'mp3']
};

const GD_BR = { master: 999, atmos_plus: 999, atmos: 999, hires: 999, flac24bit: 999, flac: 999, '320k': 320, '128k': 128 };

const TAG = '[屿溪-终章]';
const log = (...args) => console.log(TAG, ...args);

const UA_PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';
const UA_MOBILE = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36';

function parseBody(body) {
  if (body == null) return null;
  if (typeof body === 'object') return body;
  try {
    return JSON.parse(body);
  } catch (e) {
    return body;
  }
}

function httpFetch(url, options = {}) {
  const opts = Object.assign({}, options);
  const timeout = opts.timeout || 8000;
  delete opts.timeout;
  opts.headers = Object.assign({ 'User-Agent': UA_PC }, opts.headers || {});
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('请求超时'));
    }, timeout);
    request(url, opts, (err, resp) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) return reject(err instanceof Error ? err : new Error(String(err)));
      const raw = resp && resp.body;
      resolve({
        body: parseBody(raw),
        raw,
        statusCode: resp && resp.statusCode,
        headers: (resp && resp.headers) || {}
      });
    });
  });
}

function isHttpUrl(str) {
  return typeof str === 'string' && /^https?:\/\//i.test(str.trim());
}

function pick(url) {
  if (isHttpUrl(url)) return url.trim();
  return null;
}

function degradeOrder(level) {
  const idx = LX_LEVELS.indexOf(level);
  if (idx < 0) return ['320k', '128k'];
  return LX_LEVELS.slice(idx);
}

// ---------- 星海公开聚合接口 ----------
async function fromBackend(source, level, musicInfo) {
  const map = { wy: 'wy', tx: 'qq', kg: 'kg', kw: 'kw' };
  const params = { source: map[source], quality: BACKEND_LEVEL[level] || '320k' };
  if (source === 'kg') {
    params.songmid = musicInfo.songmid || musicInfo.id || '';
    params.albumId = musicInfo.albumId || (musicInfo.meta && musicInfo.meta.albumId) || '';
    params.mainHash = musicInfo.hash || '';
    params.hash = musicInfo.hash || '';
  } else {
    params.name = musicInfo.name || '';
    params.singer = musicInfo.singer || '';
    params.songmid = musicInfo.songmid || musicInfo.id || '';
    params.interval = musicInfo.interval || '';
    params.albumName = musicInfo.albumName || (musicInfo.meta && musicInfo.meta.albumName) || '';
  }
  const qs = Object.keys(params)
    .filter(k => params[k] !== '' && params[k] != null)
    .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
    .join('&');
  const resp = await httpFetch('https://yy.zddyr.top/lx/api/?' + qs, { timeout: 8000 });
  const d = resp.body || {};
  const url = pick(d.url);
  if (d.code === 200 && url) return { url, quality: d.quality || level, from: '星海后端' };
  throw new Error(d.msg || ('后端返回 ' + (d.code == null ? resp.statusCode : d.code)));
}

// ---------- 网易云 ----------
async function fromWyGd(id, level) {
  const br = GD_BR[level] || 320;
  const resp = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=' + encodeURIComponent(id) + '&br=' + br, { timeout: 13000 });
  const d = resp.body || {};
  const url = pick(d.url);
  if (url) return { url, quality: level, from: 'GD API' };
  throw new Error('GD API 无链接');
}

function fromWyOuter(id) {
  return { url: 'https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(id) + '.mp3', quality: '128k', from: '网易外链' };
}

async function fromWyMeting(id, level) {
  const br = level === '128k' ? 128 : 320;
  const inst = ['https://api.qijieya.cn/meting/', 'https://metingapi.nanorocky.top/'];
  let lastErr;
  for (const base of inst) {
    try {
      const resp = await httpFetch(base + '?server=netease&type=url&br=' + br + '&id=' + encodeURIComponent(id), { timeout: 9000 });
      const loc = resp.headers && (resp.headers.location || resp.headers.Location);
      if (pick(loc)) return { url: loc, quality: level, from: 'Meting' };
      if (pick(resp.body)) return { url: resp.body, quality: level, from: 'Meting' };
      lastErr = new Error('Meting 未返回直链');
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Meting 无链接');
}

// ---------- QQ 音乐 ----------
const QQ_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

async function qqPost(payload) {
  const resp = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://y.qq.com/' },
    body: JSON.stringify(payload),
    timeout: 9000
  });
  const d = resp.body;
  if (!d || typeof d !== 'object') throw new Error('QQ 接口返回异常');
  return d;
}

async function qqMediaMid(songmid) {
  const d = await qqPost({
    comm: { ct: 24, cv: 0 },
    req_1: { module: 'music.pf_song_detail_svr', method: 'get_song_detail', param: { song_mid: songmid } }
  });
  const ti = d.req_1 && d.req_1.data && d.req_1.data.track_info;
  if (!ti) throw new Error('QQ 歌曲信息缺失');
  return (ti.file && ti.file.media_mid) || ti.mid || songmid;
}

async function fromTxVkey(mid, level) {
  const mediaMid = await qqMediaMid(mid);
  const nameMap = {
    '128k': 'M500' + mediaMid + '.mp3',
    '320k': 'M800' + mediaMid + '.mp3',
    flac: 'F000' + mediaMid + '.flac',
    flac24bit: 'F000' + mediaMid + '.flac',
    hires: 'F000' + mediaMid + '.flac',
    atmos: 'M800' + mediaMid + '.mp3',
    atmos_plus: 'M800' + mediaMid + '.mp3',
    master: 'F000' + mediaMid + '.flac'
  };
  const filename = nameMap[level] || nameMap['128k'];
  const guid = '10000';
  const payload = {
    req: {
      module: 'CDN.SrfCdnDispatchServer',
      method: 'GetCdnDispatch',
      param: { guid: guid, calltype: 0, userip: '' }
    },
    req_0: {
      module: 'vkey.GetVkeyServer',
      method: 'CgiGetVkey',
      param: {
        guid: guid,
        songmid: [mid],
        songtype: [0],
        uin: '0',
        loginflag: 1,
        platform: '20',
        filename: [filename]
      }
    },
    comm: { uin: 0, format: 'json', ct: 24, cv: 0 }
  };
  const d = await qqPost(payload);
  const sips = (d.req && d.req.data && d.req.data.sip) || [];
  const info = (d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0]) || {};
  if (!info.purl) throw new Error('QQ 无播放权限(' + (info.result || info.errtype || 'empty') + ')');
  const hosts = [];
  sips.forEach(u => {
    const h = String(u).replace(/^https?:\/\//, '').split('/')[0];
    if (h && !/^\d+\.\d+\.\d+\.\d+$/.test(h)) hosts.push('https://' + h + '/');
  });
  hosts.push('https://ws.stream.qqmusic.qq.com/', 'https://isure.stream.qqmusic.qq.com/');
  return { url: hosts[0] + info.purl, quality: level, from: 'QQ vkey', altHosts: hosts, purl: info.purl };
}

// ---------- 酷狗 ----------
async function fromKgPlayInfo(hash) {
  const resp = await httpFetch('http://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=' + encodeURIComponent(hash), {
    headers: { 'User-Agent': UA_MOBILE },
    timeout: 9000
  });
  const d = resp.body || {};
  const url = pick(d.url);
  if (url) return { url, quality: d.bitRate ? d.bitRate + 'k' : '128k', from: '酷狗 playInfo' };
  throw new Error('酷狗无直链(版权限制)');
}

// ---------- 酷我 ----------
async function fromKwMobi(rid, level, useCar) {
  const channels = useCar
    ? [{ base: 'http://anymatch.kuwo.cn/mobi.s', type: 'convert_url2', src: 'kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk' }]
    : [
        { base: 'https://mobi.kuwo.cn/mobi.s', type: 'convert_url_with_sign', src: 'kwplayer_ar_8.5.5.0_apk_keluze.apk' },
        { base: 'http://mobi.kuwo.cn/mobi.s', type: 'convert_url2', src: 'kwplayer_ar_8.5.5.0_apk_keluze.apk' }
      ];
  let lastErr;
  for (const ch of channels) {
    const br = KW_LEVEL[level] || KW_LEVEL['320k'];
    const qs = [
      'user=0',
      'source=' + encodeURIComponent(ch.src),
      'type=' + ch.type,
      'br=' + br[0],
      'format=' + br[1],
      'rid=' + encodeURIComponent(rid),
      'network=WIFI',
      'f=web',
      'mode=download'
    ].join('&') + (ch.type === 'convert_url_with_sign' ? '&sig=0' : '');
    try {
      const resp = await httpFetch(ch.base + '?' + qs, { headers: { 'User-Agent': UA_MOBILE }, timeout: 9000 });
      const body = resp.body;
      let url = null;
      let quality = level;
      if (body && typeof body === 'object' && body.data && body.data.url) {
        url = pick(body.data.url);
        if (body.data.bitrate) quality = body.data.bitrate + 'k';
      } else if (typeof body === 'string') {
        const m = /(?:^|\n)url=(https?:\/\/\S+)/.exec(body);
        if (m) url = m[1].trim();
      }
      if (url) return { url, quality, from: '酷我 mobi' };
      lastErr = new Error('酷我通道无链接');
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('酷我无链接');
}

// ---------- 统一解析 ----------
function getRid(source, musicInfo) {
  if (!musicInfo) return '';
  if (source === 'kg') return musicInfo.hash || musicInfo.songmid || musicInfo.id || '';
  return musicInfo.songmid || musicInfo.id || musicInfo.hash || '';
}

async function resolveUrl(source, level, musicInfo) {
  const rid = getRid(source, musicInfo);
  if (!rid) throw new Error('缺少歌曲ID(songmid/hash)');
  const levels = degradeOrder(level);
  let lastErr = null;
  for (const lv of levels) {
    const attempts = [];
    attempts.push(() => fromBackend(source, lv, musicInfo));
    if (source === 'wy') {
      attempts.push(() => fromWyGd(rid, lv));
      attempts.push(async () => fromWyOuter(rid));
      attempts.push(() => fromWyMeting(rid, lv));
    } else if (source === 'tx') {
      attempts.push(() => fromTxVkey(rid, lv));
    } else if (source === 'kg') {
      attempts.push(() => fromKgPlayInfo(rid));
    } else if (source === 'kw') {
      attempts.push(() => fromKwMobi(rid, lv, false));
      attempts.push(() => fromKwMobi(rid, lv, true));
    }
    for (const fn of attempts) {
      try {
        const r = await fn();
        if (r && r.url) {
          log('解析成功', source, level, '->', r.quality, '(' + r.from + ')');
          return r.url;
        }
      } catch (e) {
        lastErr = e;
        log('通路失败', source, lv, e && e.message);
      }
    }
  }
  throw new Error('无可用播放链接：' + (lastErr && lastErr.message ? lastErr.message : '未知原因'));
}

on(EVENT_NAMES.request, async ({ action, source, info }) => {
  if (!SOURCE_QUALITY_LIST[source]) throw new Error('不支持音源：' + source);
  if (action !== 'musicUrl') throw new Error('不支持动作：' + action);
  const musicInfo = (info && info.musicInfo) || {};
  const level = (info && info.type) || '320k';
  return await resolveUrl(source, level, musicInfo);
});

(() => {
  const sources = {};
  Object.keys(SOURCE_QUALITY_LIST).forEach(key => {
    sources[key] = {
      name: PLATFORM_NAME[key],
      type: 'music',
      actions: ['musicUrl'],
      qualitys: SOURCE_QUALITY_LIST[key]
    };
  });
  send(EVENT_NAMES.inited, { status: true, sources: sources });
  log('初始化完成，可用音源：' + Object.keys(sources).join(','));
})();

/* ===== END yuxi ===== */
    },
  },
  {
    id: "xigua",
    name: "西瓜聚合",
    fn: function (globalThis, document) {
/* ===== BEGIN xigua (西瓜聚合) ===== */
/*!
 * @name 西瓜聚合源
 * @description 聚合星海/溯音/CHKSZ/长青/念心/Huibq等10+API后端，多源自动回退
 * @version v1.40
 * @author 整合自多个音源
 */

// ==================== 全局常量 ====================
var lx = globalThis.lx;
var EVENT_NAMES = lx.EVENT_NAMES;
var request = lx.request;
var on = lx.on;
var send = lx.send;
var currentScriptInfo = lx.currentScriptInfo || {};
var env = lx.env || 'desktop';
var version = lx.version || '';

// ==================== 配置区 ====================

// --- 可选源开关（设为 false 则跳过，不配置 API 则自动跳过）---
var HUIBQ_ENABLE = true;
var FISH_ENABLE = true;
var HYW_ENABLE = true;

// --- 云端版本检查地址 ---
var VERSION_CHECK_URL = 'https://yy.fangqihang.cn/?api=1&type=lx';

// --- 调用日志上传地址（设为空则禁用）---
var LOG_API_URL = 'https://yy.fangqihang.cn/';

// 日志上报（异步，不阻塞请求）
function sendLog(platform, apiName, durationMs) {
  if (!LOG_API_URL) return;
  var body = 'action=log&plugin_type=lx&platform=' + encodeURIComponent(platform) + '&api_name=' + encodeURIComponent(apiName) + '&duration_ms=' + durationMs;
  httpRequest(LOG_API_URL, {
    method: 'POST',
    timeout: 3000,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body
  }).catch(function () { /* 静默忽略 */ });
}

// --- API 端点 ---
// 星海主API（全平台，动态稳定源）
var XINGHAI_MAIN = 'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light';

// 星海备API（降级备用）
var XINGHAI_BACKUP = 'https://music-dl.sayqz.com/api/';

// CHKSZ（网易云专用，支持高音质+音质降级）
var CHKSZ_API = 'https://api.chksz.top/api';

// 溯音系列
var SUYIN_QQ_API = 'https://oiapi.net/api/QQ_Music';
var SUYIN_QQ_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575';
var SUYIN_163_API = 'https://oiapi.net/api/Music_163';
var SUYIN_KW_API = 'https://oiapi.net/api/Kuwo';
var SUYIN_MG_API = 'https://api.xcvts.cn/api/music/migu';

// 长青SVIP URL模板
var CHANGQING = {
  tx: 'http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}',
  wy: 'http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}',
  kw: 'https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}',
  kg: 'https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}',
  mg: 'https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}'
};

// 念心SVIP URL模板
var NIANXIN = {
  tx: 'https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3',
  wy: 'http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3',
  kw: 'http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3',
  kg: 'https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3',
  mg: 'http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3'
};

// Huibq（需配置 KEY，设为空则自动跳过）
var HUIBQ_API = HUIBQ_ENABLE ? 'https://lxmusicapi.onrender.com' : '';
var HUIBQ_KEY = 'share-v3';

// fish-music（需配置 API 地址）
var FISH_API = FISH_ENABLE ? 'https://m-api.ceseet.me' : '';
var FISH_KEY = '';

// HYWmusic（内置卡密认证）
var HYW_API = HYW_ENABLE ? 'https://music.bxa241d4.shop' : '';
var HYW_CARD_KEY = 'TF-VSS0-8Y73-U1AW-GEXJ';

// 收集の聚合接口（独立API集合）
var SHOUJI_TX_API = 'https://cyapi.top/API/qq_music.php?apikey=1ffdf5733f5d538760e63d7e46ba17438d9f7b9dfc18c51be1109386fd74c3a1&type=json';
var SHOUJI_WY_API = 'https://api.cenguigui.cn/api/netease/music_v1.php';
var SHOUJI_KW_API = 'https://kw-api.cenguigui.cn';

// 汽水VIP
var QISHUI_API = 'https://api.vsaa.cn/api/music.qishui.vip';
var QISHUI_API_HTTP = 'http://api.vsaa.cn/api/music.qishui.vip';

// 聚合API（通用 POST 代理，有专用 /kg 接口）
var JUHE_API = 'https://api.music.lerd.dpdns.org';

// 星海备用搜索接口（zrcdy，搜索式回退，支持 kg/tx/mg）
var ZRCDY_API = 'https://zrcdy.dpdns.org/lx/api/api.php';

// ==================== 音质映射表 ====================

// 标准音质 → 星海API br参数
var QUALITY_BR_MAP = {
  '128k': '128',
  '320k': '320',
  'flac': '740',
  'flac24bit': '999'
};

// 标准音质 → 溯音QQ br码率
var QUALITY_SUYIN_QQ_BR = {
  '128k': 7,
  '320k': 5,
  'flac': 4,
  'flac24bit': 1
};

// 标准音质 → 溯音酷我 br
var QUALITY_SUYIN_KW_BR = {
  '128k': 7,
  '320k': 5,
  'flac': 1,
  'flac24bit': 1
};

// 标准音质 → CHKSZ level
var QUALITY_CHKSZ_LEVEL = {
  '128k': 'standard',
  '320k': 'exhigh',
  'flac': 'lossless',
  'flac24bit': 'jymaster'
};

// CHKSZ 音质降级链
var CHKSZ_FALLBACK = {
  jymaster: ['jymaster', 'lossless', 'exhigh', 'standard'],
  lossless: ['lossless', 'exhigh', 'standard'],
  exhigh: ['exhigh', 'standard'],
  standard: ['standard']
};

// 标准音质 → 长青/念心/收集网易 level
function qualityToLevel(quality) {
  var q = String(quality || '128k').toLowerCase();
  if (q === 'flac' || q === 'flac24bit') return 'lossless';
  if (q === '320k') return 'exhigh';
  return 'standard';
}

// 平台名称 → 星海 API source参数
var PLATFORM_SOURCE_MAP = {
  wy: 'netease',
  tx: 'tencent',
  kw: 'kuwo',
  kg: 'kugou',
  mg: 'migu'
};

// 各平台支持的音质（仅4种标准值）
var PLATFORM_QUALITIES = {
  wy: ['128k', '320k', 'flac', 'flac24bit'],
  tx: ['128k', '320k', 'flac', 'flac24bit'],
  kw: ['128k', '320k', 'flac'],
  kg: ['128k', '320k', 'flac', 'flac24bit'],
  mg: ['128k', '320k', 'flac']
};

var PLATFORM_NAMES = {
  wy: '网易云音乐',
  tx: 'QQ音乐',
  kw: '酷我音乐',
  kg: '酷狗音乐',
  mg: '咪咕音乐'
};

// ==================== 缓存模块 ====================
var urlCache = new Map();
var CACHE_TTL = 21600000; // 6小时
var CACHE_MAX = 500;

function cacheGet(key) {
  var entry = urlCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp >= CACHE_TTL) {
    urlCache.delete(key);
    return null;
  }
  return entry.url;
}

function cacheSet(key, url) {
  if (urlCache.size >= CACHE_MAX) {
    var oldestKey = urlCache.keys().next().value;
    if (oldestKey !== undefined) urlCache.delete(oldestKey);
  }
  urlCache.set(key, { url: url, timestamp: Date.now() });
}

// ==================== HTTP 工具函数 ====================
// 核心请求封装，严格使用(err, resp, body)三参数回调
function httpRequest(url, options) {
  options = options || {};
  var method = options.method || 'GET';
  var timeout = options.timeout || 10000;
  var headers = options.headers || {};

  return new Promise(function (resolve, reject) {
    request(url, {
      method: method,
      timeout: timeout,
      headers: extend({ 'Accept': 'application/json' }, headers),
      body: options.body || undefined,
      follow_max: options.follow_max || 2
    }, function (err, resp, body) {
      if (err) return reject(new Error('请求错误: ' + (err.message || err)));
      var statusCode = resp ? resp.statusCode : 0;
      if (statusCode >= 400) return reject(new Error('HTTP ' + statusCode));
      resolve({ statusCode: statusCode, headers: resp ? resp.headers || {} : {}, body: body });
    });
  });
}

// 简单属性合并（避免 Object.assign 在移动版不可用）
function extend(target, source) {
  var result = {};
  var key;
  for (key in target) {
    if (target.hasOwnProperty(key)) result[key] = target[key];
  }
  for (key in source) {
    if (source.hasOwnProperty(key)) result[key] = source[key];
  }
  return result;
}

// 发起GET请求，拼接参数，返回解析后的body
function httpGet(url, params, extraHeaders, timeout) {
  params = params || {};
  extraHeaders = extraHeaders || {};
  timeout = timeout || 10000;
  var keys = Object.keys(params).filter(function (k) {
    return params[k] !== undefined && params[k] !== null;
  });
  var queryStr = keys.map(function (k) {
    return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
  }).join('&');
  var fullUrl = url + (queryStr ? (url.indexOf('?') >= 0 ? '&' : '?') + queryStr : '');

  return httpRequest(fullUrl, { method: 'GET', timeout: timeout, headers: extraHeaders })
    .then(function (res) {
      var body = res.body;
      if (typeof body === 'string') {
        var trimmed = body.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          try { body = JSON.parse(trimmed); } catch (e) {}
        }
      }
      return body;
    });
}

// URL验证（增强版：检测音频大小，过滤几秒的假链接）
// 最低音频大小阈值（字节）：128kbps 约 16KB/s，10秒≈160KB，取 150KB 为下限
var MIN_AUDIO_SIZE = 800 * 1024;

function validateUrl(url, sourceName) {
  if (!url || typeof url !== 'string') {
    throw new Error((sourceName || '未知源') + ' 返回空URL');
  }
  var trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error((sourceName || '未知源') + ' URL格式非法');
  }
  return trimmed;
}

// 深度验证：HEAD 请求检测音频文件大小，过滤短音频假链接
function deepValidateUrl(url, sourceName) {
  return new Promise(function (resolve, reject) {
    request(url, {
      method: 'HEAD',
      timeout: 5000,
      follow_max: 2
    }, function (err, resp) {
      if (err) {
        // HEAD 失败不阻止，直接返回 URL（信任源）
        return resolve(url);
      }
      var headers = resp ? resp.headers || {} : {};
      var contentLength = parseInt(headers['content-length'] || headers['Content-Length'] || '0', 10);

      // 有大小信息且过小 → 假链接
      if (contentLength > 0 && contentLength < MIN_AUDIO_SIZE) {
        return reject(new Error((sourceName || '未知源') + ' 音频过小(' + (contentLength / 1024) + 'KB)，疑似假链接'));
      }

      // 无大小信息或大小正常 → 通过
      resolve(url);
    });
  });
}

// ==================== 歌曲信息工具函数 ====================

// 通用歌曲ID提取
function getSongId(songInfo) {
  if (!songInfo) return '';
  return String(songInfo.songmid || songInfo.hash || songInfo.id || songInfo.songId || songInfo.rid || songInfo.mid || '');
}

// 获取hash或songmid（酷狗等平台用）
function getHashOrMid(songInfo) {
  if (!songInfo) return null;
  return songInfo.hash || songInfo.songmid || songInfo.id || null;
}

// QQ歌曲ID（mid优先，然后songid）
function getQqSongId(songInfo) {
  if (!songInfo) return null;
  var mid = (songInfo.meta && songInfo.meta.qq && songInfo.meta.qq.mid) ||
            (songInfo.meta && songInfo.meta.mid) ||
            songInfo.songmid ||
            (typeof songInfo.id === 'string' && !/^\d+$/.test(songInfo.id) ? songInfo.id : null);
  if (mid) return { type: 'mid', value: mid };
  var songid = (songInfo.meta && songInfo.meta.qq && songInfo.meta.qq.songid) ||
               (songInfo.meta && songInfo.meta.songid) ||
               songInfo.id;
  if (songid) {
    var numId = typeof songid === 'number' ? songid : (/^\d+$/.test(String(songid)) ? Number(songid) : null);
    if (numId) return { type: 'songid', value: numId };
  }
  return null;
}

// 文本清洗（去除括号/空格/特殊符号，转小写）
function cleanText(text) {
  if (!text) return '';
  return String(text)
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s+/g, '')
    .replace(/[【】《》"'·,，。!！?？:：;；\/\\|\-]/g, '')
    .trim()
    .toLowerCase();
}

// 构建搜索关键词列表（按严格度排序）
function buildSearchKeywords(songInfo) {
  if (!songInfo) return [];
  var keywords = [];
  var name = songInfo.name || '';
  var singer = songInfo.singer || '';
  var album = songInfo.albumName || songInfo.album || '';

  if (name && singer) {
    keywords.push({ keyword: name + ' ' + singer, strict: true });
  }
  if (name && album) {
    keywords.push({ keyword: name + ' ' + album, strict: true });
  }
  if (name) {
    keywords.push({ keyword: name, strict: false });
  }
  return keywords;
}

// 歌曲名匹配
function titleMatch(a, b) {
  var ca = cleanText(a);
  var cb = cleanText(b);
  if (!ca || !cb) return true;
  return ca.indexOf(cb) >= 0 || cb.indexOf(ca) >= 0;
}

// 歌曲信息匹配验证
function checkSongMatch(apiName, apiArtist, musicInfo) {
  if (!titleMatch(apiName, musicInfo.name || '')) return false;
  if (musicInfo.singer && apiArtist) {
    if (!titleMatch(apiArtist, musicInfo.singer)) return false;
  }
  return true;
}

// 从message字符串提取URL
function extractUrlFromMsg(msg) {
  if (!msg) return null;
  var m = String(msg).match(/https?:\/\/[^\s"'<>]+/);
  return m ? m[0] : null;
}

// 从响应中提取URL（通用）
function extractUrl(body) {
  if (!body) return null;
  if (typeof body === 'string') {
    var trimmed = body.trim();
    if (trimmed.startsWith('http')) return trimmed;
    try {
      var parsed = JSON.parse(trimmed);
      return parsed.url || (parsed.data && parsed.data.url) || extractUrlFromMsg(trimmed);
    } catch (e) {
      return extractUrlFromMsg(trimmed);
    }
  }
  if (typeof body === 'object') {
    if (body.url) return body.url;
    if (body.data) {
      if (typeof body.data === 'string' && /^https?:\/\//i.test(body.data)) return body.data;
      if (body.data.url) return body.data.url;
      if (Array.isArray(body.data) && body.data[0] && body.data[0].url) return body.data[0].url;
    }
  }
  return null;
}

// ==================== Provider 函数层 ====================

// --- 8.1 星海主API (全平台) ---
function xinghaiMainGetUrl(platform, songInfo, quality) {
  var source = PLATFORM_SOURCE_MAP[platform];
  if (!source) throw new Error('星海主不支持: ' + platform);
  var id = getSongId(songInfo);
  if (!id) throw new Error('星海主缺少歌曲ID');
  var br = QUALITY_BR_MAP[quality] || '320';

  var url = XINGHAI_MAIN + '&types=url&source=' + source + '&id=' + encodeURIComponent(id) + '&br=' + br;
  return httpGet(url, {}, {}, 15000).then(function (body) {
    var resultUrl = extractUrl(body);
    if (!resultUrl) throw new Error('星海主未返回URL');
    return resultUrl;
  });
}

// --- 8.2 星海备API (降级备用，支持wy/tx/kw) ---
function xinghaiBackupGetUrl(platform, songInfo, quality) {
  var source = PLATFORM_SOURCE_MAP[platform];
  if (!source) throw new Error('星海备不支持: ' + platform);
  var id = getSongId(songInfo);
  if (!id) throw new Error('星海备缺少歌曲ID');

  return httpGet(XINGHAI_BACKUP, {
    source: source,
    id: id,
    type: 'url',
    br: quality
  }, {}, 15000).then(function (body) {
    var resultUrl = extractUrl(body);
    if (!resultUrl) throw new Error('星海备未返回URL');
    return resultUrl;
  });
}

// --- 8.3 CHKSZ (网易云专用，带音质降级) ---
function chkszGetUrl(songInfo, quality) {
  var id = getSongId(songInfo);
  if (!id) throw new Error('CHKSZ缺少ID');
  var level = QUALITY_CHKSZ_LEVEL[quality] || 'standard';
  var levels = CHKSZ_FALLBACK[level] || ['standard'];

  function tryLevel(index) {
    if (index >= levels.length) return Promise.reject(new Error('CHKSZ所有音质失败'));
    var lv = levels[index];
    return httpGet(CHKSZ_API + '/163_music', { id: id, level: lv },
      { 'Referer': 'https://cp.chksz.top/' }, 12000
    ).then(function (body) {
      if (body && body.code === 200 && body.data && body.data.url) {
        return body.data.url;
      }
      throw new Error('CHKSZ音质' + lv + '失败');
    }).catch(function () {
      return tryLevel(index + 1);
    });
  }

  return tryLevel(0);
}

// --- 8.4 溯音QQ (QQ音乐专用，带码率降级) ---
function suyinQQGetUrl(songInfo, quality) {
  var qqId = getQqSongId(songInfo);
  if (!qqId) throw new Error('溯音QQ缺少歌曲ID');
  var startBr = QUALITY_SUYIN_QQ_BR[quality] || 5;
  // 去重&排序
  var brList = [];
  [startBr, 4, 5, 7].forEach(function (v) {
    if (brList.indexOf(v) < 0) brList.push(v);
  });
  brList.sort(function (a, b) { return a - b; });

  function tryBr(index) {
    if (index >= brList.length) return Promise.reject(new Error('溯音QQ所有码率失败'));
    var br = brList[index];
    var params = { key: SUYIN_QQ_KEY, type: 'json', br: br, n: 1 };
    if (qqId.type === 'mid') {
      params.mid = qqId.value;
    } else {
      params.songid = qqId.value;
    }
    return httpGet(SUYIN_QQ_API, params, {}, 12000).then(function (body) {
      var url = extractUrl(body);
      if (!url) throw new Error('溯音QQ未找到链接');
      return url;
    }).catch(function () {
      return tryBr(index + 1);
    });
  }

  return tryBr(0);
}

// --- 8.5 溯音163 (网易云专用) ---
function suyin163GetUrl(songInfo) {
  var id = getSongId(songInfo);
  if (!id) throw new Error('溯音163缺少ID');
  return httpGet(SUYIN_163_API, { id: id }, {}, 12000).then(function (body) {
    var data = body;
    if (data && data.code === 0 && data.data) {
      var item = Array.isArray(data.data) ? data.data[0] : data.data;
      if (item && item.url) return item.url;
    }
    throw new Error('溯音163获取失败');
  });
}

// --- 8.6 溯音酷我 (搜索式，带歌曲匹配) ---
function suyinKwGetUrl(songInfo, quality) {
  if (!songInfo || !songInfo.name) throw new Error('溯音酷我需要歌曲名');
  var br = QUALITY_SUYIN_KW_BR[quality] || 1;
  var keywords = buildSearchKeywords(songInfo);

  function tryKeyword(index) {
    if (index >= keywords.length) return Promise.reject(new Error('溯音酷我失败'));
    var item = keywords[index];
    return httpGet(SUYIN_KW_API, { msg: item.keyword, n: 1, br: br }, {}, 12000).then(function (body) {
      var url = extractUrl(body);
      if (!url) throw new Error('溯音酷我未找到链接');
      if (item.strict) {
        // 提取返回的歌曲名和歌手名用于验证
        var song = (body && body.data && body.data.song) || (body && body.song) || '';
        var singer = (body && body.data && body.data.singer) || (body && body.singer) || '';
        if (song && !checkSongMatch(song, singer, songInfo)) {
          throw new Error('溯音酷我歌曲不匹配');
        }
      }
      return url;
    }).catch(function () {
      return tryKeyword(index + 1);
    });
  }

  return tryKeyword(0);
}

// --- 8.7 溯音咪咕 (搜索式) ---
function suyinMgGetUrl(songInfo) {
  if (!songInfo || !songInfo.name) throw new Error('溯音咪咕需要歌曲名');
  var keywords = buildSearchKeywords(songInfo);

  function tryKeyword(index) {
    if (index >= keywords.length) return Promise.reject(new Error('溯音咪咕失败'));
    var item = keywords[index];
    return httpGet(SUYIN_MG_API, { gm: item.keyword, n: 1, num: 1, type: 'json' }, {}, 12000).then(function (body) {
      if (body && body.code === 200) {
        var url = body.music_url || body.musicInfo || extractUrl(body);
        if (url && typeof url === 'string' && /^https?:\/\//i.test(url)) {
          if (item.strict) {
            var title = body.title || '';
            var artist = body.artist || '';
            if (title && !checkSongMatch(title, artist, songInfo)) {
              throw new Error('溯音咪咕歌曲不匹配');
            }
          }
          return url;
        }
      }
      throw new Error('溯音咪咕未找到链接');
    }).catch(function () {
      return tryKeyword(index + 1);
    });
  }

  return tryKeyword(0);
}

// --- 8.8 长青SVIP (全平台 URL 模板) ---
function changqingGetUrl(platform, songInfo, quality) {
  var tpl = CHANGQING[platform];
  if (!tpl) throw new Error('长青不支持: ' + platform);
  var id = getSongId(songInfo);
  if (!id) throw new Error('长青缺少歌曲ID');
  var level = qualityToLevel(quality);
  var url = tpl.replace('{id}', encodeURIComponent(id)).replace('{level}', encodeURIComponent(level));
  return httpGet(url, {}, {}, 15000).then(function (body) {
    var resultUrl = extractUrl(body);
    if (!resultUrl) throw new Error('长青未返回URL');
    return resultUrl;
  });
}

// --- 8.9 念心SVIP (全平台 URL 模板) ---
function nianxinGetUrl(platform, songInfo, quality) {
  var tpl = NIANXIN[platform];
  if (!tpl) throw new Error('念心不支持: ' + platform);
  var id = getSongId(songInfo);
  if (!id) throw new Error('念心缺少歌曲ID');
  var level = qualityToLevel(quality);
  var url = tpl.replace('{id}', encodeURIComponent(id)).replace('{level}', encodeURIComponent(level));
  return httpGet(url, {}, {}, 15000).then(function (body) {
    var resultUrl = extractUrl(body);
    if (!resultUrl) throw new Error('念心未返回URL');
    return resultUrl;
  });
}

// --- 8.10 Huibq (全平台，可选) ---
function huibqGetUrl(platform, songInfo, quality) {
  if (!HUIBQ_API || !HUIBQ_KEY) throw new Error('Huibq未配置');
  var songId = getHashOrMid(songInfo) || getSongId(songInfo);
  if (!songId) throw new Error('Huibq缺少歌曲ID');
  var userAgent = env ? 'lx-music-' + env + '/' + version : 'lx-music-request/' + version;
  return httpGet(
    HUIBQ_API + '/url/' + platform + '/' + encodeURIComponent(songId) + '/' + quality,
    {},
    { 'Content-Type': 'application/json', 'User-Agent': userAgent, 'X-Request-Key': HUIBQ_KEY },
    12000
  ).then(function (body) {
    if (!body || isNaN(Number(body.code))) throw new Error('Huibq未知响应');
    switch (Number(body.code)) {
      case 0: return body.url || (body.data && body.data.url);
      case 1: throw new Error('Huibq IP被封');
      case 2: throw new Error('Huibq获取失败');
      case 4: throw new Error('Huibq服务器错误');
      case 5: throw new Error('Huibq请求过多');
      case 6: throw new Error('Huibq参数错误');
      default: throw new Error(body.msg || 'Huibq未知错误');
    }
  });
}

// --- 8.11 fish-music (全平台，可选) ---
function fishGetUrl(platform, songInfo, quality) {
  if (!FISH_API) throw new Error('fish-music未配置');
  var songId = getHashOrMid(songInfo) || getSongId(songInfo);
  if (!songId) throw new Error('fish-music缺少歌曲ID');
  var userAgent = env ? 'lx-music-' + env + '/' + version : 'lx-music-request/' + version;
  var headers = {
    'Content-Type': 'application/json',
    'User-Agent': userAgent
  };
  if (FISH_KEY) headers['X-Request-Key'] = FISH_KEY;
  return httpGet(
    FISH_API + '/url/' + platform + '/' + encodeURIComponent(songId) + '/' + quality,
    {},
    headers,
    12000
  ).then(function (body) {
    if (body && body.code === 0 && body.data && body.data.url) return body.data.url;
    if (body && body.url) return body.url;
    throw new Error('fish-music获取失败');
  });
}

// --- 8.12 收集の聚合接口 (tx/wy/kw) ---
function shoujiGetUrl(platform, songInfo, quality) {
  var songId = getSongId(songInfo);
  if (!songId) throw new Error('收集聚合缺少歌曲ID');
  var level = qualityToLevel(quality);
  var url;

  switch (platform) {
    case 'tx':
      url = SHOUJI_TX_API + '&mid=' + encodeURIComponent(songId);
      break;
    case 'wy':
      url = SHOUJI_WY_API + '?id=' + encodeURIComponent(songId) + '&type=json&level=' + encodeURIComponent(level);
      break;
    case 'kw':
      url = SHOUJI_KW_API + '?id=' + encodeURIComponent(songId) + '&type=song&format=json&level=' + encodeURIComponent(level);
      break;
    default:
      throw new Error('收集聚合不支持: ' + platform);
  }

  return httpGet(url, {}, {}, 12000).then(function (body) {
    if (platform === 'tx') {
      return body.url || (body.data && body.data.url);
    }
    return (body.data && body.data.url) || body.url;
  }).then(function (resultUrl) {
    if (!resultUrl) throw new Error('收集聚合未返回URL');
    return resultUrl;
  });
}

// --- 8.13 HYWmusic (全平台，可选) ---
function hywGetUrl(platform, songInfo, quality) {
  if (!HYW_API) throw new Error('HYWmusic未配置');
  var songId = getSongId(songInfo);
  if (!songId) throw new Error('HYWmusic缺少歌曲ID');

  return httpGet(
    HYW_API + '/api/music/url',
    { source: platform, songId: songId, quality: quality },
    {
      'X-Script-Version': 'HYWmusic_beta',
      'X-Card-Key': HYW_CARD_KEY
    },
    12000
  ).then(function (body) {
    if (!body || typeof body !== 'object') throw new Error('HYWmusic响应异常');
    if (body.code !== 200) throw new Error('HYWmusic: ' + (body.msg || '获取失败'));
    return body.url || (body.data && body.data.url);
  }).then(function (resultUrl) {
    if (!resultUrl) throw new Error('HYWmusic未返回URL');
    return resultUrl;
  });
}

// --- 8.14 汽水VIP (网易云/QQ平台，可选) ---
function qishuiGetUrl(songInfo, quality) {
  var songId = getSongId(songInfo);
  if (!songId) throw new Error('汽水VIP缺少歌曲ID');
  var q = '128k';

  // 将标准音质映射为汽水API参数
  switch (quality) {
    case 'flac24bit':
    case 'flac': q = 'lossless'; break;
    case '320k': q = 'exhigh'; break;
    default: q = 'standard'; break;
  }

  function tryApi(url) {
    return httpGet(url, { act: 'song', id: songId, quality: q }, {}, 15000).then(function (body) {
      var data = body;
      if (Array.isArray(data && data.data)) data = data.data[0] || data;
      else if (data && data.data) data = data.data;
      if (!data || !data.url) throw new Error('汽水VIP未返回URL');
      return String(data.url);
    });
  }

  return tryApi(QISHUI_API).catch(function () {
    return tryApi(QISHUI_API_HTTP);
  });
}

// --- 8.15 聚合API（POST 代理接口，使用独立 /kg 端点） ---
function juheGetUrl(platform, songInfo, quality) {
  if (!JUHE_API) throw new Error('聚合API未配置');
  var songId = getSongId(songInfo);
  if (!songId) throw new Error('聚合API缺少歌曲ID');

  return httpRequest(JUHE_API + '/' + platform, {
    method: 'POST',
    timeout: 12000,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'musicUrl',
      source: platform,
      info: { musicInfo: songInfo, type: quality }
    })
  }).then(function (res) {
    var body = typeof res.body === 'string' ? JSON.parse(res.body) : res.body;
    if (body && body.code === 200 && body.data && body.data.url) {
      return body.data.url;
    }
    // 支持 303 重定向模式
    if (body && body.code === 303 && body.data) {
      var redirectInfo = typeof body.data === 'string' ? JSON.parse(body.data) : body.data;
      if (redirectInfo && redirectInfo.request && redirectInfo.response) {
        var req = redirectInfo.request;
        var resp = redirectInfo.response;
        return httpRequest(encodeURI(req.url), req.options || {}).then(function (respResult) {
          var respBody = respResult.body;
          if (typeof respBody === 'string' && (respBody.startsWith('{') || respBody.startsWith('['))) {
            try { respBody = JSON.parse(respBody); } catch (e) {}
          }
          var checkOk = true;
          if (resp.check && resp.check.key && Array.isArray(resp.check.key)) {
            var cursor = respBody;
            for (var ci = 0; ci < resp.check.key.length; ci++) {
              if (cursor && cursor[resp.check.key[ci]]) { cursor = cursor[resp.check.key[ci]]; }
              else { checkOk = false; break; }
            }
            if (checkOk && cursor !== resp.check.value) checkOk = false;
          }
          if (checkOk && resp.url && Array.isArray(resp.url.key)) {
            var urlCursor = respBody;
            for (var ui = 0; ui < resp.url.key.length; ui++) {
              if (urlCursor && urlCursor[resp.url.key[ui]]) { urlCursor = urlCursor[resp.url.key[ui]]; }
              else { checkOk = false; break; }
            }
            if (checkOk && typeof urlCursor === 'string' && urlCursor.indexOf('http') === 0) return urlCursor;
          }
          throw new Error('聚合API 303模式失败');
        });
      }
    }
    throw new Error('聚合API: ' + (body && body.msg || '获取失败'));
  });
}

// --- 8.16 星海备用搜索接口（zrcdy，搜索式回退，支持 kg/tx/mg） ---
function zrcdyGetUrl(platform, songInfo, quality) {
  if (!ZRCDY_API) throw new Error('zrcdy未配置');
  var name = songInfo.name || '';
  var singer = songInfo.singer || '';
  if (!name) throw new Error('zrcdy需要歌曲名');

  var backupSourceMap = { kg: 'kg', tx: 'qq', mg: 'migu' };
  var backupSource = backupSourceMap[platform];
  if (!backupSource) throw new Error('zrcdy不支持: ' + platform);

  var keywords = buildSearchKeywords(songInfo);

  function searchKeyword(index) {
    if (index >= keywords.length) return Promise.reject(new Error('zrcdy所有搜索词失败'));
    var kw = keywords[index];
    var searchUrl = ZRCDY_API + '?source=' + backupSource + '&msg=' + encodeURIComponent(kw.keyword) + '&n=0&g=10';
    return httpGet(searchUrl, {}, {}, 12000).then(function (body) {
      if (!body || body.code !== 200 || !body.data || !body.data.songs || !body.data.songs.length) {
        throw new Error('zrcdy搜索无结果');
      }
      var songs = body.data.songs;
      var bestN = 1;
      if (kw.strict && singer) {
        var bestScore = -1;
        for (var si = 0; si < songs.length; si++) {
          var sName = songs[si].title || songs[si].name || '';
          var sSinger = songs[si].singer || songs[si].author || '';
          var nScore = (cleanText(sName).indexOf(cleanText(name)) >= 0 || cleanText(name).indexOf(cleanText(sName)) >= 0) ? 0.6 : 0;
          var sScore = (cleanText(sSinger).indexOf(cleanText(singer)) >= 0 || cleanText(singer).indexOf(cleanText(sSinger)) >= 0) ? 0.4 : 0;
          var total = nScore + sScore;
          if (total > bestScore) { bestScore = total; bestN = si + 1; }
        }
        if (bestScore < 0.3) throw new Error('zrcdy歌曲匹配度低');
      }

      var qMap = { '128k': '128', '192k': '192', '320k': '320', 'flac': 'flac', 'flac24bit': 'flac' };
      var apiQuality = qMap[quality] || '320';
      var detailUrl = ZRCDY_API + '?source=' + backupSource + '&msg=' + encodeURIComponent(kw.keyword) + '&n=' + bestN + '&quality=' + apiQuality;
      return httpGet(detailUrl, {}, {}, 12000).then(function (detailBody) {
        if (!detailBody || detailBody.code !== 200) throw new Error('zrcdy获取详情失败');
        var data = detailBody.data;
        var musicUrl = (data && (data.play_url || data.music_url || data.url || data.musicurl)) || '';
        if (!musicUrl) throw new Error('zrcdy未返回URL');
        return musicUrl;
      });
    }).catch(function () {
      return searchKeyword(index + 1);
    });
  }

  return searchKeyword(0);
}

// ==================== 回退链定义 ====================

// 每个平台一条回退链，按优先级排列
// required: 必选源始终在链中；false为可选源，未配置时过滤掉
var CHAIN_TEMPLATES = {
  wy: [
    { name: 'CHKSZ',      fn: function (si, q) { return chkszGetUrl(si, q); },              required: true },
    { name: '星海主',      fn: function (si, q) { return xinghaiMainGetUrl('wy', si, q); },  required: true },
    { name: '溯音163',     fn: function (si, q) { return suyin163GetUrl(si); },              required: true },
    { name: '长青SVIP',    fn: function (si, q) { return changqingGetUrl('wy', si, q); },    required: true },
    { name: '收集聚合',    fn: function (si, q) { return shoujiGetUrl('wy', si, q); },       required: true },
    { name: '念心SVIP',    fn: function (si, q) { return nianxinGetUrl('wy', si, q); },      required: true },
    { name: '星海备',      fn: function (si, q) { return xinghaiBackupGetUrl('wy', si, q); }, required: true },
    { name: 'Huibq',       fn: function (si, q) { return huibqGetUrl('wy', si, q); },        required: false },
    { name: 'HYWmusic',    fn: function (si, q) { return hywGetUrl('wy', si, q); },          required: false },
    { name: 'fish-music',  fn: function (si, q) { return fishGetUrl('wy', si, q); },         required: false },
    { name: '汽水VIP',     fn: function (si, q) { return qishuiGetUrl(si, q); },             required: false }
  ],
  tx: [
    { name: '溯音QQ',      fn: function (si, q) { return suyinQQGetUrl(si, q); },            required: true },
    { name: '星海主',      fn: function (si, q) { return xinghaiMainGetUrl('tx', si, q); },  required: true },
    { name: '长青SVIP',    fn: function (si, q) { return changqingGetUrl('tx', si, q); },    required: true },
    { name: '收集聚合',    fn: function (si, q) { return shoujiGetUrl('tx', si, q); },       required: true },
    { name: '念心SVIP',    fn: function (si, q) { return nianxinGetUrl('tx', si, q); },      required: true },
    { name: '星海备',      fn: function (si, q) { return xinghaiBackupGetUrl('tx', si, q); }, required: true },
    { name: 'Huibq',       fn: function (si, q) { return huibqGetUrl('tx', si, q); },        required: false },
    { name: 'HYWmusic',    fn: function (si, q) { return hywGetUrl('tx', si, q); },          required: false },
    { name: 'fish-music',  fn: function (si, q) { return fishGetUrl('tx', si, q); },         required: false },
    { name: '汽水VIP',     fn: function (si, q) { return qishuiGetUrl(si, q); },             required: false }
  ],
  kw: [
    { name: '星海主',      fn: function (si, q) { return xinghaiMainGetUrl('kw', si, q); },  required: true },
    { name: '溯音酷我',    fn: function (si, q) { return suyinKwGetUrl(si, q); },            required: true },
    { name: '长青SVIP',    fn: function (si, q) { return changqingGetUrl('kw', si, q); },    required: true },
    { name: '收集聚合',    fn: function (si, q) { return shoujiGetUrl('kw', si, q); },       required: true },
    { name: '念心SVIP',    fn: function (si, q) { return nianxinGetUrl('kw', si, q); },      required: true },
    { name: '星海备',      fn: function (si, q) { return xinghaiBackupGetUrl('kw', si, q); }, required: true },
    { name: 'Huibq',       fn: function (si, q) { return huibqGetUrl('kw', si, q); },        required: false },
    { name: 'HYWmusic',    fn: function (si, q) { return hywGetUrl('kw', si, q); },          required: false },
    { name: 'fish-music',  fn: function (si, q) { return fishGetUrl('kw', si, q); },         required: false }
  ],
  kg: [
    { name: '聚合API',     fn: function (si, q) { return juheGetUrl('kg', si, q); },         required: true },
    { name: '长青SVIP',    fn: function (si, q) { return changqingGetUrl('kg', si, q); },    required: true },
    { name: 'zrcdy备用',   fn: function (si, q) { return zrcdyGetUrl('kg', si, q); },        required: true },
    { name: '念心SVIP',    fn: function (si, q) { return nianxinGetUrl('kg', si, q); },      required: true },
    { name: '星海主',      fn: function (si, q) { return xinghaiMainGetUrl('kg', si, q); },  required: true },
    { name: '星海备',      fn: function (si, q) { return xinghaiBackupGetUrl('kg', si, q); }, required: true },
    { name: 'Huibq',       fn: function (si, q) { return huibqGetUrl('kg', si, q); },        required: false },
    { name: 'HYWmusic',    fn: function (si, q) { return hywGetUrl('kg', si, q); },          required: false },
    { name: 'fish-music',  fn: function (si, q) { return fishGetUrl('kg', si, q); },         required: false }
  ],
  mg: [
    { name: '星海主',      fn: function (si, q) { return xinghaiMainGetUrl('mg', si, q); },  required: true },
    { name: '溯音咪咕',    fn: function (si, q) { return suyinMgGetUrl(si); },               required: true },
    { name: '长青SVIP',    fn: function (si, q) { return changqingGetUrl('mg', si, q); },    required: true },
    { name: '念心SVIP',    fn: function (si, q) { return nianxinGetUrl('mg', si, q); },      required: true },
    { name: '星海备',      fn: function (si, q) { return xinghaiBackupGetUrl('mg', si, q); }, required: true },
    { name: 'Huibq',       fn: function (si, q) { return huibqGetUrl('mg', si, q); },        required: false },
    { name: 'HYWmusic',    fn: function (si, q) { return hywGetUrl('mg', si, q); },          required: false },
    { name: 'fish-music',  fn: function (si, q) { return fishGetUrl('mg', si, q); },         required: false }
  ]
};

// 动态构建回退链（过滤未配置的可选源）
function buildChain(platform) {
  var template = CHAIN_TEMPLATES[platform];
  if (!template) return [];

  return template.filter(function (handler) {
    if (handler.required) return true;
    if (handler.name === 'Huibq') return !!(HUIBQ_API && HUIBQ_KEY);
    if (handler.name === 'HYWmusic') return !!HYW_API;
    if (handler.name === 'fish-music') return !!FISH_API;
    if (handler.name === '汽水VIP') return !!QISHUI_API;
    return false;
  });
}

// ==================== 核心回退引擎 ====================

function getUrlWithFallback(platform, songInfo, quality) {
  var chain = buildChain(platform);
  if (!chain.length) return Promise.reject(new Error('无可用回退链: ' + platform));

  // 检查缓存
  var cacheKey = 'url_' + platform + '_' + getSongId(songInfo) + '_' + quality;
  var cached = cacheGet(cacheKey);
  if (cached) return Promise.resolve(cached);

  var errors = [];
  var startTime = Date.now();

  // Phase 1: 前N个源并发竞速（kg平台全部并发，其他平台前3个）
  function phase1() {
    var n = (platform === 'kg') ? chain.length : Math.min(3, chain.length);
    var concurrent = chain.slice(0, n);
    var promises = concurrent.map(function (handler) {
      return handler.fn(songInfo, quality).then(function (url) {
        var validUrl = validateUrl(url, handler.name);
        return deepValidateUrl(validUrl, handler.name);
      }).then(function (url) {
        // 返回带源名称的包装对象，用于 promise.any 竞速识别
        return { url: url, name: handler.name };
      });
    });

    // 使用 Promise.any 竞速
    return Promise.any(promises).then(function (result) {
      var url = result.url;
      var name = result.name;
      cacheSet(cacheKey, url);
      var totalMs = Date.now() - startTime;
      sendLog(platform, name, totalMs);
      return url;
    }).catch(function (e) {
      if (e && e.errors) {
        e.errors.forEach(function (err) { errors.push(err.message); });
      } else if (e) {
        errors.push(e.message || String(e));
      }
      return null; // 全部失败，进入 Phase 2
    });
  }

  // Phase 2: 顺序尝试剩余源（kg平台已全部并发，无剩余）
  function phase2() {
    var offset = (platform === 'kg') ? chain.length : Math.min(3, chain.length);
    var remaining = chain.slice(offset);
    if (!remaining.length) return Promise.reject(new Error('所有音源均失败: ' + errors.join('; ')));

    function tryNext(index) {
      if (index >= remaining.length) {
        return Promise.reject(new Error('所有音源均失败: ' + errors.join('; ')));
      }
      var handler = remaining[index];
      return handler.fn(songInfo, quality).then(function (url) {
        var validUrl = validateUrl(url, handler.name);
        return deepValidateUrl(validUrl, handler.name);
      }).then(function (url) {
        cacheSet(cacheKey, url);
        var totalMs = Date.now() - startTime;
        sendLog(platform, handler.name, totalMs);
        return url;
      }).catch(function (e) {
        errors.push(handler.name + ': ' + (e.message || String(e)));
        return tryNext(index + 1);
      });
    }

    return tryNext(0);
  }

  return phase1().then(function (url) {
    if (url) return url;
    return phase2();
  });
}

// ==================== 更新检查 ====================

function checkUpdate() {
  if (!VERSION_CHECK_URL) return;
  httpGet(VERSION_CHECK_URL, {}, {}, 8000).then(function (body) {
    var remoteVersion = body && body.version;
    var localVersion = currentScriptInfo.version || '1.0.0';
    if (remoteVersion && remoteVersion !== localVersion) {
      var log = body.log || ('新版本 ' + remoteVersion + ' 可用，请更新音源脚本');
      var updateUrl = body.updateUrl || '';
      var alertData = { log: log.substring(0, 1024) };
      if (updateUrl) alertData.updateUrl = updateUrl.substring(0, 1024);
      send(EVENT_NAMES.updateAlert, alertData);
    }
  }).catch(function () {
    // 更新检查失败，静默处理
  });
}

// ==================== 事件注册与初始化 ====================

// 监听 request 事件
on(EVENT_NAMES.request, function (handler) {
  return new Promise(function (resolve, reject) {
    var action = handler.action;
    var source = handler.source;
    var info = handler.info;

    // 仅处理 musicUrl action（符合 LX Music 官方规范）
    if (action !== 'musicUrl') {
      return reject(new Error('action not support'));
    }

    if (!info || !info.musicInfo) {
      return reject(new Error('请求参数不完整'));
    }

    var quality = info.type || '128k';

    getUrlWithFallback(source, info.musicInfo, quality)
      .then(function (url) { resolve(url); })
      .catch(function (err) { reject(err); });
  });
});

// 构建音源配置（严格符合官方规范）
var sourceConfig = {};

Object.keys(PLATFORM_QUALITIES).forEach(function (platform) {
  sourceConfig[platform] = {
    name: PLATFORM_NAMES[platform],
    type: 'music',
    actions: ['musicUrl'],
    qualitys: PLATFORM_QUALITIES[platform]
  };
});

// 发送初始化事件
send(EVENT_NAMES.inited, {
  sources: sourceConfig
});

// 启动更新检查（延迟以避免阻塞初始化）
setTimeout(function () {
  checkUpdate();
}, 3000);

console.log('[西瓜聚合源] v1.40 已就绪 - 聚合星海/溯音/CHKSZ/长青/念心/Huibq/HYW/fish/收集/汽水VIP 共10+后端，覆盖wy/tx/kw/kg/mg五大平台');

/* ===== END xigua ===== */
    },
  },
  {
    id: "anne",
    name: "安妮独家",
    fn: function (globalThis, document) {
/* ===== BEGIN anne (安妮独家) ===== */
/*!
 * @name 安妮独家音源
 * @description 公益api收集整理by电狗，QQ群912385038
 * @version v5
 * @author 
 */

const CHANGQING_API = "https://musicserver.haitangw.cc/v1/music/resolve-url"
const CHANGQING_QUALITY_MAP = {
    "kg": {
        "128k": "standard",
        "320k": "exhigh",
        "flac": "lossless",
        "flac24bit": "hires",
        "atmos": "atmos",
        "master": "clear"
    },
    "tx": {
        "128k": "standard",
        "320k": "exhigh",
        "flac": "lossless",
        "flac24bit": "lossless",
        "hires": "lossless"
    }
}

const QUALITY_MAP_KW = {
    "128k": "128kmp3",
    "320k": "320kmp3",
    "flac": "2000kflac",
    "flac24bit": "4000kflac"
}
const API_CONFIG_KW = {
    baseUrl: "http://nmobi.kuwo.cn/mobi.s",
    source: "kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk"
}

const NETEASE_API_URL = "https://c.wwwweb.top/music/url"
const NETEASE_LEVEL_MAP = {
    "128k": "128k",
    "192k": "128k",
    "320k": "320k",
    "flac": "flac",
    "flac24bit": "flac24bit",
    "hires": "hires",
    "jyeffect": "hires",
    "sky": "atmos",
    "jymaster": "master"
}

const MUSIC_QUALITY = {
    "kg": ["128k", "320k", "flac", "flac24bit", "atmos", "master"],
    "tx": ["128k", "320k", "flac", "flac24bit", "hires"],
    "kw": ["128k", "320k", "flac", "flac24bit"],
    "wy": ["128k", "192k", "320k", "flac", "flac24bit", "hires", "jyeffect", "sky", "jymaster"]
}

const {EVENT_NAMES, request, on, send, env, version} = globalThis.lx

const httpFetch = (url, options) => {
    return new Promise((resolve, reject) => {
        request(url, options, (err, resp, body) => {
            if (err) return reject(err)
            resp.body = body
            resolve(resp)
        })
    })
}

const getKugouUrl = async (musicInfo, quality) => {
    const hash = musicInfo.SQFileHash || musicInfo.HQFileHash || musicInfo.FileHash || musicInfo.hash || musicInfo.songmid
    if (!hash) throw new Error("无法找到歌曲标识符")

    const level = CHANGQING_QUALITY_MAP.kg[quality] || "lossless"

    // 长青SVIP解析接口 - POST JSON
    const resp = await httpFetch(CHANGQING_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36",
            "Accept": "application/json"
        },
        body: {
            source: "kg",
            rid: hash,
            level: level
        },
        timeout: 8000
    })

    const body = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
    if (body.code === 0 && body.data?.url) {
        return body.data.url
    }
    throw new Error(body.message || `获取失败 (code: ${body.code})`)
}

const getQQUrl = async (musicInfo, quality) => {
    const songMid = musicInfo.songmid
    if (!songMid) throw new Error("缺少songmid")

    const level = CHANGQING_QUALITY_MAP.tx[quality] || "lossless"

    // 长青SVIP解析接口 - POST JSON
    const resp = await httpFetch(CHANGQING_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36",
            "Accept": "application/json"
        },
        body: {
            source: "tx",
            rid: songMid,
            level: level
        },
        timeout: 8000
    })

    const body = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
    if (body.code === 0 && body.data?.url) {
        return body.data.url
    }
    throw new Error(body.message || `获取失败 (code: ${body.code})`)
}

const getKWUrl = async (musicInfo, quality) => {
    const rid = musicInfo.rid || musicInfo.hash || musicInfo.songId || musicInfo.id || musicInfo.songmid
    if (!rid) throw new Error("缺少歌曲ID")
    const br = QUALITY_MAP_KW[quality]
    if (!br) throw new Error("不支持的音质")
    const params = {
        f: "web",
        user: "0",
        source: API_CONFIG_KW.source,
        type: "convert_url_with_sign",
        rid: rid,
        br: br
    }
    const queryString = Object.keys(params).map(k => `${k}=${encodeURIComponent(params[k])}`).join("&")
    const url = `${API_CONFIG_KW.baseUrl}?${queryString}`
    const resp = await httpFetch(url, {
        method: "GET",
        timeout: 15000,
        headers: { "User-Agent": "Mozilla/5.0 (Linux; Android) AppleWebKit/537.36" }
    })
    const body = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
    if (body.code === 200 && body.data?.url) {
        return body.data.url
    }
    throw new Error(body.msg || `获取失败 (code: ${body.code})`)
}

const getWyUrl = async (musicInfo, quality) => {
    const songId = musicInfo.songmid || musicInfo.id || musicInfo.hash
    if (!songId) throw new Error("缺少歌曲ID")
    const level = NETEASE_LEVEL_MAP[quality] || "flac"
    const requestResp = await httpFetch(NETEASE_API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "User-Agent": `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
        },
        body: {
            source: "wy",
            musicId: songId,
            quality: level,
        },
        follow_max: 5,
    })
    const {body} = requestResp
    if (!body || isNaN(Number(body.code))) throw new Error("unknow error")
    switch (body.code) {
        case 200:
            return body.url
        case 403:
            throw new Error("鉴权失败")
        case 429:
            throw new Error("请求过速")
        case 500:
            throw new Error(`获取URL失败, ${body.message ?? "未知错误"}`)
        default:
            throw new Error(body.message ?? "未知错误")
    }
}

const handleRequest = async (source, musicInfo, quality) => {
    if (source === "kg" || source === "kugou") {
        return await getKugouUrl(musicInfo, quality)
    }
    if (source === "tx") {
        return await getQQUrl(musicInfo, quality)
    }
    if (source === "kw") {
        return await getKWUrl(musicInfo, quality)
    }
    if (source === "wy") {
        return await getWyUrl(musicInfo, quality)
    }
    throw new Error("不支持的音源")
}

const sources = {}
Object.keys(MUSIC_QUALITY).forEach(key => {
    sources[key] = {
        name: key,
        type: "music",
        actions: ["musicUrl"],
        qualitys: MUSIC_QUALITY[key]
    }
})

on(EVENT_NAMES.request, ({action, source, info}) => {
    if (action === "musicUrl") {
        return handleRequest(source, info.musicInfo, info.type)
            .then(data => Promise.resolve(data))
            .catch(err => {
                console.error("[音源错误]", err.message)
                return Promise.reject(err)
            })
    }
    return Promise.reject("不支持的操作")
})

send(EVENT_NAMES.inited, {
    status: true,
    openDevTools: false,
    sources: sources
})

/* ===== END anne ===== */
    },
  },
  {
    id: "nya",
    name: "nya",
    fn: function (globalThis, document) {
/* ===== BEGIN nya (nya) ===== */
/*!
 * @name 示例音源
 * @description Nya~
 * @version 0.0.1
 * @author 
 * @repository https://github.com/lxmusics/lx-music-api-server
 */

// 是否开启开发模式
const DEV_ENABLE = false
// 服务端地址
const API_URL = "http://103.40.13.21:9866"
// 服务端配置的请求key
const API_KEY = "nya"
// 音质配置(key为音源名称,不要乱填.如果你账号为VIP可以填写到hires)
// 全部的支持值: ['128k', '320k', 'flac', 'flac24bit']
const MUSIC_QUALITY = JSON.parse('{"kw":["128k","320k","flac","flac24bit"],"kg":["128k"],"tx":["128k","320k","flac","flac24bit"],"wy":["128k","320k","flac","flac24bit"],"mg":["128k"]}')
// 音源配置(默认为自动生成,可以修改为手动)
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

/**
 * 下面的东西就不要修改了
 */
const { EVENT_NAMES, request, on, send, utils, env, version } = globalThis.lx

/**
 * URL请求
 *
 * @param {string} url - 请求的地址
 * @param {object} options - 请求的配置文件
 * @return {Promise} 携带响应体的Promise对象
 */
const httpFetch = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    console.log('--- start --- ' + url)
    request(url, options, (err, resp) => {
      if (err) return reject(err)
      console.log('API Response: ', resp)
      resolve(resp)
    })
  })
}

/**
 * 
 * @param {string} source - 音源
 * @param {object} musicInfo - 歌曲信息
 * @param {string} quality - 音质
 * @returns {Promise<string>} - 歌曲播放链接
 * @throws {Error} - 错误消息
 */
const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const songId = musicInfo.hash ?? musicInfo.songmid

  const request = await httpFetch(`${API_URL}/url/${source}/${songId}/${quality}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
      'X-Request-Key': API_KEY,
    },
    follow_max: 5,
  })
  const { body } = request

  if (!body || isNaN(Number(body.code))) throw new Error('unknow error')
  if (env != 'mobile') console.groupEnd()
  switch (body.code) {
    case 0:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) success, URL: ${body.data}`)
      return body.data
    case 1:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed: ip被封禁`)
      throw new Error('block ip')
    case 2:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, ${body.msg}`)
      throw new Error('get music url failed')
    case 4:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 远程服务器错误`)
      throw new Error('internal server error')
    case 5:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 请求过于频繁，请休息一下吧`)
      throw new Error('too many requests')
    case 6:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 请求参数错误`)
      throw new Error('param error')
    default:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, ${body.msg ? body.msg : 'unknow error'}`)
      throw new Error(body.msg ?? 'unknow error')
  }
}

// 生成歌曲信息
const musicSources = {}
MUSIC_SOURCE.forEach(item => {
  musicSources[item] = {
    name: item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

// 监听 LX Music 请求事件
on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      if (env != 'mobile') {
        console.group(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      } else {
        console.log(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      }
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    default:
      console.error(`action(${action}) not support`)
      return Promise.reject('action not support')
  }
})

// 向 LX Music 发送初始化成功事件
send(EVENT_NAMES.inited, { status: true, openDevTools: DEV_ENABLE, sources: musicSources })

/* ===== END nya ===== */
    },
  },
  {
    id: "wuming",
    name: "無名",
    fn: function (globalThis, document) {
/* ===== BEGIN wuming (無名) ===== */
/*!
 * @name 無名
 * @description 不惊扰别人的宁静，就是慈悲；不伤害别人的自尊，就是善良 无云控，纯本地
 * @version v0.0.3
 * @author helloplhm-qwq
 *
 *
 */(()=>{"use strict";const{EVENT_NAMES:e,on:r,send:t,request:n,utils:o,version:a}=globalThis.lx,s={buffer:{from:o.buffer.from,bufToString:o.buffer.bufToString},crypto:{aesEncrypt:o.crypto.aesEncrypt,md5:o.crypto.md5,randomBytes:o.crypto.randomBytes,rsaEncrypt:o.crypto.rsaEncrypt}},l={"128k":"128kmp3","320k":"320kmp3",flac:"2000kflac",flac24bit:"4000kflac"},d=e=>s.crypto.md5(e);var i,A,u,p;i=e=>(""+e).replace(/[^\d.]+/g,e=>"."+(e.replace(/[\W_]+/,"").toUpperCase().charCodeAt(0)-65536)+".").replace(/(?:\.0+)*(\.-\d+(?:\.\d+)?)\.*$/g,"$1").split(".");function E(t,o=""){const i=Object.keys(t).sort();let a="";return i.forEach((e,r)=>{a+=e+"="+t[e],r!=i.length-1&&(a+=o)}),a}const m={"128k":0,"320k":1,flac:2},D={"128k":"standard","320k":"exhigh",flac:"lossless",flac24bit:"hires"},f=(e,r)=>{var t,o,i=`nobody${e="/"+e}use${text}md5forencrypt`,i=d(i),e=`${e}-${c}-${text}-${c}-`+i;return{params:(i=e,e="e82ckenh8dichen8",t="",o="aes-128-ecb",a||(o=o.split("-").pop()),i=s.crypto.aesEncrypt(i,o,e,t),(a?s.buffer.bufToString(i,"hex"):[...new Uint8Array(i)].map(e=>e.toString(16).padStart(2,"0")).join("")).toUpperCase())}},B={"128k":"PQ","320k":"HQ",flac:"SQ",flac24bit:"ZQ"},C={kw:{info:{name:"酷我音乐",type:"music",actions:["musicUrl"],qualitys:["128k","320k","flac","flac24bit"]},async musicUrl({songmid:e},r){const i=`https://nmobi.kuwo.cn/mobi.s?f=web&source=kwplayer_ar_1.1.9_oppo_118980_320.apk&type=convert_url_with_sign&rid=${e}&br=`+(r=l[r]);return new Promise((t,o)=>{n(i,{method:"GET",headers:{"User-Agent":"okhttp/4.10.0"}},(e,r)=>e?o(e):200!=r.body.code||0==r.body.data.bitrate?o(new Error("failed")):void t(r.body.data.url.split("?")[0]))})}},kg:{info:{name:"酷狗音乐",type:"music",actions:["musicUrl"],qualitys:["128k"]},musicUrl({hash:i,albumId:a},e){return new Promise((t,o)=>{var e=d(i+"57ae12eb6890223e355ccfcb74edf70d10051234560"),e={album_id:a,userid:0,area_code:1,hash:i,module:"",mid:123456,appid:"1005",ssa_flag:"is_fromtrack",clientver:"10086",vipType:6,ptype:0,token:"",auth:"",mtype:0,album_audio_id:0,behavior:"play",clienttime:Math.floor(Date.now()/1e3),pid:2,key:e,dfid:"-",pidversion:3001,quality:"128"},r=d("OIlwieks28dk2k092lksi2UIkp"+E(e)+"OIlwieks28dk2k092lksi2UIkp"),e="https://gateway.kugou.com/v5/url?"+E(e,"&")+"&signature="+r;n(e,{method:"GET",headers:{"User-Agent":"Android712-AndroidPhone-8983-18-0-NetMusic-wifi","KG-THash":"3e5ec6b","KG-Rec":"1","KG-RC":"1","x-router":"tracker.kugou.com"}},(e,r)=>{return e?o(e):1!==(e=r.body).status?o(new Error(e.err_code)):void t(r.body.url[0])})})}},tx:{info:{name:"企鹅音乐",type:"music",actions:["musicUrl"],qualitys:["128k","320k","flac"]},musicUrl({songmid:e},r){return new Promise((t,o)=>{n("https://md.khkj.xyz/qq/?type=song",{method:"POST",headers:{"User-Agent":"Mozilla/5.0 (Linux; Android 10; NOH-AN01 Build/HUAWEINOH-AN01; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/88.0.4324.93 Mobile Safari/537.36 uni-app Html5Plus/1.0 (Immersed/36.0)",Connection:"Keep-Alive","Accept-Encoding":"gzip","Content-Type":"application/x-www-form-urlencoded",DNT:"1","Sec-GPC":"1"},body:"mid="+e+"&pmid="+e+"&q="+m[r]},(e,r)=>{return console.log(JSON.stringify(r.body,"","  ")),e?o("failed"):(e=r.body.data,200==r.body.code&&e.purl?void t(e.purl):o(new Error("failed")))})})}},wy:{info:{name:"网易音乐",type:"music",actions:["musicUrl"],qualitys:["128k","320k","flac","flac24bit"]},musicUrl({songmid:e},r){r=D[r];r="api/song/enhance/player/url/v1";JSON.stringify([e]);const i=f(r);return new Promise((t,o)=>{n("https://interface.music.163.com/eapi/song/enhance/player/url/v1",{method:"POST",form:i,headers:{cookie:"EVNSM=1.0.0; versioncode=9000025; buildver=240205104600; ntes_kaola_ad=1; mobilename=sukiseki; osver=13; MUSIC_U=00C0AB8A13333D8FE277B703A2CFBBE280982A63BCFAE1D947FC3C53C5A069A56D333FE23DD3FFB95C10F811493A4070519F5A0511EBE5F2C032BF6E1F7508803007439BE7625982E5DCC0F9AEA729EE9A0084994199221E1159F0D7D63F26D2321C1AC656B9B219A9C19B0A19107EC4EA492A07896BCE24A05002646926C3A628AC6014EDF1B53946766EE920C57FCD74BF6E2B336B843B1B1E11D78DB53472AFB2CBBB6644D8BD9BE5B72CD70E699B4E63356A13DD1B9D99C40EA784FF163D3CA0F50377D738E9A07604D9C0205FB3227C55D2644E538226DA1D2770BD81CA7C90C4632A01FD837E6EA0D8E7B46086AB762C40B5257BE231552163CDAA8A24DE5DE490CFD33A401D890A73D7ACB7062F533824A42480B3772D4564718629D8B64014D8B2C2E8A46F8FE8A7DA698DAA39C9931007AE795485D1EC49C4B66BC26A47D66C0E455697B1350140DC334191DB4D3EB22EA55B25869A421F90480C64F55E0912BCB766D14BC05E8AA5C487A197AF4D3855D06710C91BE28281A00E20DF; os=android; channel=bubugao1; appver=9.0.25; packageType=release"}},(e,r)=>{return e?o(e):({url:e,freeTrialInfo:r}=r.body.data[0],!e||r?o(new Error("failed")):void t(e))})})}},mg:{info:{name:"咪咕音乐",type:"music",actions:["musicUrl"],qualitys:["128k","320k","flac","flac24bit"]},musicUrl(e,r){r=B[r],console.log(e);const t=`https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4?netType=01&resourceType=E&songId=${e.copyrightId}&toneFlag=`+r;return new Promise((o,i)=>{console.log(r),n(t,{method:"GET",headers:{channel:"014000D",token:"848401000134020058524459344E544130526A4932517A55344D7A56434E55453240687474703A2F2F70617373706F72742E6D6967752E636E2F6E303030312F4062393662376634326336326434303935393366666433366434313939393033300300040298EAFB0400063232303032340500164D4759355A4463784D324E684E4449324F57566B4E51FF0020795263B9A333A4580E13DD7F28820A8B9788F30062F6025FA08BF10CC5A8AA04",aversionid:"DF94898993A5A28A64968A9FD0ADA0749397878BC39DD7BC68C584A1BAAFC96EC5938D8D8ED1A490949A8F9EB680997296DFD0D391D6ABBC69928AD0B57D99779CC8B88CDDECEE89628F89A1827E986F94978AD392A7A2916A928AA4878199779C"}},(e,r)=>{if(e)return i(e);let t=r.body.data?.url;if(!t)return i(new Error("failed"));t.startsWith("//")&&(t="https:"+t),o(t.replace(/\+/g,"%2B").split("?")[0])})})}}};var y,k,F=globalThis.lx["currentScriptInfo"],b=(r(e.request,({source:e,action:r,info:t})=>{if("musicUrl"===r)return C[e].musicUrl(t.musicInfo,t.type).catch(e=>Promise.reject(e))}),{});for([y,k]of Object.entries(C))b[y]=k.info;if(F&&("無名"!=F.name||"不惊扰别人的宁静，就是慈悲；不伤害别人的自尊，就是善良 无云控，纯本地"!=F.description))throw new Error("请不要修改脚本名字或简介，当然如果你想做那个令人瞧不起的人就请删掉这段代码");t(e.inited,{status:!0,openDevTools:!1,sources:b})})();
/* ===== END wuming ===== */
    },
  },
  {
    id: "zhizun",
    name: "至尊源",
    fn: function (globalThis, document) {
/* ===== BEGIN zhizun (至尊源) ===== */
/*!
 * @name 至尊源
 * @description 孙悟空自定义
 * @version v0.8.4_beta5
 * @author zhizun
 * @repository https://github.com/lxmusics/lx-music-api-server
 */

// 是否开启开发模式
const DEV_ENABLE = false
// 是否开启更新提醒
const UPDATE_ENABLE = false
// 服务端地址
const API_URL = "http://110.42.36.53:1314"
// 服务端配置的请求key
const API_KEY = ``
// 音质配置(key为音源名称,不要乱填.如果你账号为VIP可以填写到hires)
// 全部的支持值: ['128k', '320k', 'flac', 'flac24bit']
const MUSIC_QUALITY = JSON.parse('{"kw":["128k","320k","flac","flac24bit"],"kg":["128k","320k","flac","flac24bit"],"tx":["128k","320k","flac","flac24bit"],"wy":["128k","320k","flac","flac24bit"],"mg":["128k","320k","flac","flac24bit"]}')
// 音源配置(默认为自动生成,可以修改为手动)
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)
MUSIC_SOURCE.push('local')

/**
 * 下面的东西就不要修改了
 */
const { EVENT_NAMES, request, on, send, utils, env, version } = globalThis.lx

// MD5值,用来检查更新
const SCRIPT_MD5 = '66cdb08167edd6bb7a309a645f404309'

/**
 * URL请求
 *
 * @param {string} url - 请求的地址
 * @param {object} options - 请求的配置文件
 * @return {Promise} 携带响应体的Promise对象
 */
const httpFetch = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    console.log('--- start --- ' + url)
    request(url, options, (err, resp) => {
      if (err) return reject(err)
      console.log('API Response: ', resp)
      resolve(resp)
    })
  })
}

/**
 * Encodes the given data to base64.
 *
 * @param {type} data - the data to be encoded
 * @return {string} the base64 encoded string
 */
const handleBase64Encode = (data) => {
  var data = utils.buffer.from(data, 'utf-8')
  return utils.buffer.bufToString(data, 'base64')
}

/**
 * 
 * @param {string} source - 音源
 * @param {object} musicInfo - 歌曲信息
 * @param {string} quality - 音质
 * @returns {Promise<string>} 歌曲播放链接
 * @throws {Error} - 错误消息
 */
const handleGetMusicUrl = async (source, musicInfo, quality) => {
  if (source == 'local') {
    if (!musicInfo.songmid.startsWith('server_')) throw new Error('upsupported local file')
    const songId = musicInfo.songmid
    const requestBody = {
      p: songId.replace('server_', ''),
    }
    var t = 'c'
    var b = handleBase64Encode(JSON.stringify(requestBody)) /* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
    const targetUrl = `${API_URL}/local/${t}?q=${b}`
    const request = await httpFetch(targetUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
        'X-Request-Key': API_KEY,
      },
      follow_max: 5,
    })
    const { body } = request
    if (body.code == 0 && body.data && body.data.file) {
      var t = 'u'
      var b = handleBase64Encode(JSON.stringify(requestBody)) /* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
      return `${API_URL}/local/${t}?q=${b}`
    }
    throw new Error('404 Not Found')
  }

  const songId = musicInfo.hash ?? musicInfo.songmid

  const request = await httpFetch(`${API_URL}/url/${source}/${songId}/${quality}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
      'X-Request-Key': API_KEY,
    },
    follow_max: 5,
  })
  const { body } = request

  if (!body || isNaN(Number(body.code))) throw new Error('unknow error')
  if (env != 'mobile') console.groupEnd()
  switch (body.code) {
    case 0:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) success, URL: ${body.data}`)
      return body.data
    case 1:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed: ip被封禁`)
      throw new Error('block ip')
    case 2:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, ${body.msg}`)
      throw new Error('get music url failed')
    case 4:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 远程服务器错误`)
      throw new Error('internal server error')
    case 5:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 请求过于频繁，请休息一下吧`)
      throw new Error('too many requests')
    case 6:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 请求参数错误`)
      throw new Error('param error')
    default:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, ${body.msg ? body.msg : 'unknow error'}`)
      throw new Error(body.msg ?? 'unknow error')
  }
}

const handleGetMusicPic = async (source, musicInfo) => {
  switch (source) {
    case 'local':
      // 先从服务器检查是否有对应的类型，再响应链接
      if (!musicInfo.songmid.startsWith('server_')) throw new Error('upsupported local file')
      const songId = musicInfo.songmid
      const requestBody = {
        p: songId.replace('server_', ''),
      }
      var t = 'c'
      var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
      const targetUrl = `${API_URL}/local/${t}?q=${b}`
      const request = await httpFetch(targetUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
        },
        follow_max: 5,
      })
      const { body } = request
      if (body.code === 0 && body.data.cover) {
        var t = 'p'
        var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
        return `${API_URL}/local/${t}?q=${b}`
      }
      throw new Error('get music pic failed')
    default:
      throw new Error('action(pic) does not support source(' + source + ')')
  }
}

const handleGetMusicLyric = async (source, musicInfo) => {
  switch (source) {
    case 'local':
      if (!musicInfo.songmid.startsWith('server_')) throw new Error('upsupported local file')
      const songId = musicInfo.songmid
      const requestBody = {
        p: songId.replace('server_', ''),
      }
      var t = 'c'
      var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
      const targetUrl = `${API_URL}/local/${t}?q=${b}`
      const request = await httpFetch(targetUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
        },
        follow_max: 5,
      })
      const { body } = request
      if (body.code === 0 && body.data.lyric) {
        var t = 'l'
        var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
        const request2 = await httpFetch(`${API_URL}/local/${t}?q=${b}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
          },
          follow_max: 5,
        })
        if (request2.body.code === 0) {
          return {
            lyric: request2.body.data ?? "",
            tlyric: "",
            rlyric: "",
            lxlyric: ""
          }
        }
        throw new Error('get music lyric failed')
      }
      throw new Error('get music lyric failed')
    default:
      throw new Error('action(lyric) does not support source(' + source + ')')
  }
}

// 检查源脚本是否有更新
const checkUpdate = async () => {
  const request = await httpFetch(`${API_URL}/script?key=${API_KEY}&checkUpdate=${SCRIPT_MD5}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
    },
  })
  const { body } = request

  if (!body || body.code !== 0) console.log('checkUpdate failed')
  else {
    console.log('checkUpdate success')
    if (body.data != null) {
      globalThis.lx.send(lx.EVENT_NAMES.updateAlert, { log: body.data.updateMsg, updateUrl: body.data.updateUrl })
    }
  }
}

// 生成歌曲信息
const musicSources = {}
MUSIC_SOURCE.forEach(item => {
  musicSources[item] = {
    name: item,
    type: 'music',
    actions: (item == 'local') ? ['musicUrl', 'pic', 'lyric'] : ['musicUrl'],
    qualitys: (item == 'local') ? [] : MUSIC_QUALITY[item],
  }
})

// 监听 LX Music 请求事件
on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      if (env != 'mobile') {
        console.group(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      } else {
        console.log(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      }
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    case 'pic':
      return handleGetMusicPic(source, info.musicInfo)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    case 'lyric':
      return handleGetMusicLyric(source, info.musicInfo)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    default:
      console.error(`action(${action}) not support`)
      return Promise.reject('action not support')
  }
})

// 检查更新
if (UPDATE_ENABLE) checkUpdate()
// 向 LX Music 发送初始化成功事件
send(EVENT_NAMES.inited, { status: true, openDevTools: DEV_ENABLE, sources: musicSources })
/* ===== END zhizun ===== */
    },
  },
  {
    id: "monster",
    name: "monster",
    fn: function (globalThis, document) {
/* ===== BEGIN monster (monster) ===== */
/*!
 * @name monster🐱‍🐉
 * @description 哥斯拉vs大金刚
 * @version v1.5.5
 * @author 哥总
 *
 *
 */
(() => {
    "use strict";
    const {
        EVENT_NAMES: e,
        on: r,
        send: t,
        request: n,
        utils: o,
        version: a
    } = globalThis.lx, s = {
        buffer: {
            from: o.buffer.from,
            bufToString: o.buffer.bufToString
        },
        crypto: {
            aesEncrypt: o.crypto.aesEncrypt,
            md5: o.crypto.md5,
            randomBytes: o.crypto.randomBytes,
            rsaEncrypt: o.crypto.rsaEncrypt
        }
    }, l = {
        "128k": "128kmp3",
        "320k": "320kmp3",
        flac: "2000kflac",
        flac24bit: "4000kflac"
    }, d = e => s.crypto.md5(e);
    var i, A, u, p;
    i = e => ("" + e).replace(/[^\d.]+/g, e => "." + (e.replace(/[\W_]+/, "").toUpperCase().charCodeAt(0) - 65536) + ".").replace(/(?:\.0+)*(\.-\d+(?:\.\d+)?)\.*$/g, "$1").split(".");

    function E(t, o = "") {
        const i = Object.keys(t).sort();
        let a = "";
        return i.forEach((e, r) => {
            a += e + "=" + t[e], r != i.length - 1 && (a += o)
        }), a
    }
    const m = {
            "128k": 0,
            "320k": 1,
            flac: 2
        },
        D = {
            "128k": "standard",
            "320k": "exhigh",
            flac: "lossless",
            flac24bit: "hires"
        },
        f = (e, r) => {
            var t, o, i = `nobody${e="/"+e}use${text}md5forencrypt`,
                i = d(i),
                e = `${e}-${c}-${text}-${c}-` + i;
            return {
                params: (i = e, e = "e82ckenh8dichen8", t = "", o = "aes-128-ecb", a || (o = o.split("-").pop()), i = s.crypto.aesEncrypt(i, o, e, t), (a ? s.buffer.bufToString(i, "hex") : [...new Uint8Array(i)].map(e => e.toString(16).padStart(2, "0")).join("")).toUpperCase())
            }
        },
        B = {
            "128k": "PQ",
            "320k": "HQ",
            flac: "SQ",
            flac24bit: "ZQ"
        },
        C = {
            kw: {
                info: {
                    name: "酷我音乐",
                    type: "music",
                    actions: ["musicUrl"],
                    qualitys: ["128k", "320k", "flac", "flac24bit"]
                },
                async musicUrl({
                    songmid: e
                }, r) {
                    const i = `https://nmobi.kuwo.cn/mobi.s?f=web&source=kwplayer_ar_1.1.9_oppo_118980_320.apk&type=convert_url_with_sign&rid=${e}&br=` + (r = l[r]);
                    return new Promise((t, o) => {
                        n(i, {
                            method: "GET",
                            headers: {
                                "User-Agent": "okhttp/4.10.0"
                            }
                        }, (e, r) => e ? o(e) : 200 != r.body.code || 0 == r.body.data.bitrate ? o(new Error("failed")) : void t(r.body.data.url.split("?")[0]))
                    })
                }
            },
            kg: {
                info: {
                    name: "酷狗音乐",
                    type: "music",
                    actions: ["musicUrl"],
                    qualitys: ["128k"]
                },
                musicUrl({
                    hash: i,
                    albumId: a
                }, e) {
                    return new Promise((t, o) => {
                        var e = d(i + "57ae12eb6890223e355ccfcb74edf70d10051234560"),
                            e = {
                                album_id: a,
                                userid: 0,
                                area_code: 1,
                                hash: i,
                                module: "",
                                mid: 123456,
                                appid: "1005",
                                ssa_flag: "is_fromtrack",
                                clientver: "10086",
                                vipType: 6,
                                ptype: 0,
                                token: "",
                                auth: "",
                                mtype: 0,
                                album_audio_id: 0,
                                behavior: "play",
                                clienttime: Math.floor(Date.now() / 1e3),
                                pid: 2,
                                key: e,
                                dfid: "-",
                                pidversion: 3001,
                                quality: "128"
                            },
                            r = d("OIlwieks28dk2k092lksi2UIkp" + E(e) + "OIlwieks28dk2k092lksi2UIkp"),
                            e = "https://gateway.kugou.com/v5/url?" + E(e, "&") + "&signature=" + r;
                        n(e, {
                            method: "GET",
                            headers: {
                                "User-Agent": "Android712-AndroidPhone-8983-18-0-NetMusic-wifi",
                                "KG-THash": "3e5ec6b",
                                "KG-Rec": "1",
                                "KG-RC": "1",
                                "x-router": "tracker.kugou.com"
                            }
                        }, (e, r) => {
                            return e ? o(e) : 1 !== (e = r.body).status ? o(new Error(e.err_code)) : void t(r.body.url[0])
                        })
                    })
                }
            },
            tx: {
                info: {
                    name: "企鹅音乐",
                    type: "music",
                    actions: ["musicUrl"],
                    qualitys: ["128k", "320k", "flac"]
                },
                musicUrl({
                    songmid: e
                }, r) {
                    return new Promise((t, o) => {
                        n("https://md.khkj.xyz/qq/?type=song", {
                            method: "POST",
                            headers: {
                                "User-Agent": "Mozilla/5.0 (Linux; Android 10; NOH-AN01 Build/HUAWEINOH-AN01; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/88.0.4324.93 Mobile Safari/537.36 uni-app Html5Plus/1.0 (Immersed/36.0)",
                                Connection: "Keep-Alive",
                                "Accept-Encoding": "gzip",
                                "Content-Type": "application/x-www-form-urlencoded",
                                DNT: "1",
                                "Sec-GPC": "1"
                            },
                            body: "mid=" + e + "&pmid=" + e + "&q=" + m[r]
                        }, (e, r) => {
                            return console.log(JSON.stringify(r.body, "", "  ")), e ? o("failed") : (e = r.body.data, 200 == r.body.code && e.purl ? void t(e.purl) : o(new Error("failed")))
                        })
                    })
                }
            },
            wy: {
                info: {
                    name: "网易音乐",
                    type: "music",
                    actions: ["musicUrl"],
                    qualitys: ["128k", "320k", "flac", "flac24bit"]
                },
                musicUrl({
                    songmid: e
                }, r) {
                    r = D[r];
                    r = "api/song/enhance/player/url/v1";
                    JSON.stringify([e]);
                    const i = f(r);
                    return new Promise((t, o) => {
                        n("https://interface.music.163.com/eapi/song/enhance/player/url/v1", {
                            method: "POST",
                            form: i,
                            headers: {
                                cookie: "EVNSM=1.0.0; versioncode=9000025; buildver=240205104600; ntes_kaola_ad=1; mobilename=sukiseki; osver=13; MUSIC_U=00C0AB8A13333D8FE277B703A2CFBBE280982A63BCFAE1D947FC3C53C5A069A56D333FE23DD3FFB95C10F811493A4070519F5A0511EBE5F2C032BF6E1F7508803007439BE7625982E5DCC0F9AEA729EE9A0084994199221E1159F0D7D63F26D2321C1AC656B9B219A9C19B0A19107EC4EA492A07896BCE24A05002646926C3A628AC6014EDF1B53946766EE920C57FCD74BF6E2B336B843B1B1E11D78DB53472AFB2CBBB6644D8BD9BE5B72CD70E699B4E63356A13DD1B9D99C40EA784FF163D3CA0F50377D738E9A07604D9C0205FB3227C55D2644E538226DA1D2770BD81CA7C90C4632A01FD837E6EA0D8E7B46086AB762C40B5257BE231552163CDAA8A24DE5DE490CFD33A401D890A73D7ACB7062F533824A42480B3772D4564718629D8B64014D8B2C2E8A46F8FE8A7DA698DAA39C9931007AE795485D1EC49C4B66BC26A47D66C0E455697B1350140DC334191DB4D3EB22EA55B25869A421F90480C64F55E0912BCB766D14BC05E8AA5C487A197AF4D3855D06710C91BE28281A00E20DF; os=android; channel=bubugao1; appver=9.0.25; packageType=release"
                            }
                        }, (e, r) => {
                            return e ? o(e) : ({
                                url: e,
                                freeTrialInfo: r
                            } = r.body.data[0], !e || r ? o(new Error("failed")) : void t(e))
                        })
                    })
                }
            },
            mg: {
                info: {
                    name: "咪咕音乐",
                    type: "music",
                    actions: ["musicUrl"],
                    qualitys: ["128k", "320k", "flac", "flac24bit"]
                },
                musicUrl(e, r) {
                    r = B[r], console.log(e);
                    const t = `https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4?netType=01&resourceType=E&songId=${e.copyrightId}&toneFlag=` + r;
                    return new Promise((o, i) => {
                        console.log(r), n(t, {
                            method: "GET",
                            headers: {
                                channel: "014000D",
                                token: "848401000134020058524459344E544130526A4932517A55344D7A56434E55453240687474703A2F2F70617373706F72742E6D6967752E636E2F6E303030312F4062393662376634326336326434303935393366666433366434313939393033300300040298EAFB0400063232303032340500164D4759355A4463784D324E684E4449324F57566B4E51FF0020795263B9A333A4580E13DD7F28820A8B9788F30062F6025FA08BF10CC5A8AA04",
                                aversionid: "DF94898993A5A28A64968A9FD0ADA0749397878BC39DD7BC68C584A1BAAFC96EC5938D8D8ED1A490949A8F9EB680997296DFD0D391D6ABBC69928AD0B57D99779CC8B88CDDECEE89628F89A1827E986F94978AD392A7A2916A928AA4878199779C"
                            }
                        }, (e, r) => {
                            if (e) return i(e);
                            let t = r.body.data?.url;
                            if (!t) return i(new Error("failed"));
                            t.startsWith("//") && (t = "https:" + t), o(t.replace(/\+/g, "%2B").split("?")[0])
                        })
                    })
                }
            }
        };
    var y, k, F = globalThis.lx["currentScriptInfo"],
        b = (r(e.request, ({
            source: e,
            action: r,
            info: t
        }) => {
            if ("musicUrl" === r) return C[e].musicUrl(t.musicInfo, t.type).catch(e => Promise.reject(e))
        }), {});
    for ([y, k] of Object.entries(C)) b[y] = k.info;
    t(e.inited, {
        status: !0,
        openDevTools: !1,
        sources: b
    })
})();

/* ===== END monster ===== */
    },
  },
  {
    id: "zicheng",
    name: "梓澄公益",
    fn: function (globalThis, document) {
/* ===== BEGIN zicheng (梓澄公益) ===== */
/*!
 * @name 梓澄公益音源二代
 * @description 摆烂了，随便你们吧，反正这个没有账号
 * @version 1.2.3.4.5
 * @author helloplhm-qwq & Folltoshe
* @repository https://github.com/lxmusics/lx-music-api-server
*/

// 是否开启开发模式
const DEV_ENABLE = false
// 服务端地址
const API_URL = "http://103.239.247.51:9763"
// 服务端配置的请求key
const API_KEY = "114514"
// 音质配置(key为音源名称,不要乱填.如果你账号为VIP可以填写到hires)
// 全部的支持值: ['128k', '320k', 'flac', 'flac24bit']
const MUSIC_QUALITY = JSON.parse('{"kw":["128k","320k","flac"],"kg":["128k"],"tx":["128k"],"wy":["128k"],"mg":["128k"]}')
// 音源配置(默认为自动生成,可以修改为手动)
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

/**
* 下面的东西就不要修改了
*/
const { EVENT_NAMES, request, on, send, utils, env, version } = globalThis.lx

const httpFetch = (url, options = { method: 'GET' }) => {
return new Promise((resolve, reject) => {
console.log('--- start --- ' + url)
request(url, options, (err, resp) => {
if (err) return reject(err)
console.log('API Response: ', resp)
resolve(resp)
})
})
}

const handleGetMusicUrl = async (source, musicInfo, quality) => {
const songId = musicInfo.hash ?? musicInfo.songmid

const request = await httpFetch(`${API_URL}/url/${source}/${songId}/${quality}`, {
method: 'GET',
headers: {
'Content-Type': 'application/json',
'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
'X-Request-Key': API_KEY,
},
})
const { body } = request

if (!body || isNaN(Number(body.code))) throw new Error('unknow error')

switch (body.code) {
case 0:
console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) success, URL: ${body.data}`)
return body.data
case 1:
throw new Error('block ip')
case 2:
throw new Error('get music url failed')
case 4:
throw new Error('internal server error')
case 5:
throw new Error('too many requests')
case 6:
throw new Error('param error')
default:
throw new Error(body.msg ?? 'unknow error')
}
}

const musicSources = {}
MUSIC_SOURCE.forEach(item => {
musicSources[item] = {
name: item,
type: 'music',
actions: ['musicUrl'],
qualitys: MUSIC_QUALITY[item],
}
})

on(EVENT_NAMES.request, ({ action, source, info }) => {
switch (action) {
case 'musicUrl':
if (env != 'mobile') {
console.group(`Handle Action(musicUrl)`)
console.log('source', source)
console.log('quality', info.type)
console.log('musicInfo', info.musicInfo)
console.groupEnd()
} else {
console.log(`Handle Action(musicUrl)`)
console.log('source', source)
console.log('quality', info.type)
console.log('musicInfo', info.musicInfo)
}
return handleGetMusicUrl(source, info.musicInfo, info.type)
.then(data => Promise.resolve(data))
.catch(err => Promise.reject(err))
default:
console.error(`action(${action}) not support`)
return Promise.reject('action not support')
}
})
send(EVENT_NAMES.inited, { status: true, openDevTools: DEV_ENABLE, sources: musicSources })

/* ===== END zicheng ===== */
    },
  },
  {
    id: "ikunhk",
    name: "ikun香港",
    fn: function (globalThis, document) {
/* ===== BEGIN ikunhk (ikun香港) ===== */
/*!
 * @name ikun音源（中国香港服务器)
 * @description 你干嘛哎哟
 * @version v1.0.1
 * @author Folltoshe & helloplhm-qwq
 * @repository https://github.com/lxmusics/lx-music-api-server
 */

function _0x2042(_0xc6a29c,_0x40c5d9){const _0x1b5cda=_0xdef6();return _0x2042=function(_0x7ce5ff,_0x1d6b17){_0x7ce5ff=_0x7ce5ff-(-0x3d4+0x1f07+-0x1*0x1aac);let _0x1fdf34=_0x1b5cda[_0x7ce5ff];return _0x1fdf34;},_0x2042(_0xc6a29c,_0x40c5d9);}const _0x5854be=_0x2042;(function(_0x1bf074,_0x40c7ab){const _0x514ad9=_0x2042,_0x4c6854=_0x1bf074();while(!![]){try{const _0x4ad520=-parseInt(_0x514ad9(0x94))/(-0x1165+0x2*0x6aa+0x2*0x209)*(parseInt(_0x514ad9(0xd7))/(-0x2cf*-0xd+0x1001+-0x3482))+-parseInt(_0x514ad9(0x98))/(0x33a*-0x3+-0x9ae+-0xab*-0x1d)*(-parseInt(_0x514ad9(0xd6))/(0x1542+-0x28f*-0xf+-0x3b9f))+parseInt(_0x514ad9(0xd2))/(-0x1cec+0x1d26+-0x35)+-parseInt(_0x514ad9(0xd3))/(-0x1*0x1160+-0x1*0x799+0x18ff)*(parseInt(_0x514ad9(0x96))/(-0x1cc6+-0xe41+0x72d*0x6))+parseInt(_0x514ad9(0xad))/(-0x1843*0x1+0x50b+-0x8*-0x268)*(parseInt(_0x514ad9(0xcb))/(0x91b+0xc00*-0x3+0x1aee*0x1))+parseInt(_0x514ad9(0xe0))/(-0x1311+0x18a0+-0x585)*(parseInt(_0x514ad9(0x8d))/(0xa1a+-0x235d+0x1*0x194e))+-parseInt(_0x514ad9(0xba))/(-0x1b9b+0x1bf2*-0x1+0x1*0x3799);if(_0x4ad520===_0x40c7ab)break;else _0x4c6854['push'](_0x4c6854['shift']());}catch(_0x41df23){_0x4c6854['push'](_0x4c6854['shift']());}}}(_0xdef6,-0x21b17*0x6+0x55354+0xf46ec));const DEV_ENABLE=!![],API_URL=_0x5854be(0xe1)+_0x5854be(0xb1)+_0x5854be(0xbf)+'nk',API_KEY='',MUSIC_QUALITY={'kw':[_0x5854be(0x9d),_0x5854be(0xb8),_0x5854be(0xb9)],'kg':[_0x5854be(0x9d),_0x5854be(0xb8),_0x5854be(0xb9)],'tx':[_0x5854be(0x9d),_0x5854be(0xb8),_0x5854be(0xb9)],'wy':[_0x5854be(0x9d),_0x5854be(0xb8),_0x5854be(0xb9)],'mg':[_0x5854be(0x9d),_0x5854be(0xb8),_0x5854be(0xb9)]},MUSIC_SOURCE=Object[_0x5854be(0xd0)](MUSIC_QUALITY),{EVENT_NAMES,request,on,send,utils,env,version}=globalThis['lx'],httpFetch=(_0x3c9878,_0x115af5={'method':_0x5854be(0xe2)})=>{const _0x5ddb9c={'HgFgq':function(_0x2acd80,_0x57df4b){return _0x2acd80(_0x57df4b);},'kxrIg':function(_0x20edbb,_0x13de27){return _0x20edbb(_0x13de27);},'BXkPu':function(_0x57fc5a,_0x29c7af,_0x36f98c,_0x1ff871){return _0x57fc5a(_0x29c7af,_0x36f98c,_0x1ff871);}};return new Promise((_0x4d3fe3,_0x35e107)=>{const _0x1262e7=_0x2042,_0x4d6b5c={'nvIuL':function(_0x202d08,_0x3bd624){const _0x3eb5bf=_0x2042;return _0x5ddb9c[_0x3eb5bf(0x95)](_0x202d08,_0x3bd624);},'TsHhq':function(_0x8a4855,_0xac5e00){const _0xd73dff=_0x2042;return _0x5ddb9c[_0xd73dff(0xe3)](_0x8a4855,_0xac5e00);}};_0x5ddb9c[_0x1262e7(0xca)](request,_0x3c9878,_0x115af5,(_0x1cd495,_0x579421)=>{const _0xb32dc4=_0x1262e7;if(_0x1cd495)return _0x4d6b5c[_0xb32dc4(0xc3)](_0x35e107,_0x1cd495);_0x4d6b5c[_0xb32dc4(0x8a)](_0x4d3fe3,_0x579421);});});},handleGetMusicUrl=async(_0xde5825,_0x312213,_0x1c463b)=>{const _0x458dbd=_0x5854be,_0x128559={'ormak':function(_0x536cc9,_0x84dd01,_0x1366ea){return _0x536cc9(_0x84dd01,_0x1366ea);},'pblzs':_0x458dbd(0xe2),'jrzHq':_0x458dbd(0x87)+_0x458dbd(0xcc),'vcGly':function(_0x1f206e,_0xd30690){return _0x1f206e(_0xd30690);},'lyDSP':function(_0x4fbb1e,_0x5b6820){return _0x4fbb1e(_0x5b6820);},'wRAxW':_0x458dbd(0xcd)+'or','TPApi':_0x458dbd(0xc2),'wuZFB':_0x458dbd(0x99)+_0x458dbd(0xc0),'iHuWo':_0x458dbd(0xb6)+_0x458dbd(0x8c)+'r','gGoPq':_0x458dbd(0xa6)+_0x458dbd(0xd8),'GWSDt':_0x458dbd(0xc8)+'r'},_0x5247cd=_0x312213[_0x458dbd(0xc5)]??_0x312213[_0x458dbd(0xd5)],_0x4228a6=await _0x128559[_0x458dbd(0xdb)](httpFetch,API_URL+_0x458dbd(0xa4)+_0xde5825+'/'+_0x5247cd+'/'+_0x1c463b,{'method':_0x128559[_0x458dbd(0xbb)],'headers':{'Content-Type':_0x128559[_0x458dbd(0xbc)],'User-Agent':''+(env?_0x458dbd(0xdd)+env+'/'+version:_0x458dbd(0xb0)+_0x458dbd(0xac)+version),'X-Request-Key':API_KEY}}),{body:_0x1d8095}=_0x4228a6;if(!_0x1d8095||_0x128559[_0x458dbd(0xc9)](isNaN,_0x128559[_0x458dbd(0xde)](Number,_0x1d8095[_0x458dbd(0xa9)])))throw new Error(_0x128559[_0x458dbd(0xb4)]);switch(_0x1d8095[_0x458dbd(0xa9)]){case-0x828+0xd7e+-0x556:return _0x1d8095[_0x458dbd(0xc7)];case-0x22c5+0x6bc+0xe05*0x2:throw new Error(_0x128559[_0x458dbd(0xae)]);case-0x1b*-0xae+0x2*-0x245+0x2*-0x6e7:throw new Error(_0x128559[_0x458dbd(0x93)]);case 0x121f*0x1+0x22e+-0x1449*0x1:throw new Error(_0x128559[_0x458dbd(0xaf)]);case 0x2d*0xc6+-0x2*-0x24b+-0x275f:throw new Error(_0x128559[_0x458dbd(0xd1)]);case-0x6f0+-0x188f+-0x1f84*-0x1:throw new Error(_0x128559[_0x458dbd(0xdf)]);default:throw new Error(_0x1d8095[_0x458dbd(0x8f)]??_0x128559[_0x458dbd(0xb4)]);}},musicSources={};MUSIC_SOURCE[_0x5854be(0xb7)](_0x123d1c=>{const _0x2fef49=_0x5854be,_0xf7875d={'ushUi':_0x2fef49(0xb5),'NDHCO':_0x2fef49(0x9b)};musicSources[_0x123d1c]={'name':_0x123d1c,'type':_0xf7875d[_0x2fef49(0xc6)],'actions':[_0xf7875d[_0x2fef49(0xb2)]],'qualitys':MUSIC_QUALITY[_0x123d1c]};}),on(EVENT_NAMES[_0x5854be(0x89)],({action:_0x2ab78f,source:_0x4d1a6c,info:_0x422ed4})=>{const _0x3e25ba=_0x5854be,_0x3506b1={'hdcMZ':_0x3e25ba(0x9b),'vpjaT':function(_0x21108a,_0x1fde9){return _0x21108a!=_0x1fde9;},'leRuA':_0x3e25ba(0xbe),'ZEXet':_0x3e25ba(0x91),'eoipx':_0x3e25ba(0x9f),'gFRDl':_0x3e25ba(0xce),'BjCNL':_0x3e25ba(0xe5),'mttqt':function(_0x598d12,_0x378d22,_0x3e9480,_0x283be6){return _0x598d12(_0x378d22,_0x3e9480,_0x283be6);},'qXkZT':_0x3e25ba(0x92)+_0x3e25ba(0x97)};switch(_0x2ab78f){case _0x3506b1[_0x3e25ba(0xaa)]:if(_0x3506b1[_0x3e25ba(0x9a)](env,_0x3506b1[_0x3e25ba(0xa3)])){const _0x2ebf57=_0x3506b1[_0x3e25ba(0xa8)][_0x3e25ba(0xcf)]('|');let _0x5a16a3=-0x1dac+0x23ec*0x1+0x8*-0xc8;while(!![]){switch(_0x2ebf57[_0x5a16a3++]){case'0':console[_0x3e25ba(0xa2)](_0x3506b1[_0x3e25ba(0xa1)],_0x422ed4[_0x3e25ba(0xd9)]);continue;case'1':console[_0x3e25ba(0x8e)](_0x3e25ba(0xb3)+_0x3e25ba(0xa0)+_0x3e25ba(0xc1));continue;case'2':console[_0x3e25ba(0xc4)]();continue;case'3':console[_0x3e25ba(0xa2)](_0x3506b1[_0x3e25ba(0xdc)],_0x4d1a6c);continue;case'4':console[_0x3e25ba(0xa2)](_0x3506b1[_0x3e25ba(0x9e)],_0x422ed4[_0x3e25ba(0xe5)]);continue;}break;}}else console[_0x3e25ba(0xa2)](_0x3e25ba(0xb3)+_0x3e25ba(0xa0)+_0x3e25ba(0xc1)),console[_0x3e25ba(0xa2)](_0x3506b1[_0x3e25ba(0xdc)],_0x4d1a6c),console[_0x3e25ba(0xa2)](_0x3506b1[_0x3e25ba(0xa1)],_0x422ed4[_0x3e25ba(0xd9)]),console[_0x3e25ba(0xa2)](_0x3506b1[_0x3e25ba(0x9e)],_0x422ed4[_0x3e25ba(0xe5)]);return _0x3506b1[_0x3e25ba(0xa5)](handleGetMusicUrl,_0x4d1a6c,_0x422ed4[_0x3e25ba(0xe5)],_0x422ed4[_0x3e25ba(0xd9)])[_0x3e25ba(0x88)](_0x230881=>Promise[_0x3e25ba(0x90)](_0x230881))[_0x3e25ba(0xbd)](_0x1ad0d5=>Promise[_0x3e25ba(0xab)](_0x1ad0d5));default:console[_0x3e25ba(0x9c)](_0x3e25ba(0xa7)+_0x2ab78f+(_0x3e25ba(0xe4)+_0x3e25ba(0x8b)));return Promise[_0x3e25ba(0xab)](_0x3506b1[_0x3e25ba(0xd4)]);}}),send(EVENT_NAMES[_0x5854be(0xda)],{'status':!![],'openDevTools':DEV_ENABLE,'sources':musicSources});function _0xdef6(){const _0xa027d=['GWSDt','351670wNMxeM','https://lx','GET','kxrIg',')\x20not\x20supp','musicInfo','applicatio','then','request','TsHhq','ort','erver\x20erro','253iPPGaW','group','msg','resolve','1|3|0|4|2','action\x20not','wuZFB','175303yPGCPq','HgFgq','105TWjTeG','\x20support','192qmzaUv','get\x20music\x20','vpjaT','musicUrl','error','128k','BjCNL','quality','ion(musicU','eoipx','log','leRuA','/url/','mttqt','too\x20many\x20r','action(','ZEXet','code','hdcMZ','reject','quest/','1224328aiyLGh','TPApi','iHuWo','lx-usic-re','songapi.ik','NDHCO','Handle\x20Act','wRAxW','music','internal\x20s','forEach','320k','flac','9436224FZokWy','pblzs','jrzHq','catch','mobile','unshare.li','url\x20failed','rl)','block\x20ip','nvIuL','groupEnd','hash','ushUi','data','param\x20erro','vcGly','BXkPu','9zONVTZ','n/json','unknow\x20err','source','split','keys','gGoPq','3651480VSYgBV','231618mXsaJs','qXkZT','songmid','23168tIvXqZ','2gYPUqd','equests','type','inited','ormak','gFRDl','lx-music-','lyDSP'];_0xdef6=function(){return _0xa027d;};return _0xdef6();}
/* ===== END ikunhk ===== */
    },
  },
  {
    id: "feimao",
    name: "肥猫不肥",
    fn: function (globalThis, document) {
/* ===== BEGIN feimao (肥猫不肥) ===== */
/*!
 * @name 肥猫不肥
 * @description 肥猫不肥
 * @version 肥猫不肥
 * @author 肥猫不肥
 * @repository 肥猫不肥
 */

// 是否开启开发模式
const DEV_ENABLE = false
// 服务端地址
const API_URL = "http://music.xn--z7x900a.live"
// 服务端配置的请求key
const API_KEY = `114514`
// 音质配置(key为音源名称,不要乱填.如果你账号为VIP可以填写到hires)
// 全部的支持值: ['128k', '320k', 'flac', 'flac24bit']
const MUSIC_QUALITY = JSON.parse('{"kw":["128k","320k","flac"],"kg":["128k"],"tx":["128k"],"wy":["128k"],"mg":["128k"]}')
// 音源配置(默认为自动生成,可以修改为手动)
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)
MUSIC_SOURCE.push('local')

/**
 * 下面的东西就不要修改了
 */
const { EVENT_NAMES, request, on, send, utils, env, version } = globalThis.lx

/**
 * URL请求
 *
 * @param {string} url - 请求的地址
 * @param {object} options - 请求的配置文件
 * @return {Promise} 携带响应体的Promise对象
 */
const httpFetch = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    console.log('--- start --- ' + url)
    request(url, options, (err, resp) => {
      if (err) return reject(err)
      console.log('API Response: ', resp)
      resolve(resp)
    })
  })
}

/**
 * Encodes the given data to base64.
 *
 * @param {type} data - the data to be encoded
 * @return {string} the base64 encoded string
 */
const handleBase64Encode = (data) => {
  var data = utils.buffer.from(data, 'utf-8')
  return utils.buffer.bufToString(data, 'base64')
}

/**
 * 
 * @param {string} source - 音源
 * @param {object} musicInfo - 歌曲信息
 * @param {string} quality - 音质
 * @returns {Promise<string>} 歌曲播放链接
 * @throws {Error} - 错误消息
 */
const handleGetMusicUrl = async (source, musicInfo, quality) => {
  if (source == 'local') {
    if (!musicInfo.songmid.startsWith('server_')) throw new Error('upsupported local file')
    const songId = musicInfo.songmid
    const requestBody = {
      p: songId.replace('server_', ''),
    }
    var t = 'c'
    var b = handleBase64Encode(JSON.stringify(requestBody)) /* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
    const targetUrl = `${API_URL}/local/${t}?q=${b}`
    const request = await httpFetch(targetUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
        'X-Request-Key': API_KEY,
      },
      follow_max: 5,
    })
    const { body } = request
    if (body.code == 0 && body.data && body.data.file) {
      var t = 'u'
      var b = handleBase64Encode(JSON.stringify(requestBody)) /* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
      return `${API_URL}/local/${t}?q=${b}`
    }
    throw new Error('404 Not Found')
  }

  const songId = musicInfo.hash ?? musicInfo.songmid

  const request = await httpFetch(`${API_URL}/url/${source}/${songId}/${quality}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`,
      'X-Request-Key': API_KEY,
    },
    follow_max: 5,
  })
  const { body } = request

  if (!body || isNaN(Number(body.code))) throw new Error('unknow error')
  if (env != 'mobile') console.groupEnd()
  switch (body.code) {
    case 0:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) success, URL: ${body.data}`)
      return body.data
    case 1:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed: ip被封禁`)
      throw new Error('block ip')
    case 2:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, ${body.msg}`)
      throw new Error('get music url failed')
    case 4:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 远程服务器错误`)
      throw new Error('internal server error')
    case 5:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 请求过于频繁，请休息一下吧`)
      throw new Error('too many requests')
    case 6:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, 请求参数错误`)
      throw new Error('param error')
    default:
      console.log(`handleGetMusicUrl(${source}_${musicInfo.songmid}, ${quality}) failed, ${body.msg ? body.msg : 'unknow error'}`)
      throw new Error(body.msg ?? 'unknow error')
  }
}

const handleGetMusicPic = async (source, musicInfo) => {
  switch (source) {
    case 'local':
      // 先从服务器检查是否有对应的类型，再响应链接
      if (!musicInfo.songmid.startsWith('server_')) throw new Error('upsupported local file')
      const songId = musicInfo.songmid
      const requestBody = {
        p: songId.replace('server_', ''),
      }
      var t = 'c'
      var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
      const targetUrl = `${API_URL}/local/${t}?q=${b}`
      const request = await httpFetch(targetUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
        },
        follow_max: 5,
      })
      const { body } = request
      if (body.code === 0 && body.data.cover) {
        var t = 'p'
        var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
        return `${API_URL}/local/${t}?q=${b}`
      }
      throw new Error('get music pic failed')
    default:
      throw new Error('action(pic) does not support source(' + source + ')')
  }
}

const handleGetMusicLyric = async (source, musicInfo) => {
  switch (source) {
    case 'local':
      if (!musicInfo.songmid.startsWith('server_')) throw new Error('upsupported local file')
      const songId = musicInfo.songmid
      const requestBody = {
        p: songId.replace('server_', ''),
      }
      var t = 'c'
      var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
      const targetUrl = `${API_URL}/local/${t}?q=${b}`
      const request = await httpFetch(targetUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
        },
        follow_max: 5,
      })
      const { body } = request
      if (body.code === 0 && body.data.lyric) {
        var t = 'l'
        var b = handleBase64Encode(JSON.stringify(requestBody))/* url safe*/.replace(/\+/g, '-').replace(/\//g, '_')
        const request2 = await httpFetch(`${API_URL}/local/${t}?q=${b}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': `${env ? `lx-music-${env}/${version}` : `lx-music-request/${version}`}`
          },
          follow_max: 5,
        })
        if (request2.body.code === 0) {
          return {
            lyric: request2.body.data ?? "",
            tlyric: "",
            rlyric: "",
            lxlyric: ""
          }
        }
        throw new Error('get music lyric failed')
      }
      throw new Error('get music lyric failed')
    default:
      throw new Error('action(lyric) does not support source(' + source + ')')
  }
}

// 生成歌曲信息
const musicSources = {}
MUSIC_SOURCE.forEach(item => {
  musicSources[item] = {
    name: item,
    type: 'music',
    actions: (item == 'local') ? ['musicUrl', 'pic', 'lyric'] : ['musicUrl'],
    qualitys: (item == 'local') ? [] : MUSIC_QUALITY[item],
  }
})

// 监听 LX Music 请求事件
on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      if (env != 'mobile') {
        console.group(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      } else {
        console.log(`Handle Action(musicUrl)`)
        console.log('source', source)
        console.log('quality', info.type)
        console.log('musicInfo', info.musicInfo)
      }
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    case 'pic':
      return handleGetMusicPic(source, info.musicInfo)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    case 'lyric':
      return handleGetMusicLyric(source, info.musicInfo)
        .then(data => Promise.resolve(data))
        .catch(err => Promise.reject(err))
    default:
      console.error(`action(${action}) not support`)
      return Promise.reject('action not support')
  }
})

// 向 LX Music 发送初始化成功事件
send(EVENT_NAMES.inited, { status: true, openDevTools: DEV_ENABLE, sources: musicSources })

/* ===== END feimao ===== */
    },
  },
  {
    id: "nianxin",
    name: "念心",
    fn: function (globalThis, document) {
/* ===== BEGIN nianxin (念心) ===== */
/**
 * @name 念心音源
 * @description 音源更新，关注微信公众号: 念心小站
 * @version 1.0.2
 * @author 念心小站
 * @mail 微信公众号: 念心小站
 * @homepage 微信公众号: 念心小站
 * @update_url https://gitee.com/nianxinxz1/emo-music/raw/master/wubian.json
 */
function _0x11d1(_0x433bb3,_0x331e94){_0x433bb3=_0x433bb3-0x172;const _0x258611=_0x2586();let _0x5bfb6c=_0x258611[_0x433bb3];if(_0x11d1['jVEblt']===undefined){var _0x31bb16=function(_0x522444){const _0x11d123='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';let _0x42d204='',_0x17f9e9='';for(let _0x186e6a=0x0,_0x4a4274,_0x13c2e6,_0x550634=0x0;_0x13c2e6=_0x522444['charAt'](_0x550634++);~_0x13c2e6&&(_0x4a4274=_0x186e6a%0x4?_0x4a4274*0x40+_0x13c2e6:_0x13c2e6,_0x186e6a++%0x4)?_0x42d204+=String['fromCharCode'](0xff&_0x4a4274>>(-0x2*_0x186e6a&0x6)):0x0){_0x13c2e6=_0x11d123['indexOf'](_0x13c2e6);}for(let _0x2e28a5=0x0,_0x4c26ed=_0x42d204['length'];_0x2e28a5<_0x4c26ed;_0x2e28a5++){_0x17f9e9+='%'+('00'+_0x42d204['charCodeAt'](_0x2e28a5)['toString'](0x10))['slice'](-0x2);}return decodeURIComponent(_0x17f9e9);};const _0x28b258=function(_0x65dee2,_0x10f702){let _0x313c74=[],_0x528feb=0x0,_0x29653c,_0x28a6f2='';_0x65dee2=_0x31bb16(_0x65dee2);let _0x25affb;for(_0x25affb=0x0;_0x25affb<0x100;_0x25affb++){_0x313c74[_0x25affb]=_0x25affb;}for(_0x25affb=0x0;_0x25affb<0x100;_0x25affb++){_0x528feb=(_0x528feb+_0x313c74[_0x25affb]+_0x10f702['charCodeAt'](_0x25affb%_0x10f702['length']))%0x100,_0x29653c=_0x313c74[_0x25affb],_0x313c74[_0x25affb]=_0x313c74[_0x528feb],_0x313c74[_0x528feb]=_0x29653c;}_0x25affb=0x0,_0x528feb=0x0;for(let _0x4f45e0=0x0;_0x4f45e0<_0x65dee2['length'];_0x4f45e0++){_0x25affb=(_0x25affb+0x1)%0x100,_0x528feb=(_0x528feb+_0x313c74[_0x25affb])%0x100,_0x29653c=_0x313c74[_0x25affb],_0x313c74[_0x25affb]=_0x313c74[_0x528feb],_0x313c74[_0x528feb]=_0x29653c,_0x28a6f2+=String['fromCharCode'](_0x65dee2['charCodeAt'](_0x4f45e0)^_0x313c74[(_0x313c74[_0x25affb]+_0x313c74[_0x528feb])%0x100]);}return _0x28a6f2;};_0x11d1['apizgl']=_0x28b258,_0x11d1['LPtCgv']={},_0x11d1['jVEblt']=!![];}const _0x627f99=_0x258611[0x0],_0x15a84d=_0x433bb3+_0x627f99,_0x76f80b=_0x11d1['LPtCgv'][_0x15a84d];return!_0x76f80b?(_0x11d1['BxDQzW']===undefined&&(_0x11d1['BxDQzW']=!![]),_0x5bfb6c=_0x11d1['apizgl'](_0x5bfb6c,_0x331e94),_0x11d1['LPtCgv'][_0x15a84d]=_0x5bfb6c):_0x5bfb6c=_0x76f80b,_0x5bfb6c;}const _0x5ea5aa=_0x11d1,_0x2eea19=_0x5bfb;(function(_0x43964a,_0x4fbc33){const _0x19f259=_0x11d1,_0x5434e7=_0x5bfb,_0x203b90=_0x43964a();while(!![]){try{const _0x257342=parseInt(_0x5434e7(0x207))/0x1+parseInt(_0x5434e7(0x276))/0x2+parseInt(_0x5434e7(0x1ad))/0x3*(parseInt(_0x5434e7(0x19b))/0x4)+-parseInt(_0x19f259(0x1e6,'UgFp'))/0x5*(-parseInt(_0x19f259(0x19c,'FWV^'))/0x6)+-parseInt(_0x5434e7(0x26e))/0x7*(-parseInt(_0x19f259(0x265,'29BH'))/0x8)+parseInt(_0x5434e7(0x1f8))/0x9+-parseInt(_0x19f259(0x1da,'NyG4'))/0xa;if(_0x257342===_0x4fbc33)break;else _0x203b90['push'](_0x203b90['shift']());}catch(_0x55e745){_0x203b90['push'](_0x203b90['shift']());}}}(_0x2586,0x2045c));const {EVENT_NAMES,request,on,send}=globalThis['lx'],CURRENT_VERSION=_0x2eea19(0x18f),VERSION_CHECK_URL=_0x2eea19(0x188),_0x10c252={};function _0x2586(){const _0x5d05f8=['A3FPN7pKUza','mZm2mdrzB0LZzxu','uLRcH8ovgmouvCkBfG','C3rHBMrHCMq','W7NcQmkEFXy','5Qoa5P+L5PU05PAW5AsX6lsLoG','r2ddUCoa','WR/cUmkfW4BdKq','gbJcUmozhG','EfzbCg4','D3DQCw0','CmopefddNW','WPukWORdTM4','tNDyEmoukSoLW5NcTCoM','DgHLBG','pSkaW6HukW','nJSbWRfa','er7dLCoopW','WORdOHmNcq','mZLuBvzQD04','WO9/W4Kmia','WO0JW4jwW4xdPWC','WOtcREMCSos7Va','vxzowMu','BxvZAwm','xSkRW5ScWO8','W4JdNZSLWPq','Ahr0CdOVl21JCc5UAwfUEgLUEhOUy29Tl3nOyxjLl2nLC2HPl3r4lNbOCd9Pzd0','EvvlANK','wSkXAKJcQG','W6agW4/cHCkX','zg5LA0y','yu1jD0u','dColW7PJWRu','qt8oeJRcMmomWQi','WQvE6z2s5lIk','mrxcGqO6','Bg9ZC2XLC3m','5Qg35P205PQP5Psz5yEa6zEfsEAVPEw6PowlU+wLVowmOmkF','Ahr0CdOVl21JCc5UAwfUEgLUEhOUy29Tl3nOyxjLl2nLC2HPl21NlNbOCd9Pzd0','uv9ZWQKU','W4ldIbyiWQ8','WQFdSmo4iuNcISofqIRcO8kgjgC','A3flA1G','jNr5Cgu9BxaZ','zfv2CMG','DhLWzq','W782DSocWRxdOLRcNSoE','s1PzCwq','5PQi5PE95ywi5A+bqNa','Ee5xvwK','WPldMmk0kSo6','W5FdIJKRWPtcMa','d8o+mmoC','EmorgK/dHW','c8krW4ygWQb7WOTXqG','5B+A5yM45BEk5PMP5PYd5Psc54MH5P+Yk+ATQUw7KowjM+wNGowmNa','W6FcSCoJW43dLW','CMvXDwvZDa','wCk0AmoEnJW','CSoQWPpdVwO','WRy/W50','cZRcPWKv','W7pcVSkICbNdKq','W7ddU0bSWPVdGCkZeCoapSovW7jJ','d8o1vmoAbZ7dRSkB','WPZdNCkNla','C29Uz21Pza','FmkNE1lcRW','WPJcRCkPW53dTa','oWJcMq','WPL8E8khoCkdWQ5dW5tcPCk/','dCoXWRVdMCo3','DhbkrMq','DMvYC2LVBG','jMXLDMvSpq','WOhcPMNcNfZcKaddH8ooWRm','WQyZCfRdSa','WPVcOUMCSos7Va','WPhcHHy1W78','rCktW74bWO0','WRVdTCk/nCo/','5B2t5yMn5BEY5PIV5PYa5PAW54Mi5PYSloATO+w4UowiNEwNI+wmLG','W7hdP8ksWRi','W77dNLvClNu','W7tcR8ovW43dOa','hqdcHa89','m8olWQJdGCkzguXlmmo4bCk9nNyZWQ52ySolge/dTmkvW4XUWQqqsbXhW65qW7HhW77cP1veWOldHSoDWQXcW73cRCk7wG','WO07W55qW4xcTLDTWQS','rgDWu0y','W5v+Ed0wWOlcLSopDa','WR8nWRddM2W','mti4AW','Cw9it0m','mtyYodCZounmwMPiuG','FmoodLBdJ1FdSSky','qSoYmgRdQW','W64OD8oiWOC','s3PlsKq','W4xdNWNdJg0','W7BcM8oCW6JdHa','hdVcU8oodW','W4ZcGCoOW7FdHq','BLjsD1C','ndm4AKPOufn6','CxL1rKS','xYuthdtcPmoA','q2fuWPS9','W7dcK8k1bmot','mtG1mJq3vKrODhj0','EZGlitC','DMPjyK4','WQRcLCoGESkj','WOPG6z+75lQ0','W7n3iSodqHCmWRa','t1DXreq','iSkisW/cMfVdR8k9mCk5W64','WQpdQs8Hl8o4W5/cSG','WQ0dW73cNSkmgmovAwy','W7dcQSkREG','tu1TDu8','thLnDMC','weyaWO7cIa','WPyPW7DvjW','zXaKcJ0','BhbACK4','r0zOvLK','W60BW6xcJq','WPZcGmkfW4/dSW','kHZdRmoQoG','W77cJmktsIK','WPyVWQPVvG','5y2q54Y25Psx54MI5P+9A+MEG+IMV+AzT+AxLsROHi3MN7NLSQVKU6ZKVOxLIiNLPkpLJlPi','zMXHyW','W7PbwsHNW5nBWRO','W7/cTCkkhmo3','A3z5EeG','vNvVD1u','EmoIeN3dRW','WOWEW51lfa','DhJPN7pKUza','FcG7ere','WPf2E8kxj8kpWQ1e','WPP9WP9l','yM9KEq','hCkhBW','WQvmW5iZgSkCmMzy','iY/dPCohnW','WQZdShnVza','W6dcOmkHbCoR','Ahr0CdOVl211C2LJlM54Aw54EI5JB20Vy3n5l3D5lNbOCd9Pzd0','DxbKyxrLvxjS','vLPuCwS','WO9xtmk8dq','WRqmlG','v216wuy','nJC0nwzmzufsvq','sLnTr2q','wvDfA0m','W4XnBH5n','pmoJW6rKWQW','z3fgu2q','WQZdQCo1W4BcIW','W7aExmoGWQu','AgfZAa','WQDTeCotW6a','vvSPWP7cHa','W4K2W5nrW4S','W6Gld8k7WOxdHhDOW6RcV8oU','mclcQ8osba','ANLTyxn0zxi','yNL0CwS','W6izW63cMSkmqq','W5ldPt4eWQq','ANLLzMzLy3q','W49jW7NdTG','A1HQEey','vvjxqLO','ExPyzLq','z1n5ChO','WROjWRzIvq','cCk/xK7cRW','WRBcSmoyWQOeWRZcVa','BgvUz3rO','WQb6WO8ViW','WPa4WP5RFq','vgj5v2G','CuD5BKS','W7GdW6xcGmknrmokFq','W6NdSIuIjSkGW4hcSCoL','teDfEfG','iG7dJ8oSfa','W6hdLu5BiN7cUW','xCoCWRddQaFdJIyfqCkovLnxW4xcVSoxW77dJCoKkSkIkmkyFmo+W4BdHCo9W5a0rSoOk8kDbI4WWQ7cLmolzCobAK7dMZ0I','yxrTB3m','WP8XW6LolG','WQvEcCojW57dOmkonIKhavuM','W6hdIYJdG3a','W7dcPCkXWRbR','6k+35PU05PAW5zco5l2/55sO','q1tdLHi','W6jeCY1B','WP/dS0fMra','WRdcT8ksh8oND8k7t8o6m35yWRC','zxHOAwDO','s2RdPqBcIW','yMhPN6JKUQ8','WOeMxehdLq','EKTSq3G','WPqtWQFdU3q','W6uLW5BcMCk+','w3nuESo7','n3beuhrIwa','WRWgoSobWOJdG8k0vsFdQI8','W7FcOCkqWR54kcO0xG','rfn2Bxy','WPuVhCogWPq','wwrRzha','WQBcOWaLW6C','BwFPN7pKUza','mJG5odCWruLZz0XM','mZiWAW','wxjoC0K','bapdICo2aG','BLPRsNy','D3NPN7pKUza','WQaTkmosWRW','kHRcHaOZ','W7ddKWRdJg0','W7hcO+MCKos6HW','W7xdV8oxtW','WRCnWQa','zgvZy3jPChrPB24','r09XBfi','FgKjWOhcPSo1btW','Fx7PN6JKUQ8','nZmXmta2mgLrruD2qW','5y+r546W5PAW54Mi5PYSihy','xZ4Cft3cRmomWQO','W77cT2LNDCkTWPtcSmkVCdGQhq','WPfRo8oNW58','ywTXEeW','txLKuxq','WRddLxb9Da','Bg9N','W6VdJreMWQG','WRZdKsWleW','W4RdNmo+w8k1','A1rAq1u','6kEJ5P6q54Mi5PYS5l+H5OgV5AsX6lsLoG','AgLYzxm','ACk2W4KBWRm','wgfLqu0','W7KPFmoeWQZdRMS','BxvZAwnvCMW','WOJdHCo2W7dcM2fBW4K','W54LW5pcRmkZ','sN/dGZRcPq','WRucmq','Ahr0CdOVl21JCc5UAwfUEgLUEhOUy29Tl3nOyxjLl2nLC2HPl2T3lNbOCd9Pzd0','W53dGZyV','vL4TWO3cKG','B21cC0m','W5RdOH47WQu','A2FPN7pKUza','BwfZDgvY','sfNdHaxcUCky','g8kuW4LVi8kq','WROhcc0','Ahr0Chm6lY9NAxrLzs5JB20VBMLHBNHPBNH6ms9LBw8TBxvZAwmVCMf3l21HC3rLCI93DwjPyw4UANnVBG','xCk9AKZcIq','rCk2wmorbq','vKjLtfi','jtVdH8oDpG','WRqoWO5FEa','qMzQt2C','ms4WlJi','FCo4WOhdS1O','oSouWQ3dICoV','BLbTDNa','WQBcGGrd','W7WKW4ntjrzaatK','BwfW','r0jxzvC','v3PQy0i','qwfnWPO5','W70yW79XW5G'];_0x2586=function(){return _0x5d05f8;};return _0x2586();}_0x10c252[_0x5ea5aa(0x1ed,'xd@4')]=_0x5ea5aa(0x288,'*Wpw'),_0x10c252[_0x5ea5aa(0x1cf,'MZkB')]=_0x5ea5aa(0x1d9,'Mb))'),_0x10c252[_0x5ea5aa(0x1dc,')1XY')]=_0x5ea5aa(0x20f,'iCy$'),_0x10c252[_0x2eea19(0x184)]=_0x2eea19(0x184),_0x10c252[_0x2eea19(0x25c)]=_0x5ea5aa(0x206,'cH!W');const _0x50d340={};_0x50d340[_0x2eea19(0x1f6)]=_0x5ea5aa(0x220,'XMYf'),_0x50d340[_0x5ea5aa(0x1a0,'GHe1')]=_0x5ea5aa(0x1d9,'Mb))'),_0x50d340[_0x5ea5aa(0x219,'*t&q')]=_0x2eea19(0x1bf),_0x50d340[_0x5ea5aa(0x1ff,'GHe1')]=_0x2eea19(0x175),_0x50d340[_0x5ea5aa(0x185,'T&KZ')]=_0x2eea19(0x184),_0x50d340[_0x5ea5aa(0x1a5,'gxy$')]=_0x2eea19(0x25c);const _0x2fbdf5={};_0x2fbdf5[_0x5ea5aa(0x229,'ffOa')]=_0x2eea19(0x19d),_0x2fbdf5[_0x2eea19(0x277)]=_0x2eea19(0x266),_0x2fbdf5[_0x5ea5aa(0x17f,'@qBD')]=_0x2eea19(0x1bf),_0x2fbdf5[_0x2eea19(0x175)]=_0x5ea5aa(0x1cd,')1XY'),_0x2fbdf5[_0x2eea19(0x248)]=_0x2eea19(0x248),_0x2fbdf5[_0x2eea19(0x244)]=_0x5ea5aa(0x17a,'yfds');const _0x3ae75f={};_0x3ae75f[_0x5ea5aa(0x249,'32gs')]=_0x5ea5aa(0x256,'*t&q'),_0x3ae75f[_0x2eea19(0x277)]=_0x2eea19(0x266),_0x3ae75f[_0x2eea19(0x21f)]=_0x5ea5aa(0x20c,')coW');const _0x136061={};_0x136061[_0x2eea19(0x1f6)]=_0x2eea19(0x19d),_0x136061[_0x2eea19(0x277)]=_0x5ea5aa(0x1d5,'MZkB'),_0x136061[_0x5ea5aa(0x1dc,')1XY')]=_0x5ea5aa(0x228,'Cr&J');const _0x4bdc09={};function _0x5bfb(_0x433bb3,_0x331e94){_0x433bb3=_0x433bb3-0x172;const _0x258611=_0x2586();let _0x5bfb6c=_0x258611[_0x433bb3];if(_0x5bfb['UeTwss']===undefined){var _0x31bb16=function(_0x28b258){const _0x522444='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';let _0x11d123='',_0x42d204='';for(let _0x17f9e9=0x0,_0x186e6a,_0x4a4274,_0x13c2e6=0x0;_0x4a4274=_0x28b258['charAt'](_0x13c2e6++);~_0x4a4274&&(_0x186e6a=_0x17f9e9%0x4?_0x186e6a*0x40+_0x4a4274:_0x4a4274,_0x17f9e9++%0x4)?_0x11d123+=String['fromCharCode'](0xff&_0x186e6a>>(-0x2*_0x17f9e9&0x6)):0x0){_0x4a4274=_0x522444['indexOf'](_0x4a4274);}for(let _0x550634=0x0,_0x2e28a5=_0x11d123['length'];_0x550634<_0x2e28a5;_0x550634++){_0x42d204+='%'+('00'+_0x11d123['charCodeAt'](_0x550634)['toString'](0x10))['slice'](-0x2);}return decodeURIComponent(_0x42d204);};_0x5bfb['Eohtxp']=_0x31bb16,_0x5bfb['qeVZdm']={},_0x5bfb['UeTwss']=!![];}const _0x627f99=_0x258611[0x0],_0x15a84d=_0x433bb3+_0x627f99,_0x76f80b=_0x5bfb['qeVZdm'][_0x15a84d];return!_0x76f80b?(_0x5bfb6c=_0x5bfb['Eohtxp'](_0x5bfb6c),_0x5bfb['qeVZdm'][_0x15a84d]=_0x5bfb6c):_0x5bfb6c=_0x76f80b,_0x5bfb6c;}_0x4bdc09['kg']=_0x10c252,_0x4bdc09['tx']=_0x50d340,_0x4bdc09['wy']=_0x2fbdf5,_0x4bdc09['kw']=_0x3ae75f,_0x4bdc09['mg']=_0x136061;const qualitys=_0x4bdc09,apis={'kg':{'musicUrl'(_0x1ec113,_0x3ba2c2){const _0x215cb3=_0x5ea5aa,_0x4030dd=_0x2eea19,_0x40bcae={'nPmvp':function(_0x533b54,_0x1e0d2a){return _0x533b54(_0x1e0d2a);},'omBsC':function(_0x31683a,_0x1eece8){return _0x31683a===_0x1eece8;},'LzHOm':_0x4030dd(0x26a),'lTSwU':_0x4030dd(0x1b1),'wTvvr':function(_0x37bce0,_0x2ce83d){return _0x37bce0(_0x2ce83d);}};let _0x28d26a='';const _0xe75860=_0x1ec113[_0x4030dd(0x23e)];return console[_0x4030dd(0x28e)](_0x3ba2c2,_0xe75860),_0x28d26a=_0x215cb3(0x1f1,'B40X')+_0xe75860+_0x4030dd(0x1e5)+_0x3ba2c2+_0x215cb3(0x1f2,'ffOa'),new Promise(_0x9b7ba=>{const _0x1cb650=_0x215cb3,_0x3ea212=_0x4030dd;_0x40bcae[_0x3ea212(0x181)](_0x40bcae[_0x1cb650(0x1a9,'K9u6')],_0x40bcae[_0x1cb650(0x200,'Z#)3')])?_0x40bcae[_0x3ea212(0x192)](_0x13c0e9,_0x1741a5):_0x40bcae[_0x1cb650(0x189,'ZoGX')](_0x9b7ba,_0x28d26a);});}},'tx':{'musicUrl'(_0x212818,_0x9d0f0f){const _0x28a225=_0x5ea5aa,_0x224087=_0x2eea19,_0x509672={'bjvIP':function(_0x1438c2,_0x5e68ab){return _0x1438c2(_0x5e68ab);}};let _0x2b9c95='';const _0xe9f5a0=_0x212818[_0x224087(0x1dd)];return console[_0x28a225(0x234,'xAkK')](_0x9d0f0f,_0xe9f5a0),_0x2b9c95=_0x224087(0x1b5)+_0xe9f5a0+_0x224087(0x1e5)+_0x9d0f0f+_0x28a225(0x257,'iCy$'),new Promise(_0x5dade9=>{const _0x47f5a3=_0x28a225;_0x509672[_0x47f5a3(0x279,'FWV^')](_0x5dade9,_0x2b9c95);});}},'wy':{'musicUrl'(_0x507cca,_0x1e3fea){const _0xb0f3d=_0x2eea19,_0x3ca5c0={'xNWUi':function(_0x226328,_0x5ed2c6){return _0x226328(_0x5ed2c6);}};let _0x23d6cd='';const _0x40747e=_0x507cca[_0xb0f3d(0x1dd)];return console[_0xb0f3d(0x28e)](_0x1e3fea,_0x40747e),_0x23d6cd=_0xb0f3d(0x230)+_0x40747e+_0xb0f3d(0x1e5)+_0x1e3fea+_0xb0f3d(0x1c6),new Promise(_0x4cf8e7=>{const _0x3ad180=_0xb0f3d;_0x3ca5c0[_0x3ad180(0x1cc)](_0x4cf8e7,_0x23d6cd);});}},'kw':{'musicUrl'(_0x60af2a,_0x4b8a3e){const _0x2e9795=_0x5ea5aa,_0x3fcb4a=_0x2eea19,_0x3bb569={'VZTqk':_0x3fcb4a(0x1ec),'SIMUG':function(_0x5eb533,_0x6374e4,_0x2a52a4){return _0x5eb533(_0x6374e4,_0x2a52a4);},'Ydkdp':_0x2e9795(0x285,'857h'),'wwjqm':_0x3fcb4a(0x1b2),'GBWeW':_0x3fcb4a(0x179),'KZYqd':_0x2e9795(0x193,'A7Yx'),'nRRwW':_0x3fcb4a(0x277),'GFhVY':_0x2e9795(0x211,'Mb))'),'JSmGd':_0x3fcb4a(0x226),'EdOuJ':_0x3fcb4a(0x27b),'xNapF':_0x2e9795(0x1b0,'8e9i'),'oGtKy':_0x3fcb4a(0x275),'AvqFZ':function(_0x2da997,_0x3e9a29){return _0x2da997!==_0x3e9a29;},'DSvmv':_0x2e9795(0x224,'gxy$'),'xWVeG':function(_0x1cb054,_0x2225d7){return _0x1cb054(_0x2225d7);}};let _0x2b8314='';const _0x555cdf=_0x60af2a[_0x2e9795(0x178,'C$OQ')];return console[_0x2e9795(0x22b,'(x8!')](_0x4b8a3e,_0x555cdf),_0x2b8314=_0x2e9795(0x25b,'IE4e')+_0x555cdf+_0x3fcb4a(0x1e5)+_0x4b8a3e+_0x3fcb4a(0x1c6),new Promise(_0x5fbe8b=>{const _0x5170bf=_0x3fcb4a,_0x5ee135=_0x2e9795;_0x3bb569[_0x5ee135(0x1f5,'32gs')](_0x3bb569[_0x5170bf(0x271)],_0x3bb569[_0x5ee135(0x176,'idXS')])?(_0x868345[_0x5170bf(0x28e)](_0x3bb569[_0x5170bf(0x232)]),_0x3bb569[_0x5ee135(0x1fa,'gxy$')](_0x40d774,_0x24cc5f[_0x5ee135(0x246,'*t&q')],{'openDevTools':![],'sources':{'kg':{'name':_0x3bb569[_0x5170bf(0x273)],'type':_0x3bb569[_0x5ee135(0x1ab,'FWV^')],'actions':[_0x3bb569[_0x5ee135(0x1d6,'IE4e')]],'qualitys':[_0x3bb569[_0x5ee135(0x253,'Mt0v')],_0x3bb569[_0x5ee135(0x267,'T&KZ')],_0x3bb569[_0x5ee135(0x252,'CtMl')]]},'tx':{'name':_0x3bb569[_0x5170bf(0x237)],'type':_0x3bb569[_0x5ee135(0x1df,'8e9i')],'actions':[_0x3bb569[_0x5ee135(0x180,'($q$')]],'qualitys':[_0x3bb569[_0x5ee135(0x172,'29BH')],_0x3bb569[_0x5ee135(0x221,'cH!W')],_0x3bb569[_0x5ee135(0x1c2,'857h')]]},'wy':{'name':_0x3bb569[_0x5ee135(0x1ac,'iCy$')],'type':_0x3bb569[_0x5170bf(0x1a4)],'actions':[_0x3bb569[_0x5ee135(0x27e,'UgFp')]],'qualitys':[_0x3bb569[_0x5ee135(0x216,'*Wpw')],_0x3bb569[_0x5170bf(0x201)],_0x3bb569[_0x5ee135(0x1ae,'BMGd')]]},'kw':{'name':_0x3bb569[_0x5ee135(0x27c,'xAkK')],'type':_0x3bb569[_0x5ee135(0x269,'*sDT')],'actions':[_0x3bb569[_0x5ee135(0x23a,'AFZr')]],'qualitys':[_0x3bb569[_0x5170bf(0x1ca)],_0x3bb569[_0x5ee135(0x26c,'*t&q')],_0x3bb569[_0x5170bf(0x218)]]},'mg':{'name':_0x3bb569[_0x5ee135(0x17c,'T&KZ')],'type':_0x3bb569[_0x5ee135(0x1d8,'1&Gs')],'actions':[_0x3bb569[_0x5170bf(0x196)]],'qualitys':[_0x3bb569[_0x5170bf(0x1ca)],_0x3bb569[_0x5170bf(0x201)],_0x3bb569[_0x5170bf(0x218)]]}}})):_0x3bb569[_0x5ee135(0x24f,'(x8!')](_0x5fbe8b,_0x2b8314);});}},'mg':{'musicUrl'(_0x21f739,_0x331dd4){const _0x67d1eb=_0x5ea5aa,_0x27f39d=_0x2eea19,_0x13a190={'NUnWc':function(_0x33a67,_0xb75921){return _0x33a67(_0xb75921);}};let _0x1cd5dd='';const _0x58ba3d=_0x21f739[_0x27f39d(0x1dd)];return console[_0x27f39d(0x28e)](_0x331dd4,_0x58ba3d),_0x1cd5dd=_0x27f39d(0x1c1)+_0x58ba3d+_0x27f39d(0x1e5)+_0x331dd4+_0x67d1eb(0x194,'#!Cx'),new Promise(_0x195982=>{const _0x26d291=_0x67d1eb;_0x13a190[_0x26d291(0x23c,'yfds')](_0x195982,_0x1cd5dd);});}}},compareVersions=(_0x1a89ba,_0x16de08)=>{const _0xf0c06e=_0x2eea19,_0x576f38=_0x5ea5aa,_0x378642={'EaSmn':function(_0x432091,_0x3d0ad5){return _0x432091(_0x3d0ad5);},'CRxbl':function(_0xfbbfc0,_0xc6f32b){return _0xfbbfc0<_0xc6f32b;},'XaeAM':function(_0x431940,_0x20c956){return _0x431940===_0x20c956;},'dnekF':_0x576f38(0x25f,'UgFp'),'MydQt':function(_0x4a4c8e,_0x16044f){return _0x4a4c8e>_0x16044f;},'sWpYP':function(_0x10a3dd,_0x580dd1){return _0x10a3dd<_0x580dd1;}},_0x599e0b=_0x1a89ba[_0x576f38(0x1b4,'@qBD')]('.')[_0xf0c06e(0x195)](Number),_0x560637=_0x16de08[_0x576f38(0x1b4,'@qBD')]('.')[_0xf0c06e(0x195)](Number);for(let _0x5ea648=0x0;_0x378642[_0x576f38(0x18c,'FWV^')](_0x5ea648,Math[_0x576f38(0x17d,'xAkK')](_0x599e0b[_0xf0c06e(0x251)],_0x560637[_0x576f38(0x1ce,'@qBD')]));_0x5ea648++){if(_0x378642[_0xf0c06e(0x177)](_0x378642[_0xf0c06e(0x1b9)],_0x378642[_0x576f38(0x1fb,'C$OQ')])){const _0x3f8160=_0x599e0b[_0x5ea648]||0x0,_0x43fa83=_0x560637[_0x5ea648]||0x0;if(_0x378642[_0xf0c06e(0x28c)](_0x3f8160,_0x43fa83))return 0x1;if(_0x378642[_0x576f38(0x290,'iCy$')](_0x3f8160,_0x43fa83))return-0x1;}else _0x378642[_0x576f38(0x25d,'#!Cx')](_0x32ed7e,_0x5c3fcf);}return 0x0;},checkUpdate=async()=>{const _0x2d1bcd=_0x2eea19,_0x26954d=_0x5ea5aa,_0x30face={'bytqk':function(_0x432f70,_0x25157a){return _0x432f70(_0x25157a);},'qoHOC':function(_0x5409c2,_0x5a1fd0){return _0x5409c2!==_0x5a1fd0;},'VBeLR':_0x26954d(0x28a,'8@ym'),'YrNsI':_0x26954d(0x1b7,'ZoGX'),'rNDXF':_0x2d1bcd(0x19f),'lpZrN':function(_0x5cd22f,_0x9e18d){return _0x5cd22f===_0x9e18d;},'olIEa':_0x26954d(0x190,'IE4e'),'UxOdJ':function(_0x194097,_0x122436){return _0x194097<_0x122436;},'gqFSd':function(_0x44bb2a,_0x1fe11e,_0x4317d2){return _0x44bb2a(_0x1fe11e,_0x4317d2);},'fpmvZ':_0x2d1bcd(0x174),'TbyWh':function(_0x261716,_0x3facce){return _0x261716(_0x3facce);},'OWqDD':function(_0x309399,_0x34cee){return _0x309399(_0x34cee);},'IZzfM':function(_0x43bb6f,_0x1c8732){return _0x43bb6f!==_0x1c8732;},'hvAwH':_0x2d1bcd(0x27a),'VuowU':_0x2d1bcd(0x235),'WxVeN':function(_0x5ee8dc,_0x2f1f82,_0x4fdc59,_0x3c0b8c){return _0x5ee8dc(_0x2f1f82,_0x4fdc59,_0x3c0b8c);},'yUKjy':_0x26954d(0x1e0,'1&Gs')};return new Promise((_0xab96b6,_0x5b9628)=>{const _0x5d2645=_0x26954d,_0x22f35b=_0x2d1bcd,_0x26a98e={'URWBZ':function(_0x3a7086,_0x1042d7){const _0x224e9a=_0x11d1;return _0x30face[_0x224e9a(0x241,'ffOa')](_0x3a7086,_0x1042d7);},'MMmuO':function(_0x4bacfe,_0x340c25){const _0x3a4878=_0x5bfb;return _0x30face[_0x3a4878(0x245)](_0x4bacfe,_0x340c25);},'sNdtJ':function(_0xa4f0b5,_0x4d1b86){const _0x9aaea=_0x5bfb;return _0x30face[_0x9aaea(0x1f7)](_0xa4f0b5,_0x4d1b86);},'ExVXN':function(_0x328094,_0x33151d){const _0x2796b4=_0x5bfb;return _0x30face[_0x2796b4(0x1f7)](_0x328094,_0x33151d);},'MLTdn':_0x30face[_0x22f35b(0x18b)],'dUvrh':_0x30face[_0x22f35b(0x278)],'ygADO':_0x30face[_0x5d2645(0x233,'Cr&J')],'iJiHD':function(_0x5f1f94,_0x522525){const _0x9c7827=_0x22f35b;return _0x30face[_0x9c7827(0x217)](_0x5f1f94,_0x522525);},'LGExX':_0x30face[_0x5d2645(0x18d,'Mt0v')],'jqRgp':function(_0x47eef3,_0x5d3929){const _0x42217f=_0x5d2645;return _0x30face[_0x42217f(0x205,'857h')](_0x47eef3,_0x5d3929);},'TznMp':function(_0x2775f1,_0x584ae7,_0x164e1a){const _0x3b08fd=_0x22f35b;return _0x30face[_0x3b08fd(0x23b)](_0x2775f1,_0x584ae7,_0x164e1a);},'hJYSW':_0x30face[_0x5d2645(0x26d,'D9hh')],'BfjOg':function(_0x387e3c,_0x2e27a3){const _0x48efc8=_0x22f35b;return _0x30face[_0x48efc8(0x254)](_0x387e3c,_0x2e27a3);},'ijgpk':function(_0xe00290,_0x5d9b41){const _0x1835fd=_0x22f35b;return _0x30face[_0x1835fd(0x20d)](_0xe00290,_0x5d9b41);}};if(_0x30face[_0x5d2645(0x214,'($q$')](_0x30face[_0x5d2645(0x1ea,'idXS')],_0x30face[_0x22f35b(0x223)]))_0x30face[_0x5d2645(0x198,'857h')](request,VERSION_CHECK_URL,{'method':_0x30face[_0x22f35b(0x1b6)],'timeout':0xbb8},(_0x510d8c,_0x399cd3)=>{const _0x5af298=_0x22f35b,_0x24991c=_0x5d2645,_0x3a3a92={'rNTeW':function(_0x12a85e,_0x163523){const _0x58b53e=_0x5bfb;return _0x26a98e[_0x58b53e(0x212)](_0x12a85e,_0x163523);}};if(_0x510d8c||_0x26a98e[_0x24991c(0x1b3,'idXS')](_0x399cd3[_0x24991c(0x1a7,'D9hh')],0xc8)){if(_0x26a98e[_0x24991c(0x239,'XMYf')](_0x26a98e[_0x24991c(0x272,'xAkK')],_0x26a98e[_0x5af298(0x1c7)])){console[_0x24991c(0x281,'Mt0v')](_0x26a98e[_0x24991c(0x1c3,'@qBD')],_0x510d8c||_0x399cd3[_0x24991c(0x25e,'8@ym')]),_0x26a98e[_0x24991c(0x21d,'Mt0v')](_0xab96b6,null);return;}else _0x3a3a92[_0x24991c(0x1fd,'UgFp')](_0xe9fb46,_0x4ef9d8);}try{if(_0x26a98e[_0x24991c(0x247,'@qBD')](_0x26a98e[_0x24991c(0x28d,'QWyW')],_0x26a98e[_0x5af298(0x258)])){const _0x4d4cf7=_0x399cd3[_0x5af298(0x22a)];if(_0x26a98e[_0x24991c(0x260,'Rtac')](_0x26a98e[_0x24991c(0x1ef,'Z#)3')](compareVersions,CURRENT_VERSION,_0x4d4cf7[_0x24991c(0x250,'xd@4')]),0x0)){const _0x43ec55={};_0x43ec55[_0x5af298(0x1e4)]=_0x4d4cf7[_0x24991c(0x25a,'A7Yx')],_0x43ec55[_0x5af298(0x231)]=_0x4d4cf7[_0x24991c(0x1c9,'C$OQ')],_0x43ec55[_0x24991c(0x26f,'xAkK')]=_0x4d4cf7[_0x5af298(0x282)]||'',_0x26a98e[_0x5af298(0x24b)](_0xab96b6,_0x43ec55);}else _0x26a98e[_0x5af298(0x212)](_0xab96b6,null);}else _0x26a98e[_0x24991c(0x17b,'*t&q')](_0xb1a5b8,null);}catch(_0x30e28f){console[_0x5af298(0x28e)](_0x26a98e[_0x24991c(0x21c,'Mb))')],_0x30e28f),_0x26a98e[_0x5af298(0x18e)](_0xab96b6,null);}});else{let _0x4f9d46='';const _0x2f17d3=_0x1a6056[_0x5d2645(0x204,'*Wpw')];return _0x791221[_0x22f35b(0x28e)](_0x9affb0,_0x2f17d3),_0x4f9d46=_0x22f35b(0x1b5)+_0x2f17d3+_0x22f35b(0x1e5)+_0x2539aa+_0x5d2645(0x1d1,'idXS'),new _0x73560a(_0x5389ae=>{const _0xea45d3=_0x5d2645;_0x26a98e[_0xea45d3(0x1d0,'gxy$')](_0x5389ae,_0x4f9d46);});}});};on(EVENT_NAMES[_0x2eea19(0x1d4)],({source:_0x58b7b4,action:_0x487391,info:_0x4cebe4})=>{const _0x462c60=_0x5ea5aa,_0x9fb9fb=_0x2eea19,_0x2a32d2={};_0x2a32d2[_0x9fb9fb(0x238)]=_0x462c60(0x1bc,'*Wpw');const _0x43a52d=_0x2a32d2;switch(_0x487391){case _0x43a52d[_0x9fb9fb(0x238)]:console[_0x9fb9fb(0x28e)](apis[_0x58b7b4][_0x9fb9fb(0x179)](_0x4cebe4[_0x462c60(0x270,'Rtac')],qualitys[_0x58b7b4][_0x4cebe4[_0x9fb9fb(0x1c8)]]),_0x58b7b4);return apis[_0x58b7b4][_0x462c60(0x1f9,'gxy$')](_0x4cebe4[_0x462c60(0x22c,'BMGd')],qualitys[_0x58b7b4][_0x4cebe4[_0x462c60(0x280,'29BH')]]);}}),checkUpdate()[_0x2eea19(0x1a8)](_0x3facf9=>{const _0x5f2503=_0x2eea19,_0x4e9705=_0x5ea5aa,_0x5878b8={'zXNCd':function(_0x36a8da,_0x6838eb){return _0x36a8da(_0x6838eb);},'gSypz':function(_0x515673,_0x2e3df6){return _0x515673===_0x2e3df6;},'WzjcB':_0x4e9705(0x21a,'8e9i'),'kTZCU':_0x5f2503(0x203),'kXjxF':function(_0x1f6691,_0x57eb7d){return _0x1f6691+_0x57eb7d;},'GOqlR':function(_0x3e2881,_0x3d868b){return _0x3e2881+_0x3d868b;},'EFZxe':_0x4e9705(0x1cb,'1&Gs'),'KzKJD':function(_0x5b5e07,_0x3e398c,_0x1630d3){return _0x5b5e07(_0x3e398c,_0x1630d3);},'MXLrB':_0x4e9705(0x21e,'29BH'),'jhffB':_0x4e9705(0x1d2,'XMYf'),'tpJFd':_0x5f2503(0x183),'yzXfT':_0x5f2503(0x1b2),'DgpSF':_0x4e9705(0x284,'($q$'),'qGynK':_0x5f2503(0x1f6),'PbFjH':_0x4e9705(0x187,'XMYf'),'aMIwE':_0x5f2503(0x21f),'WrvZn':_0x4e9705(0x268,'857h'),'LuSUh':_0x4e9705(0x20b,'Cr&J'),'VWIrK':_0x5f2503(0x19a),'lJqrb':_0x4e9705(0x1bd,'BMGd')};if(_0x3facf9){if(_0x5878b8[_0x5f2503(0x24d)](_0x5878b8[_0x5f2503(0x197)],_0x5878b8[_0x5f2503(0x173)])){const _0x25917f={'Dpbyx':function(_0x4d65a9,_0x351278){const _0x49c385=_0x4e9705;return _0x5878b8[_0x49c385(0x23d,'C$OQ')](_0x4d65a9,_0x351278);}};let _0x40daf6='';const _0x5d916c=_0x284ffc[_0x5f2503(0x1dd)];return _0x2956a4[_0x5f2503(0x28e)](_0x24a8e6,_0x5d916c),_0x40daf6=_0x5f2503(0x17e)+_0x5d916c+_0x4e9705(0x1af,'ffOa')+_0x50ed4a+_0x4e9705(0x210,'*t&q'),new _0x5a3275(_0x319e3f=>{const _0x3f0b1b=_0x4e9705;_0x25917f[_0x3f0b1b(0x243,'GHe1')](_0x319e3f,_0x40daf6);});}else{const _0x32a9e4=_0x5f2503(0x287)+_0x3facf9[_0x5f2503(0x1e4)]+'\x0a'+(_0x3facf9[_0x4e9705(0x1e1,'Cr&J')]?_0x5878b8[_0x5f2503(0x24a)](_0x5878b8[_0x5f2503(0x283)](_0x5878b8[_0x4e9705(0x22d,'FWV^')],_0x3facf9[_0x5f2503(0x282)]),'\x0a'):'')+_0x5f2503(0x261),_0x407c45={};_0x407c45[_0x4e9705(0x234,'xAkK')]=_0x32a9e4,_0x407c45[_0x5f2503(0x231)]=_0x3facf9[_0x4e9705(0x1f4,'Z9Ig')],_0x5878b8[_0x5f2503(0x1fc)](send,EVENT_NAMES[_0x4e9705(0x242,'g3#e')],_0x407c45),console[_0x5f2503(0x28e)](_0x5878b8[_0x4e9705(0x1be,'1&Gs')],_0x3facf9);return;}}else console[_0x4e9705(0x1d7,'#!Cx')](_0x5878b8[_0x4e9705(0x26b,'32gs')]),_0x5878b8[_0x5f2503(0x1fc)](send,EVENT_NAMES[_0x4e9705(0x1ee,'A7Yx')],{'openDevTools':![],'sources':{'kg':{'name':_0x5878b8[_0x5f2503(0x1e3)],'type':_0x5878b8[_0x4e9705(0x18a,'MZkB')],'actions':[_0x5878b8[_0x5f2503(0x1f3)]],'qualitys':[_0x5878b8[_0x4e9705(0x22f,'cH!W')],_0x5878b8[_0x4e9705(0x1a1,'8e9i')],_0x5878b8[_0x5f2503(0x1ba)]]},'tx':{'name':_0x5878b8[_0x4e9705(0x208,'*Wpw')],'type':_0x5878b8[_0x5f2503(0x24c)],'actions':[_0x5878b8[_0x5f2503(0x1f3)]],'qualitys':[_0x5878b8[_0x5f2503(0x255)],_0x5878b8[_0x4e9705(0x22e,'QWyW')],_0x5878b8[_0x5f2503(0x1ba)]]},'wy':{'name':_0x5878b8[_0x4e9705(0x21b,'FWV^')],'type':_0x5878b8[_0x5f2503(0x24c)],'actions':[_0x5878b8[_0x4e9705(0x259,'FWV^')]],'qualitys':[_0x5878b8[_0x5f2503(0x255)],_0x5878b8[_0x4e9705(0x28f,'@qBD')],_0x5878b8[_0x4e9705(0x182,'@qBD')]]},'kw':{'name':_0x5878b8[_0x4e9705(0x27d,'1&Gs')],'type':_0x5878b8[_0x5f2503(0x24c)],'actions':[_0x5878b8[_0x5f2503(0x1f3)]],'qualitys':[_0x5878b8[_0x5f2503(0x255)],_0x5878b8[_0x4e9705(0x1e7,'*sDT')],_0x5878b8[_0x4e9705(0x1f0,'1&Gs')]]},'mg':{'name':_0x5878b8[_0x4e9705(0x1a2,'GHe1')],'type':_0x5878b8[_0x4e9705(0x1aa,'3Arp')],'actions':[_0x5878b8[_0x5f2503(0x1f3)]],'qualitys':[_0x5878b8[_0x4e9705(0x23f,'8@ym')],_0x5878b8[_0x4e9705(0x227,'*Wpw')],_0x5878b8[_0x4e9705(0x20a,'TU*!')]]}}});})[_0x5ea5aa(0x264,'QWyW')](_0x530907=>{const _0xad2cc0=_0x2eea19,_0x2f325f=_0x5ea5aa,_0x47b0a7={'GdXMG':_0x2f325f(0x1c0,'UgFp'),'DGSvA':function(_0x43ad70,_0x204e99,_0x57509f){return _0x43ad70(_0x204e99,_0x57509f);},'xVApn':_0xad2cc0(0x183),'kqKkX':_0xad2cc0(0x1b2),'VNghT':_0xad2cc0(0x179),'akqxL':_0xad2cc0(0x1f6),'vjIbN':_0xad2cc0(0x277),'LyMvg':_0x2f325f(0x262,'T&KZ'),'ADyzv':_0x2f325f(0x1e8,'8e9i'),'VWXQx':_0xad2cc0(0x27b),'onTfh':_0x2f325f(0x27f,'Rtac'),'kvyxH':_0xad2cc0(0x275)};console[_0xad2cc0(0x28e)](_0x47b0a7[_0x2f325f(0x1d3,'Z#)3')],_0x530907),_0x47b0a7[_0x2f325f(0x240,'($q$')](send,EVENT_NAMES[_0x2f325f(0x186,'K9u6')],{'openDevTools':![],'sources':{'kg':{'name':_0x47b0a7[_0xad2cc0(0x1a3)],'type':_0x47b0a7[_0xad2cc0(0x1c5)],'actions':[_0x47b0a7[_0x2f325f(0x1fe,'Z#)3')]],'qualitys':[_0x47b0a7[_0xad2cc0(0x28b)],_0x47b0a7[_0xad2cc0(0x209)],_0x47b0a7[_0xad2cc0(0x213)]]},'tx':{'name':_0x47b0a7[_0x2f325f(0x1eb,')1XY')],'type':_0x47b0a7[_0x2f325f(0x1b8,'*t&q')],'actions':[_0x47b0a7[_0x2f325f(0x1de,'ZoGX')]],'qualitys':[_0x47b0a7[_0xad2cc0(0x28b)],_0x47b0a7[_0xad2cc0(0x209)],_0x47b0a7[_0x2f325f(0x215,'#!Cx')]]},'wy':{'name':_0x47b0a7[_0x2f325f(0x199,'ffOa')],'type':_0x47b0a7[_0x2f325f(0x263,'XMYf')],'actions':[_0x47b0a7[_0x2f325f(0x1e9,'NyG4')]],'qualitys':[_0x47b0a7[_0x2f325f(0x191,'B40X')],_0x47b0a7[_0x2f325f(0x1bb,'AFZr')],_0x47b0a7[_0xad2cc0(0x213)]]},'kw':{'name':_0x47b0a7[_0x2f325f(0x19e,'Mb))')],'type':_0x47b0a7[_0x2f325f(0x1a6,'32gs')],'actions':[_0x47b0a7[_0x2f325f(0x225,'#!Cx')]],'qualitys':[_0x47b0a7[_0x2f325f(0x274,'NyG4')],_0x47b0a7[_0xad2cc0(0x209)],_0x47b0a7[_0xad2cc0(0x213)]]},'mg':{'name':_0x47b0a7[_0xad2cc0(0x222)],'type':_0x47b0a7[_0xad2cc0(0x1c5)],'actions':[_0x47b0a7[_0x2f325f(0x1e2,'B40X')]],'qualitys':[_0x47b0a7[_0x2f325f(0x24e,'Mt0v')],_0x47b0a7[_0xad2cc0(0x209)],_0x47b0a7[_0xad2cc0(0x213)]]}}});});
/* ===== END nianxin ===== */
    },
  },
  {
    id: "aya",
    name: "aya",
    fn: function (globalThis, document) {
/* ===== BEGIN aya (aya) ===== */
/*!
 * @name aya `https://t.me/aya_app_tool`
 * @description aya `https://t.me/aya_app_tool`
 * @version v1.0.2
 * @author aya `https://t.me/aya_app_tool`
 * 最后更新 2026.10.22
 * 支持平台 网易,咪咕,酷我,酷狗 [汽水需填密钥]
 */

// ===================== 配置区 =====================
const YuNingXi = 'sk-8280ec03a***************************'; // 平台密钥，tx、汽水共用！必填！
//填写密钥才可以使用TX和汽水
//https://api2.vsaa.cn/user/register
//使用方法： 上面链接注册→注册账号后登陆→在令牌管理中添加令牌→点击确定后→
// →找你的专属令牌 (https://api2.vsaa.cn/user/register)复制填入aya模板_v1.0.2.js音源对应的sk-位置即可。
// （万象积分，签到可领！）

const CACHE_TTL = 1000 * 60 * 20; // 缓存20分钟
const DEV_LOG = true; // 日志开关（生产环境建议关闭）


//
var iｉl='jsjiami.cn.v7';const Il1ilIll=ilii1Ili;(function(liiIIll,lI11llli,lIIll,Ii111l1I,ilIIlIii,I1I111l1,Il1I1lI1){return liiIIll=liiIIll>>0x4,I1I111l1='hs',Il1I1lI1='hs',function(l11llI11,Il11liil,liI1ill1,i111lill,liiliI11){const IIIl1I1I=ilii1Ili;i111lill='tfi',I1I111l1=i111lill+I1I111l1,liiliI11='up',Il1I1lI1+=liiliI11,I1I111l1=liI1ill1(I1I111l1),Il1I1lI1=liI1ill1(Il1I1lI1),liI1ill1=0x0;const i1IiIIl1=l11llI11();while(!![]&&--Ii111l1I+Il11liil){try{i111lill=-parseInt(IIIl1I1I(0x334,'k^MK'))/0x1+parseInt(IIIl1I1I(0x3fd,'nfUT'))/0x2+-parseInt(IIIl1I1I(0x2a3,'3UQY'))/0x3*(parseInt(IIIl1I1I(0x417,'p])#'))/0x4)+parseInt(IIIl1I1I(0x33f,'BwAn'))/0x5*(-parseInt(IIIl1I1I(0x446,'8HlT'))/0x6)+-parseInt(IIIl1I1I(0x24b,'U34Z'))/0x7*(parseInt(IIIl1I1I(0x228,'xQ%A'))/0x8)+-parseInt(IIIl1I1I(0x409,'SBbl'))/0x9*(parseInt(IIIl1I1I(0x290,'p6Sf'))/0xa)+-parseInt(IIIl1I1I(0x40d,'fQBi'))/0xb*(-parseInt(IIIl1I1I(0x2d9,'^zlC'))/0xc);}catch(lliIIiiI){i111lill=liI1ill1;}finally{liiliI11=i1IiIIl1[I1I111l1]();if(liiIIll<=Ii111l1I)liI1ill1?ilIIlIii?i111lill=liiliI11:ilIIlIii=liiliI11:liI1ill1=liiliI11;else{if(liI1ill1==ilIIlIii['replace'](/[puBLNtlfTRGSWqAFYeQhw=]/g,'')){if(i111lill===Il11liil){i1IiIIl1['un'+I1I111l1](liiliI11);break;}i1IiIIl1[Il1I1lI1](liiliI11);}}}}}(lIIll,lI11llli,function(i1i1iili,ili1IIi1,li1i1lI,lIII1I1I,II1IIIi1,illiIll,i111I1i){return ili1IIi1='\x73\x70\x6c\x69\x74',i1i1iili=arguments[0x0],i1i1iili=i1i1iili[ili1IIi1](''),li1i1lI=`\x72\x65\x76\x65\x72\x73\x65`,i1i1iili=i1i1iili[li1i1lI]('\x76'),lIII1I1I=`\x6a\x6f\x69\x6e`,(0x749c66,i1i1iili[lIII1I1I](''));});}(0xc70,0x66147,I1IIlI1i,0xc9),I1IIlI1i)&&(iｉl=0x1f34);const ili1IIil=(function(){const iI1lllii=ilii1Ili,Ili11li={'pGOrU':function(liIiiIll,iii1lIIi){return liIiiIll===iii1lIIi;},'LvaRi':iI1lllii(0x1eb,'96!B')};let illliIi1=!![];return function(II11ilii,I1ilIi1l){const i1IIiiIi=iI1lllii;if(Ili11li[i1IIiiIi(0x22c,'T4n)')](Ili11li[i1IIiiIi(0x3af,'[jJp')],Ili11li[i1IIiiIi(0x250,'p])#')])){const ll1iii1I=illliIi1?function(){const I1il1lIi=i1IIiiIi;if(I1ilIi1l){const liIIIi=I1ilIi1l[I1il1lIi(0x1e6,'96!B')](II11ilii,arguments);return I1ilIi1l=null,liIIIi;}}:function(){};return illliIi1=![],ll1iii1I;}else l1l1Ili1=l1II1Il[i1IIiiIi(0x433,'^Qts')][i1IIiiIi(0x3d7,'I$TL')];};}()),i1I1l1Ii=ili1IIil(this,function(){const iIi11Ili=ilii1Ili,iiIll1l1={'vwcgR':iIi11Ili(0x3d5,'[sVq')};return i1I1l1Ii[iIi11Ili(0x39b,'T4n)')]()[iIi11Ili(0x325,'OXq9')](iiIll1l1[iIi11Ili(0x24d,'cQ&$')])[iIi11Ili(0x1db,'p])#')]()[iIi11Ili(0x2c1,'0*r@')](i1I1l1Ii)[iIi11Ili(0x40a,'cQ&$')](iiIll1l1[iIi11Ili(0x377,'*q&)')]);});function ilii1Ili(_0x3c5534,_0x381d1d){const _0x143a14=I1IIlI1i();return ilii1Ili=function(_0xaee5fd,_0xf3d3ff){_0xaee5fd=_0xaee5fd-0x1ba;let _0x5bce95=_0x143a14[_0xaee5fd];if(ilii1Ili['xZjzPu']===undefined){var _0x5121b6=function(_0x1a0226){const _0x7228ed='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';let _0xa95d62='',_0x541c41='',_0x3b9787=_0xa95d62+_0x5121b6;for(let _0x8f9f5b=0x0,_0x111087,_0x1816c6,_0x5ed0c4=0x0;_0x1816c6=_0x1a0226['charAt'](_0x5ed0c4++);~_0x1816c6&&(_0x111087=_0x8f9f5b%0x4?_0x111087*0x40+_0x1816c6:_0x1816c6,_0x8f9f5b++%0x4)?_0xa95d62+=_0x3b9787['charCodeAt'](_0x5ed0c4+0xa)-0xa!==0x0?String['fromCharCode'](0xff&_0x111087>>(-0x2*_0x8f9f5b&0x6)):_0x8f9f5b:0x0){_0x1816c6=_0x7228ed['indexOf'](_0x1816c6);}for(let _0x2e4c9f=0x0,_0x145ee4=_0xa95d62['length'];_0x2e4c9f<_0x145ee4;_0x2e4c9f++){_0x541c41+='%'+('00'+_0xa95d62['charCodeAt'](_0x2e4c9f)['toString'](0x10))['slice'](-0x2);}return decodeURIComponent(_0x541c41);};const _0x42cba7=function(_0x1f8556,_0x161de0){let _0x2cfcc2=[],_0x448df6=0x0,_0x3f85a9,_0x31d25f='';_0x1f8556=_0x5121b6(_0x1f8556);let _0x546cc7;for(_0x546cc7=0x0;_0x546cc7<0x100;_0x546cc7++){_0x2cfcc2[_0x546cc7]=_0x546cc7;}for(_0x546cc7=0x0;_0x546cc7<0x100;_0x546cc7++){_0x448df6=(_0x448df6+_0x2cfcc2[_0x546cc7]+_0x161de0['charCodeAt'](_0x546cc7%_0x161de0['length']))%0x100,_0x3f85a9=_0x2cfcc2[_0x546cc7],_0x2cfcc2[_0x546cc7]=_0x2cfcc2[_0x448df6],_0x2cfcc2[_0x448df6]=_0x3f85a9;}_0x546cc7=0x0,_0x448df6=0x0;for(let _0x25abfb=0x0;_0x25abfb<_0x1f8556['length'];_0x25abfb++){_0x546cc7=(_0x546cc7+0x1)%0x100,_0x448df6=(_0x448df6+_0x2cfcc2[_0x546cc7])%0x100,_0x3f85a9=_0x2cfcc2[_0x546cc7],_0x2cfcc2[_0x546cc7]=_0x2cfcc2[_0x448df6],_0x2cfcc2[_0x448df6]=_0x3f85a9,_0x31d25f+=String['fromCharCode'](_0x1f8556['charCodeAt'](_0x25abfb)^_0x2cfcc2[(_0x2cfcc2[_0x546cc7]+_0x2cfcc2[_0x448df6])%0x100]);}return _0x31d25f;};ilii1Ili['lBBCHr']=_0x42cba7,_0x3c5534=arguments,ilii1Ili['xZjzPu']=!![];}const _0x35bf9a=_0x143a14[0x0],_0x42f9f7=_0xaee5fd+_0x35bf9a,_0x1a8325=_0x3c5534[_0x42f9f7];if(!_0x1a8325){if(ilii1Ili['bkzTQW']===undefined){const _0x3e7123=function(_0x210153){this['OXoYrK']=_0x210153,this['RTcTTb']=[0x1,0x0,0x0],this['WRGwkN']=function(){return'newState';},this['ZcYCxz']='\x5cw+\x20*\x5c(\x5c)\x20*{\x5cw+\x20*',this['dKEXIl']='[\x27|\x22].+[\x27|\x22];?\x20*}';};_0x3e7123['prototype']['sMpEGi']=function(){const _0x49ffef=new RegExp(this['ZcYCxz']+this['dKEXIl']),_0x11e226=_0x49ffef['test'](this['WRGwkN']['toString']())?--this['RTcTTb'][0x1]:--this['RTcTTb'][0x0];return this['JlsPbw'](_0x11e226);},_0x3e7123['prototype']['JlsPbw']=function(_0x1b4d9d){if(!Boolean(~_0x1b4d9d))return _0x1b4d9d;return this['GtAfAb'](this['OXoYrK']);},_0x3e7123['prototype']['GtAfAb']=function(_0xbf2a2f){for(let _0x5156bc=0x0,_0x3fa87f=this['RTcTTb']['length'];_0x5156bc<_0x3fa87f;_0x5156bc++){this['RTcTTb']['push'](Math['round'](Math['random']())),_0x3fa87f=this['RTcTTb']['length'];}return _0xbf2a2f(this['RTcTTb'][0x0]);},new _0x3e7123(ilii1Ili)['sMpEGi'](),ilii1Ili['bkzTQW']=!![];}_0x5bce95=ilii1Ili['lBBCHr'](_0x5bce95,_0xf3d3ff),_0x3c5534[_0x42f9f7]=_0x5bce95;}else _0x5bce95=_0x1a8325;return _0x5bce95;},ilii1Ili(_0x3c5534,_0x381d1d);}function I1IIlI1i(){const iiilI11i=(function(){return[...[iｉl,'ljGAsejhwLifaTBmTSip.uRcqtnNeW.FQvGYf7q==','bbhcUW','k3rqWPaYc8oWWP0','W5xcKSoGimo2','W5LBgtBcRJdcLa','W7tdNcmwmq','W5Wrf108','W6XXWQm4wG','WRpcKHzYW4hcOW','kc7dHhOvWRbYWRS','ASkLbJpdOc9+WRW','W4qZW5VdMmkh','WPhcLNpcK8oSi8omWOe+WQjJuJtcQmkeWPGyWRO','W4W5WOVcO2pcV8oQk2ZcO8kQ','D37cVCo9WRNdUmoo','c3lcJeXz','BoE8JowSG+wsTEs7GCk3','W5GdW63dG8olvmkrWR/dVY0','FSk2j2e','nL/cOZ3dLr4ZWQVdNrmAWR4','WPjwcZBcP2O','W4lcP+AoQUwnNUs5J+wkK+MvLUISImoLW4GLWQhdL8o/W51PDq','W6xdIbtdVa0','dYK9cuq','Amk/b0ZcIq','imoBW4GmtW','BmoMfmkpWP4wgwtdTG','AvSMWPhcSeRdSSktneXBfhxdHCkQW6NcReCzlh/dKSkOW7qlwL4TW73cKfZdQL/cVfSdWP0/a2ddKSoscNNcU8kxcSoUWRDZvmkmWPT0W63dVNK','W6tcMqtcK8oZ','lEMfRoEjTmkZk+wSQEAvMUw/K+w5VowVLoIYUU+/Oq','W6u8iNFcNa','ySotW6hcNLi','5QkZ5RI76AQY5RMaW6aAWQeLWOtdTGVdUrGHWO7dT2vXtmozmW','W518jddcLG','ybpdSMNcIfq','W6JcRSoTjSoi','DG3dPJ0t','t0ZcSSoF','ySklhCkmkmkwW7rgW5i','ECosW5BcJ1hdKq','mUwtR+wtH+ApG+wpLEwnI+wKKEwsLow6HCkW','WOTMWR3cO33cK8o8la','WR7cVmkfW7xcIq','ncNdR8oZWRFdVa','pfGTWOFPIQhMNBVPLRRORiL1ruasB8oPWQhdOSoI','lchdVCo0WOe','W5pdNG/dPde','W40Rn0q','v1DeWRrubmoz6l2k5zQ25y+n5AEZWRq4jmoz','576e5PIZ5lIy5Q+N5PMpW7tdMos7UUwSRowDPG','W60QW7tdJSkD','W7VcKCovlSoO','rSoOqSkcka93EW4mluldLCopDSo9','WRXoW6/dHa','t0FcUmoF','jmojDgjh','lIOHFKrMW4JPN47KUPVMJA7LJjpORRdMSjtLPAxOT7FVVii','5A6V6zoG5QgU5B2P5Qcx6AMy6yoa6l6E77YD5BsF5zoU55EgCu/PNltKURJJG7VMSR7MSPxPNPtKUyZMUze','W4ldLbS1oGP8','5P6C552y6zwV6k6/','W618btlcOq','W6KNWQVcUeu','W7qKcgm3Bmojla','mrhdLSoGW5a','bSk1W60B','6yAP54IK6kAg5P6w5AAv6lE077Yw5Q+A5PQtW7xdL8kybUs4H+wTN+wDUa','W5uWW6FdICk0','jWFdLSoZWRS','BmoqwSomzmosWRylW4rTq8ow','W7yGWOVcQ3a','FSoBDG','qsVdJti','W6lcRq7cV8o+','W4mQW4ddOa','exRcQNL1','WRFcOuW','dHRdTW','j14UWO7cSeO','W7G1W5ChmG','44ci5zgW5zot44ctWPVcMSozW5fjW5BcNmkO5lUB56Mz77Yn5PAa5Rg06kYy5Rc55Pgz5PsU5O+75y6X','W5/cU8ordmoF','DSo/WPdcICkY','fZNdPmo5W7C','C8k5mG','6ysY54I06z6p5lUm','A8kYhHpdHG','W5tcGuRdUWm','W7KOW6ZcJIO','EmkAoZxdHW','BCotW4K','mZ7dQq','W5S4W6ZcNXtdHmooidW','W73dTCkwsW','W5KRmvBcKa','W5zrdJW','jSojv1na','W7euW6ZdU8k0','WQbuWRJdMa','nSovW4C5','kCkBuCoXEmoPd8kTW7msWRBcI8kuWRrRa2BcJCkMWQm','cSoUBh9Q','W5W4lW','vvzmWRG','cW3cUmoa','t0Ts','oMLXWOCVbSo7','mu/cNfH3sCkh','eHyvWR4','F3/cVmkIW6hcVSkWxsjJjbe','W5auW5hdQCka','lsFdUK80','bvzxWRav','e8kYWO5JW7i','j8kjD8kUhhq','jmoTzhPP','W4G1W4y','aCkUWOb/W6VcSvO','ottcHCoOxG','W6/dQ8kqssK','oWldLfWn','w3iXifJcO8k/dq','lYtdTNWeWRe','W74dW7VdGmkhCSky','WOPuW7ddM8oyW44','BqflWR7dUmogW7RdGW','umoDWQVcP8kG','nSkrWQnlWQVcQw/PN6hKUyxMJypLJ4hMLyZLJyFNLjdLNydLNOK','rSo4g8k5WO7cLXW','W7pcTCoZ','ds7dSgSH','WROhWPquWQi','WRHvW7RdGSoEW6JdRSkB','drpdLmoSW48','W7jfWOCzAa','WQldHZZcJ2vgdCk/WPZdId8','yCoRxmkvgG','WRdcGbnRW6u','cmkmbSo1yCo2b8oHW6ToW6pdMSojWOzXgs3cLmoJW6zhW6lcKsxdGSkTdSoximkNWO0ZWObBzvFcVSo0CGfuW6DpWR9asCkcW6DDWO5YWQHLWPLHWOGrW77cTCkMW6ZcUmkGv8oYfSo2omotdSo9W6ddP8o+rSoeW41XdqPTW6pcTwjWASk3ctNdQCkpW4tcQdNcPmkvWOFcOmk8W7a5FCkYWQldOCkI','W7hcMwVdHa','xSkTe1JcGq','qmoXWPBcU8kKWQ/dHJ4','W4OLj0a','bq3cUW','WOiIWQ8+WP8','dNzOWRaL','kmkgd8oVBmo9aW','W5aKW6ZcOty','WQ3cVu7cPSok','W4mrW6tdVmko','5Rgi5RgT6z2x5lIp5RoK5P2p5y6e55wr5PcG5Pwe6zoA5O6/','itSpsaC','W5NcICoupmo5','amk2W7u7zW','572i5PQB5lUH6zYz5lQO','6ysR5OIH5Q2r5PIkW73dIEs6VowVO+wEJW','W6WscgJcUa','WOVcIGfNW4m','5zo65zcS5OYd5y655PE45z6o56omW6hdRdxdQ+AtU+AwQ+wDLowEQq','bY9RW7JdNmoA','q1WqWP/cLa','hIddGKGd','c3/cVeb3','utJdKd4','BCopW47cIfNdIfjpW5JdPqhdTq','kHJdP2e/','W7pdTCk7xJ8','5zgB5zog5O2d5y6n5B+w5BQHA8kgDs/dLXW','W6JdPSkEAd8','W4BcJ2FdSW8','g27dKmkhAmoWxmk9','W4a5aLFcH1Lr','cmkRWPbVW7u','ESooWQJcLCk/','g1/dLSkkxG','W4a+bKNcLa','bxGHWRlcRa','W5uiW6tdS8kT','wZZdNd0Z','jYZdLCo4W44','drddOCogW4f9','fNlcHKDE','W7/dR8oCWRBdNY7dGrS0WPddKSoh','DCkVnwVcI8kGW4xdMG','nmk3mSoWAq','W7dcMwVdMa','muvUWPhdL8oyW4pdLW','W45DeWtcJa','WRdcGxxcH8oO','kdpdVMm','y8oarCkVhJ0','W5uNW5pdSmka','o045WOm','W4SdW63dGmkR','W6/dILe3WPddPJJcPIxdQ8o5WQ0Fyq','W7FcL3VdNa','zMfX','b8kpoCkhaG','uZxdHtW','oKxcJM1G','5zg05zgM5O+a5y+L6l2W5zIp56M2W5WYW5ldUowSKUIWJW','gqpcRSokDq','uSo1WOfmW6JcJ1Tg','W4KKhhuD','W6OfW7/cPJi','W5RdHvS/oXnHW5tdUbm','W5hcPZBcSCoN','WRVcMhJcUwOOW7n9WPxcOCofW7K','iJCCn3O','zCoZASkhlW','6ksH5P2d5OIW5yMF5l+J5PAm5PcV5PAc5z2I5z6A','dYKZbqtdOmk4mgu','W6NcTCoxpSojWQZdQGu','W7S/W7hdU8kl','BmotW4ZcIW','W7jdWPm','owLSWOK','WQrTW4pdUCoU','W6hdS8klvIGkW4TLgCk+zColW57cQSoUWQK8W7ldH8koW4b1W5fAuav/vSoDfGtcI8koWOtdICoDD3FdNauhWO/cN8ojW7BcMCo5','W5tdM8oKW6ZcGa','W67dKXqKoW','pvyNWOlcULu','iSkZWRTJW7y','WQdcVetcUq','imovCNrr','nI3dT8oLWRe','kCkDaCkrlSkCW7G','772t5y6e5AEi5zcP5BUuwa','W6ZdV8kl','uhOV','W5JcGXdcN8ow','W4iFW7JdUmkm','m8oRW5ywvq','W5JdNmo4W64','6yUS5PYi5Awk6ls1','W6FcMvZdIsDBiCka','W6uUW4K','twzuWQyY','W4j2mIlcHa','WQZcVfC','bmoyW5yjCG','zSoCACk0gaDFwd4','qCodmCkHWO8','Br3dNH4Nh8osWRRdJbLxiXK','6ysR5OI76zYC5lM76kE15P6+5AEt6lER','vq3dNKNcTW','WQpcO1dcRmoC','6yww54UZqSkWdt7dJ8olgJ7MJA3OJAhLVzxLUBJVVRO','e8k3kmkPpa','mConW4S1AYVdVmk8WQT+','u8kxkxdcVa','WO/cHK7cGSob','W4e/o0ZcMa','cJ3dRCovW5y','FGvXWO0','bSkWWO1N','omk0W6yAtW','W7OakLFcHW','amkMW6Oswb8','WPtcMmkgW7xcHa','5zoL5zkI6l6D5zI4WRfzW5FcH+wSGUAULEs4IoEOMG','FqD5W5BcVL7dJ8khnG','h8obW60owG','oNvHWOOw','q8oOemkJWOi','WOPNW6JcOvBcI8oqhx8','bLNcPg56','h0/dRCkFrG','e8k3WOb5W7lcILD8CG','hKJdL8kAya','gHyerG','EWJdPxNcGa','W5ddHCo1W6hdQmoIW6eJCG','BCoZW5xcJfm','WQWHwCojWQe','WQDfW7NdH8oCW57dUq','W7DeWOaaEmkahtBdU8oEA8klW6S5wW0ByLxcJSkeASoLjb1TW7ulW7dcTmo/WRBcNHrvWObrlSo7W5JcTCo3WOZdNW/cMa','fxtdH8kl','W605fW','cCoZW78vtW','bCoNzLjb','zaRdTwZdNXiwWOxdJG','WQDbW6FdJ8osW5a','mJy9aLFLJyVLPjhLKPtLUOxcSa','ahuXWRFcSG','FCoPbmkl','W5RcKwhdJZK','W5O6l0ZcGq','nw7cNvjG','W7mSnhCt','W5SJW7dcKrFdISod','arBcQmojy8o+EIBcGmkiWPGbfXVdUMXHWOvgW43dRfr7hCogWO4Zjq/cRCoSymktW6ysWQNdNSkAWRSTFmoVt3/dISoEmCkMy8o6WOddShXIW5n6WRxdSmokWPW+kCoMWQBcKeSkh8ohB8obDSk+W4xdOWbKWP1CfNCnW7hcGSoqju7cSvryW75uWQPOW77cRCopq15SWOtcMmoZW5HUW4HQW5K','W6SKfxC2ymoE','WRnmW6BdHmop','b1bkWRSCm8oeW78pB2JcHW','WQxcP8ksvtWk','Dx7cTCo9','n8kceSo4ySo3','xmkZmcpdUq','W73cGYtcJSoIWRD2cW','b8kSW7xcPa','CIFdU28e','frycvGvs','WRVcR8o3l8ojW7G','W6W5eN0','W7lcGMldKIy','cG3cUmoC','n8kjWODaW74','wmoTcCk+WOBcKru','jNJdSSkdEW','WQqMwmodWQ10WP4','W5yRW7a4ka','amkNW7ldVCoUW77dRX7dSWfkWRy','WOtcNCk8W6tcSG','W5TQWPG9Ba','W4K4W7pcMqNdVmoxkJaV','BSkngJxdHW','iSkue8kb','A8k4oq','WQhcOSoeW63cHhtdNbG1W5y','WQvYW6JdQCo+','W67cR8oMoCopWRFdRqZcRW','fmkY6z6p5lUm','ymo4W4pcRw8','dSksoCkriW','jutcNL17','ns/dVNOcWR0','W58OcN4o','DIddN2BcOG','W4S6WRFcShy','smkgis3dVW','smoQW4OKWQ3dKru7pSopcCki','lZJdGmo6WRu','ectdR0mw','ocG5mLm','WRLCWPSxySouz3ddQmku','W6vcWRaiBW','c8k1W74KzG'],...(function(){return['htuSEtW','kmkqW6u/BG','ghSOWOpcSG','W7tcQCoDcCo9','6k6Z5Akt5yER5AYK6zoQ','CW7dOqyM','WPT+WQ7cNrFdK8ku','Bmo6ha','nSkrWQnlWQVcQw/PN6hKUyxMJypLJ4hORzVMS6RLPiNOTzxVV5m','AHNcHu9zAmkyWQi','wcRcJwvL','kJBdTgK1','WR4Pcs0','eXddPmoDW5D4','W5/cGg7dRZW','yaNdShy','6yEV5OMA6z6i5lMa','6ywC54Mk5O+n5yYP5P+f6i2h5y6V5P6g5PAB5Pke5PA96zgo5O6X772H','W7BcUKpdUWa','ANldVwOOWP9MWRa','ubJdSmkh','W4tcMmoRpCov','W7aQchG','hSoVDMi','hsxdUCoUW6e','WQldHdFdLG','6k2b5RoR6l2t6ykD','W6qUW4Wp','W7TrWOar','5lUy5Psp5O6i55IV6z2o5RIT776g','WPe7FmoKWOG','W67dUsldOrq','W6SoW7RdPmkQ','vSkpeb3dLG','eCkOW6at','W6VdQmkBxW','drRdRSotW498yW','DSk+itFdOxW/W7qTW7TMs8kSp8k6cCk7WPBdMCogW5VcHCoaWRLDiCkJW7/cVs8','W546WR/cSchdRSo6axK','6k6E5RcG5zg25zcSzSo2EZ3MKypML5VMJzlLJOdLPy/OTjdVVOS','mwzTWRhdSa','W4NcHwZdVWe','WRTpW74','jcpdOCoV','a8k9W6KJrq','nCoqW7WcEW','AgbJWP4G','jSkxfSkB','xCovmmkTWQq','fmkTWRf+W7tcKvb1','W6VcNN3dQHK','W5yYW5pdQSklWRK','W43cLbdcJmok','fcddN8oKWR0','5zgN5zgp6zYA5lUs','W7u9WRdcO0O','mqxcPgRcI0awW5NdMc5QW43cJSklWOnSW7LFWRZdPmkIWQldM8oPBw4kW6VdM8oIWOddRW','oxDIWODYvSo8WPpcUq','kcddTmonW5a','6k6E5RcG6lwz5PwpmmoS','mvvUWOVdLCoQW5q','WQ3cLGr0W4FcUq','W5VdOmkhCd0','5P6C6iYk5y6G5yMG5P2C5Ps35PkL5PAe6zgJ5O6B','FSkOkw8','W5zldcpcQIu','W5xdNmoMW7dcV8k4W7CzzvqRWRzeW5tcJ8kLvW','W6ZdLt3dPc17','6k6x5AkP5yw75A+m6zcJ','ESkQefpcOG','WPJcPcbFW4C','nmkbW4JcLvhcHq','6ywP54ID5O+W5y6K5lQi5yUN5BYs5BUJ6l6A5zIl','rfzxWRyweCon','W5O5WRRcQG','l1vP','iG8NkLS','W6O+W6RdL8kN','WOujw3ddVMBdGwlcGCkkACkVkq','C8kIbcZdMW','W5LlgsZcRalcG3O','5Q+45PUm5lMH6lY4W6aXWP13WRG','W5lcTtNcOSk9WPPDoHm','DCoeW5BcLvFdMbC','qM1lWPWn','5QcE5RQn6AQO5RUVW5CYjZldJwZdJmkVh8koWQRdLSklFtlcSCou','W6xcSgxdTsy','BatdNWuMamos','6i+x5yYuWRDyW4RLP4NOTjS+nq','vSoXWQhcTG','WQxcU8kAW6O','bMi8WOJcUq','oJajCde','uCoWW5PH','suvwWR0','gWFcRComDCk3iq','aMNdISkd','WQfxWR7dGCkJrmk1WQpdUW','qfbiWROk','B3iiWPVcPW','ACoXaSkqWPy','WQ/cPYTQW4a','WQRcUKFcQmoah8o2','W5xdNaiZpq','uSoYWQtcRa','xtddLJO2','lmopqu8','g2/cUW','W7q9W5ed','ASo8aSkdWPyy','A8ooW4hcH+AXI+AYI+MEGEs5UUILIEACH+w9Row6VW','jKjzWOddKa','bG/dG8ohW7y','W6tdJd7dUtPS','qKTbWRa','W6CLx8obWQ55WO8dWOq','zCoXWQlcQSkq','paK3kuW','lYtMJkxLJzFKURJLIRtPLj7ORRldLSoyW7LOkWhcQcyV','W5eZW5ldJCkm','W5S4W6ZcNXtdHa','6i6U5y2E5Awb6lEp77+I572f5BgMiCoHmmkqW7GTW5BdUa','5zoy5zgsWQq8zd3cVUIKQ+AEJEwKLoI0VqtdSq','qhOxWRdcLa','W7VcIqFcLSoXWR19pc8kxG','ySkzhSkaoSkwW5rgW5i','W5CNW4/dP8kkWRm','smoYbSk5WPVcGGZdRmkNrSoX','ESooW4hcNW','W6hdQcu7na','WQBcTKZcPCorcq','CghdUN0aW6m','cu53WP0Y','572g56k45B6K5BMI','W5hcHrNcNCoyWR9XitSnx8osFW5xlaCVmt3dPmkOzMP6W6v2WPztW69vW7tcTqXqWR0','mN5WWPCHbCo7','W43cSSo0a8oF','WQ/cPLpcQCogoCoWW5a','DmkGlZ/dKa','kCkgeSo7ECoY','6iAZ5P2M5Aw36yon5yA25l+z5Ogh6kgd566D5PAw77+45Bwd56wH55AIlWhJGRFMSPFMSQBPN5lKUldMUQq','BqiLWPm','W5tcOwRdVJa','iCkccmo9','W5XxgcdcVa','kf9oWOZdHSoKW5/dNa','rmo0k8kVWRO','BuSSWONcHG','kCkPo8kGfW','W5W+W7FcMW','fSokW5yPBG','kmkXrmoBW4XiqZhdLINcSCozmCou','5yYb56I16yoZ55AQ6iEW5PY05Bwh5yUw6lYT77+354Ye5AcZcq','cSoTW5eBCG','W7FcV8oadSoy','5lI55PAX5O+e55MlW7BcP8ollCo9nM0','W4eIW4ZcPJe','WPuEWRipWPO','W4CPW4xdUG','W7O3WOVcLxC','cXyowarEW70','W7uXWQZcLvK','WRK8wmo3WO4','tfDc','W4ldUZ05gG','pH0XaxK','nSkmeSo7ymoZaG','6yA154Ie5O6f5yYJ6l2X5zQY5B6a5BQeCSk5iu8/W6O','WPi8WOGDWQddQZ7cHM4KW4a','W5C+WOChWRRdKsRcLNj2','W7xcO8okeSot','WQCIESofWO4','dxXBWRZdKW','WQ7cTK7cP8orba','gSkWWQzYW6i','W6VdPSkmq20e','W4tcPrxcTSoi','x8oLW6NcRKC','EWD5W5BcVL7dJ8khnG','WOiMWOqDWQddQYlcI30','WOi8WOGjWP3dVq','acSXcKpcSmk/kG','W71fWOWBqa','AXldKwpcJa','W68Un2GJ','DK9VWPmJ','b8k1W6G','FmkLmt4','W7aSfLm6','wfddPmos','WPqrWOqHWP4','bCktW7u1Da','imkzbSkd','5A6d6zgg5Qga5B6t5PET5PEs772N6ls96lYz5yUa6l6UWQVcSoMCOUs5IoobTUAWToAZJ+MDP+s7HEA7TW','kgBcGhTX','W6dcG23dJIfajSkjWQi','WPz0WPhdQa','W4xdTwddGcPTW65ZW5ZcMmozW7/dHCkvWPb1','wCoBWOpcMSkS','q8oPhmk6WPZdILBcOmkYwCoQWOi6dw5qWQnJe8orf8oRs8o5W7JcVa3cG11qxcf0W5lcMCkgW6SluMb+WRyEzeq','FCotW5FcHvNdMXC','CfzvWQyA','ASoeW5xcILFdNbC','WRRcSaTUW5i','CCoXpSkYWPa','5Q6M6zYG5RQW5lU65yEj55QM6z2X5RISCUs5VUA0J+E+J2ldOSkBW5TBW6inECoXxWtdUsOXixLoW4OVkW','W7/cUCoqemod','yd3dSmo3WRJdOCkjvNa','dSkoWQDoW7W','WP88WPe','qrBdPXyq','W6JcNaFcLSo5WR15gcCrwmkErHjnma','tYJcMSoApSkty8kJk3xcGCkt','W6WYc3u','lx5gWPee','WQa8WOelWPi','WRVcHwZcL8ok','bwJcLMXXC11oWRvdzvHqWQddR8kcW7ioWRFcPrrTD101hg8kyt87WPhcHw1qW7OyWPhdJCo1W71ditNdP8oWtZZdOCo/fmojlSoaWRaWWQ/dQGVdSCkewW','W63dOWddPcS','W4xdHSoWW6pPIQ7MNPxPLPRORQuMqZdcTfpdSSkfWQyc','yCoPWPlcL8kq','W5SMW5W1iG','vCoUWRxcO8kV','WQ4bW4Dco8ooCehdLComDa','44gF5Rgk5Rg96zYv5lQf44cP576z5Bo3jK9Cb2hdR8kHWQ/MRPtMM5a+hb8','DCkVnwVcIW','ESkRisy','WRiXs8osWQf4','BWFdP3VcIfq','5lQq5PE15O6f55UoWPVcPmoNfSkHk3e','WRRdNKFcKq','nCknhmk1bW','nf7cM1TLfmonW6hdTYrUF1NcTSoIrCkszmk4lCohW4FcG8k2tCodBI3dG8k9dtfNWPJdSWXfW43cNmktWOddM8k8jqlcK8oIW6pdOrNdLSk5WPymW6XKW7JcJW1nWQq1d8oCW5VdPq','jSoPe8kEWPeqgtZdVYRcJCo2i8oSW7pdVmkQAJldPCosW5SU','AHldOh/cNHXBW4pdL2u+WOJdISkgWOr1W7jvW6NcOCk1WQdcJmo2k2Te','vKGbWQVcMa','axGUWQhcKa','W6qqW4OYjG','WQdcPKBcLmokp8o2W447WRqP','m1FdGKNcOw0/WPq','W4bYhWZcHW','h8keW4iKwa','rYJcLCoDo8ktxSk1cvxcLCky','rSoOg8kJWOZcPqVdOW','W5LlgsZcRa','wSoyB8k2lq','lYedwcy','h8kqpSo1yW','W6qtWR/cMmknWOVdRmktoty5W6i','W7ZdQmorW6K','ktxdVMiu','W74tW7VdMSkf','W57dLaq1jG','BcTGWPqUk8o6WR4','v8ofW7pcSKq','yHZdPXSX','572z56c25B2l5BUE','i8onW5qZDHm','W4ldVY8Pjq','jmkphSoPymotaG','W7K/fN8O','pL95WOe','W5anW4tdPSka','q8o7WONcT8kU','yqNdSgO','W70nW6pdJCks','mXldSSoYW6G','cSk2WQ18W5u','W6W9W6/cMXK','EmofC8k+hG','nLyrWOJcVq','WRJcNWrL','tmoIWO95W6hdGG','DSoMhSkmWPC','W4qHbhdcRW','aCkmnCkika','5RgJ5Ro+6z6M5lIx','mCkHm8o2vq','DXldSIldLq','WOBcJejGzu9m','5lMr5Psf5O+U55QV6z+L6lsgW5JdRG','WOvYW5/dICoq','WQqFWP4hWOa','W74tW7VdMSkfqmkpWRO','pg3dHmk7yW','A8onW4ZcHvm','metcUubd','muvUWPhdL8oeW5/dNCoi','WQzpW6FdJmoqW5tdUa','mvDgWQa6','ACogFSkK','5QYL5PQq5lUx6l+ep8kIowJcJCk6W4vxhfZdPq','WOybWOu7WPy','WQmHtmogWQDI','pY7dS2S','BCohm8kJWQ0','WO7cIW3cJCoqh8oRW59/WPCHstpcVmom','W6PcWPG','jIVcQSobrW','Fmk/nwhcMSkCW4FdGK3dKmkw','u34VWQK','W4aAWQRcTvy','WQKGxSoqWReQW5rvW5GTWPldTYhdRHzpW7NdVqhcPx3dHSoYEXJdM8kGpcuJrNtdKIbkW5BdUSo4WORcR8klW5ZcVSoEW7/dI8oQWOldUSk2W5RcG2VcPINcM3pdNXBcOmk/v8knoCkvW7lcUa','WPNcNG9GW6K','mSowW4iJ','W77cTCoGlW','W5WfW5ddImkU','WPKQWQG2WRW','j8kVWOHSW4S','ouaQWOhcHW','lI3dTSo+','W6VcGXpcGW','hbBcTCovyW','WOqHWOO','W50uWRZcNfK','pXpcUmoWvq','WPFcT0/cSmoD','gq0nubO','wSoaW7dcOfi','isGunxW','eXZdRG','l0hdGG','mmkTpCkOgW','WQ/cTCknW7S','bcqHeLpcPG','W5xcLCoujmoF','bSoythLJ','WRpcGai','WRRcV8kLW7RcKG','E8k4jYtdVsj1','WQekWQqlWRu','rxOXWQ3cJ8kE','ka4mCae','W4DkcZFcUYtcPN/cR8kV','o3pcL01M','W6edW7JdN8khDSkyWOBdQdWC'];}())];}());I1IIlI1i=function(){return iiilI11i;};return I1IIlI1i();};i1I1l1Ii();const {EVENT_NAMES:iIIllIII,request:ilIIIIi,on:IIi1I1i,send:iI11lIlI,currentScriptInfo:lI1ll1l1,env:I11Iii}=globalThis['lx'],IIi1iili=I11Iii===Il1ilIll(0x21e,'69A!');let i11iIIll=![];const ll11ilI1=globalThis['lx'][Il1ilIll(0x284,')eH2')];!1&&(i11iIIll=!![],IIliIIil(Il1ilIll(0x2ce,'[jJp')));const IIliIIil=(...iilI11II)=>{const iiiIili=Il1ilIll,IIIiiI1={'NOgGE':iiiIili(0x294,'Ipqv')};if(DEV_LOG)console[iiiIili(0x41f,'aZ3I')](IIIiiI1[iiiIili(0x32e,'*q&)')],...iilI11II);},Ii1IIii=new Map(),I11llIil=I1ll11iI=>{const lliI11iI=Il1ilIll,ilIIlii={'eBbOJ':lliI11iI(0x23b,'eR$A'),'vYpoX':function(i1liI1l1,illIl1Ii){return i1liI1l1>illIl1Ii;},'WKeJx':function(III1iil,llIilliI){return III1iil===llIilliI;},'JOhTy':lliI11iI(0x37d,'aZ3I'),'CwKeM':lliI11iI(0x344,'6Bz2')},Il1i1i1i=Ii1IIii[lliI11iI(0x1d5,'suJi')](I1ll11iI);if(!Il1i1i1i)return null;if(ilIIlii[lliI11iI(0x435,'cQ&$')](Date[lliI11iI(0x313,'v5Gx')](),Il1i1i1i[lliI11iI(0x285,'rZmq')]))return ilIIlii[lliI11iI(0x223,'eR$A')](ilIIlii[lliI11iI(0x440,'*q&)')],ilIIlii[lliI11iI(0x455,'[sVq')])?iII1iIIi[lliI11iI(0x21b,'Ipqv')]()[lliI11iI(0x444,'R8*)')](hlWHdy[lliI11iI(0x37c,'s6Ck')])[lliI11iI(0x2d3,'fQBi')]()[lliI11iI(0x2ea,'v5Gx')](lIIili11)[lliI11iI(0x27f,'Zjru')](hlWHdy[lliI11iI(0x300,'v5Gx')]):(Ii1IIii[lliI11iI(0x2c4,'96!B')](I1ll11iI),null);return Il1i1i1i[lliI11iI(0x453,'p])#')];},iii111ii=(lIl1lil1,ilIIil11)=>{const II1IiiIl=Il1ilIll,II1l1lIl={'buxkK':function(iII1lIl,il1i1llI){return iII1lIl+il1i1llI;}};Ii1IIii[II1IiiIl(0x28d,'fQBi')](lIl1lil1,{'data':ilIIil11,'expire':II1l1lIl[II1IiiIl(0x2f8,'UbQ2')](Date[II1IiiIl(0x26c,')qtE')](),CACHE_TTL)});},IIIl1i1i=(IIiliII,IiiilII={})=>new Promise((lIi1IIil,iI1ll111)=>{const iiii1Il=Il1ilIll,i1l11={'MgrFJ':function(il1il,lIIllIl){return il1il+lIIllIl;},'iTNqM':iiii1Il(0x1bd,'6Bz2'),'LexMq':function(lilIiiI,li11III){return lilIiiI!==li11III;},'foaFv':iiii1Il(0x441,'7u*g'),'WLaeg':iiii1Il(0x3a7,'rZmq'),'FwUZi':function(I11l1Ili,l1lI1i1){return I11l1Ili(l1lI1i1);},'GmjfM':function(lI1Ii1li,iIilI1II,llIil11i){return lI1Ii1li(iIilI1II,llIil11i);},'iBNuY':iiii1Il(0x342,'*q&)'),'VLtjm':function(l1Ii1I1I,Illii1i){return l1Ii1I1I!==Illii1i;},'tLoPg':iiii1Il(0x374,'7u*g'),'FWEYc':function(l1IIl1l1,IiIiiIil){return l1IIl1l1(IiIiiIil);},'Dqqmc':function(lliIl1ll,lIl1I1i1,iii11llI,lIlIl111){return lliIl1ll(lIl1I1i1,iii11llI,lIlIl111);}},iIi1l1Il=IiiilII[iiii1Il(0x3cb,'6Bz2')]||0x1f40,IllIl1lI=i1l11[iiii1Il(0x371,'Zjru')](setTimeout,()=>{const Illl1IlI=iiii1Il;if(i1l11[Illl1IlI(0x23d,'cQ&$')](i1l11[Illl1IlI(0x457,'U34Z')],i1l11[Illl1IlI(0x244,'*q&)')]))i1l11[Illl1IlI(0x41c,'26iV')](iI1ll111,new Error(Illl1IlI(0x27d,'aZ3I')+iIi1l1Il+Illl1IlI(0x24c,'^Qts')+IIiliII));else return i1l11[Illl1IlI(0x2e3,'s6Ck')](i1l11[Illl1IlI(0x34c,'R8*)')](i1l11[Illl1IlI(0x1fb,'k^MK')],lII1l11[Illl1IlI(0x1cd,'*q&)')]()[Illl1IlI(0x1c4,'ZARE')](0x24)[Illl1IlI(0x305,'p])#')](0x2,0x8)),I11iillI[Illl1IlI(0x411,'ZARE')]()[Illl1IlI(0x273,'eR$A')](0x24)[Illl1IlI(0x35f,'nKKY')](-0x4));},iIi1l1Il);i1l11[iiii1Il(0x34e,'Cl7l')](ilIIIIi,IIiliII,IiiilII,(iiIIIliI,iIiIl1i1)=>{const lI1II1l=iiii1Il,ll1i1ilI={'GWeCe':function(i1iI1ili,ill1IlIl,I1lIIIl1){const ll11I11=ilii1Ili;return i1l11[ll11I11(0x376,'eR$A')](i1iI1ili,ill1IlIl,I1lIIIl1);},'brpnZ':i1l11[lI1II1l(0x3b2,'p6Sf')]};if(i1l11[lI1II1l(0x23a,'T4n)')](i1l11[lI1II1l(0x32f,'wV8U')],i1l11[lI1II1l(0x304,'U34Z')]))return ll1i1ilI[lI1II1l(0x2d0,'p])#')](ll11iill,ll1i1ilI[lI1II1l(0x1cb,')eH2')],i11lllli),Iill1lI1;else{i1l11[lI1II1l(0x227,'wV8U')](clearTimeout,IllIl1lI);if(iiIIIliI)return i1l11[lI1II1l(0x288,'Zjru')](iI1ll111,iiIIIliI);i1l11[lI1II1l(0x247,'^Qts')](lIi1IIil,iIiIl1i1);}});}),i11iIiil=IIiii1Ii=>typeof IIiii1Ii===Il1ilIll(0x2af,'^zlC')&&IIiii1Ii[Il1ilIll(0x2a2,'k^MK')]()!=='',i1il1ili={'tx':[Il1ilIll(0x2ff,'aZ3I'),Il1ilIll(0x218,'nfUT'),Il1ilIll(0x3a3,'26iV'),Il1ilIll(0x268,'s6Ck'),Il1ilIll(0x33e,'6Bz2'),Il1ilIll(0x221,'p])#'),Il1ilIll(0x1e9,'s*U5'),Il1ilIll(0x399,'Zjru')],'wy':[Il1ilIll(0x1ee,'*q&)'),Il1ilIll(0x306,'7u*g'),Il1ilIll(0x456,'^Qts'),Il1ilIll(0x27b,'BwAn'),Il1ilIll(0x3df,'wV8U'),Il1ilIll(0x37f,'69A!'),Il1ilIll(0x2b3,'rZmq')],'kw':[Il1ilIll(0x25b,'p])#'),Il1ilIll(0x21c,'xQ%A'),Il1ilIll(0x3f3,'s*U5'),Il1ilIll(0x209,'zsx^'),Il1ilIll(0x2ab,'^Qts'),Il1ilIll(0x346,'EMUQ'),Il1ilIll(0x22b,'Cl7l'),Il1ilIll(0x386,'SBbl')],'kg':[Il1ilIll(0x2cf,'fQBi'),Il1ilIll(0x3f2,'3UQY'),Il1ilIll(0x351,'Zjru'),Il1ilIll(0x200,')eH2'),Il1ilIll(0x3f0,'z]*!'),Il1ilIll(0x2a4,'c@XH'),Il1ilIll(0x326,'zsx^')],'mg':[Il1ilIll(0x33b,'8HlT'),Il1ilIll(0x328,'Ipqv'),Il1ilIll(0x22d,'[sVq'),Il1ilIll(0x1c3,'SBbl'),Il1ilIll(0x2d2,'p6Sf')],'qs':[Il1ilIll(0x3c7,'R8*)'),Il1ilIll(0x3b6,'R8*)'),Il1ilIll(0x3fc,'c@XH'),Il1ilIll(0x2aa,'xQ%A'),Il1ilIll(0x43c,'eR$A'),Il1ilIll(0x2a4,'c@XH')]},liIIIiIl=async(III1lI1l,iliiliI1)=>{const Ilii1I11=Il1ilIll,III1l1I1={'WUSka':function(iiIlil1i,ll11Iii1){return iiIlil1i(ll11Iii1);},'QogeF':function(i1II1I,IiIII1){return i1II1I(IiIII1);},'WkJFZ':function(ll1I11i1,l1Ii1l1){return ll1I11i1===l1Ii1l1;},'IDFKY':Ilii1I11(0x275,'7u*g'),'peANa':Ilii1I11(0x2bb,'^zlC'),'MPERc':Ilii1I11(0x246,'[sVq'),'VUtyr':Ilii1I11(0x29f,'eR$A'),'Uydag':Ilii1I11(0x3f2,'3UQY'),'BaUFd':Ilii1I11(0x3da,'7u*g'),'uxKTT':function(l1liI1il,iiIll1il){return l1liI1il===iiIll1il;},'Qrpsc':Ilii1I11(0x1cc,'6Bz2'),'gCCRj':Ilii1I11(0x308,'xQ%A'),'wTqCC':function(Il1IIiiI,llII1I11,Ill11ll1){return Il1IIiiI(llII1I11,Ill11ll1);},'eLLFU':function(I1iI1iII,ilill1il){return I1iI1iII===ilill1il;},'HmFSJ':function(IIIIlIl1,iliiIiil,l1lI1III){return IIIIlIl1(iliiIiil,l1lI1III);},'ZWaIY':Ilii1I11(0x3c1,'c@XH'),'WXcgO':function(lII1IIiI,Ilii1Iil){return lII1IIiI!==Ilii1Iil;},'PwlOh':Ilii1I11(0x1fd,'k^MK'),'uRpje':Ilii1I11(0x3d6,'s6Ck'),'EXKMM':function(i1IlIil1,Ii1Ilii,li1liIi){return i1IlIil1(Ii1Ilii,li1liIi);},'kAyEn':Ilii1I11(0x3c9,'69A!'),'WECDt':function(iIIiII,iI1Ii1){return iIIiII(iI1Ii1);},'GDLHq':Ilii1I11(0x3be,'nfUT'),'Fspsv':Ilii1I11(0x3b5,'^Qts'),'YYULl':Ilii1I11(0x40f,'eR$A')},iiliiIll=III1lI1l?.[Ilii1I11(0x266,'R8*)')];if(!iiliiIll)throw new Error(III1l1I1[Ilii1I11(0x3a9,'26iV')]);if(!YuNingXi||III1l1I1[Ilii1I11(0x2fb,'c@XH')](YuNingXi[Ilii1I11(0x3d8,'^Qts')](),''))throw new Error(III1l1I1[Ilii1I11(0x3db,'U34Z')]);const l11Il1li={'128k':III1l1I1[Ilii1I11(0x27c,'R8*)')],'320k':III1l1I1[Ilii1I11(0x42d,'Zjru')],'flac':III1l1I1[Ilii1I11(0x431,'cQ&$')],'flac24bit':III1l1I1[Ilii1I11(0x380,'nKKY')],'hires':III1l1I1[Ilii1I11(0x396,'6Bz2')],'atmos':III1l1I1[Ilii1I11(0x2e1,'s6Ck')],'atmos_plus':III1l1I1[Ilii1I11(0x3e2,'xQ%A')],'master':III1l1I1[Ilii1I11(0x3e1,'ZARE')]},IiIIllli=l11Il1li[iliiliI1]||III1l1I1[Ilii1I11(0x2c6,'BwAn')],iI1ll1I=Ilii1I11(0x32a,'U34Z')+III1l1I1[Ilii1I11(0x412,'cQ&$')](encodeURIComponent,iiliiIll)+Ilii1I11(0x311,'nfUT')+III1l1I1[Ilii1I11(0x432,'U34Z')](encodeURIComponent,IiIIllli);let iii1IlII=null;try{if(III1l1I1[Ilii1I11(0x3e6,'T4n)')](III1l1I1[Ilii1I11(0x30b,'c@XH')],III1l1I1[Ilii1I11(0x408,'cQ&$')]))throw new lllI1I1(Ilii1I11(0x2b8,'R8*)')+iIIiii1i[Ilii1I11(0x28b,'c@XH')]+Ilii1I11(0x217,'U8E6')+(iiIIIiiI[Ilii1I11(0x1c7,'UbQ2')]||''));else{const iIiiilI1=await III1l1I1[Ilii1I11(0x301,'fnKL')](IIIl1i1i,iI1ll1I,{'timeout':0x2710,'headers':{'X-API-Key':YuNingXi[Ilii1I11(0x25d,'wV8U')]()}}),Ii1lI11=III1l1I1[Ilii1I11(0x254,'p])#')](typeof iIiiilI1[Ilii1I11(0x379,'Ipqv')],III1l1I1[Ilii1I11(0x270,'c@XH')])?JSON[Ilii1I11(0x459,'aZ3I')](iIiiilI1[Ilii1I11(0x364,'I$TL')]):iIiiilI1[Ilii1I11(0x3f8,'aZ3I')];III1l1I1[Ilii1I11(0x381,'SBbl')](IIliIIil,III1l1I1[Ilii1I11(0x243,'fnKL')],Ii1lI11);if(III1l1I1[Ilii1I11(0x242,'69A!')](Ii1lI11[Ilii1I11(0x222,'aZ3I')],0x0)&&Ii1lI11[Ilii1I11(0x38b,'T4n)')]){if(III1l1I1[Ilii1I11(0x3a0,'U34Z')](III1l1I1[Ilii1I11(0x38e,'69A!')],III1l1I1[Ilii1I11(0x425,'3UQY')])){if(illlIiI){const I1illlii=l1iIlliI[Ilii1I11(0x320,'xQ%A')](il1IIIi1,arguments);return liII=null,I1illlii;}}else throw new Error(Ilii1I11(0x3a6,'p])#')+Ii1lI11[Ilii1I11(0x30a,'nKKY')]+Ilii1I11(0x2c5,'cQ&$')+(Ii1lI11[Ilii1I11(0x2e5,'c@XH')]||''));}let llI1lIii=null;if(Ii1lI11?.[Ilii1I11(0x3d7,'I$TL')]&&III1l1I1[Ilii1I11(0x2b6,'xQ%A')](i11iIiil,Ii1lI11[Ilii1I11(0x3dc,'96!B')]))llI1lIii=Ii1lI11[Ilii1I11(0x22e,'T4n)')];else{if(Ii1lI11?.[Ilii1I11(0x324,'T4n)')]?.[Ilii1I11(0x3f6,'[jJp')]&&III1l1I1[Ilii1I11(0x1d6,'Ipqv')](i11iIiil,Ii1lI11[Ilii1I11(0x324,'T4n)')][Ilii1I11(0x36b,'UbQ2')]))llI1lIii=Ii1lI11[Ilii1I11(0x302,'[sVq')][Ilii1I11(0x37b,'v5Gx')];else Array[Ilii1I11(0x43b,'[jJp')](Ii1lI11?.[Ilii1I11(0x25e,'UbQ2')])&&Ii1lI11[Ilii1I11(0x2ae,'wV8U')][0x0]?.[Ilii1I11(0x22e,'T4n)')]&&III1l1I1[Ilii1I11(0x1bb,'EMUQ')](i11iIiil,Ii1lI11[Ilii1I11(0x20d,'^zlC')][0x0][Ilii1I11(0x1dc,'wV8U')])&&(llI1lIii=Ii1lI11[Ilii1I11(0x36e,'suJi')][0x0][Ilii1I11(0x3dc,'96!B')]);}llI1lIii&&(iii1IlII=llI1lIii[Ilii1I11(0x44d,'cQ&$')]());}}catch(ilili1II){if(III1l1I1[Ilii1I11(0x2e7,'SBbl')](III1l1I1[Ilii1I11(0x201,'nKKY')],III1l1I1[Ilii1I11(0x3fe,'7u*g')])){III1l1I1[Ilii1I11(0x2c3,'6Bz2')](lli11Iii,lllIlill);if(lI11lI11)return III1l1I1[Ilii1I11(0x39c,'3UQY')](lliI1l11,iiliIiII);III1l1I1[Ilii1I11(0x319,'v5Gx')](ilIl11Il,Ili1iilI);}else{III1l1I1[Ilii1I11(0x42c,'[jJp')](IIliIIil,III1l1I1[Ilii1I11(0x3d9,'Ipqv')],ilili1II[Ilii1I11(0x27e,'fQBi')]);throw ilili1II;}}if(iii1IlII&&III1l1I1[Ilii1I11(0x341,'^Qts')](i11iIiil,iii1IlII)){if(III1l1I1[Ilii1I11(0x338,'69A!')](III1l1I1[Ilii1I11(0x2f3,'nKKY')],III1l1I1[Ilii1I11(0x2d8,'s*U5')]))return iii1IlII;else iiIlIl1l=III1l1I1[Ilii1I11(0x1e5,'zsx^')](typeof I1Ii1il1[Ilii1I11(0x1cf,'96!B')],III1l1I1[Ilii1I11(0x270,'c@XH')])?l1I1lIiI[Ilii1I11(0x1d1,'nfUT')](ilI1Iiil[Ilii1I11(0x2c2,'nKKY')]):iii1llll[Ilii1I11(0x3ef,'p6Sf')];}throw new Error(III1l1I1[Ilii1I11(0x443,'R8*)')]);},i111I1I1=async(ilIlII11,li1lI1l)=>{const iIiil1i=Il1ilIll,IIllil={'DxgvZ':iIiil1i(0x322,'*q&)'),'KMorT':function(i1i1ill,liIllIii){return i1i1ill===liIllIii;},'inRPK':iIiil1i(0x286,'eR$A'),'ZTwAj':iIiil1i(0x24f,'R8*)'),'tCKWx':iIiil1i(0x3de,'*q&)'),'hYyHm':iIiil1i(0x2a8,'96!B'),'eiZXc':iIiil1i(0x3cf,'EMUQ'),'PcQmp':iIiil1i(0x44e,'I$TL'),'bcTZx':iIiil1i(0x224,'0*r@'),'lnVkU':iIiil1i(0x309,'0*r@'),'enbnV':function(lI11I11i,II11lil1){return lI11I11i(II11lil1);},'BIaPH':function(llI1Ilii,liii11I1){return llI1Ilii(liii11I1);},'gYxfp':function(l1IilIIl,illl1ilI,iii11ii1){return l1IilIIl(illl1ilI,iii11ii1);},'OBxQg':iIiil1i(0x454,'c@XH'),'aWZct':iIiil1i(0x307,'rZmq'),'mkGUZ':function(l1iIIiIi,iIIII1II){return l1iIIiIi===iIIII1II;},'gTolK':iIiil1i(0x343,'s*U5'),'dNMit':function(l11lIIi,iii11i1I,ii11Ii1I){return l11lIIi(iii11i1I,ii11Ii1I);},'nsvmA':iIiil1i(0x20b,'SBbl'),'EtGjg':function(l1iii1iI,liIlIiil){return l1iii1iI===liIlIiil;},'PoVDJ':function(I1iIiii1,Il1IIl){return I1iIiii1(Il1IIl);},'pRaBC':iIiil1i(0x426,'^Qts'),'Byedk':function(lllIlI1,iiII1ill,lliillI){return lllIlI1(iiII1ill,lliillI);},'nZpZT':iIiil1i(0x2b0,'nKKY')},li1I1I1I=ilIlII11?.[iIiil1i(0x214,'EMUQ')];if(!li1I1I1I)throw new Error(IIllil[iIiil1i(0x276,'Ipqv')]);if(!YuNingXi||IIllil[iIiil1i(0x1ea,'26iV')](YuNingXi[iIiil1i(0x44d,'cQ&$')](),''))throw new Error(IIllil[iIiil1i(0x2de,'Cl7l')]);const ilIil1i={'128k':IIllil[iIiil1i(0x2d5,'suJi')],'192k':IIllil[iIiil1i(0x430,'suJi')],'320k':IIllil[iIiil1i(0x1c5,'3UQY')],'flac':IIllil[iIiil1i(0x26f,'s*U5')],'hires':IIllil[iIiil1i(0x225,'k^MK')],'atmos':IIllil[iIiil1i(0x310,'ZARE')]},IiliII1I=ilIil1i[li1lI1l]||IIllil[iIiil1i(0x2db,'s*U5')],ilii1lil=IIllil[iIiil1i(0x360,'U34Z')],IliliIii=ilii1lil+iIiil1i(0x32b,'^zlC')+IIllil[iIiil1i(0x1f7,'BwAn')](encodeURIComponent,li1I1I1I)+iIiil1i(0x2b5,'OXq9')+IIllil[iIiil1i(0x1bc,'Cl7l')](encodeURIComponent,IiliII1I);try{const i1I1I11i=await IIllil[iIiil1i(0x390,'U34Z')](IIIl1i1i,IliliIii,{'method':IIllil[iIiil1i(0x20c,'*q&)')],'timeout':0x3a98,'headers':{'X-API-Key':YuNingXi[iIiil1i(0x220,'EMUQ')](),'User-Agent':IIllil[iIiil1i(0x32d,'suJi')]}}),Ii11IIl1=IIllil[iIiil1i(0x354,'[jJp')](typeof i1I1I11i[iIiil1i(0x271,'[sVq')],IIllil[iIiil1i(0x261,'rZmq')])?JSON[iIiil1i(0x44f,'7u*g')](i1I1I11i[iIiil1i(0x265,'U8E6')]):i1I1I11i[iIiil1i(0x2fd,'T4n)')];IIllil[iIiil1i(0x31c,'rZmq')](IIliIIil,IIllil[iIiil1i(0x419,'Zjru')],Ii11IIl1);if(IIllil[iIiil1i(0x355,'[sVq')](Ii11IIl1[iIiil1i(0x264,'fnKL')],0x0)&&Ii11IIl1[iIiil1i(0x3fa,'BwAn')])throw new Error(iIiil1i(0x31d,')eH2')+Ii11IIl1[iIiil1i(0x226,'OXq9')]+iIiil1i(0x289,'nKKY')+(Ii11IIl1[iIiil1i(0x392,'aZ3I')]||''));if(!IIllil[iIiil1i(0x260,'OXq9')](i11iIiil,Ii11IIl1?.[iIiil1i(0x2fc,'fnKL')]))throw new Error(IIllil[iIiil1i(0x230,')qtE')]);return Ii11IIl1[iIiil1i(0x206,'EMUQ')][iIiil1i(0x1c6,'nKKY')]();}catch(I1IIl){IIllil[iIiil1i(0x21a,'T4n)')](IIliIIil,IIllil[iIiil1i(0x1c1,'I$TL')],I1IIl[iIiil1i(0x410,'0*r@')]);throw I1IIl;}},ill1lll=async(li1ll111,lIIiilil)=>{const l1i1lii=Il1ilIll,IIillIII={'CkLUf':l1i1lii(0x3c2,')qtE'),'tusNi':function(IillIiii,lIII1Ili,iIlIl1l){return IillIiii(lIII1Ili,iIlIl1l);},'jtOvS':l1i1lii(0x259,'z]*!'),'vFjHs':l1i1lii(0x315,'Ipqv'),'hgmCa':l1i1lii(0x3f4,'Cx(6'),'ynqvm':function(IiI1ili,Il11iI){return IiI1ili(Il11iI);},'Jsblx':function(i1Ii111I,iiIlili){return i1Ii111I(iiIlili);},'fKQdS':l1i1lii(0x434,'nKKY'),'nuWBb':l1i1lii(0x1c2,'96!B'),'KTrzv':l1i1lii(0x1da,'EMUQ'),'PhpId':l1i1lii(0x25c,')eH2'),'huxim':l1i1lii(0x3cc,'6Bz2')},illII11=li1ll111?.[l1i1lii(0x266,'R8*)')];if(!illII11)throw new Error(IIillIII[l1i1lii(0x348,'3UQY')]);const iIIIIii=await IIillIII[l1i1lii(0x2b9,'7u*g')](IIIl1i1i,l1i1lii(0x267,'T4n)'),{'method':IIillIII[l1i1lii(0x34d,'eR$A')],'headers':{'Content-Type':IIillIII[l1i1lii(0x298,'p])#')],'User-Agent':IIillIII[l1i1lii(0x2fe,'EMUQ')],'X-Api-Key':''},'body':{'source':'wy','musicId':illII11,'quality':lIIiilil},'follow_max':0x5,'timeout':0x2710}),{body:I111IIli}=iIIIIii;if(!I111IIli||IIillIII[l1i1lii(0x1ff,'zsx^')](isNaN,IIillIII[l1i1lii(0x1f0,'fnKL')](Number,I111IIli[l1i1lii(0x205,'k^MK')])))throw new Error(IIillIII[l1i1lii(0x3c4,'ZARE')]);switch(I111IIli[l1i1lii(0x373,'ZARE')]){case 0xc8:if(!I111IIli[l1i1lii(0x1dc,'wV8U')]||!IIillIII[l1i1lii(0x235,'U34Z')](i11iIiil,I111IIli[l1i1lii(0x1dc,'wV8U')]))throw new Error(IIillIII[l1i1lii(0x1d0,'z]*!')]);return I111IIli[l1i1lii(0x3eb,'nfUT')][l1i1lii(0x3d1,'fnKL')]();case 0x193:throw new Error(IIillIII[l1i1lii(0x413,'v5Gx')]);case 0x1ad:throw new Error(IIillIII[l1i1lii(0x2ca,'ZARE')]);case 0x1f4:throw new Error(l1i1lii(0x29a,'eR$A')+(I111IIli[l1i1lii(0x422,'Cx(6')]??IIillIII[l1i1lii(0x1f8,'0*r@')]));default:throw new Error(I111IIli[l1i1lii(0x395,'p6Sf')]??IIillIII[l1i1lii(0x1ec,'[jJp')]);}},IlI11I1l=async(i1IIiIli,l1liI)=>{const lilliIIl=Il1ilIll,IilIilI={'sAWHQ':function(lilI1iil,iI1iilI){return lilI1iil===iI1iilI;},'HEEZD':lilliIIl(0x36f,'s6Ck'),'cRpLM':lilliIIl(0x2b7,'SBbl'),'pbnVW':function(IiII1liI,iilII1iI){return IiII1liI<=iilII1iI;},'JvgUh':function(lili11Il,i1IIIlI1){return lili11Il-i1IIIlI1;},'tLuIH':function(i111lll1,I11111l1){return i111lll1*I11111l1;},'xzCsT':lilliIIl(0x42b,'fQBi'),'jeDDc':lilliIIl(0x39f,'nfUT'),'HlUMx':lilliIIl(0x248,'Cl7l'),'tHmat':lilliIIl(0x1f5,'*q&)'),'zrDxd':lilliIIl(0x2f4,'*q&)'),'IUunl':function(il1lIllI,l1llIlIl){return il1lIllI(l1llIlIl);},'ZsBin':function(IIi1I1iI,liillliI){return IIi1I1iI(liillliI);},'bpVQJ':function(ililIll,Iii11II1){return ililIll!==Iii11II1;},'TapSj':lilliIIl(0x1e4,'U34Z'),'IGUfX':lilliIIl(0x281,'6Bz2')},IIIlI11i=i1IIiIli?.[lilliIIl(0x2e2,'69A!')];if(!IIIlI11i)throw new Error(IilIilI[lilliIIl(0x2b2,'R8*)')]);const iIi1IlI1={'128k':IilIilI[lilliIIl(0x2dc,'ZARE')],'320k':IilIilI[lilliIIl(0x3c3,'7u*g')],'flac':IilIilI[lilliIIl(0x1ed,'R8*)')],'flac24bit':IilIilI[lilliIIl(0x2f0,'eR$A')],'hires':IilIilI[lilliIIl(0x2b1,'fQBi')],'atmos':IilIilI[lilliIIl(0x436,'U8E6')],'atmos_plus':IilIilI[lilliIIl(0x3b0,'nKKY')],'master':IilIilI[lilliIIl(0x240,'UbQ2')]},iiiii11I=iIi1IlI1[l1liI];if(!iiiii11I)throw new Error(lilliIIl(0x35a,'U34Z')+l1liI);const I1lIIll=(ll111Ii1=0x4)=>{const il11111l=lilliIIl;if(IilIilI[il11111l(0x398,'UbQ2')](IilIilI[il11111l(0x263,'T4n)')],IilIilI[il11111l(0x1d8,'s*U5')]))throw new lI1Ii1ll(il11111l(0x3bd,'*q&)')+IIi111l[il11111l(0x38b,'T4n)')]+il11111l(0x352,'eR$A')+(IIl1IlI1[il11111l(0x389,'Zjru')]||''));else{if(IilIilI[il11111l(0x3aa,'s*U5')](ll111Ii1,0x0))return 0x0;const li1llI=Math[il11111l(0x382,'R8*)')](IilIilI[il11111l(0x35e,'k^MK')](Math[il11111l(0x3dd,'R8*)')](0x100,ll111Ii1),0x1),Number[il11111l(0x3c5,'I$TL')]);return Math[il11111l(0x215,')qtE')](IilIilI[il11111l(0x332,'p6Sf')](Math[il11111l(0x20a,')qtE')](),li1llI));}},liillI11=IilIilI[lilliIIl(0x29d,'*q&)')](I1lIIll,0x4),i1IliI1=IilIilI[lilliIIl(0x339,'Cx(6')](I1lIIll,0x4),ll1iI1ll=lilliIIl(0x213,'aZ3I')+IIIlI11i+lilliIIl(0x24e,'EMUQ')+iiiii11I+lilliIIl(0x21f,'ZARE')+liillI11+lilliIIl(0x23f,'UbQ2')+i1IliI1,ilIlll1=await IilIilI[lilliIIl(0x3bf,'rZmq')](IIIl1i1i,ll1iI1ll);if(IilIilI[lilliIIl(0x287,'26iV')](ilIlll1?.[lilliIIl(0x265,'U8E6')]?.[lilliIIl(0x34a,'zsx^')],0xc8))throw new Error(ilIlll1?.[lilliIIl(0x26d,'nfUT')]?.[lilliIIl(0x3e4,'T4n)')]||IilIilI[lilliIIl(0x1e0,'s*U5')]);const I1iIIIl=ilIlll1?.[lilliIIl(0x41b,'p])#')]?.[lilliIIl(0x3c0,'[jJp')]?.[lilliIIl(0x22e,'T4n)')];if(!I1iIIIl)throw new Error(IilIilI[lilliIIl(0x229,'8HlT')]);const lilIiiiI=I1iIIIl[lilliIIl(0x2f7,'SBbl')]('?')?I1iIIIl[lilliIIl(0x20f,'[jJp')]('?')[0x0]:I1iIIIl;return lilIiiiI;};function iIlll11(i1iIllIi){const liiill1=Il1ilIll,lIii11Il={'XKAKw':liiill1(0x358,'zsx^'),'DZlMg':liiill1(0x2f1,'U8E6'),'rqqMP':function(l1iiII1I,i1iii1li){return l1iiII1I!==i1iii1li;},'tBOjX':liiill1(0x3ab,'^zlC'),'OdVTr':function(l111lI1I,II1li1Il){return l111lI1I(II1li1Il);},'yVLWo':function(lIllIi1i,l11I1iil){return lIllIi1i(l11I1iil);},'reEuD':function(I1ililI,lI1lIll1,ilIIiili){return I1ililI(lI1lIll1,ilIIiili);},'GcqnU':liiill1(0x2c7,'s*U5')};try{if(globalThis['lx']?.[liiill1(0x33c,'cQ&$')]?.[liiill1(0x283,'p6Sf')]?.[liiill1(0x282,'26iV')]){const lI11ii1l=globalThis['lx'][liiill1(0x3b4,'ZARE')][liiill1(0x367,'OXq9')][liiill1(0x1ef,'eR$A')](i1iIllIi,lIii11Il[liiill1(0x1e2,'^zlC')]);return globalThis['lx'][liiill1(0x37a,'aZ3I')][liiill1(0x3b3,'zsx^')][liiill1(0x330,'96!B')](lI11ii1l,lIii11Il[liiill1(0x397,'EMUQ')]);}if(lIii11Il[liiill1(0x429,'fnKL')](typeof Buffer,lIii11Il[liiill1(0x357,'Cx(6')]))return Buffer[liiill1(0x1c8,'BwAn')](i1iIllIi,lIii11Il[liiill1(0x1be,'Ipqv')])[liiill1(0x41d,'xQ%A')](lIii11Il[liiill1(0x22a,'UbQ2')]);return lIii11Il[liiill1(0x340,'nKKY')](btoa,lIii11Il[liiill1(0x3d0,'R8*)')](unescape,lIii11Il[liiill1(0x31a,'96!B')](encodeURIComponent,i1iIllIi)));}catch(liIi11l){return lIii11Il[liiill1(0x318,'BwAn')](IIliIIil,lIii11Il[liiill1(0x237,'EMUQ')],liIi11l),i1iIllIi;}}function I1lIiIii(){const lI1III11=Il1ilIll,Il1Ii1i1={'qTNld':function(II1I1Iil,i1IlIi1I){return II1I1Iil+i1IlIi1I;},'tUOJT':lI1III11(0x22f,'8HlT')};return Il1Ii1i1[lI1III11(0x448,'Cx(6')](Il1Ii1i1[lI1III11(0x2a7,'Zjru')](Il1Ii1i1[lI1III11(0x384,'[sVq')],Math[lI1III11(0x1f2,'fnKL')]()[lI1III11(0x39a,'cQ&$')](0x24)[lI1III11(0x1fc,'eR$A')](0x2,0x8)),Date[lI1III11(0x3f9,'c@XH')]()[lI1III11(0x1db,'p])#')](0x24)[lI1III11(0x239,'s6Ck')](-0x4));}function l1i1l1l1(){const l111i11l=Il1ilIll,llIi1il1={'SJirr':function(iil1Ii1I){return iil1Ii1I();},'mCFRo':l111i11l(0x299,'U34Z'),'JjKsl':function(I11llilI,ill11){return I11llilI/ ill11;},'MknpY':function(iIIi1i1I,iliI1Ii1){return iIIi1i1I(iliI1Ii1);}},i1ll1Iil=llIi1il1[l111i11l(0x1f1,'[jJp')](I1lIiIii),ilIilIIi={'device_id':i1ll1Iil,'ip':llIi1il1[l111i11l(0x333,'fnKL')],'timestamp':Math[l111i11l(0x3a8,'SBbl')](llIi1il1[l111i11l(0x234,'[sVq')](Date[l111i11l(0x1df,'96!B')](),0x3e8)),'random':Math[l111i11l(0x2c0,'7u*g')]()[l111i11l(0x393,'BwAn')](0x24)[l111i11l(0x231,'ZARE')](0x2,0xc)};return llIi1il1[l111i11l(0x279,'s6Ck')](iIlll11,JSON[l111i11l(0x3ec,'Cl7l')](ilIilIIi));}const I1lii1l1=async(l1illl1i,i11iI1lI)=>{const iIIIiill=Il1ilIll,IlI111i={'xhrWL':function(IliI1,II1i1lii){return IliI1!==II1i1lii;},'ZscBT':iIIIiill(0x43a,'k^MK'),'GwEFV':iIIIiill(0x2dd,'xQ%A'),'sqIPK':function(Ili1iiI,l1l1iiI1,lIl111Ii,Il11l1l1){return Ili1iiI(l1l1iiI1,lIl111Ii,Il11l1l1);},'OxKTB':function(li1iI1I,l1lIIlIi,l11i1llI){return li1iI1I(l1lIIlIi,l11i1llI);},'MIbLX':iIIIiill(0x24a,'eR$A'),'QqukV':iIIIiill(0x1c0,'SBbl'),'PYBea':iIIIiill(0x3d2,'Zjru'),'BIiOX':function(i1ii1lli){return i1ii1lli();},'weLxx':function(Ilil1lli,l1II1iii){return Ilil1lli+l1II1iii;},'itEla':function(Il111i,ii1IliI1){return Il111i+ii1IliI1;},'dCnhv':function(IiIi1ll1,l1iii1i1){return IiIi1ll1+l1iii1i1;},'lBqsK':iIIIiill(0x1ca,'U8E6'),'sfTXm':iIIIiill(0x2eb,'v5Gx'),'rRUGM':iIIIiill(0x3b7,'[sVq'),'qzmUr':iIIIiill(0x2bf,'[sVq'),'mhQkI':function(iIIl1iii,i1lI1i1I){return iIIl1iii+i1lI1i1I;},'KJuLm':iIIIiill(0x3a5,'p6Sf'),'UyhNZ':iIIIiill(0x2c8,'Ipqv'),'FVozR':iIIIiill(0x36a,'96!B'),'JXilH':function(l1IiIll,IIili1i1){return l1IiIll===IIili1i1;},'WOZKs':function(lli1li1,lI1li1l){return lli1li1(lI1li1l);},'aKSeo':iIIIiill(0x3bb,'8HlT'),'DNIIY':iIIIiill(0x394,'ZARE'),'PVYQN':function(ili1iiil,i1IiIII,lii11ii){return ili1iiil(i1IiIII,lii11ii);},'PRVbm':iIIIiill(0x28a,'T4n)'),'Udopx':iIIIiill(0x1d9,')eH2'),'QypKj':iIIIiill(0x1c9,')qtE'),'QLFDg':function(I1i11Ii1,i1i11iii,l1lIliII){return I1i11Ii1(i1i11iii,l1lIliII);},'fvPeL':iIIIiill(0x1e7,'c@XH'),'mVpID':function(Ii11II1,lIIli1Il,Ill1l1ii){return Ii11II1(lIIli1Il,Ill1l1ii);},'RlZri':iIIIiill(0x3ae,'k^MK'),'RgxVf':iIIIiill(0x253,'0*r@')};try{const Iilli11i=l1illl1i?.[iIIIiill(0x258,'EMUQ')]?.[iIIIiill(0x39e,'s6Ck')]?.()||'';if(!Iilli11i){if(IlI111i[iIIIiill(0x274,'p])#')](IlI111i[iIIIiill(0x337,'I$TL')],IlI111i[iIIIiill(0x3ce,'s6Ck')])){if(IlI111i[iIIIiill(0x2e4,'OXq9')](Iii11IiI,IlI111i[iIIIiill(0x26b,'p])#')]))return lllIliIl[iIIIiill(0x38d,'suJi')](IlI111i[iIIIiill(0x3e7,'p])#')]);return IlI111i[iIIIiill(0x420,'v5Gx')](i1i1iliI,i11iilI,l1Ii1l1I[iIIIiill(0x361,'fQBi')],lli1l11i[iIIIiill(0x450,'*q&)')]);}else throw new Error(IlI111i[iIIIiill(0x38c,'v5Gx')]);}const IiII1lIl=l1illl1i[iIIIiill(0x362,')qtE')]||l1illl1i['id']||'',li1i1llI=l1illl1i[iIIIiill(0x345,'Cx(6')]||'',iIiiI1li=l1illl1i[iIIIiill(0x40c,')qtE')]||{},Ii1ilII=IlI111i[iIIIiill(0x29e,'69A!')](l1i1l1l1);let liiI1IIl=IlI111i[iIIIiill(0x2bd,'suJi')](IlI111i[iIIIiill(0x38a,'8HlT')](IlI111i[iIIIiill(0x2f9,'zsx^')](IlI111i[iIIIiill(0x349,'xQ%A')](IlI111i[iIIIiill(0x40e,'xQ%A')](IlI111i[iIIIiill(0x23c,'nfUT')](IlI111i[iIIIiill(0x43f,'[jJp')](IlI111i[iIIIiill(0x1dd,'c@XH')],i11iI1lI),IlI111i[iIIIiill(0x415,'R8*)')]),Iilli11i),IlI111i[iIIIiill(0x44c,'96!B')]),IiII1lIl),IlI111i[iIIIiill(0x26e,'fnKL')]),li1i1llI);iIiiI1li[i11iI1lI]?.[iIIIiill(0x29c,'8HlT')]&&(liiI1IIl=IlI111i[iIIIiill(0x291,'T4n)')](IlI111i[iIIIiill(0x30d,'Zjru')](liiI1IIl,IlI111i[iIIIiill(0x28e,'SBbl')]),iIiiI1li[i11iI1lI][iIIIiill(0x378,'nfUT')]));const I1liIili=await IlI111i[iIIIiill(0x1f6,'s*U5')](IIIl1i1i,liiI1IIl,{'timeout':0x1f40,'headers':{'X-Token':Ii1ilII,'X-Client':IlI111i[iIIIiill(0x439,'p])#')],'User-Agent':IlI111i[iIIIiill(0x3d3,'3UQY')]}});if(IlI111i[iIIIiill(0x445,'U34Z')](I1liIili?.[iIIIiill(0x29b,'xQ%A')]?.[iIIIiill(0x368,'cQ&$')],0xc8)&&I1liIili[iIIIiill(0x2e0,'7u*g')][iIIIiill(0x249,'^zlC')]&&IlI111i[iIIIiill(0x1e8,'[sVq')](i11iIiil,I1liIili[iIIIiill(0x347,'fQBi')][iIIIiill(0x3ea,'nKKY')])){const iiiiIi1l=I1liIili[iIIIiill(0x385,'8HlT')][iIIIiill(0x36b,'UbQ2')][iIIIiill(0x2d7,'Cl7l')]();return iiiiIi1l;}else{if(IlI111i[iIIIiill(0x262,'3UQY')](IlI111i[iIIIiill(0x3d4,'nfUT')],IlI111i[iIIIiill(0x3f5,'z]*!')])){IlI111i[iIIIiill(0x406,'aZ3I')](IIliIIil,IlI111i[iIIIiill(0x35b,')qtE')],I1liIili?.[iIIIiill(0x2ac,'z]*!')]);throw new Error(iIIIiill(0x2e9,'96!B')+(I1liIili?.[iIIIiill(0x1cf,'96!B')]?.[iIIIiill(0x41e,'[jJp')]??IlI111i[iIIIiill(0x37e,'96!B')]));}else{IlI111i[iIIIiill(0x28f,'7u*g')](llI11II1,IlI111i[iIIIiill(0x2f2,'Ipqv')],iIiI11ii[iIIIiill(0x295,'nKKY')]);throw II1I1Ii;}}}catch(lll1lllI){if(IlI111i[iIIIiill(0x423,'Cl7l')](IlI111i[iIIIiill(0x1d7,'3UQY')],IlI111i[iIIIiill(0x1d7,'3UQY')]))lIilII11=!![];else{IlI111i[iIIIiill(0x2ee,'fQBi')](IIliIIil,IlI111i[iIIIiill(0x2ed,'OXq9')],lll1lllI[iIIIiill(0x40b,'3UQY')]),IlI111i[iIIIiill(0x26a,'fQBi')](IIliIIil,IlI111i[iIIIiill(0x277,'nfUT')],lll1lllI);throw new Error(IlI111i[iIIIiill(0x2fa,'EMUQ')](IlI111i[iIIIiill(0x280,'U8E6')],lll1lllI[iIIIiill(0x1d2,'[sVq')]));}}},lII1ill1=Il1ilIll(0x31b,'^Qts');function ll1IIiI1(iiiillIl=0x6){const iiIiIIII=Il1ilIll,IiiIl1Ii={'XmSSK':function(lIIIiIl,Ii11l11i){return lIIIiIl<Ii11l11i;},'nexbv':function(IlIiIIlI,iiI1iI1I){return IlIiIIlI===iiI1iI1I;},'UwWXF':iiIiIIII(0x208,'z]*!'),'pyrzn':iiIiIIII(0x387,'ZARE'),'mQIBX':function(Ii1iI1li,iii1lIll){return Ii1iI1li*iii1lIll;}};let Ii11i1l1='';for(let I1I1li1I=0x0;IiiIl1Ii[iiIiIIII(0x2a5,'suJi')](I1I1li1I,iiiillIl);I1I1li1I++){IiiIl1Ii[iiIiIIII(0x442,'^Qts')](IiiIl1Ii[iiIiIIII(0x31e,'xQ%A')],IiiIl1Ii[iiIiIIII(0x2a6,'^zlC')])?l1lIIIl1=I1iii11i[iiIiIIII(0x3f7,'c@XH')]():Ii11i1l1+=lII1ill1[Math[iiIiIIII(0x407,'U8E6')](IiiIl1Ii[iiIiIIII(0x2d6,'[sVq')](Math[iiIiIIII(0x219,'Cx(6')](),lII1ill1[iiIiIIII(0x2cd,'Cx(6')]))];}return Ii11i1l1;}const l1iIl111=async(lI1IlI1I,IiIiIIlI)=>{const i1Ii1IIl=Il1ilIll,i1lII1li={'mDudU':i1Ii1IIl(0x3e0,'26iV'),'dMTaN':i1Ii1IIl(0x3b1,'p6Sf'),'tOCIU':i1Ii1IIl(0x256,'R8*)'),'iLdMU':i1Ii1IIl(0x297,'^zlC'),'HxiOP':i1Ii1IIl(0x293,'p6Sf'),'hyNXh':i1Ii1IIl(0x21d,'cQ&$'),'nLEDz':i1Ii1IIl(0x365,'aZ3I'),'YJYOW':i1Ii1IIl(0x41a,'Cx(6'),'xYfKY':i1Ii1IIl(0x3a2,'3UQY'),'QdrxP':i1Ii1IIl(0x32c,'zsx^'),'ULxiT':i1Ii1IIl(0x359,'6Bz2'),'qfmAS':i1Ii1IIl(0x27a,'zsx^'),'jjzxB':function(iilIlIll,illil1i){return iilIlIll(illil1i);},'QmkTe':function(I1lll1,liI1l1li,lilli1il){return I1lll1(liI1l1li,lilli1il);},'NPmZi':i1Ii1IIl(0x2ad,'U34Z'),'wRcUB':function(l11l1lII,IllIi1iI){return l11l1lII+IllIi1iI;},'yrzRQ':i1Ii1IIl(0x269,'aZ3I'),'ZsKEl':i1Ii1IIl(0x3b9,'SBbl'),'ZMTTU':function(Ii1iI1I1,ll11iIlI){return Ii1iI1I1===ll11iIlI;},'cPyZC':i1Ii1IIl(0x403,'z]*!'),'Ignrl':i1Ii1IIl(0x245,'ZARE'),'OIvxW':function(IlI1lliI,l1liIlll){return IlI1lliI===l1liIlll;},'TRMxQ':i1Ii1IIl(0x2ba,'Cl7l'),'cInIt':function(liiI1lii,Iillilii){return liiI1lii(Iillilii);},'jBFHa':i1Ii1IIl(0x458,'Zjru'),'nELCN':function(IiIliil1,ilIIl111){return IiIliil1!==ilIIl111;},'yaXnh':i1Ii1IIl(0x42f,'suJi'),'iDryv':i1Ii1IIl(0x1f4,'*q&)'),'BqYip':i1Ii1IIl(0x42e,'s*U5'),'vHXgK':i1Ii1IIl(0x2cf,'fQBi'),'zcyAC':function(IlII,II1l1Ill){return IlII(II1l1Ill);},'kgOgH':function(Iiii1i11,IIiIlIli){return Iiii1i11||IIiIlIli;},'KzyWc':function(Il1IIiI1,iIlIl11){return Il1IIiI1(iIlIl11);}},i1I11ilI=lI1IlI1I[i1Ii1IIl(0x2e8,'Cx(6')];if(!i1I11ilI)throw new Error(i1lII1li[i1Ii1IIl(0x43e,'k^MK')]);const IIIl1111={'128k':{'replacePath':i1lII1li[i1Ii1IIl(0x2df,'v5Gx')],'ext':i1lII1li[i1Ii1IIl(0x369,'^zlC')]},'320k':{'replacePath':i1lII1li[i1Ii1IIl(0x3e3,'R8*)')],'ext':i1lII1li[i1Ii1IIl(0x314,'^Qts')]},'flac':{'replacePath':i1lII1li[i1Ii1IIl(0x388,'z]*!')],'ext':i1lII1li[i1Ii1IIl(0x375,'v5Gx')]},'flac24bit':{'replacePath':i1lII1li[i1Ii1IIl(0x363,'BwAn')],'ext':i1lII1li[i1Ii1IIl(0x30e,'^zlC')]},'hires':{'replacePath':i1lII1li[i1Ii1IIl(0x312,'eR$A')],'ext':i1lII1li[i1Ii1IIl(0x2ec,'ZARE')]}},IiiiII11=i1Ii1IIl(0x370,'OXq9')+(lI1IlI1I[i1Ii1IIl(0x405,'eR$A')]||'')+i1Ii1IIl(0x3ac,'*q&)')+i1I11ilI+i1Ii1IIl(0x216,'c@XH'),llilIIl1={'User-Agent':i1lII1li[i1Ii1IIl(0x207,'s*U5')],'Connection':i1lII1li[i1Ii1IIl(0x233,'nKKY')],'Referer':i1lII1li[i1Ii1IIl(0x3e8,'Cl7l')],'channel':i1lII1li[i1Ii1IIl(0x35c,'v5Gx')],'By':i1lII1li[i1Ii1IIl(0x3ff,'cQ&$')],'Cookie':i1Ii1IIl(0x39d,'96!B')+i1lII1li[i1Ii1IIl(0x2cc,'T4n)')](ll1IIiI1,0x16)};let IIlllii1;try{IIlllii1=await i1lII1li[i1Ii1IIl(0x421,'BwAn')](IIIl1i1i,IiiiII11,{'method':i1lII1li[i1Ii1IIl(0x43d,'xQ%A')],'headers':llilIIl1,'timeout':0x1f40});}catch(l11llIi){throw new Error(i1lII1li[i1Ii1IIl(0x366,'v5Gx')](i1lII1li[i1Ii1IIl(0x241,'fnKL')],l11llIi[i1Ii1IIl(0x2c9,'BwAn')]));}i1lII1li[i1Ii1IIl(0x23e,'SBbl')](IIliIIil,i1lII1li[i1Ii1IIl(0x1fa,'U34Z')],IIlllii1[i1Ii1IIl(0x372,'s*U5')]);let IlillIIl;try{if(i1lII1li[i1Ii1IIl(0x400,'BwAn')](i1lII1li[i1Ii1IIl(0x25a,'R8*)')],i1lII1li[i1Ii1IIl(0x20e,'p])#')]))return lIi1I111;else IlillIIl=i1lII1li[i1Ii1IIl(0x36c,'aZ3I')](typeof IIlllii1[i1Ii1IIl(0x1fe,'69A!')],i1lII1li[i1Ii1IIl(0x3f1,'7u*g')])?JSON[i1Ii1IIl(0x3ee,'[jJp')](IIlllii1[i1Ii1IIl(0x28c,'s6Ck')]):IIlllii1[i1Ii1IIl(0x2fd,'T4n)')];}catch(i1li1l){throw new Error(i1Ii1IIl(0x2bc,'fnKL')+i1li1l[i1Ii1IIl(0x3fb,'U34Z')]+i1Ii1IIl(0x1d3,'BwAn')+i1lII1li[i1Ii1IIl(0x296,'c@XH')](String,IIlllii1[i1Ii1IIl(0x251,'zsx^')])[i1Ii1IIl(0x2f5,'v5Gx')](0x0,0xc8));}if(!IlillIIl)throw new Error(i1lII1li[i1Ii1IIl(0x418,'I$TL')]);if(i1lII1li[i1Ii1IIl(0x451,'7u*g')](IlillIIl[i1Ii1IIl(0x2b4,'c@XH')],i1lII1li[i1Ii1IIl(0x350,'*q&)')]))throw new Error(i1Ii1IIl(0x437,'v5Gx')+IlillIIl[i1Ii1IIl(0x449,'p])#')]+i1Ii1IIl(0x402,'I$TL')+(IlillIIl[i1Ii1IIl(0x3c6,')qtE')]||IlillIIl[i1Ii1IIl(0x404,'7u*g')]));if(!IlillIIl?.[i1Ii1IIl(0x2d1,'Cx(6')])throw new Error(i1lII1li[i1Ii1IIl(0x210,'U34Z')]);const lI1ll11I=IlillIIl[i1Ii1IIl(0x3c0,'[jJp')]?.[i1Ii1IIl(0x249,'^zlC')];if(!lI1ll11I)throw new Error(i1lII1li[i1Ii1IIl(0x1ce,'eR$A')]);const IIIIIiII=IIIl1111[IiIiIIlI]||IIIl1111[i1lII1li[i1Ii1IIl(0x272,'0*r@')]],lIIIiII=IIIl1111[i1lII1li[i1Ii1IIl(0x1de,'p6Sf')]];let Ili1I1Il=i1lII1li[i1Ii1IIl(0x44b,'p6Sf')](decodeURIComponent,i1lII1li[i1Ii1IIl(0x211,'EMUQ')](lI1ll11I,''));Ili1I1Il=Ili1I1Il[i1Ii1IIl(0x401,'eR$A')]('?')[0x0],Ili1I1Il=Ili1I1Il[i1Ii1IIl(0x203,')qtE')](lIIIiII[i1Ii1IIl(0x2be,'Ipqv')],IIIIIiII[i1Ii1IIl(0x391,'3UQY')]),Ili1I1Il=Ili1I1Il[i1Ii1IIl(0x30c,'nKKY')](/(\.mp3|\.flac)$/i,IIIIIiII[i1Ii1IIl(0x1d4,'U8E6')]);const I1IIllii=i1lII1li[i1Ii1IIl(0x31f,'wV8U')](encodeURI,Ili1I1Il);return I1IIllii;},iII1i1li=async(liIl11ll,I11iiIIl,i11I1lIi)=>{const Ii1Il1=Il1ilIll,lIi1li={'tFKiO':function(ililiiil,Iii111i1,iilIi1li){return ililiiil(Iii111i1,iilIi1li);},'fPnrU':Ii1Il1(0x204,'UbQ2'),'XKBNw':function(liiIiIl1,ilIIIlII){return liiIiIl1(ilIIIlII);},'aaaNd':Ii1Il1(0x3a1,'suJi'),'onnfo':function(IilIil1i,liiiIiI,illIll1l){return IilIil1i(liiiIiI,illIll1l);},'YBown':function(iI1i11lI,IIli1ill,IiIIIli1){return iI1i11lI(IIli1ill,IiIIIli1);}};lIi1li[Ii1Il1(0x2e6,'6Bz2')](IIIl1i1i,lIi1li[Ii1Il1(0x3e9,'T4n)')],{'timeout':0xbb8})[Ii1Il1(0x2a9,'6Bz2')](()=>{});const IilI1i1I=liIl11ll+'_'+(I11iiIIl?.[Ii1Il1(0x2a0,'c@XH')]||I11iiIIl?.[Ii1Il1(0x212,'Cl7l')]||I11iiIIl?.[Ii1Il1(0x2f6,'v5Gx')])+'_'+i11I1lIi,Ili11iii=lIi1li[Ii1Il1(0x34b,'7u*g')](I11llIil,IilI1i1I);if(Ili11iii)return lIi1li[Ii1Il1(0x238,'zsx^')](IIliIIil,lIi1li[Ii1Il1(0x438,'U8E6')],IilI1i1I),Ili11iii;let ii11Iii1=null;switch(liIl11ll){case'tx':ii11Iii1=await lIi1li[Ii1Il1(0x353,'^zlC')](liIIIiIl,I11iiIIl,i11I1lIi);break;case'qs':ii11Iii1=await lIi1li[Ii1Il1(0x257,'ZARE')](i111I1I1,I11iiIIl,i11I1lIi);break;case'wy':ii11Iii1=await lIi1li[Ii1Il1(0x424,'96!B')](ill1lll,I11iiIIl,i11I1lIi);break;case'kw':ii11Iii1=await lIi1li[Ii1Il1(0x1f3,'8HlT')](IlI11I1l,I11iiIIl,i11I1lIi);break;case'kg':ii11Iii1=await lIi1li[Ii1Il1(0x427,'69A!')](I1lii1l1,I11iiIIl,i11I1lIi);break;case'mg':ii11Iii1=await lIi1li[Ii1Il1(0x3cd,'p6Sf')](l1iIl111,I11iiIIl,i11I1lIi);break;default:throw new Error(Ii1Il1(0x25f,')qtE')+liIl11ll);}if(ii11Iii1)lIi1li[Ii1Il1(0x1f3,'8HlT')](iii111ii,IilI1i1I,ii11Iii1);return ii11Iii1;};IIi1I1i(iIIllIII[Il1ilIll(0x2a1,'aZ3I')],({action:iiIi1l1,source:Il1Illii,info:iiIi1li})=>{const lIlIliI1=Il1ilIll,lil1IlII={'oiCeU':function(llIli1I,ili1ll){return llIli1I!==ili1ll;},'jiQTt':lIlIliI1(0x447,'26iV'),'DSPvB':lIlIliI1(0x327,'ZARE'),'qunWH':function(lii11III,llIlI11I,l11IilIi,IIiiIIiI){return lii11III(llIlI11I,l11IilIi,IIiiIIiI);}};if(lil1IlII[lIlIliI1(0x2d4,'0*r@')](iiIi1l1,lil1IlII[lIlIliI1(0x3c8,'z]*!')]))return Promise[lIlIliI1(0x3bc,'nfUT')](lil1IlII[lIlIliI1(0x428,'ZARE')]);return lil1IlII[lIlIliI1(0x329,'[sVq')](iII1i1li,Il1Illii,iiIi1li[lIlIliI1(0x1e1,'I$TL')],iiIi1li[lIlIliI1(0x317,'EMUQ')]);});let iI1i1i11=![];if(!i11iIIll&&YuNingXi){const I1iiilI1=YuNingXi[Il1ilIll(0x3ed,'U8E6')]();if(I1iiilI1[Il1ilIll(0x38f,'p6Sf')](Il1ilIll(0x383,'U34Z'))){const illilll=I1iiilI1[Il1ilIll(0x34f,'I$TL')](0x3);illilll[Il1ilIll(0x2ef,'96!B')]===0x20&&(iI1i1i11=!![]);}}const lII11l1I={'wy':{'name':Il1ilIll(0x42a,'^zlC'),'type':Il1ilIll(0x202,'OXq9'),'actions':[Il1ilIll(0x414,')qtE')],'qualitys':i1il1ili['wy']},'kw':{'name':Il1ilIll(0x252,'EMUQ'),'type':Il1ilIll(0x3ad,'Ipqv'),'actions':[Il1ilIll(0x292,'p6Sf')],'qualitys':i1il1ili['kw']},'kg':{'name':Il1ilIll(0x3e5,'Cx(6'),'type':Il1ilIll(0x33d,'3UQY'),'actions':[Il1ilIll(0x35d,'3UQY')],'qualitys':i1il1ili['kg']},'mg':{'name':Il1ilIll(0x278,'8HlT'),'type':Il1ilIll(0x416,'UbQ2'),'actions':[Il1ilIll(0x335,'0*r@')],'qualitys':i1il1ili['mg']}},ii1I11I={...lII11l1I};iI1i1i11?(ii1I11I['tx']={'name':Il1ilIll(0x232,'Cx(6'),'type':Il1ilIll(0x323,'26iV'),'actions':[Il1ilIll(0x44a,'fQBi')],'qualitys':i1il1ili['tx']},ii1I11I['qs']={'name':Il1ilIll(0x356,'T4n)'),'type':Il1ilIll(0x336,'p6Sf'),'actions':[Il1ilIll(0x2cb,'96!B')],'qualitys':i1il1ili['qs']},IIliIIil(Il1ilIll(0x3ca,'SBbl'))):IIliIIil(Il1ilIll(0x303,'Cx(6'));const iIi11={'openDevTools':![],'sources':ii1I11I};IIi1iili&&Object[Il1ilIll(0x3b8,'nKKY')](iIi11,{'status':!![],'maxLimit':0x5,'timeout':0x2710});iI11lIlI(iIIllIII[Il1ilIll(0x236,'cQ&$')],iIi11),IIliIIil(Il1ilIll(0x2da,'8HlT'),I11Iii);
/* ===== END aya ===== */
    },
  },
  {
    id: "wending",
    name: "稳定版",
    fn: function (globalThis, document) {
/* ===== BEGIN wending (稳定版) ===== */
/**
 * @name 稳定版音源 v1.0.3
 * @description 多平台稳定获取播放链接，无调试日志
 * @version 1.0.3
 * @author LX
 * @homepage https://lxmusic.toside.cn/mobile/custom-source
 *
 * ── QQ (tx) 源优先级 & 音质约定（明确标注）────────────────────
 * · QQ 官方接口常年不稳定；CyAPI（cyapi.top，本池最早自带、且唯一
 *   使用用户自己的 apikey）常年稳定 → 设为 QQ 的【优先使用源】。
 *   本源的 QQ 走 CyAPI 单源（不与其它 QQ 后端混用），即 CyAPI 优先。
 * · 【允许伪造音质】：CyAPI 不接收具体音质参数，返回它当前能给到的
 *   顶格音质；请求任何音质（128k/320k/flac/flac24bit）都以 CyAPI 实际
 *   返回值顶上去，不因"请求的音质拿不到"而判失败。
 */
const { EVENT_NAMES, request, on, send } = globalThis.lx;

const QUALITY_MAP = {
    wy: { '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'lossless' },
    tx: { '128k': '128k', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac' },
    kw: { '128k': '128k', '320k': '320k', 'flac': 'lossless', 'flac24bit': 'lossless' }
};

const STABLE_API = {
    wy: (id, level) => `https://api.injahow.cn/meting/api/?server=wy&type=url&id=${id}&level=${level}`,
    // QQ【优先源】：CyAPI（本池最早自带、唯一用用户自己的 apikey、常年稳定）。
    // 注意：不接收 level/音质参数 —— 请求啥音质都按 CyAPI 返回的顶格音质顶上（允许伪造音质）。
    tx: (id, level) => `https://cyapi.top/API/qq_music.php?apikey=1ffdf5733f5d538760e63d7e46ba17438d9f7b9dfc18c51be1109386fd74c3a1&type=json&mid=${id}`,
    kw: (id, level) => `https://kw-api.cenguigui.cn?id=${id}&type=song&format=json&level=${level}`
};

const httpRequest = (url, options = { method: 'GET' }) => new Promise((resolve, reject) => {
    request(url, options, (err, _, body) => {
        if (err) return reject(err);
        resolve(body);
    });
});

const getMusicUrl = async (source, musicInfo, quality) => {
    const songId = (
        musicInfo.id ||
        musicInfo.hash ||
        musicInfo.songmid ||
        musicInfo.songId ||
        musicInfo.musicId ||
        ''
    ).toString().trim();

    if (!songId) throw new Error('歌曲ID无效，请检查歌单导入来源');

    const level = QUALITY_MAP[source][quality] || '128k';
    const apiUrl = STABLE_API[source](songId, level);

    const res = await httpRequest(apiUrl, {
        headers: {
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15'
        }
    });

    let realUrl = '';
    if (typeof res === 'string') {
        realUrl = res;
    } else if (res?.url) {
        realUrl = res.url;
    } else if (res?.data?.url) {
        realUrl = res.data.url;
    }

    if (!realUrl || realUrl.includes('404') || realUrl.includes('error') || realUrl.includes('null')) {
        throw new Error('获取链接失败，可能是该歌曲无版权或接口维护');
    }
    return realUrl;
};

const apis = {
    wy: { musicUrl: (info, q) => getMusicUrl('wy', info, q) },
    tx: { musicUrl: (info, q) => getMusicUrl('tx', info, q) },
    kw: { musicUrl: (info, q) => getMusicUrl('kw', info, q) }
};

on(EVENT_NAMES.request, (params) => {
    const { source, action, info } = params;
    switch (action) {
        case 'musicUrl':
            return apis[source].musicUrl(info.musicInfo, info.type)
                .catch(err => Promise.reject(err.message || '获取播放链接失败'));
        default:
            return Promise.reject('不支持的操作，仅支持musicUrl');
    }
});

send(EVENT_NAMES.inited, {
    sources: {
        wy: { name: '网易云稳定版', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] },
        tx: { name: 'QQ音乐稳定版', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] },
        kw: { name: '酷狗稳定版', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] }
    }
});

/* ===== END wending ===== */
    },
  }
];

;(function () {
  'use strict';

  var HOST = globalThis.lx;
  if (!HOST || !HOST.on || !HOST.send || !HOST.request) {
    throw new Error('[lx-merge] 未检测到洛雪运行环境，请确认是在 LX Music 自定义源里加载');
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
      console.error('[lx-merge] 子源 ' + def.id + ' 加载失败：' + ((e && e.message) || e));
    }
    if (!sub.handlers.length) {
      console.error('[lx-merge] 子源 ' + def.id + ' 没有注册 musicUrl 处理器，已跳过');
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
      var ord = CONFIG.order.indexOf(sub.id);
      list.push({
        si: si,
        exact: exact,
        target: exact ? q : pickBest(decl, want),
        score: (exact ? 1000 : 0) + best,
        ord: ord < 0 ? 999 : ord,
      });
    }
    var useOrder = CONFIG.order.length > 0;
    list.sort(function (a, b) {
      if (useOrder && a.ord !== b.ord) return a.ord - b.ord;
      return b.score - a.score;
    });
    return list;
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
  function probe(url, timeout) {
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
          return probe(url, CONFIG.verifyTimeout).then(function (ok) {
            if (!ok) throw new Error('探活失败');
            return url;
          });
        }).then(function (url) {
          running--;
          markOk(c.si, platform, c.target);
          finish(url);
        }, function (e) {
          running--;
          clearTimeout(timer);
          markFail(c.si, platform, c.target);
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
      return resolveOne(source, musicInfo, q).then(function (url) {
        cache.set(k, { url: url, exp: Date.now() + CONFIG.cacheTtlMs });
        if (cache.size > 300) {
          var first = cache.keys().next();
          if (!first.done) cache.delete(first.value);
        }
        return url;
      });
    });

    HOST.send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources: out });

    var desc = ps.map(function (p) {
      return p + '[' + merged[p].qualitys.join('/') + ']';
    }).join(' ');
    console.log('[lx-merge] v' + (BUILD_META.version || '?') + ' 已加载 ' +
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
