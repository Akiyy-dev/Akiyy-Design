import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const read = name => readFileSync(resolve(root, name), 'utf8')
export const source = JSON.parse(read('tokens/source.json'))
const entries = Object.entries
const keys = Object.keys
const rem = new Set(['space', 'size', 'control', 'icon'])
const px = new Set(['stroke', 'radius', 'grid'])
const dim = (value, unit = 'px') => ({ value, unit })
const token = ($type, $value) => ({ $type, $value })
const ref = path => '{' + path + '}'
const rgb = hex => hex.slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255)
const color = (hex, alpha = 1) => ({ colorSpace: 'srgb', components: rgb(hex), alpha, ...(alpha === 1 && { hex }) })
const generic = new Set(['sans-serif', 'serif', 'monospace', 'system-ui'])
const validName = /^[a-z0-9]+(-[a-z0-9]+)*$/
const required = {
  bg: ['text', 'muted', 'accent-text', 'accent', 'info', 'success', 'warning', 'danger'],
  surface: ['text', 'muted', 'accent-text', 'accent', 'info', 'success', 'warning', 'danger'],
  subtle: ['text', 'muted', 'accent-text'],
  solid: ['on-solid'], 'solid-hover': ['on-solid'],
  accent: ['on-accent'], 'accent-hover': ['on-accent'], 'accent-soft': ['accent-text'],
  'danger-bg': ['danger'], 'success-bg': ['success'], 'info-bg': ['info'], 'warning-bg': ['warning']
}
export function ratio(foreground, background) {
  const luminance = value => rgb(value).reduce((sum, x, i) =>
    sum + (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i], 0)
  const values = [foreground, background].map(luminance)
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)
}

export function contrastPairs(s, i) {
  const roles = Object.fromEntries(entries(s.roles).map(([k, v]) => [k, s.palette[v[i]]]))
  const pairs = []
  const check = (fg, bg, min) => {
    assert(roles[fg] && roles[bg], '缺少语义色 ' + fg + ' 或 ' + bg)
    const value = ratio(roles[fg], roles[bg])
    assert(value >= min, `${i ? 'dark' : 'light'} ${fg}/${bg} 对比度 ${value.toFixed(2)} < ${min}`)
    pairs.push({ fg, bg, min, value: Number(value.toFixed(3)) })
  }
  for (const [bg, fgs] of entries(required)) for (const fg of fgs) check(fg, bg, 4.5)
  for (const bg of ['surface', 'bg', 'subtle']) {
    for (const fg of ['focus', 'field-line', 'chart-1', 'chart-2', 'chart-3']) check(fg, bg, 3)
  }
  return pairs
}

export function compile(s = source) {
  const css = {}, dt = {}, layers = [[], []]
  const add = (group, name, value, spec) => {
    assert(validName.test(name), '非法变量名 ' + name)
    const path = group + '.' + name
    const slug = '--ak-' + (group === 'color' || group === 'component' ? '' : group + '-') + name
    assert(!Object.values(css).some(item => item.slug === slug), '重名变量 ' + slug)
    css[path] = { slug, value }
    ;(dt[group] ??= {})[name] = spec
  }
  for (const [k, hex] of entries(s.palette)) {
    assert(/^#[\da-f]{6}$/i.test(hex), '需要六位 sRGB 颜色 ' + k)
    add('palette', k, hex, token('color', color(hex)))
  }
  for (const [k, pair] of entries(s.roles)) {
    assert(Array.isArray(pair) && pair.length === 2 && pair.every(n => Object.hasOwn(s.palette, n)), '浅深色引用无效 ' + k)
    add('color', k, null, token('color', ref('palette.' + pair[0])))
    pair.forEach((n, i) => layers[i].push(`  --ak-${k}: var(--ak-palette-${n});`))
  }
  for (const [group, values] of entries(s)) {
    if (['palette', 'roles', 'components'].includes(group)) continue
    for (const [k, v] of entries(values)) {
      if (!['ease', 'font', 'shadow'].includes(group)) assert(Number.isFinite(v) && v >= 0, '需要非负数 ' + group + '.' + k)
      if (rem.has(group) || px.has(group)) {
        const d = rem.has(group) ? dim(v / 16, 'rem') : dim(v)
        add(group, k, d.value + d.unit, token('dimension', d))
      } else if (group === 'leading' || group === 'weight') {
        add(group, k, v, token(group === 'weight' ? 'fontWeight' : 'number', v))
      } else if (group === 'font') {
        assert(Array.isArray(v) && v.length && v.every(n => /^[\w -]+$/.test(n)), '字体栈无效')
        add(group, k, v.map(n => generic.has(n) ? n : JSON.stringify(n)).join(', '), token('fontFamily', v))
      } else if (group === 'duration') {
        add(group, k, v + 'ms', token('duration', dim(v, 'ms')))
      } else if (group === 'ease') {
        assert(v.length === 4 && v.every(Number.isFinite) && [v[0], v[2]].every(x => x >= 0 && x <= 1), '曲线无效')
        add(group, k, 'cubic-bezier(' + v.join(', ') + ')', token('cubicBezier', v))
      } else if (group === 'shadow') {
        assert(v.length === 5 && v.every(Number.isFinite) && v[2] >= 0 && v[4] >= 0 && v[4] <= 1, '阴影参数无效')
        const [x, y, blur, spread, alpha] = v
        add(group, k, v.slice(0, 4).join('px ') + 'px rgb(0 0 0 / ' + alpha + ')', token('shadow', {
          color: color('#000000', alpha), offsetX: dim(x), offsetY: dim(y), blur: dim(blur), spread: dim(spread)
        }))
      } else throw Error('未知变量组 ' + group)
    }
  }
  for (const [k, path] of entries(s.components)) {
    assert(Object.hasOwn(css, path) && !path.startsWith('component.'), '组件引用无效 ' + path)
    const [group, n] = path.split('.')
    add('component', k, 'var(' + css[path].slug + ')', token(dt[group][n].$type, ref(path)))
  }
  const contrast = [0, 1].map(i => contrastPairs(s, i))
  const dark = structuredClone(dt)
  for (const [k, pair] of entries(s.roles)) dark.color[k].$value = ref('palette.' + pair[1])
  const declared = filter => entries(css).filter(([key]) => filter(key)).map(([, { slug, value }]) => `  ${slug}: ${value};`).join('\n')
  const base = declared(p => !/^(component|color)\./.test(p))
  const aliases = declared(p => p.startsWith('component.'))
  const scheme = i => layers[i].join('\n') + '\n' + aliases
  // Recompute aliases within each theme. Inherited custom properties have already resolved upstream var() references.
  const stylesheet = `/* Generated by npm run tokens from tokens/source.json. */
:root {
${base}
}
:root, [data-ak-theme="light"] {
${scheme(0)}
}
[data-ak-theme="dark"] {
${scheme(1)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-ak-theme]) {
${scheme(1).replace(/^/gm, '  ')}
  }
}
[data-ak-density="compact"] {
  --ak-button-height: var(--ak-control-dense);
  --ak-row-height: var(--ak-control-default);
}
@media (pointer: coarse) {
  :root, [data-ak-theme], [data-ak-density] {
    --ak-button-height: var(--ak-control-touch);
    --ak-row-height: var(--ak-control-touch);
  }
}
@media (prefers-reduced-motion: reduce) {
  :root {
    --ak-duration-fast: 0ms;
    --ak-duration-normal: 0ms;
    --ak-duration-slow: 0ms;
  }
}
`
  return { stylesheet, light: dt, dark, css, contrast }
}

export function tokenFiles(s = source) {
  const { stylesheet, light, dark } = compile(s)
  const json = value => JSON.stringify(value, null, 2) + '\n'
  return { 'tokens/akiyy.css': stylesheet, 'tokens/light.tokens.json': json(light), 'tokens/dark.tokens.json': json(dark) }
}
export function writeTokens() {
  for (const [name, data] of entries(tokenFiles())) writeFileSync(resolve(root, name), data)
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  writeTokens()
  console.log(`已生成 ${keys(compile().css).length} 个变量和两套主题。`)
}
