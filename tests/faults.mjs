// Falsification test. Change responses in memory, never edit a consumer project or the fixture.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { root, read } from '../scripts/tokens.mjs'
import { serveFixture } from '../scripts/demo.mjs'
import { review } from '../skills/akiyy-design/scripts/visual.mjs'
import { scenarios } from './scenarios.mjs'

const tmp = join(root,'output','playwright','faults-' + Date.now())
mkdirSync(tmp,{recursive:true})
const config = structuredClone(scenarios)
config.viewports = [config.viewports[0]]
config.pages[0].steps = config.pages[0].steps.filter(step => ['index','direct','update'].includes(step.id))
const file = join(tmp,'faults.json')
writeFileSync(file,JSON.stringify(config))
const checks = JSON.parse(read('quality/regressions.json')).filter(r=>/^EF-0[1-4]$/.test(r.id))
const server = await serveFixture((path,content) => {
  if (path.endsWith('desk.css')) return content + `
    #update { min-height: 24px; height: 24px; padding-block: 0; }
    body[data-ready="index"] #update { border-radius: 23px; }
    #data-region[aria-busy="true"] #summary { transform: translateY(14px); }
  `
  if (path.endsWith('desk.js')) return content + `
    window.addEventListener('hashchange', () => {
      if (location.hash === '#market/index') {
        document.querySelector('#primary [aria-current]').removeAttribute('aria-current')
        document.querySelector('[data-group="assets"]').setAttribute('aria-current','true')
      }
    })
  `
  return content
})
try {
  const {report} = await review({config:file, url:server.url, out:join(tmp,'observed')})
  assert(!report.ok && report.summary.skipped === 0)
  assert.equal(checks.length,4)
  const failures = report.items.flatMap(s=>s.checks.filter(test=>!test.ok))
  assert(!failures.some(t=>t.name === '执行异常'))
  for (const rule of checks) {
    const found = failures.find(t=>t.name.startsWith(rule.check+' · '))
    assert(found, '未拦截 ' + rule.id)
    if (rule.id === 'EF-03') assert.equal(found.detail.max,14)
    console.log('正确识别 ' + rule.id + '  ' + found.name)
  }
} finally { await server.close() }
