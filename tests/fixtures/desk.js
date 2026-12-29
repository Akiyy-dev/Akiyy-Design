'use strict'
;(() => {
  const { $, icon } = ui
  const navigation = {
    market: { name: '行情', icon: 'chart', pages: ['watch', 'index'] },
    assets: { name: '资产', icon: 'wallet', pages: ['positions', 'history'] }
  }
  const stock = ['烟岚科技', '南岸材料', '北辰工业', '秋林制造', '云栖能源']
  const pages = {
    watch: { name: '自选行情', icon: 'list', label: '烟岚科技 · AK01', unit: '模拟价格 · 元', caption: '自选列表',
      head: ['名称', '最新价', '涨跌幅', '成交量', '状态'], names: stock, start: 998.62, next: 1002.35, chg: [0.86, 1.24] },
    index: { name: '指数概览', icon: 'chart', label: '秋序综合 · IX01', unit: '模拟指数 · 点', caption: '跟踪指数',
      head: ['指数名称', '点位', '涨跌幅', '样本数', '状态'], names: ['秋序综合', '制造精选', '工业精选', '材料精选', '能源精选'], start: 9998.46, next: 10003.24, chg: [0.02, 0.07] },
    positions: { name: '持仓明细', icon: 'wallet', label: '持仓总值', unit: '模拟市值 · 元', caption: '持仓列表',
      head: ['名称', '市值', '浮动比例', '数量', '状态'], names: stock, start: 99994.20, next: 100002.60, chg: [0.27, 0.28] },
    history: { name: '资金记录', icon: 'time', label: '可用余额', unit: '模拟余额 · 元', caption: '变动明细',
      head: ['摘要', '变动金额', '变动比例', '时间', '状态'], names: ['分红到账', '模拟转出', '分红到账', '模拟转入', '模拟转出'], start: 9990.52, next: 10010.08, chg: [0.17, 0.37] }
  }
  const format = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const movement = n => `${n >= 0 ? '↑ +' : '↓ −'}${abs(n).toFixed(2)}%`
  const { abs } = Math
  const control = $('#update'), failNext = $('#fail-next'), status = $('#status')
  let page, pending, sequence = 0, timer
  function toggle(on) { failNext.setAttribute('aria-checked', String(on)) }
  failNext.addEventListener('click', () => toggle(failNext.getAttribute('aria-checked') !== 'true'))
  function busy(on, error = false) {
    pending = on
    control.setAttribute('aria-busy', String(on))
    control.setAttribute('aria-disabled', String(on))
    $('#data-region').setAttribute('aria-busy', String(on))
    $('#action-label').textContent = on ? '刷新中…' : error ? '重试刷新' : '刷新数据'
    failNext.disabled = on
  }
  function showStatus(text, tone = '') {
    status.textContent = text
    status.dataset.tone = tone
  }
  const stamp = () => '模拟时间 15:' + String(Math.floor(sequence / 60) % 60).padStart(2, '0') + ':' + String(sequence % 60).padStart(2, '0')
  function renderValues() {
    const data = pages[page], shift = sequence % 2
    const metric = shift ? data.next : data.start, change = data.chg[shift]
    $('#metric-value').textContent = format(metric)
    $('#metric-change').textContent = movement(change) + '　较前一日'
    const heights = [88,82,89,78,79,65,70,61,62,66,48,52,42,52,48,55,42,45,38,47,52,50,56,62,49,54,47,45,39,40,28,38,31,29,36,24,28,17,21,15,18]
    const path = heights.map((v, i) => `${i ? 'L' : 'M'}${i * 16},${v + Math.round((shift ? 6 : 3) * Math.sin(i * (1 + page.length)))}`).join(' ')
    $('#curve').setAttribute('d', path)
    $('#area').setAttribute('d', path + ' L640 110H0 Z')
    $('#trend-title').textContent = data.label + '模拟日内走势示意，整体上行，收于 ' + format(metric) + '，' + movement(change)
    const holding = page === 'positions', history = page === 'history'
    const values = holding ? [33000, 18500, 13000, 5000, 0] : history ? [shift ? 43.56 : 24, -700.25, 18.05, 800, -127.28] : [metric, 117.64, 455.20, 32.01, 280.44]
    if (holding) values[4] = metric - values.slice(0,4).reduce((a,b) => a+b, 0)
    $('#quotes tbody').querySelectorAll('tr').forEach((tr, i) => {
      const rate = history ? [0.24+shift*.2,-6.57,0.17,8.11,-1.27][i] : [change,-0.62,0.34,0.19,-1.28][i]
      const qty = {
        history: ['14:58','14:27','13:14','10:44','09:57'],
        watch: ['128.5 万','91.2 万','68.4 万','53.1 万','24.9 万'],
        index: ['500','80','120','50','60'],
        positions: ['100','500','200','100','300']
      }[page][i]
      tr.cells[0].textContent = data.names[i]
      tr.cells[1].textContent = (history && values[i] > 0 ? '+' : '') + format(values[i])
      tr.cells[2].textContent = movement(rate)
      tr.cells[2].className = 'ak-num ' + (rate > 0 ? 'up' : 'down')
      tr.cells[3].textContent = qty
      tr.cells[4].textContent = history ? '已完成' : holding ? '持有' : '已收盘'
    })
  }
  function refresh() {
    if (pending) return
    const fail = failNext.getAttribute('aria-checked') === 'true'
    busy(true)
    showStatus('正在刷新，保留上次数据…')
    timer = setTimeout(() => {
      if (fail) {
        toggle(false)
        busy(false, true)
        showStatus('刷新失败，已保留旧值。请重试。', 'error')
        return
      }
      sequence++
      renderValues()
      busy(false)
      showStatus(stamp() + ' · 已更新')
    }, 900)
  }
  function drawRoute() {
    const [, current, child] = /^#([a-z]+)\/([a-z]+)$/.exec(location.hash) || []
    if (!Object.hasOwn(navigation, current) || !navigation[current].pages.includes(child)) {
      location.replace('#market/watch')
      return
    }
    const previouslyFocused = document.activeElement?.getAttribute('href')
    clearTimeout(timer)
    busy(false)
    toggle(false)
    page = child
    sequence = 0
    const group = navigation[current], data = pages[page]
    $('#primary').innerHTML = Object.entries(navigation).map(([key, item]) =>
      `<a href="#${key}/${item.pages[0]}" data-group="${key}" ${key === current ? 'aria-current="true"' : ''}>${icon(item.icon)}${item.name}</a>`).join('')
    $('#secondary').innerHTML = group.pages.map(name =>
      `<a href="#${current}/${name}" class="ak-tab" data-page="${name}" ${name === child ? 'aria-current="page"' : ''}>${icon(pages[name].icon)}${pages[name].name}</a>`).join('')
    $('#section-label').textContent = group.name + '中心'
    document.title = data.name + ' · EasiFlux 模拟台'
    $('#page-heading').textContent = data.name
    $('#metric-label').textContent = data.label
    $('#unit-note').textContent = data.unit
    $('#result-heading').textContent = data.caption
    $('#record-count').textContent = data.names.length + ' 条记录'
    $('#quotes thead tr').innerHTML = data.head.map((name, i) => `<th scope="col" class="${i ? 'ak-num' : ''}">${name}</th>`).join('')
    $('#quotes tbody').innerHTML = data.names.map(() => '<tr><th scope="row"></th><td class="ak-num"></td><td class="ak-num"></td><td class="ak-num"></td><td class="ak-num"></td></tr>').join('')
    renderValues()
    showStatus(stamp() + ' · 本地样本')
    if (previouslyFocused?.startsWith('#')) {
      const link = ui.all('nav a').find(a => a.getAttribute('href') === previouslyFocused)
      link?.focus({ preventScroll: true })
    }
    document.body.dataset.ready = child
  }
  control.addEventListener('click', refresh)
  $('#skip').addEventListener('click', event => { event.preventDefault(); $('#main').focus() })
  window.addEventListener('hashchange', drawRoute)
  ui.ready()
  drawRoute()
})()
