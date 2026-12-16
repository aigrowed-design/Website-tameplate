import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,dirname} from 'node:path'
import {generate,load} from '../scripts/generate.js'
import {showcase} from '../components/showcase.js'

const example = (name='photographer') => load('configs/'+name+'.json')

function inspect(html) {
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for (const [,id] of html.matchAll(/ href="#([^"]+)"/g)) assert.ok(ids.includes(id),id)
  assert.equal(html.match(/<h1>/g)?.length,1)
  assert.match(html,/property="og:description"/)
  assert.doesNotMatch(html,/undefined|<form|<blockquote>/)
}

test('three demo projects are bilingual, static and explicitly fictional',()=>{
  for (const slug of ['photographer','beauty','tutor']) {
    const input = example(slug)
    const files = generate(input)
    for (const [lang,file] of [['ru','index.html'],['kk','kk.html']]) {
      const page = files.get(file)
      inspect(page)
      assert.ok(page.includes(input.content[lang].hero.title))
      assert.match(page,/₸/)
      assert.match(page,/class="demo-bar"/)
      assert.doesNotMatch(page,/wa\.me|t\.me\/|tel:|\.\.\//)
      for (const path of files.keys()) {
        if (path.startsWith('assets/')) assert.ok(path.startsWith('assets/'+slug+'/') || path.startsWith('assets/fonts/'))
      }
    }
  }
})

test('each section can disappear, including header and hero',()=>{
  const c = example()
  for (const entry of c.sections) {
    const id = entry.id || entry
    const page = generate({...c,sections:c.sections.filter(val=>val!==entry)}).get('index.html')
    inspect(page)
    assert.ok(!page.includes('id="'+id+'"'))
    if (id==='contacts') assert.doesNotMatch(page,/id="cta"|data-demo/)
    if (id==='header') assert.match(page,/hreflang="kk"/)
  }
})

test('order, layout overrides, empty sections, custom colors, logo and single language',()=>{
  const c = example()
  c.defaultLanguage='kk'
  delete c.content.ru
  c.content.kk.faq.items=[]
  c.sections=['pricing',{id:'services',layout:'forma'},'header','faq','hero']
  c.logo='1'
  c.colors={accent:'#ff8833'}
  c.currency='EUR'
  c.motion='off'
  const files=generate(c)
  const page=files.get('index.html')
  inspect(page)
  assert.ok(page.indexOf('id="pricing"') < page.indexOf('id="services"'))
  assert.match(page,/class="services" data-layout="forma"/)
  assert.match(page,/--accent:#ff8833/)
  assert.match(page,/data-motion="off"/)
  assert.match(page,/alt="NOIR"/)
  assert.match(page,/€/)
  assert.doesNotMatch(page,/id="faq"|class="language"/)
  assert.ok(!files.has('kk.html') && files.has('themes/forma/style.css') && !files.has('themes/aura/style.css'))
})

test('production links, localized canonical, sitemap and escaping',()=>{
  const c=example()
  c.demo=false
  c.brand='A & B <script>alert(0)</script>'
  c.defaultLanguage='kk'
  c.url='https://example.org/site/'
  c.contacts={phone:'+10000000000',whatsapp:'+10000000000',telegram:'example_test',
    social:[{label:'Website',href:'https://example.org/'}]}
  const files=generate(c)
  const page=files.get('ru.html')
  inspect(page)
  for (const url of ['tel:+10000000000','https://wa.me/10000000000','https://t.me/example_test','https://example.org/']) {
    assert.ok(page.includes('href="'+url+'"'))
  }
  assert.match(page,/canonical" href="https:\/\/example.org\/site\/ru.html"/)
  assert.match(page,/A &amp; B &lt;script&gt;/)
  assert.doesNotMatch(page,/class="demo-bar"|data-demo|<script>/)
  assert.match(files.get('sitemap.xml'),/site\/ru.html/)
})

test('invalid config cannot inject scripts, arbitrary CSS or read outside assets',()=>{
  const attacks=[
    c=>c.theme='__proto__',
    c=>c.sections.push('hero'),
    c=>c.images.cover='../README.md',
    c=>c.images.cover='"/><script>',
    c=>c.colors.text='red}</style>',
    c=>c.typography.body='url(https://example.org)',
    c=>c.contacts.social=[{href:'javascript:alert(1)',label:'x'}],
    c=>c.contacts.telegram='../../bad',
    c=>c.contacts.phone='123"',
    c=>c.url='http://example.org/',
    c=>c.content.ru.pricing.items[0].amount=-1
  ]
  for (const change of attacks) {
    const c=example()
    c.demo=false
    change(c)
    assert.throws(()=>generate(c),String(change))
  }
})

test('testimonials escape supplied text and author',()=>{
  const c=example()
  c.sections=['testimonials','hero']
  c.content.ru.testimonials.items=[{text:'<test>',author:'A & B'}]
  assert.match(generate(c).get('index.html'),/<blockquote>&lt;test&gt;<\/blockquote><figcaption>A &amp; B/)
})

test('export CLI creates an isolated copy and refuses overwrite',()=>{
  const dir=mkdtempSync(join(tmpdir(),'qalyp-'))
  const out=join(dir,'client')
  try {
    const run=()=>spawnSync(process.execPath,['scripts/export.js','configs/tutor.json','--theme','AURA','--out',out])
    const first=run()
    assert.equal(first.status,0,first.stderr.toString())
    assert.notEqual(run().status,0)
    assert.ok(existsSync(join(out,'themes/aura/style.css')))
    assert.ok(!existsSync(join(out,'themes/forma')) && !existsSync(join(out,'demos')))
    for (const file of ['index.html','kk.html']) {
      const html=readFileSync(join(out,file),'utf8')
      for (const [,path] of html.matchAll(/(?:src="|href="|url\(")([^"#]+)"/g)) {
        if (!path.startsWith('data:')) assert.ok(existsSync(join(out,path)),path)
      }
    }
  } finally { rmSync(dir,{recursive:true,force:true}) }
})

test('committed HTML matches renderers and all local resources exist',()=>{
  const pages=new Map([['index.html',showcase('ru')],['kk.html',showcase('kk')]])
  for (const name of ['photographer','tutor','beauty']) {
    for (const [path,data] of generate(example(name),'demos/'+name+'/')) {
      if (path.endsWith('.html')) pages.set(path,data)
    }
  }
  for (const [file,expected] of pages) {
    assert.equal(readFileSync(file,'utf8'),expected)
    for (const [,path] of expected.matchAll(/(?:src="|href="|url\(")([^"#]+)"/g)) {
      if (!path.startsWith('data:')) assert.ok(existsSync(resolve(dirname(file),path)),path)
    }
  }
})
