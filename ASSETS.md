# 素材与许可

[MIT 许可证](LICENSE) 适用于《剑游九霄》的自有程序代码，包括 TypeScript、着色器代码、网页结构与样式、构建和测试脚本。打包后的程序中还包括第三方依赖。以下素材和数据有各自的使用条件。

## 随游戏提供的素材

这些文件随仓库提供，便于在本地运行和调试游戏。项目没有通过代码的 MIT 许可证授予对这些素材的独立使用、再分发或商业使用许可。需要将它们用于其他项目、公开分发或商业用途时，请先取得相应授权，或替换成你有权使用的素材。涉及项目自制内容，可联系 [Ancle_Z](https://x.com/ancle_z)。

| 内容 | 文件与来源 |
| --- | --- |
| 青岚 | `pages/qinglan-c.glb`，项目的角色模型，含骨骼、两套发型、服饰和内嵌贴图 |
| 天空、山岩与山河图 | `pages/heaven.png`、`pages/granite.png`、`pages/shanhe.jpg`，项目美术，制作过程使用了图像生成工具 |
| 开场和界面 | `pages/opening-*.webp`、`pages/seal.svg`、`pages/mark-*.png` 以及 `pages/trip0.jpg` 至 `trip3.jpg`，包括游戏实机画面 |
| 配乐与音效 | `pages/audio/ta-yun.mp3` 为《踏云行》，`mountains.mp3` 为环境与飞行声，`swords.mp3` 为动作和事件音效。使用 OpenAI Sound 生成，片段位置见 [音频清单](src/audio-bank.json) |

## 第三方代码、字体与动作数据

- **Three.js**　游戏使用 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180)，按 MIT 许可提供。构建时保留 [原始许可声明](pages/three-license.txt)。其余 npm 依赖的准确版本见 [锁文件](package-lock.json)，各自遵循对应软件包的许可。
- **标题字体**　`pages/fonts/title.woff2` 为 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 字体子集，版权归 The Ma Shan Zheng Project Authors 所有。随附 [SIL Open Font License 1.1](pages/fonts/OFL.txt)。
- **步态曲线**　[step.json](tools/walk-d/step.json) 来自 [Full-Body 3D Human Gait Dataset walking on flat ground](https://doi.org/10.5281/zenodo.12818935)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供，完整作者名单与修改说明见 [署名文件](pages/gait-license.txt)。项目对 `sub_06` 的四段记录进行了落脚对齐、取中位数、平滑与相位调整，再适配青岚的骨骼和靴型。该数据会编入游戏脚本。

保留上述第三方内容时，请同时保留对应许可和署名。`npm run build` 会把这三份声明复制到 `dist/`。代码许可不改变第三方对其内容授予的权利。

## 历史版本

旧提交中的 `wangshu.mp3`、`grove.mp3` 和 `jade.mp3` 已退出当前构建。旧版音源记录包括 [DiZi Chinese Flute Sample](https://commons.wikimedia.org/wiki/File:DiZi_Chinese_Flute_Sample.ogg)、[Large billed warbler](https://commons.wikimedia.org/wiki/File:Large_billed_warbler.ogg) 与 [VSCO 2 Community Edition 竖琴采样](https://github.com/sgossner/VSCO-2-CE/tree/master/Strings/Harp)。如需复用，请分别查阅原始来源的授权。
