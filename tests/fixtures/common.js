'use strict'
/* Small, dependency-free helpers shared by the disconnected demo and the handbook. */
const ui = (() => {
  const paths = {
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    moon: '<path d="M20.7 13A8.8 8.8 0 0 1 11 3.3 9 9 0 1 0 20.7 13Z"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    upRight: '<path d="M5 19 19 5M7 5h12v12"/>',
    back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
    caret: '<path d="m6 9 6 6 6-6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="M5 5l14 14M5 19 19 5"/>',
    box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7 5l9 5"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    book: '<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5m-4 4a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/>',
    list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2"/>',
    chart: '<path d="M3 3v17h18M7 15l4-5 4 2 6-8"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="m5 6 12-3v3m4 5h-5v4h5"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3h.01"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    code: '<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
    desktop: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v3m-5 0h10"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    eye: '<path d="M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    swatch: '<path d="M4 18V3h6v15a3 3 0 1 1-6 0ZM10 10l6-6 4 4-10 10M8 21h13v-6h-6M7 18h.01"/>',
    type: '<path d="M4 7V4h16v3M12 4v16m-4 0h8"/>'
  }
  const icon = (name, size = 18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
  const $ = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const escape = string => String(string).replace(/[&"<>']/g, c => ({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;',"'":'&#39;'}[c]))
  const media = matchMedia('(prefers-color-scheme: dark)')
  const saved = () => {
    try { return localStorage.getItem('akiyy-theme') } catch { return null }
  }
  const apply = mode => {
    const theme = ['light', 'dark'].includes(mode) ? mode : media.matches ? 'dark' : 'light'
    document.documentElement.dataset.akTheme = theme
    document.documentElement.style.colorScheme = theme
    all('[data-theme-toggle]').forEach(button => {
      const dark = theme === 'dark'
      button.innerHTML = icon(dark ? 'sun' : 'moon', 20)
      const label = dark ? '切换到浅色' : '切换到深色'
      button.title = label
      button.setAttribute('aria-label', label)
    })
    window.dispatchEvent(new Event('ak-theme'))
  }
  const setTheme = mode => {
    try { mode === 'auto' ? localStorage.removeItem('akiyy-theme') : localStorage.setItem('akiyy-theme', mode) } catch {}
    apply(mode)
  }
  media.addEventListener('change', () => { if (!saved()) apply() })
  window.addEventListener('storage', event => { if (event.key === 'akiyy-theme') apply(saved()) })
  document.addEventListener('click', event => {
    if (event.target.closest('[data-theme-toggle]')) setTheme(document.documentElement.dataset.akTheme === 'dark' ? 'light' : 'dark')
  })
  const ready = () => {
    all('[data-icon]').forEach(item => item.innerHTML = icon(item.dataset.icon, Number(item.dataset.size || 18)))
    apply(saved())
  }
  return { $, all, escape, icon, setTheme, ready }
})()
