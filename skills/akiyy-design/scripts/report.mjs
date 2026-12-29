import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const html = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function saveReport(report,out) {
  const items = report.items
  const good = items.filter(row => row.ok).length
  const total = items.reduce((sum, row) => sum + row.checks.length, 0)
  const errors = items.reduce((sum, row) => sum + row.checks.filter(t => !t.ok).length, 0)
  const images = items.reduce((sum, row) => sum + row.images.length, 0)
  report.summary = { good, states:items.length, total, errors, images, skipped:items.reduce((s,row)=>s+(row.skipped||0),0) }
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
  const blocks = items.map(item => `
    <article id="${item.id}">
      <h2><span class="${item.ok?'ok':'bad'}">${item.ok?'通过':'需修复'}</span>${html(item.id)}</h2>
      <p>${item.layout ? html([item.layout.width+'×'+item.layout.height, item.layout.pointer, item.layout.theme, item.layout.motion].join(' · ')) : '未取得布局'}　${item.skipped?'后续未执行 '+item.skipped+' 步':''}</p>
      <div>${item.images.map(file=>`<a href="${file}"><img loading="lazy" alt="${html(file)}" src="${file}"></a>`).join('')}</div>
      ${item.checks.filter(c=>!c.ok).map(c=>`<p class="bad">${html(c.name)} · ${html(JSON.stringify(c.detail))}</p>`).join('')}
      ${item.checks.filter(c=>c.diff).map(c=>`<a href="${c.diff}">查看差异图 · ${c.diff}</a>`).join('')}
      <details><summary>查看 ${item.checks.length} 项量测及 ${item.axe?.incomplete.length ?? '—'} 组待人工核对项</summary>
        <pre>${html(JSON.stringify({checks:item.checks,axe:item.axe},null,2))}</pre>
      </details>
    </article>`).join('')
  writeFileSync(join(out,'index.html'), `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>秋序 · 视觉验收记录</title>
    <style>body{max-width:74rem;margin:auto;padding:2rem 5%;font:16px/1.6 system-ui,sans-serif;color:#232321;background:#faf9f6;overflow-wrap:anywhere}
    p{color:#55534e}h2{font-size:1.15rem}span{margin-right:1em}a{color:#9e3508}.ok{color:#116646}.bad{color:#ae303d}article{border-top:1px solid #dfdcd5;padding:1rem 0 2rem}
    div{display:flex;gap:1rem;align-items:start;flex-wrap:wrap;margin:1rem 0}div a{max-width:100%;flex:1 1 18rem}img{display:block;width:100%;object-fit:contain;object-position:left top;max-height:28rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}summary{cursor:pointer}</style>
    <h1>秋序 · 视觉验收记录</h1><p>${html(report.browser)} ${html(report.version)} · ${html(report.platform)} · ${html(report.created)}</p>
    <h2>${good} / ${items.length} 个状态通过　${images} 张截图　${errors} 项失败　${report.summary.skipped} 步未执行</h2>
    <p>此报告只反映配置覆盖的自动检查。请打开截图，核对主次、留白、对齐与交互可理解性。axe 疑项需人工复核，不能据此宣称符合全部无障碍要求。</p>
    ${report.manual?.length ? `<h2>项目历史反馈 · 请逐项对照</h2><ul>${report.manual.map(r=>`<li>${html(r.id)} · ${html(r.scope)}　${html(r.trigger ?? '')}　${html(r.expected)}</li>`).join('')}</ul>` : ''}
    ${items.filter(t=>!t.ok).map(t=>`<a href="#${t.id}">${t.id}</a>　`).join('')}
    ${blocks}</html>`)
}
