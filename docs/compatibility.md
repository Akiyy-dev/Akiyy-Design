# 跨工具使用

一份 `skills/akiyy-design/SKILL.md` 管工作流，`references` 按需要读，`assets` 含可选变量与组件，`scripts` 提供本地 Web 验收。入口遵循 [Agent Skills 开放格式](https://agentskills.io/specification)。本仓库不会改动使用者的全局指令、启动钩子或已有应用。

| 工具 | 项目级入口 | 如何调用与检查 |
| --- | --- | --- |
| Codex | `.agents/skills/akiyy-design/SKILL.md`，可选合并 [AGENTS 片段](../adapters/AGENTS.md) | 在新对话中用 `$akiyy-design`。可用技能选择器核对。全局安装过时不必重复复制。见 [OpenAI Skills](https://learn.chatgpt.com/docs/build-skills) 和 [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |
| Cursor | 共享项目 `.agents/skills/akiyy-design/`，或按版本使用 `.cursor/skills/`。可附 [MDC 规则](../adapters/akiyy-design.mdc) | 用技能菜单检查。MDC 使用文件匹配，尚未选中文件的新任务可显式点名。见 [Skills](https://cursor.com/docs/context/skills) 和 [Rules](https://cursor.com/docs/context/rules) |
| Claude Code | `.claude/skills/akiyy-design/SKILL.md`，可合并 [CLAUDE 片段](../adapters/CLAUDE.md) | 用 `/akiyy-design` 或明确描述任务，参见 [Claude Code Skills](https://code.claude.com/docs/en/skills) |
| ChatGPT | 支持 Skill 的客户端使用已安装入口。也可创建项目，加入下方知识文件和项目指令 | 可用时选 `@` 菜单。普通聊天不假设能读取本机目录或运行脚本。见 [Build skills](https://learn.chatgpt.com/docs/build-skills) 和 [Projects](https://help.openai.com/en/articles/10169521-projects-in-chatgpt) |
| 其他 AI 工具 | 将根规范和 Skill 作为项目上下文提供，合并简短触发指令 | 先让工具复述场景、主参考和验收条件，再要求实际执行并给证据。没有浏览器时只能做静态检查 |

## 项目级安装

在本仓库执行，`../my-app` 换成现有项目目录。默认只预览。确认计划符合预期后加 `--apply`。仅向目标写 Skill，`--rules` 额外添加对应项目指令。未指定工具时默认 Codex。已有的 `DESIGN.md` 不会被覆盖。

```sh
node scripts/install.mjs --project ../my-app --tool codex --rules
node scripts/install.mjs --project ../my-app --tool codex --rules --apply
node scripts/install.mjs --project ../my-app --tool cursor --rules --apply
node scripts/install.mjs --project ../my-app --tool claude --rules --apply
```

Codex 与 Cursor 共用一份项目文件。另装 Claude Code 时可能被其他工具兼容扫描，避免在同一工具内并行保留多个不同版本。升级时先比较差异，脚本遇到被修改或有冲突的 Skill 文件会停止并列出路径。`AGENTS.md` 和 `CLAUDE.md` 用带标记的追加片段保留已有内容。已有同名 Cursor 规则不能自动覆盖。按各工具的工作区信任、读取范围和企业限制检查是否成功加载。没有客户端的实际测试不能保证自动选中。

## ChatGPT 与仅支持文本的工具

运行 `npm ci` 和 `npm run bundle` 后，上传 `dist/Akiyy-Design-ChatGPT.md` 作为项目资料，将 [ChatGPT.txt](../adapters/ChatGPT.txt) 贴入项目指令。文件内已经合并规范、决策流程、案例、验收说明和变量表。需要精确的样式时再附 CSS，评审旧项目时附页面截图与本地规范。没有本地执行工具的对话不会自动运行 Playwright。

## 可靠触发

- 只安装 Skill 可让工具按任务选择。不同客户端、版本与上下文预算都会影响触发，不能保证每次自动加载。需要稳定执行时保留项目级简短提醒，并把关键断言加入项目原有的检查命令。
- 开启新会话，用“请使用 akiyy-design，只读评审这个页面，列出要复核的窗口和状态”检查是否能识别。接着用一个真实、授权的界面修改验证运行与复测。
- 不把整本手册贴入每次对话。优先使用项目术语，避免多份长期维护的规则正文。
