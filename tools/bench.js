/**
 * 实测跑分：真实网络下发起多平台×多音质请求，统计每个子源的「抢到次数 / 失败次数」
 * 用法：node tools/bench.js
 */
process.on('unhandledRejection', () => {});
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
const patched = raw.replace('debug: false,', 'debug: true,');
const tmp = path.join(__dirname, '_bench-bundle.js');
fs.writeFileSync(tmp, patched, 'utf8');

async function doRequest(url, o = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), o.timeout || 15000);
  try {
    const r = await fetch(url, {
      method: o.method || 'GET',
      headers: o.headers || {},
      body: o.body,
      redirect: 'follow',
      signal: ac.signal,
    });
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    const body = /json|text|javascript|xml|html/.test(ct)
      ? await r.text()
      : Buffer.from(await r.arrayBuffer());
    const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
    return { statusCode: r.status, headers: h, body };
  } finally { clearTimeout(t); }
}

const handlers = []; const state = { inited: null };
const lx = {
  EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
  env: 'desktop', version: '2.0.0',
  utils: {
    crypto: { md5: s => require('crypto').createHash('md5').update(String(s)).digest('hex'), aesEncrypt: () => Buffer.from('') },
    buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
  },
  request: (u, o, cb) => { doRequest(u, o || {}).then(r => cb(null, r)).catch(e => cb(e)); },
  on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
  send: (ev, d) => { if (ev === 'inited') state.inited = d; },
};

const sandbox = { lx };
new Function('globalThis', 'console', fs.readFileSync(tmp, 'utf8'))(
  sandbox, { log() {}, error() {}, warn() {}, info() {}, group() {}, groupEnd() {} }
);

const SONGS = {
  tx: { songmid: '0039MnYb0qxYhV', name: '晴天', singer: '周杰伦' },
  wy: { songmid: '186016', name: '晴天', singer: '周杰伦' },
  kw: { rid: '440614', name: '晴天', singer: '周杰伦' },
  kg: { hash: '0B3B2C1F2C4F0E6C9D3B2A1F0E9D8C7B', name: '晴天', singer: '周杰伦' },
  mg: { copyrightId: '60084600000', name: '晴天', singer: '周杰伦' },
};
const PLATFORMS = ['tx', 'wy', 'kw', 'kg'];
const QUALITIES = ['128k', '320k', 'flac', 'hires'];

(async () => {
  const deadline = Date.now() + 12000;
  while (!state.inited && Date.now() < deadline) await new Promise(r => setTimeout(r, 100));
  if (!state.inited) { console.error('inited 未发出'); process.exit(1); }
  console.log('已加载，开始跑分（' + PLATFORMS.length + ' 平台 × ' + QUALITIES.length + ' 音质）\n');

  let ok = 0, fail = 0;
  for (const p of PLATFORMS) {
    for (const q of QUALITIES) {
      const t0 = Date.now();
      process.stdout.write(`[${p} ${q}] `);
      try {
        await handlers[0]({ action: 'musicUrl', source: p, info: { type: q, musicInfo: SONGS[p] } });
        ok++;
        console.log(`OK ${Date.now() - t0}ms`);
      } catch (e) {
        fail++;
        console.log(`FAIL ${Date.now() - t0}ms ${String(e.message).slice(0, 60)}`);
      }
    }
  }

  const stats = sandbox.__lxMergeStats || {};
  const rows = Object.entries(stats).map(([id, v]) => ({
    id, win: v.win, fail: v.fail, total: v.win + v.fail,
    rate: v.win + v.fail ? +(v.win / (v.win + v.fail) * 100).toFixed(0) : 0,
  }));
  rows.sort((a, b) => b.win - a.win || a.fail - b.fail || b.rate - a.rate);

  console.log(`\n请求结果：${ok} 成功 / ${fail} 失败`);
  console.log('\n子源实测表现（按抢到次数排序）：');
  console.log('  胜  负  成功率  子源');
  rows.forEach(r => console.log(`  ${String(r.win).padStart(2)}  ${String(r.fail).padStart(2)}   ${String(r.rate).padStart(3)}%   ${r.id}`));
  fs.writeFileSync(path.join(__dirname, 'bench.json'), JSON.stringify(rows, null, 2), 'utf8');

  // 输出建议的 order：赢过至少 1 次、失败少的，取前 20
  const suggest = rows.filter(r => r.win > 0).slice(0, 20).map(r => r.id);
  console.log('\n建议 order（前 20）:');
  console.log("  order: ['" + suggest.join("', '") + "'],");
  process.exit(0);
})();
