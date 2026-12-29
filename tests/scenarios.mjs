const action = { selector: '#update', min:44, touchMin:48, inView:true }
const toggle = { selector:'#fail-next',min:32, touchMin:48,inView:true }
const nav = { selector:'nav a',min:32,touchMin:48,inView:true }
const shared = { targets:[action,toggle,nav], compare:[{name:'refresh',selector:'#update'}] }
const state = (parent,child,title) => ({
  ...shared,
  ready: 'body[data-ready="' + child + '"]',
  route: {
    hash: '#' + parent + '/' + child,
    parent: '#primary [data-group="' + parent + '"][aria-current="true"]',
    child: '#secondary [data-page="' + child + '"][aria-current="page"]',
    heading: '#page-heading', title
  },
  expect: [
    {selector:'#primary [aria-current]',count:1},
    {selector:'#secondary [aria-current]',count:1}
  ]
})
const watch = state('market','watch','自选行情')
const index = state('market','index','指数概览')
const holdings = state('assets','positions','持仓明细')
const history = state('assets','history','资金记录')
const sizes = ['desktop','window']
const refresh = failure => ({
  action: 'refresh', selector:'#update',
  stability: {
    value:'#metric-value', busy:'#update[aria-busy="true"]', done:failure ? '#status[data-tone="error"]' : '#status[data-tone=""]',
    anchors:['#page-heading','#update','#summary','#metric-value','#results','#quotes thead th:first-child','#quotes tbody tr:first-child td:nth-child(2)'],
    failure,maxShift:1
  },
  expect:[{selector:'#action-label',text:failure?'重试刷新':'刷新数据'},{selector:'#update',attribute:'aria-busy',value:'false'}]
})
const success = refresh(false)
const fail = refresh(true)

export const scenarios = {
  viewports: [
    {id:'desktop',width:1400,height:900,theme:'light'},
    {id:'window',width:1024,height:640,theme:'dark',reducedMotion:true},
    {id:'phone',width:390,height:844,theme:'light',touch:true},
    {id:'narrow',width:320,height:640,theme:'dark',touch:true,reducedMotion:true}
  ],
  pages:[{
    id:'demo',path:'tests/fixtures/desk.html#market/watch', ...watch,
    steps:[
      {id:'shrink',action:'resize',width:1024,height:640,only:['desktop'],...watch,compare:[]},
      {id:'restore',action:'resize',width:1400,height:900,only:['desktop'],...watch},
      {id:'index',action:'click',selector:'[data-page="index"]',...index},
      {id:'assets',action:'click',selector:'[data-group="assets"]',...holdings},
      {id:'history',action:'click',selector:'[data-page="history"]',...history},
      {id:'back',action:'back',only:sizes,...holdings},
      {id:'forward',action:'forward',only:sizes,...history},
      {id:'reload',action:'reload',only:sizes,...history},
      {id:'direct',action:'goto',path:'tests/fixtures/desk.html#market/watch',...watch},
      {id:'update',...success},
      {id:'arm-error',action:'click',selector:'#fail-next',expect:[{selector:'#fail-next',attribute:'aria-checked',value:'true'}],capture:false},
      {id:'fail',...fail},
      {id:'retry',...success},
      {id:'focus',action:'press',selector:'#fail-next',value:'Tab',expect:[{selector:'#update:focus-visible'}]},
      {id:'theme',action:'click',selector:'[data-theme-toggle]',expect:[{selector:'html[data-ak-theme]'}]}
    ]
  }]
}
