# Akiyy Design

秋序工作室的前端设计 Skill。用一套流程帮助 AI 读懂项目、确定视觉方向、实现界面，并在实际渲染后发现和修复问题。

**当前为 v0.3.0**。工作流可直接复用，品牌配色仍是提案。新产品先用真实内容出样，已有项目保留现有品牌和组件。无需换框架，也不要求把秋序的 CSS 装进每个应用。

## 在 Codex 里使用

已安装时，在新对话里输入 `$akiyy-design` 并说明任务。可以直接使用下面的说法。

> 用 $akiyy-design 为工作室官网做两个首屏方向。内容相同，先让我看样稿，暂时不要定品牌色。

> 用 $akiyy-design 给 React 项目选一个能拖入附件并调整顺序的方案。先查已有依赖，只给选型建议。

> 用 $akiyy-design 评估官网标志分段描边的方案。现有素材是一张 SVG，开启减少动态效果时直接显示完整标志。

> 用 $akiyy-design 改这个后台的筛选区。保留现有主题，检查键盘操作、窗口缩窄和失败重试，修复后给我前后对比。

> 用 $akiyy-design 只读评审这个客户端。重点看最小窗口下的按钮、双层导航、刷新跳动和跨页一致性。

初次安装时可让 Codex 的 `$skill-installer` 从 [Akiyy-dev/Akiyy-Design](https://github.com/Akiyy-dev/Akiyy-Design) 安装 `skills/akiyy-design`。也可下载仓库，把该文件夹放到项目 `.agents/skills/` 下。在新的对话中用技能选择器检查。需要项目级自动提醒时使用 [AGENTS 片段](adapters/AGENTS.md)，不必修改全局指令。

[跨工具接入说明](docs/compatibility.md) 包括 Cursor、Claude Code、ChatGPT 项目和纯文本工具。只安装 Skill 不保证所有客户端每次都能自动选中。明确点名最可靠。

## 工作方式

1. **读项目**。检查项目指令、`DESIGN.md`、局部组件、主题、路由和 `design/feedback.json`。区分设计讨论、只读评审和实际改动。
2. **按任务选择一个主体系**。阅读型产品优先层级和可读性，工具按数据比较、编辑或协作组织。示例配色可替换，其他体系只补具体问题。见 [选型表](skills/akiyy-design/references/profiles.md) 和 [六套官方文档研究笔记](docs/research.md)。
3. **选择组件并实现必要状态**。先复用宿主已有能力。[第三方组件选型表](skills/akiyy-design/references/component-catalog.md) 覆盖 10 个常用界面组件和 5 个[动效与画布工具](skills/akiyy-design/references/component-catalog.md#web-动效与画布)，列出适配框架、官方文档与验收要点。只收录选型知识，未引入它们的源码或依赖。需要从零开始时，可复用 [设计规范](DESIGN.md)、[设计变量](tokens/akiyy.css) 和 [基础组件样式](components/akiyy.css)。
4. **渲染、看图、修复、再验证**。脚本负责截图、量测和报告。AI 负责基于真实界面判断主次、留白与交互，修改根因并重新验证。没有环境时说明限制，不报告视觉通过。
5. **复用反馈**。重复问题进入项目清单，再用项目选择器和行为断言验证。只有适用范围明确的共性问题才升级为共享规范。见 [反馈流程](skills/akiyy-design/references/feedback.md)。

## 浏览器验收

阅读和执行 Skill 的设计流程无需 Node。随包视觉验收器使用 Node.js 22+，需要可用浏览器。已有 Edge 或 Chrome 时可直接尝试，其他环境可安装 Playwright Chromium。仅在本仓库开发、打包或需要该运行器时安装依赖。

```sh
npm ci --ignore-scripts
npm run check
npm run audit:ui
```

`npm run audit:ui` 启动内置的离线测试夹具并在验收后关闭服务。测试覆盖 1400×900、1024×640、390×844、320×640。它不连接任何账户，结果仅代表样例。`npm run test:faults` 向本地响应注入四种错误，只有脚本确实捕获全部预期失败时测试才通过。

在**要检查的项目**先按其说明启动开发服务。若下方命令在本设计系统根目录执行，将地址和配置路径换成目标项目的实际值。

```sh
npm run review -- --url http://127.0.0.1:5173/
npm run review -- --url http://127.0.0.1:5173/ --config skills/akiyy-design/assets/review.example.json
```

地址模式默认只访问本机页面并检查五种视口，不猜测业务操作。项目配置才能指定点击、路由、刷新、尺寸和跨页比较。可将 [示例配置](skills/akiyy-design/assets/review.example.json) 复制到项目 `design/review.json` 后调整。命令从目标项目运行时自动读取该项目的 `design/feedback.json`，从其他目录运行可传 `--feedback`。

报告保存在当前目录下 `output/playwright/akiyy-<时间>/index.html`，同时生成 JSON 和 PNG。每轮使用新目录。可选 `--baseline <旧报告目录>` 做同环境像素差异检查。详见 [脚本说明与复测方法](skills/akiyy-design/references/verification.md)。程序没有权限判断所有视觉质量，axe 也不能证明完全符合 WCAG。原生客户端、系统缩放和真机需要单独验证。

## 维护

| 修改内容 | 维护位置 |
| --- | --- |
| 核心工作流与可选参考 | [SKILL.md](skills/akiyy-design/SKILL.md) 和同目录 `references/` |
| 统一设计决策 | [DESIGN.md](DESIGN.md) |
| 调色板、角色、尺寸、排版和组件别名 | [tokens/source.json](tokens/source.json) |
| 项目通用回归及复现证据 | [quality/regressions.json](quality/regressions.json) |
| 工具接入 | [adapters](adapters) 与 [项目安装器](scripts/install.mjs) |
| 离线验收样本 | [tests/fixtures](tests/fixtures) 与 [交互脚本](tests/scenarios.mjs) |

修改后运行 `npm run build` 同步 CSS、两套 JSON、规范与 Skill 内的资源快照。`npm run check` 检查变量、链接、快照和安装行为。`npm run verify` 还运行浏览器验证及故障测试。应用代码不要直接依赖个人 Skill 目录。

运行 `npm run bundle` 会在 `dist/` 输出四个本地文件。

- `akiyy-design.zip` 可移植 Skill，包含工作流、参考资料、样式、变量和可选脚本。解压后保留 `akiyy-design/SKILL.md` 层级。
- `akiyy-design-toolkit.zip` 完整源码和测试夹具，不含依赖或个人数据。
- `Akiyy-Design-ChatGPT.md` 供 ChatGPT 项目上传的单文件资料。
- `ChatGPT-instructions.txt` 项目指令文本。

每次更新应提交源文件和同步生成的 Skill 快照。安装目录属于发布副本，不在其中维护业务项目的反馈。
