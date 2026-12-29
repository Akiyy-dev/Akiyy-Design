# Akiyy Design 维护约定

本仓库的交付物是可移植的 `skills/akiyy-design/`。`tests/fixtures/` 只用于离线回归，不是产品前端。设计任务读根 `DESIGN.md` 与 `skills/akiyy-design/SKILL.md`，以根规范和源变量为准。修改 Markdown、变量、组件或回归后运行 `npm run build` 同步独立 Skill 快照，再执行 `npm run check`。变更视觉行为或验收器时执行 `npm run audit:ui` 并检查截图。不要把本机路径、安装目录、测试报告或临时依赖提交到仓库。涉及共享反馈时保留适用范围和复现依据。
