# 验收、修复与复测

## 每次界面改动

1. 从项目指令、锁文件与脚本找启动命令。用授权的本地预览、测试账户或模拟数据，避开真实交易、发信、发布与破坏性操作。改动前能复现就留下旧截图与尺寸。固定随机数据和时间来源，等待业务就绪标记、字体和图片。
2. 在目标项目实际渲染。Web 取桌面、受限窗口、实际移动尺寸和断点两侧。桌面专用产品以声明的最小窗口为边界。覆盖相关主题、短高度、键盘、触摸、减少动态效果和用户真实缩放。原生环境用设备或模拟器核对。浏览器窄视口不能代替原生窗口。
3. 检查越界、裁切、点按、主次、对比度、键盘顺序与焦点遮挡。按适用范围覆盖导航返回、表格筛选、等待、防重入、异常重试、弹层打开和焦点返回。避免只测首页和空壳。
4. **打开首屏、全页及关键状态截图**。按任务顺序核对视觉焦点、共同左缘、组内外距离、内容密度、语义色及图表单位。写明问题位置、证据和影响。像素差为零不能证明构图合理。
5. 修改本次范围内的组件、数据流或布局。保留修复前的报告，重跑同一配置和相邻窗口，再次查看截图。区分通过、未通过、受阻、不适用。未运行时报告真实错误与已做静态检查。不能看图时区分已截图与已目检。

## 改动动效或交互画布时

- 用同一尺寸分别测试正常模式和系统「减少动态效果」。在下方运行器中给第二个视口设置 `"reducedMotion": true` 并使用不同的 `id`。检查两种模式下关键内容、操作结果和键盘焦点一致，减少动态效果时停用非必要位移与自动播放。
- 另在实际播放中连续开合、半途反向、离开再返回。确认没有残留遮挡、重复播放或焦点丢失。运行器的普通截图会禁用部分浏览器动画，静态截图无法验证逐帧表现。用实时操作、录屏或逐帧观测记录过程，未观察到的部分标为待验。
- 涉及画布时，在缩窗或缩放后重新选中并移动同一对象。核对指针位置与可见图形，另用键盘完成等价操作。纯装饰画布检查下方链接能否点击。

## 可选的浏览器运行器

已具备项目测试工具时优先沿用。随包脚本依赖 Node.js 22+、Playwright、axe-core。截图差异另用 pngjs 和 pixelmatch。当前工作目录选目标项目，命令中的 `<SKILL>` 换为本 Skill 的绝对目录。

```sh
node "<SKILL>/scripts/visual.mjs" --url http://127.0.0.1:5173/
node "<SKILL>/scripts/visual.mjs" --url http://127.0.0.1:5173/ --config design/review.json
```

- 目标本机服务须已启动。没有配置时不猜业务操作，只访问给定地址，默认 1440×900、1024×640、768×1024、390×844、320×640。部分视口模拟深色、触控或减少动态效果。应用可选择忽略系统主题，务必看实际画面。
- 只允许本机 HTTP(S) 和同源页面，使用新的无头上下文。它不会读取个人登录态，也不阻断应用自身的全部外部请求。使用不会向生产环境写入的本地模拟环境。配置可点击按钮，执行前阅读全部步骤。不要把凭据写进配置、截图或命令。
- 运行器依次尝试可用的 Chromium、Edge、Chrome。用 `--browser msedge` 等显式指定。Firefox 和 WebKit 需已安装匹配 Playwright 的版本。脚本不会自动安装依赖。授权安装时，可在 Skill 独立目录运行 `npm ci --prefix "<SKILL>/scripts" --ignore-scripts --no-audit --no-fund`，需要下载 Chromium 时再运行 `node "<SKILL>/scripts/node_modules/playwright/cli.js" install chromium`。也可通过 `--tools <有依赖的工具目录>` 复用工具。
- 结果在 `output/playwright/akiyy-<时间>/`，或传 `--out <全新目录>`。先读 `index.html` 或 `report.json` 查失败步骤、图片和 axe 疑项。状态码 0 表示已执行的自动检查通过，1 有失败，2 为用法或环境异常。审核项目中的 `design/feedback.json` 会附在报告里，亦可用 `--feedback <文件>` 指定。它只是待核对清单，需要按下节配置才能自动断言。
- 需要回归差异时传 `--baseline <旧报告目录>`。平台、浏览器版本和视口组合须相同，字体与业务数据也应固定。默认像素差比例容差为 0.001，报告给出差异图。修复故障本来就可能产生像素差，先说明设计差异，再由维护者决定基准。不自动覆盖基准。

## 项目配置

从 [最小示例](../assets/review.example.json) 复制后改成真实页面。`viewports` 和 `pages` 可分别覆盖默认值。页面和步骤用唯一的英数字短横线 id。`ready` 指向可见且代表业务就绪的元素，`path` 相对于启动地址。CSS 选择器匹配当前文档。使用真实路由与唯一锚点。以下展示同一结构的缩写示例，需要替换选择器。

```json
{
  "viewports": [{"id":"window","width":1024,"height":640,"theme":"light"}],
  "pages": [{
    "id":"market",
    "path":"/#market/watch",
    "ready":"#quotes tbody",
    "targets":[{"selector":"#update","min":44,"touchMin":48,"inView":true}],
    "compare":[{"name":"refresh","selector":"#update"}],
    "steps":[
      {
        "id":"index","action":"click","selector":"[data-page='index']",
        "ready":"body[data-ready='index']",
        "route":{"hash":"#market/index","parent":"[data-group='market'][aria-current]","child":"[data-page='index'][aria-current]","heading":"h1","title":"指数概览"},
        "expect":[{"selector":"#primary [aria-current]","count":1},{"selector":"#secondary [aria-current]","count":1}],
        "compare":[{"name":"refresh","selector":"#update"}]
      },
      {
        "id":"update","action":"refresh","selector":"#update",
        "stability":{"busy":"#update[aria-busy='true']","done":"#update[aria-busy='false']","value":"#metric-value","anchors":["#update","#quotes"],"maxShift":1}
      }
    ]
  }]
}
```

- `targets` 测点击盒，`inView` 要求在视口内且中心点可命中。`compare` 要在同尺寸、主题和输入条件下，以同一名称比较至少两次。只比较语义和变体相同的控件。
- `expect` 可断言 `count`、完整 `text` 或 `attribute` 与 `value`。`route` 检查 hash、选中父子项和标题。真实路径路由用 `goto`、`ready`、可见内容与项目已有路由断言，不假设所有应用使用 hash。
- `action` 支持 `click`、`hover`、`fill`、`press`、`back`、`forward`、`reload`、`goto`、`resize`、`refresh`、`check`。输入和按键用 `value`，跳转用 `path`，调整窗口用 `width`、`height`。`only` 是适用的视口 id 数组。页面断言只在首次加载执行，后续步骤需各自声明断言。
- `refresh` 等待能观察到的忙碌状态，逐帧测量每个锚点的 x、y、宽、高，并检查忙碌时旧值保留和成功后值改变。模拟失败加 `"failure":true`，让 `done` 指向错误提示并断言旧值保留。要用确定会跨位数的模拟数据。过快更新或合法的同值刷新需改用宿主专用断言。
- 浏览器自动规则只能提示风险，仍需人工检查弹层焦点、动效、屏幕阅读器、手势与实际系统缩放。运行器不修改业务代码。修复、复测、说明残留问题由调用此 Skill 的 AI 负责。
