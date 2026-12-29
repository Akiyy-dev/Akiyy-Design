import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { root, source, compile, ratio, read } from '../scripts/tokens.mjs'
import { install } from '../scripts/install.mjs'
import { lintCSS } from '../scripts/lint.mjs'
import { assertInside } from '../scripts/kit.mjs'
import { localURL,validate } from '../skills/akiyy-design/scripts/checks.mjs'
import { saveReport } from '../skills/akiyy-design/scripts/report.mjs'
import { scenarios } from './scenarios.mjs'

const dir=join(root,'output','test-temp')
function temp(t) {
  mkdirSync(dir,{recursive:true})
  const created=mkdtempSync(join(dir,'case-'))
  t.after(()=>{
    if (created.startsWith(join(dir,'case-'))) rmSync(created,{force:false,recursive:true})
  })
  return created
}
const readIn=(base,name)=>readFileSync(join(base,name),'utf8')
const url='http://127.0.0.1:5173/'
test('对比度使用实际 sRGB 值，含临界值拒绝',()=>{
  assert.equal(ratio('#000000','#FFFFFF'),21)
  assert.equal(ratio('#333333','#333333'),1)
  const bad=structuredClone(source)
  bad.palette.stone='#777777'
  assert.throws(()=>compile(bad),/对比度/)
})
test('每个主题的 DTCG 别名都能一次或多次解析到同类型叶值',()=>{
  const {light,dark,contrast}=compile()
  for(const theme of [light,dark]) {
    for(const [group,entries] of Object.entries(theme)) for(const [k,token] of Object.entries(entries)) {
      const visited=new Set()
      let current=token
      while(typeof current.$value==='string' && current.$value.startsWith('{')){
        const key=current.$value.slice(1,-1)
        assert(!visited.has(key),group+'.'+k)
        visited.add(key)
        const [g,n]=key.split('.')
        current=theme[g][n]
        assert.equal(current.$type,token.$type)
      }
      assert(current.$value!==undefined)
      if(current.$type==='color') assert(current.$value.components.every(x=>x>=0&&x<=1))
    }
  }
  assert.notEqual(light.color.text.$value,dark.color.text.$value)
  assert(contrast.every(rows=>rows.every(r=>r.value>=r.min)))
})
test('变量引用、格式或组件映射错误时拒绝生成',()=>{
  const bad=structuredClone(source)
  bad.roles.bg[1]='missing'
  assert.throws(()=>compile(bad),/浅深色/)
  bad.roles.bg[1]='night'
  bad.components['button-bg']='component.button-bg'
  assert.throws(()=>compile(bad),/组件引用/)
  bad.components['button-bg']='color.solid'
  bad.palette.ink='#fff'
  assert.throws(()=>compile(bad),/sRGB/)
})
test('组件样式检测硬编码、错误的变量名和过度动效',()=>{
  const issues=lintCSS('button{color:#ff7800;padding:9px;transition:all .2s;font-size:var(--ak-siz-sm);border-color:var(--ak-palette-ink)}','case.css')
  assert.equal(issues.length,5)
  assert.deepEqual(lintCSS('button{color:var(--ak-accent);padding:0 var(--ak-space-4)}','case.css'),[])
})
test('预览不写入，安装保留宿主规范，重复执行不追加第二份规则', t=>{
  const base=temp(t)
  writeFileSync(join(base,'DESIGN.md'),'产品原规范')
  writeFileSync(join(base,'AGENTS.md'),'# 本地约定\r\n保留我\r\n')
  const options={project:base,tool:'codex',rules:true}
  assert(install(options).length>1)
  assert(!existsSync(join(base,'.agents')))
  install({...options,apply:true})
  assert.equal(readIn(base,'DESIGN.md'),'产品原规范')
  assert(readIn(base,'AGENTS.md').startsWith('# 本地约定\r\n保留我\r\n'))
  assert.deepEqual(install({...options,apply:true}),[])
  assert.equal(readIn(base,'.agents/skills/akiyy-design/SKILL.md'),read('skills/akiyy-design/SKILL.md'))
})
test('同一宿主共用 Codex 与 Cursor 内容，Claude 路径独立', t=>{
  const base=temp(t)
  const settings={project:base,apply:true,rules:true}
  install({...settings,tool:'cursor'})
  assert(existsSync(join(base,'.cursor/rules/akiyy-design.mdc')))
  assert.equal(install({...settings,tool:'codex'}).length,1)
  install({...settings,tool:'claude'})
  assert.equal(readIn(base,'.claude/skills/akiyy-design/SKILL.md'),readIn(base,'.agents/skills/akiyy-design/SKILL.md'))
  assert(existsSync(join(base,'CLAUDE.md')))
})
test('同名内容冲突在任何写入之前被识别',t=>{
  const base=temp(t)
  mkdirSync(join(base,'.cursor','rules'),{recursive:true})
  writeFileSync(join(base,'.cursor/rules/akiyy-design.mdc'),'已有的规则')
  assert.throws(()=>install({project:base,tool:'cursor',rules:true,apply:true}),/未写入/)
  assert(!existsSync(join(base,'.agents')))
  assert.equal(readIn(base,'.cursor/rules/akiyy-design.mdc'),'已有的规则')
  assert.throws(()=>assertInside(base,join(base,'..','other','file')),/越界/)
})
test('验收限制为本机和同源页面，拒绝歧义声明',()=>{
  assert.equal(localURL('/settings',url),url+'settings')
  for(const address of ['https://example.com','file:///tmp/abc','http://localhost.example.com','http://user@localhost/']) {
    assert.throws(()=>localURL(address))
  }
  assert.throws(()=>localURL('//localhost:8000',url),/同源/)
  assert.throws(()=>validate({pages:[]},url),/不能为空/)
  assert.throws(()=>validate({viewports:[{id:'desktop',width:12,height:2}]},url),/尺寸/)
  assert.throws(()=>validate({pages:[{id:'a',expectd:[]}]},url),/未知验收/)
  assert.throws(()=>validate({pages:[{id:'a',steps:[{id:'b',action:'press',value:'Tab',only:['missing']}]}]},url),/未知视口/)
  assert.equal(validate(scenarios,url).viewports.length,4)
  assert.equal(validate(JSON.parse(read('skills/akiyy-design/assets/review.example.json')),url).pages.length,1)
})
test('报告转义用户文本并保留人工待验条件', t=>{
  const base=temp(t)
  const report={items:[],manual:[{id:'A',expected:'<script>alert(1)</script>',scope:'test'}]}
  saveReport(report,base)
  const html=readIn(base,'index.html')
  assert(!html.includes('<script>'))
  assert(html.includes('&lt;script&gt;'))
  assert.equal(JSON.parse(readIn(base,'report.json')).manual[0].id,'A')
})
