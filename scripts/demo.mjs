import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { root } from './tokens.mjs'
import { review } from '../skills/akiyy-design/scripts/visual.mjs'
import { scenarios } from '../tests/scenarios.mjs'

const allowed = /^(?:tests\/fixtures\/(?:desk\.html|(?:base|desk)\.css|(?:common|desk)\.js|assets\/mark\.svg)|(?:tokens|components)\/akiyy\.css|DESIGN\.md)$/
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.md':'text/markdown'}

export async function serveFixture(transform = (_,x) => x) {
  const server = createServer(async (req,res) => {
    try {
      const name = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname.slice(1))
      if (!['GET','HEAD'].includes(req.method) || !allowed.test(name)) throw Error('非测试文件')
      const data = transform(name,await readFile(join(root,name),'utf8'))
      res.writeHead(200,{'Content-Type':mime[extname(name)]+'; charset=utf-8','Cache-Control':'no-store'})
      res.end(data)
    } catch { res.writeHead(404); res.end('Page not found') }
  })
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)})
  return {url:'http://127.0.0.1:'+server.address().port+'/', close:()=>new Promise(done=>server.close(done))}
}
export async function demo(values = {}) {
  mkdirSync(join(root,'output','playwright'),{recursive:true})
  const config = join(root,'output','playwright','fixture.json')
  writeFileSync(config,JSON.stringify(scenarios,null,2)+'\n')
  const server = await serveFixture()
  try { return await review({...values,url:server.url,config,feedback:join(root,'quality','regressions.json')}) }
  finally { await server.close() }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const {values} = parseArgs({options:{out:{type:'string'},browser:{type:'string'},baseline:{type:'string'}}})
  if (!(await demo(values)).report.ok) process.exitCode = 1
}
