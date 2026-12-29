#!/usr/bin/env node
import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { collect, skill, assertInside, stale } from './kit.mjs'
import { root, read } from './tokens.mjs'

const rules = {
  codex:['AGENTS.md','AGENTS.md'],
  cursor:['.cursor/rules/akiyy-design.mdc','akiyy-design.mdc'],
  claude:['CLAUDE.md','CLAUDE.md']
}
const begin = '<!-- akiyy-design:start -->'
const end = '<!-- akiyy-design:end -->'

export function install({project,tool='codex',apply=false,rules:addRules=false}) {
  assert(project && Object.hasOwn(rules,tool),'用法 node scripts/install.mjs --project <现有目录> --tool codex|cursor|claude [--rules] [--apply]')
  const base = realpathSync(project)
  assert(statSync(base).isDirectory(),'项目必须为目录')
  assert(!stale().length,'源文件已更新，请先在源仓库执行 npm run build')
  const folder = tool === 'claude' ? '.claude/skills/akiyy-design/' : '.agents/skills/akiyy-design/'
  const plan = [], conflicts = []
  function stage(name,data,append=false) {
    const file = join(base,name)
    assertInside(base,file)
    if (existsSync(file)) {
      const old = readFileSync(file)
      if (old.equals(data) || old.toString('utf8').replaceAll('\r\n','\n') === data.toString('utf8').replaceAll('\r\n','\n')) return
      if (!append) {conflicts.push(name);return}
      const text = old.toString('utf8')
      if (text.includes('\0') || !old.equals(Buffer.from(text))) throw Error('项目指令需为 UTF-8 ' + name)
      if (text.includes(begin) || text.includes(end)) {
        if (text.replaceAll('\r\n','\n').includes(data.toString().trim().replaceAll('\r\n','\n'))) return
        conflicts.push(name)
        return
      }
      const nl = text.includes('\r\n') ? '\r\n' : '\n'
      const suffix = (text.endsWith('\n') ? nl : nl+nl) + data.toString().replace(/\r?\n/g,nl)
      plan.push({file,name,data:Buffer.from(suffix),before:old})
      return
    }
    plan.push({file,name,data})
  }
  for (const [k,v] of Object.entries(collect(join(root,skill)))) stage(folder+k,v)
  if (addRules) {
    const [name,src] = rules[tool], text=read('adapters/'+src)
    stage(name,Buffer.from(tool === 'cursor' ? text : begin+'\n'+text.trim()+'\n'+end+'\n'),tool !== 'cursor')
  }
  if (conflicts.length) throw Error('遇到不同内容，未写入任何文件，请手动合并\n'+conflicts.join('\n'))
  if (apply) for (const item of plan) {
    assertInside(base,item.file)
    mkdirSync(dirname(item.file),{recursive:true})
    if (item.before) assert(readFileSync(item.file).equals(item.before),'现有指令已更改，请重新预览')
    writeFileSync(item.file,item.data,{flag:item.before?'a':'wx'})
  }
  return plan.map(x=>({action:x.before?'追加':'新增',name:x.name}))
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const {values}=parseArgs({options:{project:{type:'string'},tool:{type:'string'},rules:{type:'boolean'},apply:{type:'boolean'}}})
    const changes=install(values)
    for (const step of changes) console.log(step.action,step.name)
    console.log((values.apply?'已执行':'仅预览，使用 --apply 才会写入')+' · '+changes.length+' 项')
  } catch (error) {console.error(error.message);process.exitCode=1}
}
