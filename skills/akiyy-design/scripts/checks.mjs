// Browser-side measurements do not infer project-specific selectors.
import assert from 'node:assert/strict'

export const defaults = {
  viewports: [
    { id: 'desktop', width: 1440, height: 900, theme: 'light' },
    { id: 'window', width: 1024, height: 640, theme: 'dark' },
    { id: 'tablet', width: 768, height: 1024, theme: 'light', touch: true },
    { id: 'phone', width: 390, height: 844, theme: 'light', touch: true },
    { id: 'narrow', width: 320, height: 640, theme: 'dark', touch: true, reducedMotion: true }
  ],
  pages: [{ id: 'page', path: '', ready: 'body' }]
}

export function localURL(address, origin) {
  const url = new URL(address, origin)
  assert(['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    && !url.username && !url.password, '只接受本机 HTTP(S) 地址，不传递凭据')
  if (origin) assert.equal(url.origin, new URL(origin).origin, '页面必须与预览服务同源')
  return url.href
}

const id = value => assert(typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,55}$/.test(value), '无效 id ' + value)
const only = (obj, fields) => {
  for (const key of Object.keys(obj)) assert(fields.split(' ').includes(key), '未知验收配置字段 ' + key)
}
const unique = items => {
  assert(Array.isArray(items) && items.length > 0, '列表不能为空')
  items.forEach(item => id(item.id))
  assert(new Set(items.map(item => item.id)).size === items.length, '列表内 id 不能重复')
}
function validateState(item) {
  if (item.expect) for (const exp of item.expect) {
    only(exp, 'selector text attribute value count')
    assert(exp.selector && (!exp.attribute || typeof exp.value === 'string'), '请指定 selector 及属性对应的 value')
    if (exp.count != null) assert(Number.isInteger(exp.count) && exp.count >= 0, 'count 须为非负整数')
  }
  if (item.targets) for (const target of item.targets) {
    only(target, 'selector min touchMin inView')
    assert(target.selector && Number.isFinite(target.min) && target.min > 0, '目标需要 selector 与最小尺寸 min')
    if (target.touchMin != null) assert(target.touchMin > 0 && Number.isFinite(target.touchMin), '无效触控尺寸')
  }
  if (item.compare) for (const pair of item.compare) {
    only(pair, 'name selector')
    assert(pair.name && pair.selector, '比较对象需名称和选择器')
  }
  if (item.route) {
    only(item.route, 'hash parent child heading title')
    for (const prop of ['hash', 'parent', 'child', 'heading', 'title']) assert(item.route[prop], 'route 缺少 ' + prop)
  }
}

export function validate(raw, url) {
  const config = { ...defaults, ...raw }
  only(config, 'pages viewports timeout maxDiffRatio')
  unique(config.pages)
  unique(config.viewports)
  if (config.timeout != null) assert(Number.isFinite(config.timeout) && config.timeout > 0, '无效超时')
  if (config.maxDiffRatio != null) assert(Number.isFinite(config.maxDiffRatio) && config.maxDiffRatio >= 0 && config.maxDiffRatio < 1, '差异比例必须在 0 和 1 之间')
  const validSize = v => {
    for (const k of ['width','height']) assert(Number.isInteger(v[k]) && v[k] >= 160 && v[k] <= 7680, '视口尺寸越界 ' + k)
  }
  for (const viewport of config.viewports) {
    only(viewport, 'id width height theme touch reducedMotion')
    validSize(viewport)
    assert(['dark','light',undefined].includes(viewport.theme), '主题只能是 light 或 dark')
    for (const k of ['touch','reducedMotion']) assert([undefined,true,false].includes(viewport[k]), '无效布尔值 ' + k)
  }
  for (const page of config.pages) {
    only(page, 'id path ready expect targets compare route steps')
    if (page.path) localURL(page.path, url)
    validateState(page)
    if (!page.steps?.length) continue
    unique(page.steps)
    for (const step of page.steps) {
      only(step, 'id action selector value path ready expect targets route compare stability width height only capture')
      validateState(step)
      assert(['click','press','hover','fill','back','forward','reload','goto','resize','refresh','check'].includes(step.action), '无效 action ' + step.action)
      if (['click','hover','fill','refresh'].includes(step.action)) assert(step.selector, '操作缺少 selector')
      if (['press','fill'].includes(step.action)) assert(typeof step.value === 'string', '按键或内容需要 value')
      if (step.action === 'goto') { assert(step.path, 'goto 缺少路径'); localURL(step.path, url) }
      if (step.action === 'resize') validSize(step)
      if (step.only) assert(Array.isArray(step.only) && step.only.length > 0 && step.only.every(id => config.viewports.some(v => v.id === id)), 'only 引用了未知视口')
      if (step.action === 'refresh') {
        const s = step.stability
        assert(s?.anchors?.length && Array.isArray(s.anchors) && s.busy && s.value && s.done, '刷新验证需要锚点、等待、完成与值选择器')
        only(s, 'anchors busy done value maxShift failure')
        assert(s.maxShift == null || (Number.isFinite(s.maxShift) && s.maxShift >= 0), '偏移容差无效')
        if (s.failure != null) assert(typeof s.failure === 'boolean', 'failure 必须为布尔值')
      } else assert(!step.stability, 'stability 只用于 refresh')
    }
  }
  return config
}

export async function settle(page) {
  await page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 3000))])
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  })
}

export async function layout(page) {
  return page.evaluate(() => {
    const root = document.documentElement
    const clipped = []
    for (const node of document.querySelectorAll('button, [role=button], [role=tab], nav a, h1, h2, label')) {
      const css = getComputedStyle(node)
      if (!node.clientWidth || !node.clientHeight || css.visibility === 'hidden' || css.display === 'inline') continue
      const x = node.scrollWidth - node.clientWidth, y = node.scrollHeight - node.clientHeight
      if ((x > 2 && !['auto','scroll'].includes(css.overflowX)) || (y > 2 && !['auto','scroll'].includes(css.overflowY))) {
        clipped.push({ selector: node.id || node.tagName + '.' + node.className, x, y })
      }
    }
    return {
      width: root.clientWidth, height: root.clientHeight, pageHeight: root.scrollHeight,
      content: !!document.body.innerText.trim() || !!document.querySelector('main svg, img[src], canvas, video, iframe, input, [role=application]'),
      overflow: Math.max(0, root.scrollWidth - root.clientWidth), clipped,
      brokenImages: [...document.images].filter(img => img.complete && img.currentSrc && img.naturalWidth === 0).length,
      fontStatus: document.fonts.status,
      pointer: matchMedia('(pointer: coarse)').matches ? 'coarse' : 'fine',
      theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'normal'
    }
  })
}

export async function measureState(page, state, result, styles) {
  const check = (name, ok, detail) => result.checks.push({ name, ok: !!ok, detail })
  const info = await layout(page)
  result.layout = info
  check('页面含内容', info.content, info.content)
  check('页面无横向溢出', info.overflow <= 1, info.overflow + ' CSS px')
  check('标题和操作无明显裁切', !info.clipped.length, info.clipped)
  check('图片正常载入', !info.brokenImages, info.brokenImages)
  check('字体加载完成', info.fontStatus === 'loaded', info.fontStatus)
  for (const exp of state.expect ?? []) {
    const item = page.locator(exp.selector)
    const count = await item.count()
    const expected = exp.count ?? 1
    check('元素数量 ' + exp.selector, count === expected, { count, expected })
    if (!count) continue
    const first = item.first()
    if (exp.count == null) check('可见 ' + exp.selector, await first.isVisible(), exp.selector)
    if (exp.text != null) {
      const actual = (await first.textContent()).trim()
      check('元素文案 ' + exp.selector, actual === exp.text, { actual, expected: exp.text })
    }
    if (exp.attribute) {
      const actual = await first.getAttribute(exp.attribute)
      check('属性 ' + exp.attribute, actual === exp.value, { actual, expected: exp.value })
    }
  }
  for (const rule of state.targets ?? []) {
    const boxes = await page.locator(rule.selector).evaluateAll(nodes => nodes.map(node => {
      const { x,y,width,height } = node.getBoundingClientRect()
      const view = x >= -1 && y >= -1 && x + width <= innerWidth + 1 && y + height <= innerHeight + 1
      const hit = node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      const css = getComputedStyle(node)
      return { x,y,width,height,view,hit, visible: css.visibility !== 'hidden' && Number(css.opacity) > 0 && css.pointerEvents !== 'none' }
    }))
    const min = info.pointer === 'coarse' ? (rule.touchMin ?? rule.min) : rule.min
    check('targets · ' + rule.selector, boxes.length && boxes.every(b => b.visible && b.width >= min && b.height >= min && (!rule.inView || b.view && b.hit)), { min, boxes })
  }
  if (state.route) {
    const r = state.route, hash = new URL(page.url()).hash
    const evidence = { hash }
    let ok = hash === r.hash
    for (const key of ['parent','child','heading']) {
      const loc = page.locator(r[key])
      const n = await loc.count()
      evidence[key] = n
      ok = ok && n === 1 && await loc.first().isVisible()
    }
    const title = evidence.heading === 1 ? (await page.locator(r.heading).textContent()).trim() : null
    check('route · ' + r.hash, ok && title === r.title, { ...evidence, title, expected: r.title })
  }
  for (const pair of state.compare ?? []) {
    const item = page.locator(pair.selector)
    await item.waitFor({ state: 'visible' })
    // Set a consistent keyboard modality before sampling :focus-visible after a pointer click.
    await page.keyboard.press('Shift')
    const fingerprint = await item.evaluate(el => {
      const style = getComputedStyle(el)
      return Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor',
        'borderColor','borderWidth','borderRadius','padding','gap','height','minWidth','minHeight'].map(k => [k,style[k]]))
    })
    const focus = await item.evaluate(el => {
      const previous = document.activeElement
      el.focus({preventScroll:true})
      const s = getComputedStyle(el)
      const data = { focused: document.activeElement === el, keyboard: el.matches(':focus-visible'),
        outline: s.outline, offset: s.outlineOffset, boxShadow: s.boxShadow }
      el.blur()
      if (previous instanceof HTMLElement) previous.focus({preventScroll:true})
      return data
    })
    fingerprint.focus = focus
    const signature = JSON.stringify(fingerprint)
    const key = [info.width,info.height,info.theme,info.pointer,pair.name].join('/')
    const previous = styles.get(key)
    if (!previous) styles.set(key, { signature, result: result.id, samples: 0, owner: result })
    styles.get(key).samples++
    check('consistency · ' + pair.name, focus.focused && focus.keyboard && (!previous || previous.signature === signature),
      { against: previous?.result ?? '首次采样', fingerprint })
  }
}

// Sample every frame, including the intermediate state. Endpoints alone miss a temporary collapse.
export async function monitorRefresh(page, step, capture) {
  const spec = step.stability
  await page.evaluate(s => {
    const rects = () => s.anchors.map(selector => {
      const nodes = document.querySelectorAll(selector)
      if (nodes.length !== 1) throw Error('锚点必须唯一 ' + selector)
      const { x,y,width,height } = nodes[0].getBoundingClientRect()
      if (!width || !height) throw Error('不可见锚点 ' + selector)
      return [x,y,width,height]
    })
    const value = () => document.querySelector(s.value)?.textContent?.trim()
    const initial = rects()
    const state = { frames: 0, initial, max: 0, before: value(), busyFrames: 0, retained: true, error: null }
    const poll = () => {
      try {
        const now = rects()
        state.frames++
        now.forEach((rect,i) => rect.forEach((x,j) => {
          const delta = Math.abs(x - initial[i][j])
          if (delta > state.max) {
            state.max = delta
            state.anchor = s.anchors[i]
            state.axis = ['x','y','width','height'][j]
          }
        }))
        const busy = document.querySelector(s.busy)
        if (busy && busy.getClientRects().length) {
          state.busyFrames++
          state.retained &&= value() === state.before
        }
      } catch (error) { state.error = error.message }
      state.frame = requestAnimationFrame(poll)
    }
    window.__akiyyReview = { state, value }
    poll()
  }, spec)
  try {
    await page.locator(step.selector).click()
    await page.locator(spec.busy).waitFor({state:'visible'})
    await capture()
    await page.locator(spec.busy).waitFor({state:'hidden'})
    await page.locator(spec.done).waitFor({state:'visible'})
    await settle(page)
    const evidence = await page.evaluate(() => {
      const {state,value} = window.__akiyyReview
      return { ...state, after: value() }
    })
    const { frames, max, before, after, retained, busyFrames, error } = evidence
    return {
      name: 'stability · ' + step.id,
      ok: !!(frames > 1 && busyFrames && retained && !error && before && after &&
        max <= (spec.maxShift ?? 1) && (spec.failure ? after === before : after !== before)),
      detail: evidence
    }
  } finally {
    await page.evaluate(() => {
      if (!window.__akiyyReview) return
      cancelAnimationFrame(window.__akiyyReview.state.frame)
      delete window.__akiyyReview
    }).catch(() => {})
  }
}
