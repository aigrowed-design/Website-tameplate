import {resolve} from 'node:path'
import {rmSync} from 'node:fs'
import {root,generate,write,load,read} from './generate.js'
import {showcase} from '../components/showcase.js'

const output = new Map()
for (const slug of ['photographer','tutor','beauty']) {
  const project = generate(load(resolve(root,'configs',slug+'.json')), 'demos/'+slug+'/')
  for (const [file,content] of project) output.set(file,content)
}
output.set('index.html',showcase('ru', path => output.set(path,read(path))))
output.set('kk.html',showcase('kk'))
for (const file of ['core/showcase.css','core/showcase.js']) output.set(file,read(file))
for (const [name,content] of output) {
  if (name.endsWith('.html')) write([[name,content]],root)
}
const dest = resolve(root,'dist')
rmSync(dest,{recursive:true,force:true})
write(output,dest)
console.log('Showcase + 3 demos → dist/')
