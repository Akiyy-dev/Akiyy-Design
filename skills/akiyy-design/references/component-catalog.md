# 按需求选用第三方组件

下表整理自 [SleepyFishi 的组件清单](https://x.com/SleepyFishi/status/2137118243378897362)，名称链接指向原仓库。包名是检索线索。Skill 不包含这些项目的实现，列在表中也不代表目标项目已安装。

## 怎么选

1. 先查当前页面的渲染框架、共用组件、依赖清单和锁文件。优先复用满足要求的本地封装或原生控件。遇到表中需求，先评估对应候选，再决定是否自行实现。
2. 核对项目实际版本、官方文档、框架适配、样式要求、许可和引入成本。已有依赖能满足需求就沿用。不要为单个控件添加第二套框架。离线时以项目已安装的类型和用例为准，未核实的包名或 API 不能当作可直接调用。
3. 只推荐与当前任务匹配的候选，说明它能解决什么、项目还要处理什么，以及为何值得引入。若本地已有合适组件，直接说明复用哪个。只做方案或评审时不安装。
4. 仅在实现任务确需且允许新增依赖时，按项目包管理方式引入所选包。主题、焦点、字号和间距跟随宿主。按右栏复测真实交互。

## 功能索引

| 需求线索 | 候选与官方入口 | 适用范围与验收重点 |
| --- | --- | --- |
| 保存成功、复制反馈、异步状态、Toast | [Sonner](https://github.com/emilkowalski/sonner) · React `sonner` · [文档](https://sonner.emilkowal.ski/) | 复用已有通知入口，避免同一次操作重复弹出。需要修正的错误留在原处。检查读屏提示和窄屏遮挡。 |
| 全局搜索面板、命令菜单、Ctrl/⌘ K、快速跳转 | [cmdk](https://github.com/dip/cmdk) · React `cmdk` | 适合可搜索的命令列表。搜索数据、权限和快捷键由应用接入。检查中文输入法组合输入、方向键、回车、Esc、无结果与焦点返回。 |
| 短信或邮件验证码、分格输入、一次性口令 | [Input OTP](https://github.com/guilhermerodz/input-otp) · React `input-otp` · [文档](https://input-otp.rodz.dev/) | 负责输入体验，发送和校验由业务处理。检查整串粘贴、前导零、退格、自动填充、过期和重试。 |
| 统计值、计数器、金额或百分比滚动 | [NumberFlow](https://github.com/barvian/number-flow) · [React](https://number-flow.barvian.me/) `@number-flow/react`、[Vue](https://number-flow.barvian.me/vue) `@number-flow/vue`、[Svelte](https://number-flow.barvian.me/svelte) `@number-flow/svelte`、[原生 Web](https://number-flow.barvian.me/vanilla) `number-flow` | 用于低频、值得关注的变化。高频报价优先稳定的静态数字。检查跨位数、负号、单位、精度、减少动态效果与相邻元素位移。 |
| 作品画廊、图片轮播、可滑动内容 | [Embla Carousel](https://github.com/davidjerleke/embla-carousel) · [原生 Web](https://www.embla-carousel.com/docs/get-started/module) `embla-carousel`，框架包 `embla-carousel-react`、`embla-carousel-vue`、`embla-carousel-svelte` · [适配指南](https://www.embla-carousel.com/docs/get-started) | 图片预留比例。除滑动外提供上一张、下一张和当前位置。检查键盘、手势与缩窗。若自动播放，提供暂停并尊重减少动态效果。 |
| 列表重排、看板拖放、跨列移动 | [dnd kit](https://github.com/clauderic/dnd-kit) · [React](https://dndkit.com/react/quickstart) `@dnd-kit/react`、[Vue](https://dndkit.com/vue/quickstart) `@dnd-kit/vue`、[Svelte](https://dndkit.com/svelte/quickstart) `@dnd-kit/svelte` | 拖动已有项目时使用。旧项目的 `@dnd-kit/core`、`@dnd-kit/sortable` 按对应版本使用，先查[迁移说明](https://dndkit.com/react/guides/migration)。检查键盘或移动按钮、触屏滚动、取消及保存失败回滚。 |
| 日历、日期筛选、单日、多选或日期范围 | [React DayPicker](https://github.com/gpbl/react-day-picker) · React · [安装说明](https://daypicker.dev/start) · [选择模式](https://daypicker.dev/selections/selection-modes) | 新项目参考 `@daypicker/react`，已有 `react-day-picker` 先核对版本。明确业务时区和范围端点。检查跨月、禁用日期、语言、键盘导航与清空。 |
| 拖入附件、点击选文件、文件类型与大小限制 | [React Dropzone](https://github.com/react-dropzone/react-dropzone) · React `react-dropzone` · [文档](https://react-dropzone.js.org/) | 负责接收、筛选与拒绝文件。上传请求、进度、取消和重试另接业务接口。保留可聚焦的选文件入口，分别验证拒绝文件和传输失败。 |
| 交互表格、列排序、筛选、分页、行选择 | [TanStack Table](https://github.com/TanStack/table) · [框架适配](https://tanstack.com/table/latest/docs/installation) · `@tanstack/react-table`、`@tanstack/vue-table`、`@tanstack/svelte-table` 等 | 提供表格状态和逻辑，项目负责语义表格与样式。普通静态表格优先用原生标记。明确客户端或服务端处理，检查跨页选择、刷新稳定性、列宽与局部横滚。 |
| 锚点定位、气泡提示、弹出菜单、Popover 避让 | [Floating UI](https://github.com/floating-ui/floating-ui) · [定位与交互](https://floating-ui.com/docs/getting-started) · `@floating-ui/dom`、`@floating-ui/react`、[Vue](https://floating-ui.com/docs/vue) `@floating-ui/vue` | 按平台选择定位或交互能力。提示文字兼顾悬停和聚焦，有可操作内容时用弹出层并管理焦点。检查视口边缘翻转、滚动跟随、裁切与 Esc。 |

## 容易混淆的组合

- **拖入文件后再排序**。文件进入页面时看 React Dropzone，列表内移动时看 dnd kit。若只是调整少数附件顺序，上移和下移按钮就可能足够。
- **表格内搜索与全局搜索**。已有表格的列筛选使用表格状态。跨页面查找并执行命令才需要评估 cmdk。
- **混合技术栈**。EasiFlux 先看当前入口是 Vue 还是 React。Astro 中的 Svelte 组件优先选 Svelte 适配，检查客户端激活时机。原生 SwiftUI、Compose 或 Flutter 界面沿用平台控件，仅借鉴交互与验收条件。
