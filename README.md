# lx-merge — 四平台 Hi-Res 合并音源

把 65 个公开的洛雪（LX Music）自定义音源打包成一个脚本（来自 pdone、Macrohard0001、xzh767 三个上游仓库），一次导入即可。
按音质分档起跑，高档先试、失败自动换源，单源挂掉不影响整体。

**交付物：`dist/lx-merge.js`（1303 KB，单文件，导入即用）**

---

## 一、音质支持（实测确认）

洛雪认的档位只有这几个：`128k / 192k / 320k / flac / flac24bit / hires / atmos / atmos_plus / master`。
本音源声明出来的表：

| 平台 | 128k | 192k | 320k | flac | flac24bit | **hires** | **atmos** | **atmos_plus** | **master** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| QQ 音乐 | ✓ | ✓ | ✓ | ✓ | ✓ | **✓** | **✓** | **✓** | **✓** |
| 网易云 | ✓ | ✓ | ✓ | ✓ | ✓ | **✓** | **✓** | | **✓** |
| 酷狗 | ✓ | ✓ | ✓ | ✓ | ✓ | **✓** | **✓** | | **✓** |
| 酷我 | ✓ | ✓ | ✓ | ✓ | ✓ | **✓** | **✓** | **✓** | **✓** |
| 咪咕 | ✓ | ✓ | ✓ | ✓ | ✓ | **✓** | **✓** | | **✓** |
| 汽水 | ✓ | | ✓ | ✓ | | **✓** | | | |

四大平台全部覆盖到 **hires 及以上**。

> 洛雪里「设置 → 播放 → 音质优先级」自己选想要的档位即可，本音源只负责如实声明能力。
> 手机版（`lx-music-mobile`）受 QuickJS 限制，只认 `128k/320k/flac/flac24bit` 四档，
> 声明 `hires` 会被**静默过滤**——手机上不显示 hi-res 不是音源的问题。

---

## 二、导入

洛雪 → 设置 → 音乐来源 → 自定义源管理 → 导入 → **本地文件** → 选 `dist/lx-merge.js`

导入后**务必在音源列表里勾选启用**。

导入后列表里只会多出「四平台 Hi-Res 合并音源」一项，但底下 6 个平台都能用。

---

## 三、解锁网易云 / QQ 的 hires 以上

不填 cookie 时，网易云和 QQ 会停在 `flac`（子源自身的限制）。
把 `dist/lx-merge.js` 顶部的 `CONFIG` 改一下再重新导入：

```js
var CONFIG = {
  wyCookie: 'MUSIC_U=xxxxx; __csrf=xxxxx',   // 网易云
  txCookie: 'uin=xxxxx; qm_keyst=xxxxx',     // QQ音乐
  ...
}
```

cookie 取法：浏览器登录对应平台 → F12 → Application → Cookies，复制对应字段。
这是你自己的账号凭据，别外传。

---

## 四、怎么更新（重点）

> 版本号规则：语义化 `x.y.z`，每次构建 patch 自动 +1（如 1.1.2 → 1.1.3）。
> 打开 `dist/lx-merge.js` 头部第 4 行 `@version` 即可核对当前版本；
> 洛雪启动时会比对 `version.json`，有新版会弹提示。

这类音源的寿命以**周**计，平台一改签名当天就死。三种更新方式，按省心程度排：

### 方案 1：本地一键重建（最简单，需要 Node）

```powershell
.\update.ps1
```

它做的事：

1. 重新拉 20 个动态子源的最新版本
2. 拉上游健康状态，**自动剔掉标记为「失效」的源**
3. 重新打包 `dist/lx-merge.js`，版本号自动递增（`1.1.YYYYMMDD`）
4. 打印本次哪些源状态变了

然后把新的 `dist/lx-merge.js` 在洛雪里**重新导入一次**即可。

只重建不联网：`node build.js --offline`
不过滤健康状态、全打：`node build.js --all`
只要某几个源：`node build.js --only xinglan,xinghai`

### 方案 2：挂到 GitHub，永远在线最新（推荐长期用）

一条命令搞定：

```powershell
.\publish.ps1
```

脚本会：检查仓库是否存在（不存在就打开创建页让你点一下 Public）→ 推 `main`（源码 + CI）→
推 `build`（洛雪用的产物）→ 打印导入链接。

推完之后：

- 仓库里已带 `.github/workflows/build.yml`，每 6 小时（北京 02:30/08:30/14:30/20:30）自动构建并更新 `build` 分支
- 洛雪里用**在线导入**，粘这条：

```
https://raw.githubusercontent.com/jhr123/lx-merge-source/build/lx-merge.js
```

国内访问 raw 不畅时加加速前缀：

```
https://gh-proxy.org/raw.githubusercontent.com/jhr123/lx-merge-source/build/lx-merge.js
```

以后**不用再管**，上游更新 → CI 自动重建 → 你下次播放拿到的就是新版。
（想立刻生效就在洛雪里重新导入一次那条链接。）

> 私密仓库不行：`raw.githubusercontent.com` 对私密仓库需要鉴权，洛雪拉不到，
> 只能下载 `dist/lx-merge.js` 后走本地导入。

### 方案 3：版本变更提示

在 `CONFIG.updateUrl` 填上能访问到 `version.json` 的地址，例如：

```js
updateUrl: 'https://raw.githubusercontent.com/<你>/<仓库>/build/version.json',
```

启动时会静默比对版本，只有远端更新时才通过洛雪的 `updateAlert` 弹一次提示，
失败完全不联网影响播放。

---

## 五、参数说明

`dist/lx-merge.js` 顶部 `CONFIG`：

| 参数 | 默认 | 说明 |
|---|---|---|
| `wyCookie` / `txCookie` | `''` | 填了才解锁对应平台的 hires 以上 |
| `platforms` | 6 个平台 | 白名单。子源里混着 bili/ytb/xm/local，不挡会污染列表 |
| `concurrency` | 6 | 同平台同时抢链的子源数 |
| `timeout` | 15000 | 单个子源超时。**别调太小**——子源内部自己会串多条后端，实测 6000 会误杀 wy/kg |
| `verify` | true | 拿到直链后发一次 Range 请求探活，能拦住死链和 HTML 错误页 |
| `downgradeAfter` | 1500 | 高音质档等多久没结果才放低音质档一起抢 |
| `allowDowngrade` | true | 设 `false` 则「宁可失败也不给低音质」 |
| `failThreshold` / `cooldownMs` | 2 / 5min | 连续失败几次进冷却，避免每次都等满超时 |
| `cacheTtlMs` | 10min | 直链缓存 |
| `order` | `[]` | 指定子源优先级，如 `['xinglan','xinghai']` |
| `disable` | `[]` | 禁用某些子源 |
| `maxQuality` | `{}` | 平台音质上限，如 `{ mg: 'flac' }` |
| `debug` | false | 打开后把各子源加载情况挂到 `globalThis.__lxMergeSubs` |

---

## 六、排障

| 现象 | 原因 |
|---|---|
| 某个平台搜不到歌 | 搜索走洛雪内置源，本音源只负责取播放直链 |
| 选了 hires 却播 128k | 该歌在该平台没有 hi-res 版本，子源降级了。QQ 的 `RS01` 前缀=试听/普通，`F000`=FLAC，`A000`=APE |
| 手机上没有 hi-res 选项 | QuickJS 只认 4 档，正常现象 |
| 突然全部没声 | 上游集体失效，跑一次 `.\update.ps1` |
| 想看到子源报错细节 | 把 `CONFIG.debug` 改 true，看控制台 |

---

## 七、工程结构

```
lx-merge/
├─ engine.js            运行时引擎（隔离、合并、调度、探活、熔断）
├─ build.js             打包脚本（拉源 + 健康过滤 + 注入 + 版本号）
├─ update.ps1           一键更新
├─ sources/             下载下来的 65 个子源
├─ dist/
│  ├─ lx-merge.js       交付产物
│  └─ version.json      版本清单（在线更新提示用）
└─ test/
   ├─ run.js            36 项单元测试（mock 洛雪运行时）
   ├─ smoke.js          真网络冒烟
   ├─ diagnose.js       各子源加载情况
   └─ debug.js          单平台单源取链调试
```

跑测试：

```powershell
node test/run.js        # 36 项，应全绿
node test/diagnose.js   # 看 14 个源各自加载成功没有
node test/smoke.js      # 真网络，会实际取链
```

---

## 八、免责

本项目的所有取链逻辑均来自第三方公开仓库，本仓库只做打包与调度，
不托管、不存储任何音频文件。仅供个人学习研究，请支持正版，勿商用、勿批量下载。








