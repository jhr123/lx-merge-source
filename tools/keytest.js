/**
 * 逐个测试栖弦源里内嵌的第三方 key 是否还有效。
 * 只做「这个 key 对应的服务还能不能正常返回」的判定，不写任何文件、不改任何源。
 */
const KEY = {
  CHIYAN: '199c87dfb00e56ff8fd604c8adadafcece8f08d490a327ba78067bc1a3736663',
  NKI: 'ed34917b6e3ca97d609a82e73c82599c176a07a4bcad5f5f7ab4ee95b3fa90ba',
  HYW: '6C1F-53W0-GRKI-EVFG',
  CUNYU: 'mwu4zgfLyMiYmMzIzdm5mZiYnZbLzwm4',
  MIGU: '60b0413e3e00aecbd56257f60e803e02',
  IKUN: 'IKM-P18300001-HBtJk8EzMwCBW1v6-t4',
  IKUN2: 'IKM-P79900001-787LKHVGzFxOQFIc-vM',
};

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36';

async function hit(label, url, opts = {}) {
  const t0 = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 15000);
  try {
    const r = await fetch(url, {
      method: opts.method || 'GET',
      headers: Object.assign({ 'user-agent': UA }, opts.headers || {}),
      body: opts.body,
      signal: ac.signal,
    });
    clearTimeout(timer);
    const txt = await r.text();
    return { label, status: r.status, ms: Date.now() - t0, body: txt.slice(0, 400) };
  } catch (e) {
    clearTimeout(timer);
    return { label, status: 0, ms: Date.now() - t0, err: String(e.message || e).slice(0, 80) };
  }
}

/** 从响应体里判断是否拿到了「有效结果」而不是报错 */
function judge(r) {
  if (r.status === 0) return { ok: false, why: '连不上：' + r.err };
  if (r.status >= 500) return { ok: false, why: 'HTTP ' + r.status + '（服务端错误）' };
  const b = r.body || '';
  if (r.status === 401 || r.status === 403) return { ok: false, why: 'HTTP ' + r.status + '（key 无效/被封）' };
  if (/"code"\s*:\s*(401|403|10001|10002)/.test(b)) return { ok: false, why: '返回 code 401/403（key 无效）' };
  if (/apikey|api_key|密钥|授权|未配置|无效|过期|上限|次数/i.test(b) && !/"url"|"data"\s*:\s*\[|song_name|"name"\s*:/.test(b)) {
    return { ok: false, why: '提示 key 问题：' + b.replace(/\s+/g, ' ').slice(0, 70) };
  }
  if (/"url"\s*:\s*"https?:/.test(b)) return { ok: true, why: '返回了直链' };
  if (/song_name|"name"\s*:|"artists"|"data"\s*:\s*\[/.test(b)) return { ok: true, why: '返回了歌曲数据' };
  return { ok: r.status === 200, why: 'HTTP ' + r.status + '，内容无法判定' };
}

(async () => {
  const MID_TX = '002E3MtF0IAMMY';
  const MID_WY = '449818741';
  const HASH_KG = '9E5C2A1F6F0E4F1B0A8D2C3E4F5A6B7C';

  const cases = [
    // CHIYAN_KEY —— cyapi.top（QQ / 酷狗 / 搜索）
    ['CHIYAN_KEY → QQ 取链',
      'https://cyapi.top/API/qq_music.php?apikey=' + KEY.CHIYAN + '&type=json&mid=' + MID_TX + '&quality=8'],
    ['CHIYAN_KEY → 酷狗取链',
      'https://cyapi.top/API/kugou_music.php?apikey=' + KEY.CHIYAN + '&id=' + HASH_KG + '&quality=flac&type=json'],
    ['CHIYAN_KEY → 搜索',
      'https://cyapi.top/API/qq_music.php?apikey=' + KEY.CHIYAN + '&msg=' + encodeURIComponent('光年之外') + '&type=json'],
    // NKI_KEY —— api.nki.pw
    ['NKI_KEY → QQ 取链',
      'https://api.nki.pw/API/music_open_api.php?apikey=' + KEY.NKI + '&mid=' + MID_TX + '&json=1'],
    // CUNYU_TOKEN —— cunyuapi.top（网易）
    ['CUNYU_TOKEN → 网易取链',
      'https://www.cunyuapi.top/163music_play?id=' + MID_WY + '&quality=exhigh&api_token=' + KEY.CUNYU],
    // MIGU_KEY —— 咪咕（先查 musicInfo 拿内部 ID）
    ['MIGU_KEY → musicInfo',
      'http://101.200.224.166/musicfree/index.php?key=' + KEY.MIGU + '&action=musicInfo&copyright_id=60084871688'],
    // HYW_KEY —— 需要先找到接口
    ['HYW_KEY → 试探接口',
      'https://api.hywmusic.com/api?key=' + KEY.HYW],
  ];

  const out = [];
  for (const [label, url] of cases) {
    const r = await hit(label, url);
    const j = judge(r);
    out.push({ label, url: url.replace(/apikey=[^&]+|api_token=[^&]+|key=[^&]+/, m => m.split('=')[0] + '=***'),
      status: r.status, ms: r.ms, ok: j.ok, why: j.why, sample: (r.body || r.err || '').replace(/\s+/g, ' ').slice(0, 160) });
    console.log((j.ok ? '✓ ' : '✗ ') + label.padEnd(26) + String(r.ms + 'ms').padEnd(8) + j.why);
    if (!j.ok) console.log('     ' + (r.body || r.err || '').replace(/\s+/g, ' ').slice(0, 110));
    await new Promise(s => setTimeout(s, 600));
  }

  // IKUN —— POST 接口
  console.log('');
  for (const [name, key] of [['IKUN_KEY', KEY.IKUN], ['IKUN_KEY2', KEY.IKUN2]]) {
    const r = await hit(name, 'https://c.wwwweb.top/music/url', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-Api-Key': key, 'user-agent': 'lx-music-desktop/2.10.1' },
      body: JSON.stringify({ source: 'tx', musicId: MID_TX, quality: '320k' }),
    });
    const j = judge(r);
    out.push({ label: name, status: r.status, ms: r.ms, ok: j.ok, why: j.why,
      sample: (r.body || r.err || '').replace(/\s+/g, ' ').slice(0, 160) });
    console.log((j.ok ? '✓ ' : '✗ ') + name.padEnd(26) + String(r.ms + 'ms').padEnd(8) + j.why);
    console.log('     ' + (r.body || r.err || '').replace(/\s+/g, ' ').slice(0, 130));
  }

  require('fs').writeFileSync(__dirname + '/_keytest.json', JSON.stringify(out, null, 2));
  console.log('\n结果已写入 tools/_keytest.json');
})();
