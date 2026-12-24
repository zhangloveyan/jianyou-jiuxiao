# 剑游九霄

**[在浏览器里起剑 ↗](https://jianyou-jiuxiao.pages.dev/)**　·　[本地运行](#本地运行)　·　[读源码](#读源码)　·　[部署](#部署)　·　[素材与许可](ASSETS.md)

[![青岚脚踏飞剑，沿着云间的石桥飞向栖云宗山门](pages/trip0.jpg)](https://jianyou-jiuxiao.pages.dev/)

修仙动漫里，主角踩上飞剑，一眨眼就到了下一个山头。我一直想试试，要是飞到一半拐个弯，跟着云鲸走，会看到什么？

《剑游九霄》是一款用 **Three.js、TypeScript 和 Vite** 做的单人 3D 御剑游戏。你可以骑着听澜或焚霄，从御剑广场出发，穿过山门，落在十二处停靠点散步。想找点事做，就翻开「旧渡册」，去听一听栖云宗的第十三声钟。

<p align="center">
  <img src="pages/trip1.jpg" alt="飞近悬空仙宫" width="32%">
  <img src="pages/trip2.jpg" alt="在云海上召出剑阵" width="32%">
  <img src="pages/trip3.jpg" alt="绕过山门寻找旧渡" width="32%">
</p>

## 第一次飞

用支持 WebGL 2 的桌面浏览器，配合键盘和鼠标。点「起剑」自己飞，或者点「自在云游」先看一圈。**想先看破云那一幕，打开「设置 → 游历 → 破云见山门」。**

| 想做什么 | 默认操作 |
| --- | --- |
| 起步、转弯、刹车 | `W` 前进，`A` / `D` 压弯，`S` 刹停后倒飞 |
| 贴着水面飞，再冲出云层 | `Q` 降低，`E` 升高。按住 `Shift` 配合 `W`、`Q` 或 `E` 加速 |
| 看看身后的风景 | 鼠标控制方向，按住右键环顾，中键回正，滚轮调整远近 |
| 找地方落脚 | `M` 打开山河图，选「落地游览」。有停靠提示时按 `F`，落地后用 `WASD` 走动，再按 `F` 起剑 |
| 召剑、变阵、换剑 | `Z` 召剑或收剑，`X` 变阵，`K` 切换听澜和焚霄 |
| 唤鲸、循迹 | `V` 唤鲸，`J` 打开旧渡册，`T` 循迹前往 |
| 云游、截图、回广场 | `G` 自动云游，`H` 隐藏界面，长按 `R` 回广场，`Esc` 暂停或返回 |

首页的「观仙阁」可以看角色全身、换装和试风。进度与偏好保存在当前浏览器的 `localStorage`，切换浏览器或站点后各自存档。

## 本地运行

开发环境用 Node.js 22.12 或更高的 22.x 版本，附带 npm。运行游戏无需配置 API 密钥、数据库或 Blender。

```sh
git clone https://github.com/zhangloveyan/jianyou-jiuxiao.git
cd jianyou-jiuxiao
npm ci
npm run dev
```

打开终端显示的地址，默认是 [http://127.0.0.1:5179/](http://127.0.0.1:5179/)。模型、贴图、字体和音频都随仓库提供。请通过 HTTP 访问，直接双击 HTML 会影响资源加载。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 检查飞行、停靠、步态、剑阵、动作与声音等逻辑 |
| `npm run build` | 做 TypeScript 类型检查，生成可独立托管的 `dist/` |
| `npm run preview` | 在本地预览上一步生成的版本 |
| `npm run walk:areas` | 修改地形或落脚平台后，重新计算并写入 `src/walkAreas.json` |
| `npm run build:pages` | 构建成功后，同步 `pages/index.html` 和 `pages/assets/` 中的前端产物 |

## 读源码

从 [src/main.ts](src/main.ts) 开始。想先感受一处改动，可以在 [src/flight.ts](src/flight.ts) 的 `Pilot.move` 中找 `boosting?60`，把加速目标速度从 60 调到 45。回到游戏，先按 `W`，再按住 `Shift`，试试抵达山门要多长时间。

| 想了解的部分 | 从这里看 |
| --- | --- |
| 御剑、镜头与步行 | [飞行控制](src/flight.ts) · [步行](src/walk.ts) · [可走区域生成](tools/walk-surfaces.ts) |
| 青岚为什么能随转弯压身 | [角色加载](src/qinglan.ts) · [姿态](src/posture.ts) · [发丝](src/hairFlight.ts) · [衣摆](src/drape.ts) |
| 山门从云层里显现 | [开场](src/opening.ts) · [云海](src/cloudSea.ts) · [山体](src/land.ts) · [宗门](src/yunque/) · [天门和传送阵](src/realms/) |
| 万剑归宗 | [召剑时序](src/ritual.ts) · [剑阵](src/formation.ts) · [剑光](src/wake.ts) |
| 旧渡册、设置与声音 | [剧情](src/story.ts) · [界面](src/ui.ts) · [声场](src/sound.ts) · [音频切点](src/audio-bank.json) |

## 部署

这是一个静态站点，资源路径从 `/` 开始。请将站点挂在域名根路径。

- **从源码构建**　构建命令用 `npm run build`，发布目录选 `dist`。本地构建后也可以把 `dist/` 的内容直接交给静态服务器。
- **复用预构建版本**　仓库的 `pages/` 已经可以独立运行。在 [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) 选择框架 `None`，根目录留空，构建命令填 `exit 0`，输出目录填 `pages`。沿用这种方式时，改源码后先执行 `npm run build:pages`，再一起提交源码和生成结果。

**请保留 `pages/`。** 这里也存放构建所需的原始游戏资源。[Vite 配置](vite.config.ts) 只选取列出的素材，新构建会重新生成 HTML、JavaScript 和 CSS。添加素材时同步更新清单。发布目录只选 `dist/` 或 `pages/`。

## 许可

本项目自有代码采用 [MIT 许可证](LICENSE)。游戏角色、贴图、配乐、音效等素材不随代码按 MIT 授权。字体、步态数据和第三方代码的来源与使用条件见 [素材与许可](ASSETS.md)。

作者 [Ancle_Z](https://x.com/ancle_z) · 使用 Codex 协助开发
