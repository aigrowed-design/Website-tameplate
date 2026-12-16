import {escape as e, head, icon, language, fonts, fontNames} from '../core/html.js'
import {visible, channels} from '../core/config.js'

const copy = {
  ru: {back:'К витрине',demo:'Демо · Все данные вымышлены',menu:'Меню',nav:'Разделы',call:'Позвонить',up:'Наверх',zoom:'Увеличить',prev:'Предыдущее фото',next:'Следующее фото',close:'Закрыть',skip:'К содержанию',note:'Это демонстрация. Для связи на сайте клиента здесь откроется приложение. Звонок или сообщение не отправлены.'},
  kk: {back:'Көрмеге',demo:'Демо · Барлық дерек ойдан шығарылған',menu:'Мәзір',nav:'Бөлімдер',call:'Қоңырау шалу',up:'Жоғары',zoom:'Үлкейту',prev:'Алдыңғы фото',next:'Келесі фото',close:'Жабу',skip:'Мазмұнға өту',note:'Бұл үлгі сайт. Клиенттің сайтында байланыс қолданбасы ашылады. Қоңырау шалынған жоқ, хабарлама жіберілмеді.'}
}

export function site(config,lang,root,asset,showcase = false) {
  const {files,brand,colors,typography,images,theme,motion,demo,currency} = config
  const data = config.content[lang]
  const t = copy[lang]
  const sections = visible(config,data)
  const has = id => sections.some(section => section.id === id)
  const first = has('hero') ? 'hero' : sections.find(({id})=>data[id]?.title).id
  const money = new Intl.NumberFormat(lang + '-KZ',{style:'currency',currency,minimumFractionDigits:0})
  const image = key => {
    if (!Object.hasOwn(images,key) || !/\.(?:webp|avif|jpe?g|png)$/i.test(images[key])) throw Error('Missing image: ' + key)
    return asset(images[key])
  }
  const picture = ({image:key,alt}, urgent=false) =>
    `<img src="${image(key)}" alt="${e(alt)}" ${urgent ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  const brandLink = `<a class="brand" href="#top">${config.logo ? `<img src="${image(config.logo)}" alt="${e(brand)}">` : e(brand)}</a>`
  const langs = language(lang,files)
  const demoBar = demo || showcase ? `<aside class="demo-bar">${showcase ? `<a href="${root}${lang === 'ru' ? 'index' : 'kk'}.html">${icon('back')}${t.back}</a>` : ''}${demo ? `<span>${t.demo}</span>` : ''}</aside>` : ''
  const internal = item => has(item.target) ? `<a class="button" href="#${e(item.target)}">${e(item.action)}${icon('arrow')}</a>` : ''
  const heading = (id,item) => {
    const tag = first === id ? 'h1' : 'h2'
    return `<${tag}>${e(item.title)}</${tag}>`
  }
  const nav = (config.navigation || []).filter(id => has(id) && data[id]?.title)
    .map(id => `<a href="#${id}">${e(data[id].nav || data[id].title)}</a>`).join('')
  const contacts = channels(config)
  const contactLinks = demo ? ['whatsapp','telegram','phone'].map((id,i) =>
    `<a class="channel" href="#sample" data-demo>${icon(id)}${['WhatsApp','Telegram',t.call][i]}</a>`).join('') :
    contacts.map(({id,href,label})=>`<a class="channel" href="${e(href)}">${icon(id)}${e(label)}</a>`).join('')
  const renderers = {
    header: () => `${brandLink}${nav ? `<nav aria-label="${t.nav}" id="navigation">${nav}</nav>` : ''}${langs}
      ${nav ? `<button hidden class="menu" aria-expanded="false" aria-controls="navigation" aria-label="${t.menu}">${icon('menu')}${icon('close')}</button>` : ''}`,
    hero: item => `<div class="hero-copy"><p class="label">${e(item.label)}</p>${heading('hero',item)}
      <p>${e(item.text)}</p>${internal(item)}</div>${picture(item,true)}`,
    about: item => `${picture(item)}<div>${heading('about',item)}<p>${e(item.text)}</p></div>`,
    services: item => `<div class="offerings">${item.items.map(({title,text},i) =>
      `<article><span class="index">${String(i+1).padStart(2,'0')}</span><h3>${e(title)}</h3><p>${e(text)}</p></article>`).join('')}</div>`,
    pricing: item => `<dl>${item.items.map(({title,amount})=>{
      if (!Number.isFinite(amount) || amount < 0) throw Error('Invalid price')
      return `<div><dt>${e(title)}</dt><dd>${e(money.format(amount))}</dd></div>`
    }).join('')}</dl>`,
    advantages: item => `<div class="steps">${item.items.map(({title,text}) =>
      `<article><h3>${e(title)}</h3><p>${e(text)}</p></article>`).join('')}</div>`,
    testimonials: item => item.items.map(({text,author}) =>
      `<figure><blockquote>${e(text)}</blockquote><figcaption>${e(author)}</figcaption></figure>`).join(''),
    portfolio: item => `<div class="cases">${item.items.map(work =>
      `<article>${picture(work)}<h3>${e(work.title)}</h3><p>${e(work.text)}</p></article>`).join('')}</div>`,
    gallery: item => `<div class="photos">${item.items.map(photo =>
      `<a href="${image(photo.image)}" aria-label="${t.zoom} · ${e(photo.alt)}">${picture(photo)}${icon('plus')}</a>`).join('')}</div>`,
    faq: item => `<div>${item.items.map(({question,answer}) =>
      `<details name="faq"><summary>${e(question)}${icon('plus')}</summary><p>${e(answer)}</p></details>`).join('')}</div>`,
    cta: item => internal(item),
    contacts: item => `<div><p>${e(item.text)}</p>${contactLinks ? `<div class="channels">${contactLinks}</div>` : ''}
      ${demo ? `<p id="sample">${t.note}</p>` : ''}</div>`,
    footer: item => `<span>© ${e(item.text)}</span><a href="#top">${t.up} ${icon('up')}</a>`
  }
  const render = ({id,layout}) => {
    const tag = ['header','footer'].includes(id) ? id : 'section'
    const item = data[id]
    const title = tag === 'section' && !['hero','about'].includes(id) ? heading(id,item) : ''
    return `<${tag} id="${id}" class="${id}" data-layout="${layout}"><div class="wrap">${title}${renderers[id](item)}</div></${tag}>`
  }
  const style = fonts([typography.body,typography.heading],asset) + `
:root{${Object.entries(colors).map(([key,value])=>'--'+key+':'+value+';').join('')}
--body:${fontNames[typography.body]};--heading:${fontNames[typography.heading]};}`
  const styles = new Set([theme,...sections.map(({layout})=>layout)])
  const metadata = head({lang, files, title:data.seo.title, description:data.seo.description,
    url:config.url, image:data.seo.image && image(data.seo.image), style,
    css:[root+'core/base.css', ...Array.from(styles, name=>root+'themes/'+name+'/style.css')], script:root+'core/site.js'})
  const close = `<button class="close" aria-label="${t.close}">${icon('close')}</button>`
  const popups = (has('gallery') ? `
<dialog class="lightbox" aria-label="${e(data.gallery.title)}">${close}
  <figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>
  <button class="prev" aria-label="${t.prev}">${icon('back')}</button>
  <button class="next" aria-label="${t.next}">${icon('next')}</button></dialog>` : '') +
    (demo && has('contacts') ? `<dialog class="sample" aria-labelledby="channel-name">${close}<h2 id="channel-name"></h2><p>${t.note}</p></dialog>` : '')
  const blocks = [...sections]
  const header = blocks[0]?.id === 'header' ? render(blocks.shift()) : ''
  const footer = blocks.at(-1)?.id === 'footer' ? render(blocks.pop()) : ''
  return metadata + `
<body id="top" class="${theme}" data-motion="${motion}">
<a class="skip" href="#content">${t.skip}</a>
${demoBar}
${header || (!has('header') && langs ? `<div class="wrap standalone">${langs}</div>` : '')}
<main id="content">${blocks.map(render).join('\n')}</main>
${footer}
${popups}
</body>
</html>\n`
}
