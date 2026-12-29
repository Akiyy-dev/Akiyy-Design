# 低风险接入

## 新页面

先加载 `akiyy.css`，再按需加载 `components.css`。语义标记仍由项目负责。主题属性的名称与原生色彩方案同时更新。已有项目可只用规范，无须引入 CSS。

```html
<section data-ak-theme="light" aria-labelledby="report-heading">
  <h2 id="report-heading">月报</h2>
  <label class="ak-label" for="report">报表名称</label>
  <input id="report" class="ak-field" value="十二月报表">
  <button type="button" class="ak-button ak-action">生成预览</button>
</section>
```

按钮等待态保持尺寸和可访问名称。用 `aria-busy="true"` 表示进行中，并在事件处理器中防止重入。若要保持焦点，用 `aria-disabled="true"` 并自行拦截激活。原生 `disabled` 适合无需聚焦的不可用项。

## 既有项目

下方变量展示两种宿主命名方式。先核对目标项目的当前主题文件。需要隔离时，在局部作用域重绑定使用到的语义角色及其组件别名。CSS 变量在定义元素处计算，覆盖下层语义色时，要一起重绑依赖它的按钮等别名。优先调用宿主组件，避免全局覆盖。

```css
/* 仅给新增的局部面板映射，按需选择。 */
.ef-report {
  --ak-bg: var(--ef-color-background);
  --ak-surface: var(--ef-color-surface);
  --ak-text: var(--ef-color-text);
  --ak-muted: var(--ef-color-text-secondary);
  --ak-button-bg: var(--ef-color-primary);
  --ak-button-hover: var(--ef-color-primary);
  --ak-button-text: var(--ef-color-primary-foreground);
  --ak-focus: var(--ef-color-ring);
  --ak-button-height: max(var(--ef-control-md), var(--ak-control-default));
}
.blog-article {
  --ak-bg: var(--page-bg);
  --ak-surface: var(--card-bg);
  --ak-text: var(--deep-text);
  --ak-panel-radius: var(--radius-large);
}
```

- EasiFlux 使用 Vue / React 和 Tauri 的场景，先查当前入口及实际渲染路径。保留 `--up`、`--down` 和本地组件状态，不能从颜色猜交易方向。按项目能力核对窗口 1400×900、1024×640、系统缩放、原生窗口拖动和快捷键。只用隔离的模拟数据，停在预览，不触发下单或真实账户变更。
- 个人博客使用 Astro / Svelte 时保留动态色相、正文、目录、代码高亮与原图片比例。按仓库约定用 pnpm。检查长链接、长标题、深色、宽图和目录回流。
- 行政后台已有 Ant Design、Naive UI 等时先用其主题 API、Form 校验和 Table 选择逻辑。检查改动范围内的浮层是否挂到局部主题外。桌面触控并存时不能只按宽度推断输入方式。
- SwiftUI / Compose / Flutter 取语义角色和 JSON 样本映射到平台主题、动态字号与系统尺寸，不把 CSS px、rem、pt、sp、dp 等同。使用项目已有模拟器或设备截图，验证系统字号、方向、软键盘和安全区。没有原生运行条件时写明未测。
