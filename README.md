# 咒术回战 · 无尽结界

基于 React、TypeScript 和 Canvas 的横屏同人动作游戏。默认玩法是无尽结界。选择五条悟、伏黑惠、夏油杰或乙骨忧太，清理咒灵、选择当局强化，每三波迎战一位首领。也可以从「地图」进入五张剧情关卡。

## 安装与试玩

使用 Node.js 22.12.0 或以上版本。在仓库根目录运行以下命令。已有 `agent-prompts.json` 时会保留本机记录。

```sh
node -e "const fs = require('node:fs'); if (!fs.existsSync('agent-prompts.json')) fs.copyFileSync('agent-prompts.example.json', 'agent-prompts.json', fs.constants.COPYFILE_EXCL)"
npm ci --registry=https://registry.npmmirror.com
npm run dev
```

打开终端显示的灵光 Preview Host 地址。手机横屏使用左侧摇杆和右侧六个按钮。桌面端用 A/D 或方向键移动，J 普攻，K 或空格跳跃，U/I/O/P 施术，Esc 暂停。无尽模式在波次开始和等待选择强化时自动存档，回到首页可点「继续无尽」。

## 开发与验证

```sh
npm run format:check
npm run check
```

`npm run check` 会验证素材体积、代码、类型及测试，并构建游戏和预览宿主。每张运行图片上限为 512 KiB。更换图集时，同时核对对应清单中的帧顺序、锚点和施法阶段。

从 [AGENTS.md](AGENTS.md) 了解工程约束，从 [当前产品要求](docs/prd.md) 核对玩法，用 [Antigravity 开发交接](docs/ANTIGRAVITY.md) 查代码入口、资源和回归步骤。当前素材随仓库分发，开发及试玩可以离线运行游戏本身。首次安装依赖需要联网。

## GitHub 和远程开发

将包含 `package.json` 的目录作为 GitHub 仓库根目录。`manifest.json`、`docs/prd.md`、锁文件、源码及运行资源随仓库提交。本机提示词、发布身份、预览存档、依赖和构建产物由 Git 忽略。

在 Antigravity 的 Remote 项目中连接 GitHub 仓库，打开一条新对话后，让它先读 `AGENTS.md`、`docs/ANTIGRAVITY.md` 和 `docs/prd.md`。仓库已带安装命令，可在终端用 `npm run dev` 启动试玩。发布灵光独立走平台流程。

截至 2026 年 12 月 7 日，灵光正式版为 v9。GitHub 交接源码包含其玩法及后续的无用素材清理和文档更新。
