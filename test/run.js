// 子源可能有未捕获的异步异常，测试环境统一吞掉并记录
process.on('unhandledRejection', (e) => { console.error('[unhandledRejection]', e && e.message ? e.message : e); });

/**
 * lx-merge 验证：用 mock 洛雪运行时跑 dist/lx-merge.js 和合成 fixture
 * 用法：node test/run.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
let pass = 0;
let fail = 0;

function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  \u2713 ' + name); }
  else { fail++; console.log('  \u2717 ' + name + (detail ? '  → ' + detail : '')); }
}
function eq(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  ok(name, a === e, '期望 ' + e + '，实际 ' + a);
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/** 用 mock 的 globalThis.lx 加载打包产物，并等 inited 真正发出 */
async function makeHost(bundlePath, router, waitMs = 6000) {
  const handlers = [];
  const calls = [];
  const state = { inited: null };

  const lx = {
    EVENT_NAMES: { request: 'request', inited: 'inited', updateAlert: 'updateAlert' },
    env: 'desktop',
    version: '2.0.0',
    utils: {
      crypto: {
        md5: (s) => require('crypto').createHash('md5').update(String(s)).digest('hex'),
        aesEncrypt: (data, mode, key, iv) => {
          const c = require('crypto');
          const m = mode === 'aes-128-cbc' ? 'aes-128-cbc' : 'aes-128-ecb';
          const ci = c.createCipheriv(m, Buffer.from(key, 'utf8'), iv ? Buffer.from(iv, 'utf8') : null);
          return Buffer.concat([ci.update(Buffer.from(String(data))), ci.final()]);
        },
      },
      buffer: { bufToString: (b, e) => Buffer.from(b).toString(e === 'hex' ? 'hex' : 'utf8') },
    },
    request: (url, options, cb) => {
      calls.push({ url, options });
      let r;
      try { r = router ? router(url, options) : { statusCode: 200, body: '' }; }
      catch (e) { return cb(e); }
      if (r === undefined) r = { statusCode: 200, body: '' };
      if (r instanceof Error) return setTimeout(() => cb(r), 0);
      setTimeout(() => cb(null, r), r.delay || 0);
    },
    on: (ev, cb) => { if (ev === 'request') handlers.push(cb); },
    send: (ev, data) => { if (ev === 'inited') state.inited = data; },
  };

  const quiet = { log() {}, error() {}, warn() {}, info() {}, group() {}, groupEnd() {} };
  const code = fs.readFileSync(bundlePath, 'utf8');
  new Function('globalThis', 'console', code)({ lx }, quiet);

  const deadline = Date.now() + waitMs;
  while (!state.inited && Date.now() < deadline) await sleep(50);

  return {
    calls,
    state,
    handlers,
    resolve: (source, musicInfo, type) =>
      handlers[0]({ action: 'musicUrl', source, info: { type, musicInfo } }),
  };
}

/** 用 engine.js + 合成子源生成 fixture */
function buildFixture(overrides = {}) {
  const engine = fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8');
  const fake = `
  { id: 'fast', name: '快速源', fn: function (globalThis, document) {
      var lx = globalThis.lx
      lx.on(lx.EVENT_NAMES.request, function () { return 'https://cdn.test/fast.flac' })
      lx.send(lx.EVENT_NAMES.inited, { sources: { tx: {
        name: 'QQ音乐', type: 'music', actions: ['musicUrl'],
        qualitys: ['128k', '320k', 'flac', 'hires', 'master'] } } })
  } },
  { id: 'slow', name: '慢速源', fn: function (globalThis, document) {
      var lx = globalThis.lx
      lx.on(lx.EVENT_NAMES.request, function () {
        return new Promise(function (r) { setTimeout(function () { r('https://cdn.test/slow.flac') }, 300) })
      })
      lx.send(lx.EVENT_NAMES.inited, { sources: { tx: {
        name: 'QQ音乐', type: 'music', actions: ['musicUrl'],
        qualitys: ['128k', '320k', 'flac'] } } })
  } },
  { id: 'junk', name: '脏数据源', fn: function (globalThis, document) {
      var lx = globalThis.lx
      lx.on(lx.EVENT_NAMES.request, function () { return 'https://cdn.test/junk.flac' })
      lx.send(lx.EVENT_NAMES.inited, { sources: {
        tx: { name: 'QQ音乐', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '24bit'] },
        local: { name: '本地', type: 'music', actions: ['musicUrl'], qualitys: [] },
        bili: { name: 'bili', type: 'music', actions: ['musicUrl'], qualitys: ['128k'] } } })
  } },
  { id: 'broken', name: '坏源', fn: function (globalThis, document) {
      throw new Error('boom')
  } }`;
  let out = engine.replace('/*__SOURCES__*/', () => 'var SOURCES = [' + fake + '];');
  // fixture 用 tx 当测试平台，但引擎对真实平台有「实测屏蔽档位」规则
  // （例如 tx 的 hires 实测是 flac 冒充）。测试验证的是合并/调度逻辑，
  // 不该被真实平台规则影响，所以默认把屏蔽表和上限清空。
  if (!('__keepPlatformRules' in overrides)) {
    out = out.replace(/var BLOCKED_TIERS = \{[\s\S]*?\};/, 'var BLOCKED_TIERS = {};');
    out = out.replace(/var PLATFORM_CEILING = \{[\s\S]*?\};/, 'var PLATFORM_CEILING = {};');
  }
  delete overrides.__keepPlatformRules;
  for (const [from, to] of Object.entries(overrides)) out = out.replace(from, to);
  const p = path.join(__dirname, overrides.__name || 'fixture.js');
  delete overrides.__name;
  fs.writeFileSync(p, out, 'utf8');
  return p;
}

// 从产物里自动解析出所有子源 id（排除 jiexiang），加源后不用再手改
const ALL_SUBS = [...fs.readFileSync(path.join(ROOT, 'dist', 'lx-merge.js'), 'utf8')
  .matchAll(/===== BEGIN (\w+)/g)].map(m => m[1]).filter(id => id !== 'jiexiang');

(async () => {
  const realPath = path.join(ROOT, 'dist', 'lx-merge.js');
  if (!fs.existsSync(realPath)) { console.log('先跑 node build.js'); process.exit(1); }

  // ========== 1. 真实产物：加载、平台白名单、音质档位合法性 ==========
  console.log('\n[1] 真实产物加载');
  const real = await makeHost(realPath, () => ({ statusCode: 500, body: '' }));
  const inited = real.state.inited;
  ok('inited 已发出', !!inited);
  ok('status=true', inited && inited.status === true);

  const platforms = Object.keys(inited.sources).sort();
  eq('平台被白名单收敛为 5 个（汽水已剔除）', platforms, ['kg', 'kw', 'mg', 'tx', 'wy']);

  const allQ = platforms.flatMap(p => inited.sources[p].qualitys);
  ok('没有非法档位 24bit', allQ.indexOf('24bit') < 0, JSON.stringify(allQ));
  ok('没有 bili/local/qsvip 混入', ['bili', 'local', 'qsvip'].every(x => platforms.indexOf(x) < 0));

  ok('tx 有 atmos_plus', inited.sources.tx.qualitys.includes('atmos_plus'));
  ok('tx 仍保留真母带 master', inited.sources.tx.qualitys.includes('master'));
  ok('kw 有 flac24bit', inited.sources.kw.qualitys.includes('flac24bit'));
  // 实测（5 平台 × 全档位）：192k 全部返回 96kbps、hires 全部返回 859kbps，
  // 说明这两档是全网虚构的（子源声明了，实际给的是低一档文件）。
  // 屏蔽后用户能选的每一档都名副其实。
  for (const p of ['tx', 'wy', 'kg', 'kw']) {
    ok(p + ' 已屏蔽虚构 hires', !inited.sources[p].qualitys.includes('hires'), JSON.stringify(inited.sources[p].qualitys));
    ok(p + ' 已屏蔽虚构 192k', !inited.sources[p].qualitys.includes('192k'), JSON.stringify(inited.sources[p].qualitys));
  }
  // 咪咕实测最高只有 flac（24MB/860kbps），没有母带/24bit 真源。
  // 引擎按 PLATFORM_CEILING 把它的对外音质压到 flac，
  // 免得用户请求 master 时被逐档试一遍、白等十几秒还只能拿到 flac。
  eq('mg 音质被平台上限压到 flac', inited.sources.mg.qualitys, ['128k', '320k', 'flac']);
  ok('mg 不再声明 hires（无真源）', !inited.sources.mg.qualitys.includes('hires'));
  ok('只注册了一个 musicUrl 处理器', real.handlers.length === 1, '实际 ' + real.handlers.length);

  // ========== 2. cookie 注入：隔离成只剩 jiexiang 才测得准 ==========
  console.log('\n[2] cookie 注入（隔离 jiexiang）');
  const raw = fs.readFileSync(realPath, 'utf8');
  const onlyJx = raw.replace('disable: [],', `disable: ${JSON.stringify(ALL_SUBS)},`);
  const pNo = path.join(__dirname, 'ck-off.js');
  const pYes = path.join(__dirname, 'ck-on.js');
  fs.writeFileSync(pNo, onlyJx, 'utf8');
  fs.writeFileSync(pYes, onlyJx.replace("wyCookie: ''", "wyCookie: 'MUSIC_U=test; __csrf=test'"), 'utf8');

  const off = await makeHost(pNo, () => ({ statusCode: 500, body: '' }));
  const on = await makeHost(pYes, () => ({ statusCode: 500, body: '' }));
  const wyOff = off.state.inited.sources.wy.qualitys;
  const wyOn = on.state.inited.sources.wy.qualitys;
  ok('无 cookie 时 wy 没有 hires', wyOff.indexOf('hires') < 0, JSON.stringify(wyOff));
  ok('填 cookie 后 wy 解锁更高档位', wyOn.length > wyOff.length, JSON.stringify(wyOn));
  ok('填 cookie 后 wy 解锁 master', wyOn.indexOf('master') >= 0, JSON.stringify(wyOn));
  ok('cookie 让音质表变大', wyOn.length > wyOff.length, `${wyOff.length} → ${wyOn.length}`);

  // ========== 3. 合成 fixture：隔离、合并、脏数据过滤 ==========
  console.log('\n[3] 子源隔离与脏数据过滤');
  const fxPath = buildFixture();
  const fx = await makeHost(fxPath, () => ({ statusCode: 200, body: 'audio' }));
  eq('音质表取并集', fx.state.inited.sources.tx.qualitys, ['128k', '320k', 'flac', 'hires', 'master']);
  ok('非法档位 24bit 被过滤', fx.state.inited.sources.tx.qualitys.indexOf('24bit') < 0);
  ok('空音质表的 local 被丢弃', !fx.state.inited.sources.local);
  ok('白名单外的 bili 被丢弃', !fx.state.inited.sources.bili);
  ok('坏源没有把整体搞崩', !!fx.state.inited);
  ok('只注册了一个处理器', fx.handlers.length === 1, '实际 ' + fx.handlers.length);

  // ========== 4. 调度：精确音质优先 ==========
  console.log('\n[4] 调度优先级');
  const r4 = await fx.resolve('tx', { songmid: 'a1' }, 'hires');
  eq('hires 命中声明了 hires 的源', r4, 'https://cdn.test/fast.flac');

  // ========== 5. 失败自动换源 ==========
  console.log('\n[5] 子源失败自动换源');
  // 简化后不再发探活请求，改为「子源自己报错就换下一个」。
  // 把 fast 改成抛错 → 应该落到 slow。
  const p5 = buildFixture({
    "lx.on(lx.EVENT_NAMES.request, function () { return 'https://cdn.test/fast.flac' })":
      "lx.on(lx.EVENT_NAMES.request, function () { throw new Error('模拟失败') })",
    __name: 'fixture-fail-fast.js',
  });
  const fx5 = await makeHost(p5, () => ({ statusCode: 200, body: 'audio' }));
  const r5 = await fx5.resolve('tx', { songmid: 'b1' }, 'hires');
  eq('fast 失败后换 slow', r5, 'https://cdn.test/slow.flac');

  // ========== 6. 非法直链被拦掉 ==========
  console.log('\n[6] 非法直链拦截');
  // checkUrl 只做静态校验（非 http / undefined 占位符 / 网易下线接口 / 页面）。
  // 让 fast 返回 HTML 文本，应被判为非法并换 slow。
  const p6 = buildFixture({
    "lx.on(lx.EVENT_NAMES.request, function () { return 'https://cdn.test/fast.flac' })":
      "lx.on(lx.EVENT_NAMES.request, function () { return '<!DOCTYPE html><html>err</html>' })",
    __name: 'fixture-html-fast.js',
  });
  const fx6 = await makeHost(p6, () => ({ statusCode: 200, body: 'audio' }));
  const r6 = await fx6.resolve('tx', { songmid: 'b2' }, 'hires');
  eq('HTML 伪直链被拦掉', r6, 'https://cdn.test/slow.flac');

  // ========== 7. 缓存 ==========
  console.log('\n[7] 直链缓存');
  const before = fx.calls.length;
  const r7 = await fx.resolve('tx', { songmid: 'a1' }, 'hires');
  eq('第二次返回同一地址', r7, 'https://cdn.test/fast.flac');
  eq('没有产生新请求', fx.calls.length, before);

  // ========== 8. 熔断冷却 ==========
  console.log('\n[8] 熔断冷却');
  // 用原始 fixture：fast 返回 URL，但探活 404 → 走 markFail 路径。
  // 注意不能用测试 5 那个「fast 直接抛错」的 fixture：
  // 那样 fast 根本不发 HTTP 请求，calls 里永远是 0，测不出冷却效果。
  const fx8 = await makeHost(fxPath, (url) =>
    url.indexOf('fast.flac') >= 0 ? { statusCode: 404, body: '' } : { statusCode: 200, body: 'audio' });
  await fx8.resolve('tx', { songmid: 'c1' }, 'hires');
  await fx8.resolve('tx', { songmid: 'c2' }, 'hires');
  const n1 = fx8.calls.filter(c => c.url.indexOf('fast.flac') >= 0).length;
  await fx8.resolve('tx', { songmid: 'c3' }, 'hires');
  const n2 = fx8.calls.filter(c => c.url.indexOf('fast.flac') >= 0).length;
  eq('前两次都试了 fast', n1, 2);
  eq('第三次跳过冷却中的 fast', n2, 2);

  // ========== 9. 全失败要报错，不能挂死 ==========
  console.log('\n[9] 全链路失败');
  // 三个源全部抛错
  const p9 = buildFixture({
    "lx.on(lx.EVENT_NAMES.request, function () { return 'https://cdn.test/fast.flac' })":
      "lx.on(lx.EVENT_NAMES.request, function () { throw new Error('f1') })",
    "setTimeout(function () { r('https://cdn.test/slow.flac') }, 300)":
      "setTimeout(function () { /* 永不 resolve，靠引擎 timeout 收场 */ }, 300)",
    "lx.on(lx.EVENT_NAMES.request, function () { return 'https://cdn.test/junk.flac' })":
      "lx.on(lx.EVENT_NAMES.request, function () { throw new Error('f3') })",
    __name: 'fixture-allfail.js',
  });
  const fx9 = await makeHost(p9, () => ({ statusCode: 200, body: 'audio' }));
  let e9 = null;
  try { await fx9.resolve('tx', { songmid: 'd1' }, 'hires'); } catch (e) { e9 = e; }
  ok('抛出错误而不是挂起', !!e9, String(e9 && e9.message));
  ok('错误信息里带全部子源', !!e9 && /全部子源失败/.test(e9.message));

  // ========== 10. allowDowngrade=false 时不许降级 ==========
  console.log('\n[10] 禁止降级');
  const p10 = buildFixture({ 'allowDowngrade: true,': 'allowDowngrade: false,', __name: 'fixture-nodegrade.js' });
  const fx10 = await makeHost(p10, () => ({ statusCode: 200, body: 'audio' }));
  let e10 = null;
  try { await fx10.resolve('tx', { songmid: 'f1' }, 'atmos'); } catch (e) { e10 = e; }
  ok('没有 atmos 源时直接失败而不是降级', !!e10, e10 ? e10.message.slice(0, 80) : '竟然成功了');

  // ========== 11. 非法入参 ==========
  console.log('\n[11] 非法入参');
  let e11 = null;
  try { await fx.resolve('nope', { songmid: 'e1' }, '128k'); } catch (e) { e11 = e; }
  ok('未知平台被拒绝', !!e11 && /不支持的平台/.test(e11.message));
  let e12 = null;
  try { await fx.resolve('tx', { songmid: 'e2' }, '128k').then(() => fx.handlers[0]({ action: 'bad', source: 'tx', info: {} })); }
  catch (e) { e12 = e; }
  ok('未知 action 被拒绝', !!e12 && /不支持的操作/.test(e12.message));

  // ========== 12. 真实产物在全部后端不可用时的容错 ==========
  console.log('\n[12] 真实产物容错');
  const t0 = Date.now();
  let e13 = null;
  try { await real.resolve('tx', { songmid: '003OUlho2HcRHC' }, 'hires'); } catch (e) { e13 = e; }
  const cost = Date.now() - t0;
  ok('全部后端 500 时抛出错误', !!e13);
  ok('不会无限等待（< 20s）', cost < 20000, '实际 ' + cost + 'ms');

  console.log('\n========== 结果：' + pass + ' 通过 / ' + fail + ' 失败 ==========');
  process.exit(fail ? 1 : 0);
})();
