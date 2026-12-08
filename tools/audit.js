/**
 * 音源审计：下载候选源 → 在 mock 洛雪运行时里逐个加载 → 报告平台/音质/体积
 * 用法：node tools/audit.js
 */
process.on('unhandledRejection', () => {});

const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'candidates');
const BASE = 'https://raw.githubusercontent.com/Macrohard0001/lx-ikun-music-sources/main/V261204/';

// A 级里本地还没有的
const CANDIDATES = [
  'A级/003_[A]栖弦Dev1.1.2蛊_橘子·最后更新·2026-11.js',
  'A级/005_[A]回避聚合 (HuiBi Aggregate)_0.0.1.js',
  'A级/006_[A]👖裤佬SVIP音源(二改整合版)_v3.1.0.js',
  'A级/007_[A]豆包定制[聚合音源]_11.11 接口满编版.js',
  'A级/008_[A]墨澜聚合音源_2.3.6.js',
  'A级/009_[A]𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ_261107.js',
  'A级/010_[A]屿溪-终章（修复版）_0.1.0.js',
  'A级/012_[A]西瓜聚合源_v1.40.js',
];

const RANK = { '128k': 1, '192k': 2, '320k': 3, flac: 4, flac24bit: 5, hires: 6, atmos: 7, spatial: 7, atmos_plus: 8, master: 9 };

function encPath(p) {
  return p.split('/').map(s => encodeURIComponent(s)).join('/');
}

/** 在隔离的假 lx 里跑一个源，返回它声明了什么 */
function probeSource(code) {
  const handlers = [];
  const state = { inited: null, err: null };
  const fake = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop',
    version: '2.0.0',
    utils: {
      crypto: {
        md5: (s) => require('crypto').createHash('md5').update(String(s)).digest('hex'),
        aesEncrypt: () => Buffer.from(''),
      },
      buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
    },
    request: (u, o, cb) => setTimeout(() => cb(new Error('offline')), 0),
    on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
    send: (ev, d) => { if (ev === 'inited') state.inited = d; },
  };
  try {
    new Function('globalThis', 'document', code)({ lx: fake }, undefined);
  } catch (e) {
    state.err = (e && e.message) || String(e);
  }
  return { handlers, state, fake };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const results = [];

  for (const rel of CANDIDATES) {
    const name = path.basename(rel).replace(/\.js$/, '');
    process.stdout.write('下载 ' + name.slice(0, 40).padEnd(42));
    let code;
    try {
      const r = await fetch(BASE + encPath(rel));
      if (!r.ok) { console.log('HTTP ' + r.status); results.push({ name, ok: false, reason: 'HTTP ' + r.status }); continue; }
      code = await r.text();
      fs.writeFileSync(path.join(OUT, name + '.js'), code, 'utf8');
    } catch (e) {
      console.log('下载失败 ' + e.message);
      results.push({ name, ok: false, reason: e.message });
      continue;
    }

    const { handlers, state } = probeSource(code);
    await new Promise(r => setTimeout(r, 1200));

    const kb = +(Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
    if (!state.inited) {
      console.log(`加载失败 ${kb}KB  ${state.err || '未发出 inited'}`);
      results.push({ name, kb, ok: false, reason: state.err || '未发出 inited' });
      continue;
    }

    const platforms = Object.keys(state.inited.sources || {});
    const want = ['tx', 'wy', 'kg', 'kw'];
    const covered = want.filter(p => platforms.includes(p));
    let maxQ = '';
    let maxR = 0;
    platforms.forEach(p => {
      (state.inited.sources[p].qualitys || []).forEach(q => {
        const r = RANK[q] || 0;
        if (r > maxR) { maxR = r; maxQ = q; }
      });
    });

    console.log(`${String(kb).padStart(6)}KB  ${covered.length}/4 平台  最高音质=${maxQ || '-'}  handler=${handlers.length}`);
    results.push({ name, kb, ok: true, platforms, covered: covered.length, maxQ, handlers: handlers.length });
  }

  console.log('\n===== 汇总 =====');
  const good = results.filter(r => r.ok);
  console.log(`可用 ${good.length} / ${results.length}`);
  good.sort((a, b) => b.covered - a.covered || (RANK[b.maxQ] || 0) - (RANK[a.maxQ] || 0));
  good.forEach(r => {
    console.log(`  ${r.covered}/4  ${(r.maxQ || '-').padEnd(11)} ${String(r.kb).padStart(7)}KB  ${r.name}`);
  });
  fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(results, null, 2), 'utf8');
})();
