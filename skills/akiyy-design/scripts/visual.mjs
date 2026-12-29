#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { localURL, validate, settle, measureState, monitorRefresh } from './checks.mjs'
import { saveReport } from './report.mjs'

const path = dirname(fileURLToPath(import.meta.url))
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const usage = `Akiyy Design · 视觉验收
  node visual.mjs --url http://127.0.0.1:5173/ [--config review.json]
    --out <新目录>        每轮独立保存，拒绝覆盖旧证据
    --browser <名称>      chromium / msedge / chrome / firefox / webkit
    --tools <项目路径>    使用指定工具目录的 node_modules
    --feedback <JSON>    附带项目回归清单，默认读取当前项目的 design/feedback.json
    --baseline <报告目录> 与相同浏览器和视口的旧截图做比较
无配置只做本机预览下的静态、无障碍与多尺寸检查。配置文件可包含交互，使用前先核对。`

async function runtime(options) {
  const local = join(path, 'local-tools.json')
  const dirs = [options.tools, path, existsSync(local) && read(local).root, process.cwd()].filter(Boolean)
  for (const dir of dirs) {
    const req = createRequire(resolve(dir, 'package.json'))
    let files
    try {
      files = ['playwright','axe-core',...(options.baseline ? ['pngjs','pixelmatch'] : [])].map(k => req.resolve(k))
    } catch { continue }
    const [playwright, axe, png, diff] = files
    return {
      playwright: req(playwright), axe: req(axe).source,
      PNG: png && req(png).PNG, diff: diff && (await import(pathToFileURL(diff))).default
    }
  }
  throw Error('找不到 Playwright 与 axe-core（基线比较还需 pngjs、pixelmatch）。按 references/verification.md 安装工具，或用 --tools 指定已安装的目录。')
}
async function launch(playwright, requested) {
  const choices = requested ? [requested] : ['chromium','msedge','chrome']
  const errors = []
  for (const name of choices) {
    assert(['chromium','msedge','chrome','firefox','webkit'].includes(name), '浏览器类型无效')
    const channel = ['msedge','chrome'].includes(name) ? name : undefined
    try {
      const driver = channel ? playwright.chromium : playwright[name]
      const browser = await driver.launch({ channel, headless: true })
      return { browser, name }
    } catch (error) { errors.push(name + ' ' + error.message.split('\n')[0]) }
  }
  throw Error('未能启动测试浏览器。请核对浏览器安装和权限。\n' + errors.join('\n'))
}

function compareImage(options, tools, file, png, results) {
  if (!options.baseline) return
  const reference = resolve(options.baseline, file)
  const detail = { name: '基准截图 · ' + file, ok: false }
  results.push(detail)
  if (!existsSync(reference)) { detail.detail = '缺少基准图'; return }
  const a = tools.PNG.sync.read(readFileSync(reference))
  const b = tools.PNG.sync.read(png)
  const {width,height} = a
  if (width !== b.width || height !== b.height) {
    detail.detail = '图片尺寸不同，需检查布局和测试环境'
    return
  }
  const delta = new tools.PNG({width,height})
  const pixels = tools.diff(a.data, b.data, delta.data, width, height, { threshold: 0.1 })
  const ratio = pixels / (width*height)
  detail.ok = ratio <= options.maxDiffRatio
  detail.detail = { pixels, ratio, limit: options.maxDiffRatio }
  if (pixels > 0) {
    detail.diff = 'diff-' + file
    writeFileSync(join(options.out, detail.diff), tools.PNG.sync.write(delta))
  }
}
async function scan(page, source, item) {
  if (!await page.evaluate(() => !!window.axe?.run)) {
    await page.addScriptTag({content:source})
  }
  const response = await page.evaluate(async () => {
    const a = await window.axe.run(document, {
      runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
      resultTypes: ['violations','incomplete']
    })
    const list = rows => rows.map(r => ({ id: r.id, impact: r.impact, help: r.help,
      targets:r.nodes.slice(0,10).map(n => n.target.join(' ')), count:r.nodes.length }))
    return { violations:list(a.violations), incomplete:list(a.incomplete), passed:a.passes.length }
  })
  item.axe = response
  item.checks.push({ name: 'axe · WCAG A / AA 自动规则', ok: response.violations.length === 0, detail: response.violations })
}

async function operate(page, step, options, shot) {
  const locator = step.selector && page.locator(step.selector)
  switch (step.action) {
    case 'click': await locator.click(); break
    case 'fill': await locator.fill(step.value); break
    case 'press': await (locator || page.keyboard).press(step.value); break
    case 'hover': await locator.hover(); break
    case 'back': await page.goBack({waitUntil:'domcontentloaded'}); break
    case 'forward': await page.goForward({waitUntil:'domcontentloaded'}); break
    case 'reload': await page.reload({waitUntil:'domcontentloaded'}); break
    case 'goto': await navigate(page, localURL(step.path, options.url)); break
    case 'resize': await page.setViewportSize({width:step.width,height:step.height}); break
    case 'refresh': return monitorRefresh(page, step, () => shot('busy',false))
    case 'check': break
    default: throw Error('未知步骤 ' + step.action)
  }
}

async function navigate(page, address) {
  const res = await page.goto(address, {waitUntil:'domcontentloaded'})
  if (res && !res.ok()) throw Error('预览返回 HTTP ' + res.status())
}
const brief = error => String(error.message || error).split('\n').slice(0,5).join(' ').slice(0,700)
async function verifyPage(driver, viewport, spec, config, opts, tools, report, styles) {
  const context = await driver.newContext({
    viewport: {width:viewport.width,height:viewport.height}, deviceScaleFactor: 1,
    hasTouch: !!viewport.touch, colorScheme: viewport.theme ?? 'light',
    reducedMotion: viewport.reducedMotion ? 'reduce' : 'no-preference',
    acceptDownloads: false, serviceWorkers: 'block'
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(config.timeout ?? 8500)
    await page.route('**/*', async route => {
      const request = route.request()
      if (request.isNavigationRequest() && request.frame() === page.mainFrame() && new URL(request.url()).origin !== new URL(opts.url).origin) {
        return route.abort()
      }
      return route.continue()
    })
    const errors = []
    page.on('pageerror', error => errors.push(brief(error)))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0,280)) })
    const steps = [null,...(spec.steps ?? []).filter(s => !s.only || s.only.includes(viewport.id))]
    for (const step of steps) {
      const state = step ?? spec
      const id = [viewport.id, spec.id, step ? step.id : 'initial'].join('--')
      const item = { id, viewport: viewport.id, page: spec.id, step: step?.id || 'initial', checks: [], images: [] }
      report.items.push(item)
      const shot = async (suffix, fullPage) => {
        const file = id + '-' + suffix + '.png'
        const png = await page.screenshot({fullPage, scale:'css', caret:'hide', ...(suffix !== 'busy' && {animations:'disabled'})})
        const target = join(opts.out,file)
        writeFileSync(target,png,{flag:'wx'})
        item.images.push(file)
        compareImage(opts,tools,file,png,item.checks)
      }
      let failed = false
      try {
        if (step) {
          localURL(page.url(), opts.url)
          const measurement = await operate(page, step, opts, shot)
          if (measurement) item.checks.push(measurement)
        } else await navigate(page,localURL(spec.path ?? '',opts.url))
        localURL(page.url(),opts.url)
        if (state.ready) await page.locator(state.ready).waitFor({state:'visible'})
        await settle(page)
        await measureState(page,state,item,styles)
        if (step?.capture !== false) {
          await shot('view',false)
          if (item.layout.pageHeight > item.layout.height + 5) await shot('full',true)
        }
        await scan(page,tools.axe,item)
      } catch (error) {
        item.checks.push({name:'执行异常',ok:false,detail:brief(error)})
        failed = true
      }
      item.checks.push({name:'无控制台或页面错误',ok:errors.length === 0,detail:errors.splice(0)})
      item.ok = item.checks.every(test => test.ok)
      if (!item.ok && !item.images.some(p => p.endsWith('-view.png'))) {
        await shot('failure',false).catch(() => {})
      }
      if (failed) {
        const n = steps.length - steps.indexOf(step) - 1
        if (n > 0) item.skipped = n
        break
      }
    }
  } finally { await context.close() }
}

export async function review(options) {
  const url = localURL(options.url)
  const config = validate(options.config ? read(resolve(options.config)) : {}, url)
  const feedbackPath = resolve(options.feedback ?? 'design/feedback.json')
  const feedback = options.feedback || existsSync(feedbackPath) ? read(feedbackPath) : []
  assert(Array.isArray(feedback) && feedback.every(row => row?.id && row.scope && row.expected), '反馈需为包含 id、scope、expected 的数组')
  const ids = new Set()
  for (const v of config.viewports) for (const p of config.pages) for (const s of ['initial',...(p.steps ?? []).map(step => step.id)]) {
    const key = [v.id,p.id,s].join('--').toLowerCase()
    assert(!ids.has(key), '截图标识冲突 ' + key)
    ids.add(key)
  }
  const tools = await runtime(options)
  const {browser,name} = await launch(tools.playwright, options.browser)
  try {
    const label = new Date().toISOString().replace(/[.:]/g,'-')
    const out = resolve(options.out ?? join('output','playwright','akiyy-' + label))
    assert(!existsSync(out), '报告目录已存在，拒绝覆盖 ' + out)
    const report = { created:new Date().toISOString(), browser:name, version:browser.version(),
      platform:process.platform, viewports:config.viewports, baseline:!!options.baseline, items:[],
      manual:feedback.map(({id,scope,trigger,expected})=>({id,scope,trigger,expected})) }
    if (options.baseline) {
      const base = read(join(resolve(options.baseline),'report.json'))
      assert(base.browser === name && base.version === report.version && base.platform === report.platform &&
        JSON.stringify(base.viewports) === JSON.stringify(config.viewports), '基线浏览器、平台或视口设置不同')
    }
    mkdirSync(dirname(out), {recursive:true})
    mkdirSync(out)
    const opts = {...options, url, out, maxDiffRatio:config.maxDiffRatio ?? 0.001}
    const styles = new Map()
    for (const viewport of config.viewports) {
      for (const spec of config.pages) await verifyPage(browser,viewport,spec,config,opts,tools,report,styles)
      console.log(`${viewport.id}  ${viewport.width}×${viewport.height}  ${report.items.filter(a => a.viewport === viewport.id && a.ok).length}/${report.items.filter(a => a.viewport === viewport.id).length}`)
    }
    for (const [key, entry] of styles) if (entry.samples < 2) {
      entry.owner.checks.push({name:'consistency · 样本不足',ok:false,detail:key})
      entry.owner.ok = false
    }
    report.ok = report.items.length > 0 && report.items.every(a => a.ok)
    saveReport(report,out)
    console.log((report.ok ? '自动检查通过，请继续看图。' : '存在失败项，请修复并复测。') + '\n' + join(out,'index.html'))
    return {report,out}
  } finally { await browser.close() }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const {values} = parseArgs({ options: Object.fromEntries(['url','config','out','baseline','tools','feedback','browser','help'].map(k => [k, {type:k === 'help' ? 'boolean' : 'string'}])) })
    if (values.help) console.log(usage)
    else if (!values.url) throw Error(usage)
    else if (!(await review(values)).report.ok) process.exitCode = 1
  } catch (error) { console.error(brief(error)); process.exitCode = 2 }
}
