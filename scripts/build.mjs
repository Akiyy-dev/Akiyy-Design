import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { root, read, compile, source } from './tokens.mjs'
import { skill, collect, generated, pkg, assertInside } from './kit.mjs'

function save(name,content) {
  const file=join(root,name)
  assertInside(root,file)
  mkdirSync(dirname(file),{recursive:true})
  writeFileSync(file,content)
}
for (const [name,content] of Object.entries(generated())) save(name,content)
const { css,contrast } = compile()
console.log(`Akiyy Design ${pkg.version} · ${Object.keys(css).length} 个变量 · ${contrast.flat().length} 组对比度 · Skill 已同步`)
if (process.argv.includes('--bundle')) {
  const zip = (name,files) => {
    const archive = zipSync(files,{level:9,mtime:new Date(2025,0,1)})
    const check=unzipSync(archive)
    assert.equal(Object.keys(check).length,Object.keys(files).length)
    for (const [k,data] of Object.entries(files)) assert(Buffer.from(check[k]).equals(data),'归档内容不一致 '+k)
    save('dist/'+name,archive)
  }
  zip('akiyy-design.zip',collect(join(root,skill),'akiyy-design/'))
  const md = file=>read(skill+'/'+file).trim().replace(/\[([^\]]+)\]\((?:references\/|\.\.\/assets\/)[^)]+\)/g,'$1')
  const sections = ['SKILL.md','references/profiles.md','references/DESIGN.md','references/component-catalog.md','references/integration.md','references/verification.md','references/feedback.md']
  const body = sections.map(md).join('\n\n---\n\n').replace(/^---[\s\S]*?---\s*/,'')
  const colorRows = Object.entries(source.roles).map(([k,[a,b]])=>`| --ak-${k} | ${source.palette[a]} | ${source.palette[b]} |`)
  const project = [
    '# Akiyy Design · ChatGPT 项目资料 '+pkg.version,
    '这是单文件资料。下文的相对路径指向完整 Skill 包。没有本地文件或命令执行能力时，直接使用本文件内的规则，基于实际提供的页面、代码和截图作答。不可虚构执行结果。',
    body, '# 回归清单', '```json\n'+md('references/regressions.json')+'\n```',
    '# 主题角色速查', ['| CSS 名称 | 浅色 | 深色 |','| --- | --- | --- |',...colorRows].join('\n'),
    '# 参考资料',read('docs/research.md')
  ].join('\n\n')
  save('dist/Akiyy-Design-ChatGPT.md',project)
  save('dist/ChatGPT-instructions.txt',read('adapters/ChatGPT.txt'))
  const files = {}
  for (const dir of ['adapters','components','docs','quality','scripts','skills','tests','tokens']) {
    Object.assign(files,collect(join(root,dir),'Akiyy-Design/'+dir+'/'))
  }
  for (const file of ['README.md','AGENTS.md','DESIGN.md','package.json','package-lock.json','.editorconfig','.gitignore','.gitattributes']) {
    files['Akiyy-Design/'+file]=readFileSync(join(root,file))
  }
  zip('akiyy-design-toolkit.zip',files)
  console.log('已校验 Skill 包、源码包，生成 ChatGPT 项目文本。')
}
