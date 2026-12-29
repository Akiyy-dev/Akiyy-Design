import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'postcss'
import { root, read, compile } from './tokens.mjs'
import { stale, skill, collect } from './kit.mjs'

export function lintCSS(css,file,variables=Object.values(compile().css).map(entry=>entry.slug)) {
  const errors = []
  const known = new Set(variables)
  parse(css,{from:file}).walkDecls(decl => {
    const message = reason => errors.push(`${file}:${decl.source.start.line} ${reason}  ${decl.prop}: ${decl.value}`)
    for (const [_,name] of decl.value.matchAll(/var\(\s*(--ak-[\w-]+)/g)) {
      if (!known.has(name)) message('未知设计变量')
      if (name.startsWith('--ak-palette-')) message('请使用语义色')
    }
    if (decl.prop.startsWith('--ak-') && !known.has(decl.prop)) message('未定义的覆盖变量')
    if (/(#[\da-f]{3,8}\b|(?:rgba?|hsla?|oklch|lab|hwb|color)\(|\b(?:white|black|red|blue|green|orange)\b)/i.test(decl.value)) message('请使用语义色')
    if (/^(?:font-size|font-weight|border.*radius|padding.*|margin.*|(?:row-|column-)?gap)$/.test(decl.prop) &&
       /(?:^|[\s,(])(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em)\b/i.test(decl.value)) message('尺寸应引用 Token')
    if (decl.prop === 'font-weight' && /^\d+$/.test(decl.value)) message('字重应引用 Token')
    if (decl.prop === 'transition' && /\ball\b/.test(decl.value)) message('请指定过渡属性')
  })
  return errors
}
export function validateLinks(markdown,dir,base) {
  for (const [,path] of markdown.matchAll(/\[[^\]]*\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    if (/^https?:\/\//.test(path)) continue
    const target = resolve(dir,path)
    assert(target.startsWith(resolve(base) + (process.platform === 'win32' ? '\\' : '/')) && existsSync(target),'链接不可用 '+target)
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert.deepEqual(stale(),[],'快照已过期，请运行 npm run build')
  const problems = ['components/akiyy.css','tests/fixtures/desk.css','tests/fixtures/base.css'].flatMap(file=>lintCSS(read(file),file))
  assert.equal(problems.length,0,problems.join('\n'))
  const skillDir = join(root,skill)
  for (const [name, buffer] of Object.entries(collect(skillDir))) {
    const content = buffer.toString()
    if (name.endsWith('.md')) validateLinks(content,dirname(join(skillDir,name)),skillDir)
    if (name.endsWith('.json')) JSON.parse(content)
    assert(!/([a-z]:[\\/](Users|home|work|Akiyy[_-]Design)[\\/]|\/Users\/|\/home\/)/i.test(content),'Skill 不应依赖本机目录 '+name)
  }
  for (const file of ['README.md','docs/compatibility.md','docs/research.md']) validateLinks(read(file),dirname(join(root,file)),root)
  const rules=JSON.parse(read('quality/regressions.json'))
  assert.equal(rules.length,new Set(rules.map(r=>r.id)).size,'回归编号重复')
  for (const item of rules) for (const field of ['id','source','scope','trigger','observed','expected','check','evidence','status']) assert(item[field],'缺少反馈信息 '+field)
  console.log('源变量、语义引用、Skill 快照、资源链接与反馈条目通过检查。')
}
