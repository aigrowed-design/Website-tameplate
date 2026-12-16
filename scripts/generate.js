import {readFileSync, mkdirSync, writeFileSync, realpathSync} from 'node:fs'
import {dirname, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {site} from '../components/site.js'
import {normalize} from '../core/config.js'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const read = path => readFileSync(resolve(root,path))
export const load = path => JSON.parse(readFileSync(path,'utf8'))

export function generate(input, directory = '') {
  const config = normalize(input)
  const output = new Map()
  const prefix = directory ? '../../' : ''
  const assets = realpathSync(resolve(root,'assets')) + sep
  function asset(file) {
    if (typeof file !== 'string' || !/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|avif|jpe?g|png|woff2|txt)$/i.test(file)) {
      throw Error('Invalid asset path: ' + file)
    }
    if (!realpathSync(assets + file).startsWith(assets)) throw Error('Outside assets')
    const path = 'assets/' + file
    if (!output.has(path)) output.set(path,read(path))
    return prefix + path
  }
  for (const [lang,file] of Object.entries(config.files)) {
    output.set(directory + file,site(config,lang,prefix,asset,Boolean(directory)))
  }
  for (const name of [config.theme,...config.sections.map(section=>section.layout)]) {
    const path = 'themes/' + name + '/style.css'
    if (!output.has(path)) output.set(path, read(path))
  }
  for (const path of ['core/base.css','core/site.js']) output.set(path,read(path))
  if (config.url && !directory) {
    const paths = Object.values(config.files).map(file=>new URL(file === 'index.html' ? '' : file, config.url).href.replaceAll('&','&amp;'))
    output.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(url=>'<url><loc>'+url+'</loc></url>').join('\n')}
</urlset>\n`)
  }
  return output
}

export function write(files,dest) {
  for (const [name,content] of files) {
    const path = resolve(dest,name)
    mkdirSync(dirname(path),{recursive:true})
    writeFileSync(path,content)
  }
}
