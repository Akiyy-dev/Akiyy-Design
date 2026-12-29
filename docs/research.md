# 从六套体系提取决策

这是一份面向 Skill 取舍的定向研究。覆盖布局、主题、密度、表格、表单、操作和可访问性，未逐页收录官方手册。灵感来自[项目发起人给出的 X 链接](https://x.com/Jackmudr/status/2136139188940710142)及其摘要，原帖正文未能独立核对。下列实现来自公开原则与秋序项目需要，具体色值、窗口阈值和样式均为可替换的本地决定。

## 为什么按主任务选体系

| 主参考及核对章节 | 可移植的判断 | 秋序的具体落点 | 保留边界 |
| --- | --- | --- | --- |
| Apple HIG [布局](https://developer.apple.com/design/human-interface-guidelines/layout) · [排版](https://developer.apple.com/design/human-interface-guidelines/typography) · [可访问性](https://developer.apple.com/design/human-interface-guidelines/accessibility) | 窗口、系统字号与安全区改变时维持熟悉的层级和内容关系 | 作品页减少层叠容器，正文给可放大的字阶，窄屏先保留主操作 | 苹果平台单位和专用材质不直接移植到 Web |
| Material 3 [色彩角色](https://m3.material.io/styles/color/roles) · [Compose 主题](https://developer.android.com/develop/ui/compose/designsystems/material3) · [窗口分级](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes) | 内容色需要与表面配对，当前窗口尺寸可能与设备尺寸相差很大 | 明暗共用语义名，触屏、宽度、短高度分别判断，检测成对对比度 | 600、960、1200 是秋序 Web 起点，非 Android dp 的换算 |
| Fluent 2 [布局](https://fluent2.microsoft.design/layout) · [设计变量](https://fluent2.microsoft.design/design-tokens) | 距离表达关系，基础值和有语义的别名分离 | 桌面命令区与内容分层，按钮读取组件别名，缩窗调整容器 | 不要求复制 Windows 材质、导航外观或安装 Fluent 库 |
| IBM Carbon [表格](https://carbondesignsystem.com/components/data-table/usage/) · [图表色板](https://carbondesignsystem.com/data-visualization/color-palettes/) | 明确排序、批选、展开和行高的责任，离散类别和连续量需要不同的视觉编码 | 表格单独横滚，数值对齐，分类图例和标签同时存在，刷新稳定性做逐帧检查 | 1 CSS px 容差来自本项目回归策略，交易方向沿用本地规则 |
| Atlassian [间距](https://atlassian.design/foundations/spacing/) | 用受限尺度统一相邻元素、功能组和布局区域 | 保留 8px 节奏，密集操作增加 4px 步长，以 12–16 和 24–32 区分组内外 | 不直接照搬其变量名和全部百分比刻度 |
| Ant Design [数据展示](https://ant.design/docs/spec/data-display/) · [数据录入](https://ant.design/docs/spec/data-entry/) · [表单](https://ant.design/components/form/) | 信息重要性、使用频次和关联性决定顺序，长文本和空内容属于设计输入 | 列表筛选、错误定位、长字段、无权限和失败回填一起检查 | 企业页面的工具栏密度不迁移到博客和官网 |

## 可验证的标准

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) 与 [正文对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)、[非文本对比度](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)用于定义颜色配对。必要边界与装饰分隔不能混为一谈。实际背景、透明度和状态切换也要看。
- [目标尺寸](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)的 24 CSS px 规则有间距、行内、等效控件等例外。秋序的默认控件尺寸另行定义。[回流](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)允许必要的二维表格局部滚动。对原生应用要按其平台核对，例如 [Android 触控目标](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)。
- [ARIA 选项卡](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) 和 [模态对话框](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)用于核对交互。路由链接与局部选项卡使用不同语义，弹层要能合理进出焦点。
- [Design Tokens Format 2025.10](https://www.designtokens.org/tr/2025.10/format/) 和 [Color 2025.10](https://www.designtokens.org/tr/2025.10/color/)是交换格式依据。导出使用其中的类型和别名子集。源 JSON 是项目自己的简写，不声称完整覆盖规范或兼容全部设计工具。
- [Playwright 的无障碍测试指南](https://playwright.dev/docs/accessibility-testing)指出自动工具只能发现部分问题。[截图对比指南](https://playwright.dev/docs/test-snapshots)说明渲染结果依赖环境。脚本因此保留不确定项、环境信息和原图，不能以“零差异”替代实际视觉判断。
