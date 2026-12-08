/**
 * 诊断：同一首歌、同一平台，逐档取链，看每档实际拿到什么。
 * 输出：URL、文件大小、实际码率。用来判断「高档拿到的是不是低档文件」。
 *
 * 用法：node tools/quality-audit.js [平台] [歌名]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PLATFORM = process.argv[2] || 'tx';
const KEYWORD = process.argv[3] || '光年之外';

const QUALITIES = ['128k', '192k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'];

// ---------- 1. 拿一个真实 musicInfo ----------
// QQ 搜索接口经常限流，优先用命令行直接传 songmid；传不到再用内置样本。
const KNOWN = {
  tx: { songmid: '0039MnYb0qxYhV', name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: 269, source: 'tx' },
  wy: { songmid: '186016', name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: 269, source: 'wy' },
  kg: { hash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: 269, source: 'kg' },
  kw: { songmid: '228908', name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: 269, source: 'kw' },
  mg: { songmid: '60084871688', name: '晴天', singer: '周杰伦', albumName: '叶惠美', interval: 269, source: 'mg' },
};

async function searchQQ(kw) {
  const u = 'https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&n=5&w=' + encodeURIComponent(kw);
  const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0', referer: 'https://y.qq.com/' } });
  const txt = await r.text();
  if (!txt.trim()) throw new Error('QQ 搜索返回空（限流），改用内置样本');
  const j = JSON.parse(txt.replace(/^callback\(/, '').replace(/\)$/, ''));
  const list = (j.data && j.data.song && j.data.song.list) || [];
  if (!list.length) throw new Error('QQ 搜索无结果');
  const s = list[0];
  return {
    songmid: s.songmid,
    name: s.songname,
    singer: (s.singer || []).map(x => x.name).join('/'),
    albumName: s.albumname,
    interval: s.interval,
    source: 'tx',
  };
}

// ---------- 2. 加载引擎 ----------
function loadEngine() {
  const bundle = path.join(ROOT, 'dist', 'lx-merge.js');
  if (!fs.existsSync(bundle)) throw new Error('先跑 node build.js 生成 dist/lx-merge.js');
  const code = fs.readFileSync(bundle, 'utf8');

  const handlers = [];
  const sentSources = {};
  const EVENT_NAMES = { request: 'request', inited: 'inited', updateAlert: 'updateAlert' };

  globalThis.lx = {
    EVENT_NAMES,
    env: 'desktop',
    version: '2.10.1',
    currentScriptInfo: { rawScript: '/*! @tx_cookie null\n@wy_cookie null */', name: 'audit' },
    on(ev, cb) { if (ev === EVENT_NAMES.request) handlers.push(cb); },
    send(ev, data) { if (ev === EVENT_NAMES.inited) Object.assign(sentSources, data.sources || {}); },
    request(url, opts, cb) {
      // 子源内部的 HTTP 请求：用 node fetch 转一手
      const o = typeof opts === 'function' ? {} : (opts || {});
      const c = typeof opts === 'function' ? opts : cb;
      const method = (o.method || 'GET').toUpperCase();
      const headers = o.headers || {};
      const body = o.body;
      fetch(url, { method, headers, body: method === 'GET' ? undefined : body })
        .then(async (res) => {
          const text = await res.text();
          if (c) c(null, { statusCode: res.status, headers: Object.fromEntries(res.headers), body: text });
        })
        .catch(e => { if (c) c(e, null); });
    },
    utils: {
      crypto: {
        md5: (s) => require('crypto').createHash('md5').update(s).digest('hex'),
        randomBytes: (n) => require('crypto').randomBytes(n).toString('hex'),
        aesEncrypt: (b) => b,
        rsaEncrypt: (b) => b,
      },
      buffer: {
        from: (b, e) => Buffer.from(b, e),
        bufToString: (b, e) => Buffer.from(b).toString(e || 'utf8'),
      },
    },
  };

  // 让引擎以为自己是普通脚本（非 document 环境）
  const fn = new Function('globalThis', 'document', code);
  fn(globalThis, undefined);

  return { handlers, sentSources };
}

// ---------- 3. 逐档取链 + 量体积 ----------
// 只发 Range 请求读 content-range/content-length，绝不整包下载
// （上一版在没有 content-length 时会去 GET 整个文件，几十 MB 直接卡死）
async function measure(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 8000);
    const r = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0', range: 'bytes=0-1' },
      signal: ac.signal,
    });
    clearTimeout(t);
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) return Number(m[1]); }
    const cl = r.headers.get('content-length');
    if (cl) return Number(cl);
    return -1; // 不下载整包，未知就报 -1
  } catch (e) { return -1; }
}

function withTimeout(p, ms) {
  return Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error('档位超时 ' + ms + 'ms')), ms)),
  ]);
}

(async () => {
  console.log('平台: ' + PLATFORM + ' | 搜索: ' + KEYWORD);
  let info = null;
  try {
    info = PLATFORM === 'tx' ? await searchQQ(KEYWORD) : KNOWN[PLATFORM];
  } catch (e) {
    console.log('（' + e.message + '）');
    info = KNOWN[PLATFORM];
  }
  if (!info) throw new Error('没有 ' + PLATFORM + ' 的样本 musicInfo');
  console.log('歌曲: ' + info.name + ' - ' + info.singer + ' (' + info.interval + 's)');
  console.log('');

  const { handlers, sentSources } = loadEngine();
  await new Promise(r => setTimeout(r, 1500));

  const src = sentSources[PLATFORM];
  if (!src) throw new Error('平台 ' + PLATFORM + ' 未注册');
  console.log('声明音质: ' + (src.qualitys || []).join(', '));
  console.log('');

  const dur = info.interval;
  const rows = [];
  for (const q of QUALITIES) {
    const t0 = Date.now();
    let url = null, err = null;
    try {
      url = await withTimeout(
        handlers[0]({ action: 'musicUrl', source: PLATFORM, info: { type: q, musicInfo: info } }),
        30000
      );
    } catch (e) { err = (e && e.message) || String(e); }
    const ms = Date.now() - t0;
    if (err) { rows.push({ q, ok: false, err, ms }); continue; }
    const bytes = await measure(url);
    const kbps = bytes > 0 && dur > 0 ? Math.round(bytes * 8 / 1024 / dur) : 0;
    rows.push({ q, ok: true, url, bytes, kbps, ms });
  }

  console.log('档位      结果   体积      折算码率   耗时     直链指纹');
  console.log('---------------------------------------------------------------');
  const seen = new Map();
  for (const r of rows) {
    if (!r.ok) {
      console.log((r.q + '         ').slice(0, 9) + ' 失败   ' + (r.err || '').slice(0, 40));
      continue;
    }
    const fp = r.url.replace(/^https?:\/\//, '').split('?')[0];
    const sizeStr = r.bytes > 0 ? (r.bytes / 1048576).toFixed(2) + 'MB' : '?';
    console.log(
      (r.q + '         ').slice(0, 9) +
      ' 成功   ' + (sizeStr + '        ').slice(0, 10) +
      (r.kbps + 'kbps      ').slice(0, 11) +
      (r.ms + 'ms       ').slice(0, 9) +
      fp.slice(0, 42)
    );
    if (seen.has(r.bytes)) seen.get(r.bytes).push(r.q);
    else seen.set(r.bytes, [r.q]);
  }

  console.log('');
  console.log('=== 按文件体积分组（同体积=同一个文件） ===');
  for (const [bytes, qs] of seen) {
    console.log('  ' + (bytes / 1048576).toFixed(2) + 'MB ← ' + qs.join(', '));
  }

  console.log('');
  console.log('=== 判定 ===');
  const distinct = seen.size;
  if (distinct === 1) {
    console.log('  ✗ 全部档位返回同一个文件，高音质档位是假的');
  } else if (distinct < QUALITIES.length) {
    console.log('  ⚠ ' + QUALITIES.length + ' 个档位只产出 ' + distinct + ' 个不同文件，存在档位复用');
    // 找出「高档体积 <= 低档体积」的倒挂
    const order = QUALITIES.map(q => rows.find(r => r.q === q)).filter(r => r && r.ok);
    for (let i = 1; i < order.length; i++) {
      if (order[i].bytes > 0 && order[i - 1].bytes > 0 && order[i].bytes < order[i - 1].bytes) {
        console.log('    倒挂: ' + order[i].q + ' (' + (order[i].bytes / 1048576).toFixed(2) + 'MB) < ' +
          order[i - 1].q + ' (' + (order[i - 1].bytes / 1048576).toFixed(2) + 'MB)');
      }
    }
  } else {
    console.log('  ✓ 每个档位都是不同文件');
  }
})();
