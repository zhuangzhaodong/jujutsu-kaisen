# 《咒术回战 · 无尽结界》开发交接

这是灵光官方 React 脚手架上的横屏 Canvas 动作游戏。首页提供无尽模式、角色选择与剧情地图。四位角色共用战斗框架，每人有独立的四项术式和随工程分发的运行素材。修改前先读根目录的 [AGENTS.md](../AGENTS.md)，玩法需求见 [prd.md](prd.md)。

## 首次运行

在包含 `package.json` 的仓库根目录操作。使用 Node.js 22.12.0 或更高版本。用随仓库分发的模板初始化本机开发记录，已有记录时保留原文件。

```sh
test -f agent-prompts.json || cp agent-prompts.example.json agent-prompts.json
npm ci --registry=https://registry.npmmirror.com
npm run dev
```

在 Windows PowerShell 中可用 `if (-not (Test-Path agent-prompts.json)) { Copy-Item agent-prompts.example.json agent-prompts.json }` 替代第一行。开发服务输出灵光 Preview Host 地址，默认从 `http://127.0.0.1:4173/` 开始选端口。打开终端实际显示的地址，以横屏尺寸试玩。

修改后运行 `npm run check`。它覆盖图片体积、Lint、类型检查、脚手架和预览测试、应用构建及 Preview Host 构建。只检查图片时可运行 `npm run assets:check`。本地试玩、构建和验收使用当前仓库即可，游戏美术、音频与存档逻辑均在工程内。

## 运行路径

| 要改的内容 | 从这里进入 |
|---|---|
| 首页、模式、角色与剧情地图 | [App.tsx](../src/App.tsx) 管理玩家档案与对局生命周期。[Briefing.tsx](../src/Briefing.tsx)、[RosterSelection.tsx](../src/RosterSelection.tsx) 和 [MapSelection.tsx](../src/MapSelection.tsx) 分别负责菜单、选角和选关 |
| 战斗循环与输入 | [BattleView.tsx](../src/game/BattleView.tsx) 管理画布、驱动模拟和播放反馈。[BattleInterface.tsx](../src/game/BattleInterface.tsx) 管理触控、HUD 和暂停。[battle-keyboard.ts](../src/game/battle-keyboard.ts) 管理键盘与失焦行为 |
| 战斗规则与数据 | [engine.ts](../src/game/engine.ts) 中的 `Battle` 决定动作阶段、命中、移动、敌人、关卡及对局阶段。[data.ts](../src/game/data.ts) 定义角色、术式、敌人及剧情地图，[types.ts](../src/game/types.ts) 定义共享状态 |
| 角色、敌人和场景绘制 | [renderer.ts](../src/game/renderer.ts) 按当前战斗状态组织绘制。[hero-sprites.ts](../src/game/hero-sprites.ts)、[boss-sprites.ts](../src/game/boss-sprites.ts)、[creature-sprites.ts](../src/game/creature-sprites.ts)、[knockdown-sprites.ts](../src/game/knockdown-sprites.ts) 和 [stage-art.ts](../src/game/stage-art.ts) 负责各自的资源与渲染 |
| 无尽战斗、奖励与续档 | [endless.ts](../src/game/endless.ts) 管理波次编排和强化规则，[EndlessUpgrade.tsx](../src/game/EndlessUpgrade.tsx) 管理选项，[endless-checkpoint.ts](../src/game/endless-checkpoint.ts) 管理持久化 |
| 音频与战斗提示 | [battle-audio.ts](../src/game/battle-audio.ts) 管理播放，[battle-sounds.ts](../src/game/battle-sounds.ts) 将事件映射到音效和人声，[combat-feedback.ts](../src/game/combat-feedback.ts) 管理受击反馈 |

将业务改动放在 `src/App.tsx` 或相应的功能模块，沿用平台入口 `src/main.tsx` 和根目录 `manifest.json`。

## 五条悟的当前动作与判定

- **苍。** 原地双指结印后低身掠过目标，在其背后浮空捧球，蓝核成形后向前推送蓝波。蓝波散尽后收手并向后缓落。保留全场索敌与聚拢，靠墙、目标阵亡或没有可锁目标时沿用引擎的处理分支。找 [engine.ts](../src/game/engine.ts) 的飞行、悬浮和落地阶段，再对照 [lapse-blue-effects.ts](../src/game/lapse-blue-effects.ts) 与角色图集。
- **赫。** 压身收拳，挥拳时发丝与重心随力道变化。拳口白风形成横向推进的长筒旋卷，留出可读的空腔。风卷接触目标后在撞点留雾，联动击飞、躺倒和起身。对照 [typhoon-charge.ts](../src/game/typhoon-charge.ts)、[typhoon-effects.ts](../src/game/typhoon-effects.ts) 和引擎里的碰撞逻辑。
- **茈。** 依次呈现蓝球、红球、融合和紫球。保留各阶段的独立颗粒与电弧，飞行及命中特效跟随实际碰撞位置。手动施放与苍接赫后的自动追击共用阶段表，并按各自前摇时长缩放。时点见 [hollow-purple-timing.ts](../src/game/hollow-purple-timing.ts)，白芯、分叉焰流和颗粒见 [hollow-fire-effects.ts](../src/game/hollow-fire-effects.ts) 与 [hollow-purple-particles.ts](../src/game/hollow-purple-particles.ts)。
- **无量空处。** 收手、结印、推掌逐段可见。四面白线向掌心收拢，领域随可见轮廓扩张，对进入范围的目标结算首段与周期伤害。保留目标坐标，领域伤害使用零推力。几何判定见 [gojo-domain-field.ts](../src/game/gojo-domain-field.ts)，掌心偏移和视觉分别见 [limitless-origin.ts](../src/game/limitless-origin.ts) 与 [limitless-domain.ts](../src/game/limitless-domain.ts)。
- **声音。** 普攻和术式使用各自的短促日语发力声，茈与无量空处保留招式长句。蓄力、移动、融合、释放和命中另有术式音效。修改时分开核对 `battle-voices` 和 `battle-audio`，沿用已有播放事件和宿主静音入口。

## 无尽存档

剧情解锁、角色偏好和无尽最高波数使用 `jujutsu-fan-game-save-v1`。无尽当局使用独立的 `jujutsu-endless-checkpoint-v1`，在波次开始或等待选择强化时保存。记录包含角色、地图、配装、随机状态、波次、强化选项及等级、生命、咒力、冷却、分数与位置朝向。

刷新或从暂停菜单退出后，可从首页「继续无尽」回到最近的存档点。阵亡清理该局存档，首页最佳纪录独立保存。「新开一局」遇到存档时先显示保留或替换选项。更新存档时比较预期的旧状态，防止旧标签页覆盖新进度。改动角色、技能或强化数据时，保留旧档字段与 ID 的兼容路径，并验证缺字段和无效数据的回退。

## 替换素材与验收

- 使用 `src/assets` 和 `public` 中的运行素材。角色图集放在相应的 `*-sprites` 目录，通过 `manifest.json` 连接帧矩形、脚底锚点、分段数量和可选掌心点。替换同尺寸图集时保留这些约定，尺寸或帧序变化时同步更新清单。涉及五条悟施术时再校对释放点、朝向与碰撞。
- 角色、首领和术式贴图沿用现有的 Vite 导入路径，音效和配音沿用 [battle-sounds.ts](../src/game/battle-sounds.ts) 的导入和事件名。每张运行图片上限为 512 KiB，可用 `npm run assets:compress -- src/assets/路径` 压缩后复查。
- 在真实战斗用左摇杆和右侧普攻、跳跃、四项术式操作。键盘用 A/D 或方向键移动，J 普攻，K 或空格跳跃，U/I/O/P 对应四项术式，Esc 暂停。验证转屏、返回战斗、释放摇杆与按键、设置中的减弱动效和战斗音效。
- 选五条悟分别在左右朝向测试四招，覆盖空放、单体与多个目标命中、靠墙和首领战。对照掌心起点、命中时刻、受击恢复、退场特效和配音。再用另一角色打一波，确认共用战斗路径正常。
- 在无尽进入下一波或待选强化时刷新，再从首页继续，核对角色、波次、生命、咒力、分数和强化。复测「保留存档」「开始新局」与阵亡清档。进剧情首关过关，确认下一关解锁。

通常交付源码、`npm run check` 结果与实际试玩结论。只有用户明确要求发布时才进入灵光发布流程。
