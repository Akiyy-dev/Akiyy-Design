import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve, relative, sep, isAbsolute } from 'node:path'
import { root, read, tokenFiles, source } from './tokens.mjs'

export const skill = 'skills/akiyy-design'
export const pkg = JSON.parse(read('package.json'))

export function collect(dir, prefix = '') {
  const files = {}
  for (const name of readdirSync(dir).sort()) {
    if (['node_modules','local-tools.json','.DS_Store','Thumbs.db','.git'].includes(name)) continue
    const file = join(dir,name)
    const stat = lstatSync(file)
    if (stat.isSymbolicLink()) throw Error('不打包链接文件 ' + file)
    if (stat.isDirectory()) Object.assign(files,collect(file,prefix + name + '/'))
    else if (stat.isFile()) files[prefix+name] = readFileSync(file)
  }
  return files
}

export function generated() {
  const tokens = tokenFiles()
  const manual = read('DESIGN.md').replace(/^\| ([^|]+) \| (#[A-Fa-f0-9]{6}[^|]*) \| (#[A-Fa-f0-9]{6}[^|]*) \|/gm, (_,roles) => {
    const names = [...roles.matchAll(/`([\w-]+)`/g)].map(a=>a[1])
    if (!names.length) throw Error('颜色表缺少名称')
    const values = i => names.map(n=>source.palette[source.roles[n][i]]).join(' / ')
    return '| '+roles+' | '+values(0)+' | '+values(1)+' |'
  })
  const files = {
    ...tokens,
    'DESIGN.md':manual,
    [skill+'/assets/components.css']:read('components/akiyy.css'),
    [skill+'/references/DESIGN.md']:manual,
    [skill+'/references/regressions.json']:read('quality/regressions.json')
  }
  for (const [file, content] of Object.entries(tokens)) files[skill+'/assets/'+file.split('/')[1]]=content
  // Keep an independently installable, pinned dependency set for the optional runner.
  const dependencies = Object.fromEntries(['axe-core','pixelmatch','playwright','pngjs'].map(n=>[n,pkg.devDependencies[n]]))
  const json = value=>JSON.stringify(value,null,2)+'\n'
  const manifest = {name:'akiyy-design-review',version:pkg.version,private:true,type:'module',engines:pkg.engines,dependencies}
  const { name,version,engines } = manifest
  const packages = {'':{name,version,dependencies,engines}}
  const lock = JSON.parse(read('package-lock.json'))
  for (const [key, item] of Object.entries(lock.packages)) {
    const n = key.split('/').pop()
    if (!Object.hasOwn(dependencies,n) && n !== 'playwright-core' && n !== 'fsevents') continue
    const value = {...item}
    delete value.dev
    packages[key] = value
  }
  files[skill+'/scripts/package.json']=json(manifest)
  files[skill+'/scripts/package-lock.json']=json({name,version,lockfileVersion:3,requires:true,packages})
  return files
}

export function assertInside(base, file) {
  const rel = relative(base, resolve(file))
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith('..'+sep) || resolve(base,rel) !== resolve(file)) throw Error('路径越界 ' + file)
  let cursor = base
  for (const part of rel.split(sep)) {
    cursor = join(cursor,part)
    if (lstatSync(cursor,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('跳过链接路径 ' + cursor)
  }
}

export function stale() {
  return Object.entries(generated()).filter(([k,v])=>!existsSync(resolve(root,k)) || read(k).replaceAll('\r\n','\n')!==v.replaceAll('\r\n','\n')).map(([k])=>k)
}
