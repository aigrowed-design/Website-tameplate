import {parseArgs} from 'node:util'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {load,generate,write} from './generate.js'

const {positionals,values} = parseArgs({allowPositionals:true, options:{theme:{type:'string'},out:{type:'string'}}})
if (positionals.length !== 1 || !values.out) {
  throw Error('npm run export -- configs/client.json --theme noir --out exports/client')
}
const config = load(positionals[0])
if (values.theme) config.theme = values.theme.toLowerCase()
const files = generate(config)
const out = resolve(values.out)
mkdirSync(resolve(out,'..'),{recursive:true})
mkdirSync(out)
write(files,out)
console.log(`${files.size} files → ${out}`)
if (config.demo) console.warn('Demo mode: contact actions are examples only.')
