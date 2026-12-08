// 子源可能有未捕获的异步异常，测试环境统一吞掉并记录
process.on('unhandledRejection', (e) => { console.error('[unhandledRejection]', e && e.message ? e.message : e); });
/**
 * 诊断：每个子源到底加载成功没有、各自声明了什么平台
 * 用法：node test/diagnose.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const raw = fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8');
if (!raw.includes('debug: false,')) { console.error('找不到 debug 开关'); process.exit(1); }
const patched = raw.replace('debug: false,', 'debug: true,');
const tmp = path.join(__dirname, 'diagnose-bundle.js');
fs.writeFileSync(tmp, patched, 'utf8');

const handlers = [];
const state = { inited: null };
const lx = {
  EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
  env: 'desktop', version: '2.0.0',
  utils: {
    crypto: {
      md5: (s) => require('crypto').createHash('md5').update(String(s)).digest('hex'),
      aesEncrypt: (d, m, k, iv) => {
        const c = require('crypto');
        const mode = m === 'aes-128-cbc' ? 'aes-128-cbc' : 'aes-128-ecb';
        const ci = c.createCipheriv(mode, Buffer.from(k, 'utf8'), iv ? Buffer.from(iv, 'utf8') : null);
        return Buffer.concat([ci.update(Buffer.from(String(d))), ci.final()]);
      },
    },
    buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
  },
  request: (url, o, cb) => setTimeout(() => cb(new Error('offline')), 0),
  on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
  send: (ev, d) => { if (ev === 'inited') state.inited = d; },
};

const sandbox = { lx };
new Function('globalThis', 'console', fs.readFileSync(tmp, 'utf8'))(
  sandbox,
  { log() {}, error() {}, warn() {}, info() {}, group() {}, groupEnd() {} }
);

// 引擎会等异步子源 init（最多 CONFIG.initWait 毫秒）后才注册，所以这里要等
setTimeout(() => {
  report(sandbox);
}, 3000);

function report(sandbox) {
  const subs = sandbox.__lxMergeSubs || [];
  console.log('子源加载情况（' + subs.length + ' 个）：\n');
  let okCount = 0;
  subs.forEach(s => {
    if (s.loaded) okCount++;
    const flag = s.loaded ? '\u2713' : '\u2717';
    const plats = s.loaded ? s.platforms.join('/') : '-';
    console.log(`  ${flag} ${s.id.padEnd(12)} ${plats.padEnd(22)} ${s.error ? 'ERR: ' + s.error.slice(0, 60) : ''}`);
  });
  console.log(`\n成功 ${okCount} / ${subs.length}`);

  console.log('\n合并后的音质表：');
  if (state.inited) {
    Object.keys(state.inited.sources).forEach(p => {
      const s = state.inited.sources[p];
      console.log(`  ${p.padEnd(3)} ${s.name.padEnd(8)} ${s.qualitys.join(' / ')}`);
    });
  }

  console.log('\n各平台子源数：');
  if (state.inited) {
    Object.keys(state.inited.sources).forEach(p => {
      const n = subs.filter(s => s.loaded && s.platforms.includes(p)).length;
      console.log(`  ${p.padEnd(3)} ${n} 个子源`);
    });
  }
  process.exit(0);
}
