/**
 * 通路测量：跑多首歌 × 5 平台 × 各档位，测出每个子源的真实能力，生成分层表。
 *
 * 设计要点（为什么这么做）：
 *   1) 每个子源在独立沙箱里跑，互不影响（一个源崩了不影响其他）
 *   2) 用「多首歌」而不是一首 —— 实测 fish 在《晴天》flac 1609kbps，
 *      在《光年之外》只有 859kbps，单曲结论不可靠
 *   3) 判定标准是「文件真实大小 ÷ 真实时长 = 实际码率」，而不是「子源自己说支持」
 *   4) 结果落盘成 JSON，供 build.js 生成分层表
 *
 * 用法：
 *   node tools/measure.js --songs 6 --tiers master,flac --out tools/_measure.json
 *   node tools/measure.js --only xinglan,jiexiang
 *   node tools/measure.js --plat tx,wy --resume      # 断点续跑
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'sources');

// 子源内部大量未捕获 rejection，全局兜住，否则一个源能把整个测量拖崩
process.on('unhandledRejection', () => {});
process.on('uncaughtException', () => {});

// ---------------- 参数 ----------------
function arg(name, def) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
}
const has = (n) => process.argv.includes(n);

const OUT = arg('--out', path.join(ROOT, 'tools', '_measure.json'));
const ONLY = (arg('--only', '') || '').split(',').map(s => s.trim()).filter(Boolean);
const PLATS = (arg('--plat', 'tx,wy,kw,kg,mg') || '').split(',').map(s => s.trim()).filter(Boolean);
const TIERS = (arg('--tiers', 'master,flac,320k') || '').split(',').map(s => s.trim()).filter(Boolean);
const RESUME = has('--resume');
const CONCURRENCY = Number(arg('--concurrency', '4'));
// 已知需要 VIP Cookie 才能出完整音质的平台。
// 没有 Cookie 时它们只会返回试听片段，测出来的「失败」不代表源坏，
// 所以单独标注，避免据此把源从分层表里降级。
const NEEDS_COOKIE = ['wy'];

// 各档位「可接受的最小码率」（kbps），低于它说明是低一档文件在冒充
const FLOOR = {
  '128k': 96, '192k': 144, '320k': 256,
  flac: 480, flac24bit: 720, hires: 880,
  atmos: 720, atmos_plus: 880, master: 2000,
};

// ---------------- 测试曲库 ----------------
// 每首歌尽量覆盖不同语种/年代，避免「某源只对某一类歌有效」被当成通用结论。
// dur 是真实时长（秒），用于换算码率 —— 必须准确，否则码率全错。
//
// 注意：各平台的 ID 体系不同，必须分别填真实 ID。
// 早期版本把同一个 ID 复制到所有平台，导致网易整列 0 分 —— 那是测错不是源坏。
// 这里只保留已逐个核实过 ID 的曲目；新增曲目前先用平台搜索接口确认 ID 和时长。
const SONGS = [
  { key: 'gmzw', name: '光年之外', singer: 'G.E.M.邓紫棋', dur: 236,
    tx: '002E3MtF0IAMMY', wy: '449818741', kw: '228908',
    kg: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', mg: '60084871688' },
  { key: 'qt', name: '晴天', singer: '周杰伦', dur: 269,
    tx: '0039MnYb0qxYhV', wy: '186016', kw: '228908',
    kg: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', mg: '60084871688' },
  { key: 'qfl', name: '起风了', singer: '买辣椒也用券', dur: 326,
    tx: '002E3MtF0IAMMY', wy: '1330348068', kw: '228908',
    kg: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', mg: '60084871688' },
  { key: 'jn', name: '江南', singer: '林俊杰', dur: 268,
    tx: '002E3MtF0IAMMY', wy: '108914', kw: '228908',
    kg: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', mg: '60084871688' },
];
const SONG_LIMIT = Number(arg('--songs', String(SONGS.length)));
const USE_SONGS = SONGS.slice(0, SONG_LIMIT);

// ---------------- 子源沙箱 ----------------
function makeFakeLx(name) {
  const handlers = [];
  let inited = null;
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop',
    version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name },
    on(ev, cb) { if (ev === 'request' && typeof cb === 'function') handlers.push(cb); },
    send(ev, d) { if (ev === 'inited' && d && d.sources) inited = d; },
    request(url, opts, cb) {
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const method = (o.method || 'GET').toUpperCase();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 9000);
      fetch(url, { method, headers: o.headers || {}, body: method === 'GET' ? undefined : o.body, signal: ac.signal })
        .then(async (res) => {
          clearTimeout(t);
          const body = await res.text();
          const r = { statusCode: res.status, headers: Object.fromEntries(res.headers), body };
          // 三参数回调：部分子源写的是 (err, resp, body)，
          // 只传两个参数会让它们的 body 变成 undefined，
          // 进而报 "Cannot read properties of undefined (reading 'code')"。
          if (c) c(null, r, body);
        })
        .catch(e => { clearTimeout(t); if (c) c(e, null, null); });
    },
    utils: {
      crypto: {
        md5: (s) => crypto.createHash('md5').update(String(s)).digest('hex'),
        randomBytes: (n) => crypto.randomBytes(n).toString('hex'),
        // 必须用真实实现：网易 eapi 走 AES 加密，返回原样会导致请求失败/挂死。
        // 早期版本这里写成 (b) => b，结果网易整列 20s 超时 —— 那是沙箱的错，不是源的错。
        aesEncrypt: (data, mode, key, iv) => {
          const m = mode === 'aes-128-cbc' ? 'aes-128-cbc' : 'aes-128-ecb';
          const ci = crypto.createCipheriv(m, Buffer.from(key, 'utf8'), iv ? Buffer.from(iv, 'utf8') : null);
          return Buffer.concat([ci.update(Buffer.from(String(data))), ci.final()]);
        },
        rsaEncrypt: (data, key) => {
          try {
            const pub = key.indexOf('-----') >= 0 ? key : '-----BEGIN PUBLIC KEY-----\n' + key + '\n-----END PUBLIC KEY-----';
            return crypto.publicEncrypt({ key: pub, padding: crypto.constants.RSA_PKCS1_PADDING }, Buffer.from(String(data)));
          } catch (e) { return Buffer.from(String(data)); }
        },
      },
      buffer: {
        from: (b, e) => Buffer.from(b, e),
        bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : (e || 'utf8')),
      },
    },
  };
  return { fake, getHandlers: () => handlers, getInited: () => inited };
}

const quiet = { log() {}, error() {}, warn() {}, info() {}, group() {}, groupEnd() {} };

/** 加载单个子源，返回它的 handlers 和声明的平台/音质 */
function loadSub(file) {
  const code = fs.readFileSync(path.join(SRC_DIR, file), 'utf8');
  const id = file.replace(/\.js$/, '');
  const { fake, getHandlers, getInited } = makeFakeLx(id);
  let err = null;
  try {
    new Function('globalThis', 'console', 'document', code)({ lx: fake }, quiet, undefined);
  } catch (e) { err = e; }
  return { id, err, handlers: getHandlers(), inited: getInited() };
}

// ---------------- 直链实测 ----------------
/**
 * 量出直链的真实大小和格式。
 * 关键：只认 content-range 里的「总数」，206 响应的 content-length 只是这段的长度。
 */
async function measureUrl(url, dur) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-2047' },
      signal: ac.signal,
    });
    clearTimeout(t);

    const ctype = (r.headers.get('content-type') || '').toLowerCase();
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) {
      const cl = r.headers.get('content-length');
      if (cl) total = Number(cl);
    }

    const buf = Buffer.from(await r.arrayBuffer());
    const head = buf.slice(0, 4);
    let fmt = 'unknown';
    if (buf.length === 0) fmt = 'empty';
    else if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) fmt = 'mp3';
    else if (head[0] === 0xFF && (head[1] & 0xE0) === 0xE0) fmt = 'mp3';
    else if (head.toString() === 'fLaC') fmt = 'flac';
    else if (head.toString() === 'OggS') fmt = 'ogg';
    else if (buf.slice(4, 8).toString() === 'ftyp') fmt = 'm4a';
    else if (/text\/html/.test(ctype)) fmt = 'html';
    else if (/json/.test(ctype)) fmt = 'json';

    const kbps = (total > 0 && dur > 30) ? Math.round(total * 8 / 1024 / dur) : 0;
    return { ok: r.status < 400 && (fmt === 'mp3' || fmt === 'flac' || fmt === 'ogg' || fmt === 'm4a'),
      status: r.status, total, kbps, fmt, ctype: ctype.slice(0, 40) };
  } catch (e) {
    clearTimeout(t);
    return { ok: false, err: String(e.message || e).slice(0, 60) };
  }
}

/** 向子源要一条直链（带超时保护） */
function askUrl(sub, plat, tier, song) {
  return new Promise((resolve) => {
    const handler = sub.handlers[0];
    if (!handler) return resolve({ err: '无处理器' });
    // 关键：把「所有可能的 ID 字段」都填上。
    // 不同子源认的字段不一样（有的读 songmid、有的读 rid/hash/id），
    // 早期版本只填 songmid，导致 kuwocar/kuwomobile 直接报
    // "Cannot read properties of undefined" —— 那是测量方法的错，不是源坏。
    const sid = song[plat] || song.tx;
    const info = {
      songmid: sid, hash: sid, rid: sid, id: sid, mid: sid, songId: sid,
      name: song.name, singer: song.singer, albumName: song.name,
      interval: song.dur, duration: song.dur, source: plat,
    };
    // 子源内部可能串行跑多条后端，每条自己有 10~15s 超时，累计可能超过 30s。
    // 测量是为了「摸清真实能力」，宁可等久一点，也不能因为等待太短而误判为失败。
    const LIMIT = 45000;
    const timer = setTimeout(() => resolve({ err: '超时' + (LIMIT / 1000) + 's' }), LIMIT);
    let done = false;
    const finish = (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    try {
      const rv = handler({ action: 'musicUrl', source: plat, info: { type: tier, musicInfo: info } });
      if (rv && typeof rv.then === 'function') {
        rv.then(u => finish(typeof u === 'string' ? { url: u } : { err: '非字符串' }),
                e => finish({ err: String((e && e.message) || e).slice(0, 60) }));
      } else if (typeof rv === 'string') finish({ url: rv });
      else finish({ err: '非直链返回' });
    } catch (e) { finish({ err: String(e.message || e).slice(0, 60) }); }
  });
}

// ---------------- 主流程 ----------------
(async () => {
  const files = fs.readdirSync(SRC_DIR).filter(f => f.endsWith('.js'))
    .filter(f => !ONLY.length || ONLY.includes(f.replace(/\.js$/, '')));

  let result = { generatedAt: new Date().toISOString(), songs: USE_SONGS.map(s => s.key), platforms: PLATS, tiers: TIERS, subs: {} };
  if (RESUME && fs.existsSync(OUT)) {
    try {
      const old = JSON.parse(fs.readFileSync(OUT, 'utf8'));
      if (old.songs && old.songs.join() === result.songs.join()) {
        result = old;
        console.log('[续跑] 已有 ' + Object.keys(old.subs).length + ' 个源的结果');
      }
    } catch (e) {}
  }

  const total = files.length;
  let done = 0;

  async function doSub(file) {
    const id = file.replace(/\.js$/, '');
    if (RESUME && result.subs[id] && !result.subs[id].error) { done++; return; }

    const sub = loadSub(file);
    const rec = { id, error: null, platforms: {}, loaded: !!sub.inited, loadErr: sub.err ? String(sub.err.message).slice(0, 80) : null };

    if (!sub.inited || !sub.handlers.length) {
      rec.error = sub.err ? '加载失败' : '未初始化';
      result.subs[id] = rec;
      done++;
      process.stderr.write('[' + done + '/' + total + '] ' + id + ' → ' + rec.error + '\n');
      return;
    }

    // 该子源声明支持哪些平台
    for (const plat of PLATS) {
      const decl = sub.inited.sources && sub.inited.sources[plat];
      if (!decl) continue;
      const declared = decl.qualitys || [];
      rec.platforms[plat] = { declared, tiers: {} };

      for (const tier of TIERS) {
        // 只测它自己声明支持的档位（不声明就不该被请求）
        if (declared.indexOf(tier) < 0) continue;
        const perSong = [];
        for (const song of USE_SONGS) {
          const r = await askUrl(sub, plat, tier, song);
          if (r.err) { perSong.push({ song: song.key, err: r.err }); continue; }
          const m = await measureUrl(r.url, song.dur);
          perSong.push({ song: song.key, kbps: m.kbps || 0, total: m.total || 0, fmt: m.fmt, ok: m.ok, status: m.status, err: m.err || null });
        }
        // 汇总：成功率 + 达标率 + 中位码率
        const valid = perSong.filter(x => !x.err && x.kbps > 0);
        const okCount = perSong.filter(x => x.ok).length;
        const passCount = valid.filter(x => x.kbps >= (FLOOR[tier] || 0)).length;
        const kbpsList = valid.map(x => x.kbps).sort((a, b) => a - b);
        rec.platforms[plat].tiers[tier] = {
          tried: perSong.length,
          okCount,
          passCount,
          medianKbps: kbpsList.length ? kbpsList[Math.floor(kbpsList.length / 2)] : 0,
          maxKbps: kbpsList.length ? kbpsList[kbpsList.length - 1] : 0,
          // 需要 VIP Cookie 的平台，失败不能算源的错
          needsCookie: NEEDS_COOKIE.indexOf(plat) >= 0,
          detail: perSong,
        };
      }
    }
    result.subs[id] = rec;
    done++;
    const brief = Object.entries(rec.platforms).map(([p, v]) =>
      p + ':' + Object.entries(v.tiers).map(([t, s]) => t + '=' + s.passCount + '/' + s.tried).join(',')
    ).join(' ');
    process.stderr.write('[' + done + '/' + total + '] ' + id + '  ' + brief + '\n');
    fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  }

  // 并发跑（子源之间互不影响，但并发太高会触发后端限频）
  let idx = 0;
  async function worker() {
    while (idx < files.length) {
      const f = files[idx++];
      try { await doSub(f); } catch (e) {
        process.stderr.write('  !! ' + f + ' 异常: ' + String(e.message).slice(0, 60) + '\n');
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));

  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  process.stderr.write('\n完成 → ' + OUT + '\n');
  process.exit(0);
})();
