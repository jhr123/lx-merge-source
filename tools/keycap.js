/**
 * 精确测量两个存活 key 的真实能力：能出哪些平台、哪些音质、实际码率多少。
 * 只看「url 非空 + 能下到真音频」，不看 code 是否为 200。
 */
const KEY = {
  CHIYAN: '199c87dfb00e56ff8fd604c8adadafcece8f08d490a327ba78067bc1a3736663',
  NKI: 'ed34917b6e3ca97d609a82e73c82599c176a07a4bcad5f5f7ab4ee95b3fa90ba',
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36';

// 测试曲目
const SONGS = [
  { key: 'gmzw', name: '光年之外', tx: '002E3MtF0IAMMY', wy: '449818741',
    kgHash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', dur: 236 },
  { key: 'qt', name: '晴天', tx: '0039MnYb0qxYhV', wy: '186016',
    kgHash: '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C', dur: 269 },
];

// 各接口的音质参数（从源里抄的映射）
const QQ_QUALITY = { '128k': '5', '320k': '8', flac: 'flac', flac24bit: 'flac', master: 'flac' };
const KG_QUALITY = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', master: 'flac' };

async function getJson(url, label) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 15000);
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, signal: ac.signal });
    clearTimeout(t);
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch (e) {}
    return { ok: true, status: r.status, ms: Date.now() - t0, json: j, raw: txt.slice(0, 300) };
  } catch (e) {
    clearTimeout(t);
    return { ok: false, status: 0, ms: Date.now() - t0, err: String(e.message || e).slice(0, 60) };
  }
}

/** 量直链的真实码率 */
async function measure(url, dur) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, range: 'bytes=0-2047' }, signal: ac.signal });
    clearTimeout(t);
    let total = 0;
    const cr = r.headers.get('content-range');
    if (cr) { const m = /\/(\d+)\s*$/.exec(cr); if (m) total = Number(m[1]); }
    if (!total && r.status === 200) { const cl = r.headers.get('content-length'); if (cl) total = Number(cl); }
    const buf = Buffer.from(await r.arrayBuffer());
    const h = buf.slice(0, 4);
    let fmt = '?';
    if (buf.length === 0) fmt = '空';
    else if (h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) fmt = 'mp3';
    else if (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0) fmt = 'mp3';
    else if (h.toString() === 'fLaC') fmt = 'flac';
    else if (h.toString() === 'OggS') fmt = 'ogg';
    else if (buf.slice(4, 8).toString() === 'ftyp') fmt = 'm4a';
    return { total, kbps: total && dur > 30 ? Math.round(total * 8 / 1024 / dur) : 0, fmt, got: buf.length };
  } catch (e) {
    clearTimeout(t);
    return { err: String(e.message || e).slice(0, 50) };
  }
}

/** 从各种响应结构里挖出 url */
function digUrl(j) {
  if (!j) return null;
  const cands = [j.url, j.data && j.data.url, j.data && j.data[0] && j.data[0].url,
    j.song && j.song.url, j.result && j.result.url];
  for (const c of cands) if (typeof c === 'string' && /^https?:/.test(c)) return c;
  // 深挖一层
  const s = JSON.stringify(j);
  const m = /"(https?:\/\/[^"]{20,300}\.(?:mp3|flac|m4a|ogg)[^"]*)"/i.exec(s);
  return m ? m[1] : null;
}

(async () => {
  const rows = [];

  // ---------- CHIYAN_KEY ----------
  console.log('======== CHIYAN_KEY (cyapi.top) ========');

  // QQ
  for (const q of Object.keys(QQ_QUALITY)) {
    const song = SONGS[0];
    const u = 'https://cyapi.top/API/qq_music.php?apikey=' + KEY.CHIYAN +
      '&type=json&mid=' + song.tx + '&quality=' + QQ_QUALITY[q];
    const r = await getJson(u);
    const url = r.ok ? digUrl(r.json) : null;
    const m = url ? await measure(url, song.dur) : null;
    rows.push({ key: 'CHIYAN', plat: 'tx', tier: q, gotUrl: !!url, ms: r.ms, m });
    console.log('  QQ ' + q.padEnd(10) + (url ? ('有链接 ' + (m ? (m.kbps + 'kbps ' + m.fmt) : '量不出')) : ('无链接 ' + (r.raw || r.err || '').replace(/\s+/g, ' ').slice(0, 60))));
    await new Promise(s => setTimeout(s, 500));
  }

  // 酷狗
  for (const q of Object.keys(KG_QUALITY)) {
    const song = SONGS[0];
    const u = 'https://cyapi.top/API/kugou_music.php?apikey=' + KEY.CHIYAN +
      '&id=' + song.kgHash + '&quality=' + KG_QUALITY[q] + '&type=json';
    const r = await getJson(u);
    const url = r.ok ? digUrl(r.json) : null;
    const m = url ? await measure(url, song.dur) : null;
    rows.push({ key: 'CHIYAN', plat: 'kg', tier: q, gotUrl: !!url, ms: r.ms, m });
    console.log('  酷狗 ' + q.padEnd(10) + (url ? ('有链接 ' + (m ? (m.kbps + 'kbps ' + m.fmt) : '量不出')) : ('无链接 ' + (r.raw || r.err || '').replace(/\s+/g, ' ').slice(0, 60))));
    await new Promise(s => setTimeout(s, 500));
  }

  // 网易（wy_cy2 走搜索，先看能不能搜到）
  {
    const song = SONGS[0];
    const u = 'https://cyapi.top/API/netease.php?apikey=' + KEY.CHIYAN +
      '&msg=' + encodeURIComponent(song.name) + '&type=json';
    const r = await getJson(u);
    const url = r.ok ? digUrl(r.json) : null;
    console.log('  网易 搜索    ' + (url ? '有链接' : ('无链接 ' + (r.raw || r.err || '').replace(/\s+/g, ' ').slice(0, 70))));
    rows.push({ key: 'CHIYAN', plat: 'wy', tier: 'search', gotUrl: !!url, ms: r.ms });
    await new Promise(s => setTimeout(s, 500));
  }

  // ---------- NKI_KEY ----------
  console.log('');
  console.log('======== NKI_KEY (api.nki.pw) ========');
  for (const q of ['128k', '320k', 'flac']) {
    const song = SONGS[0];
    const u = 'https://api.nki.pw/API/music_open_api.php?apikey=' + KEY.NKI +
      '&mid=' + song.tx + '&json=1&quality=' + QQ_QUALITY[q];
    const r = await getJson(u);
    const url = r.ok ? digUrl(r.json) : null;
    const m = url ? await measure(url, song.dur) : null;
    rows.push({ key: 'NKI', plat: 'tx', tier: q, gotUrl: !!url, ms: r.ms, m });
    console.log('  QQ ' + q.padEnd(10) + (url ? ('有链接 ' + (m ? (m.kbps + 'kbps ' + m.fmt) : '量不出')) : ('无链接 ' + (r.raw || r.err || '').replace(/\s+/g, ' ').slice(0, 60))));
    await new Promise(s => setTimeout(s, 500));
  }

  require('fs').writeFileSync(__dirname + '/_keycap.json', JSON.stringify(rows, null, 2));
  console.log('\n结果 → tools/_keycap.json');
})();
