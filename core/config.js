export const themes = {
  noir: ['#101012','#202024','#C4A477','#F5F2EA','cormorant'],
  forma: ['#FFFFFF','#F0F3F7','#3158D9','#182338','inter'],
  aura: ['#F5EFE6','#DDCCB8','#747F65','#302B25','cormorant']
}
const ids = ['header','hero','about','services','pricing','advantages','portfolio','gallery','testimonials','faq','contacts','cta','footer']
const collections = ['services','pricing','advantages','portfolio','gallery','testimonials','faq']

export function normalize(config) {
  const {theme, defaultLanguage, content, currency, motion = 'subtle', demo = false} = config
  if (typeof theme !== 'string' || !Object.hasOwn(themes, theme)) throw Error('Unknown theme')
  if (!['off','subtle','full'].includes(motion) || typeof demo !== 'boolean') throw Error('Invalid motion or demo')
  if (!/^[A-Z]{3}$/.test(currency)) throw Error('Invalid currency')
  if (typeof defaultLanguage !== 'string' || !Object.hasOwn(content, defaultLanguage)) throw Error('Missing default language')
  const files = {}
  for (const lang of Object.keys(content)) {
    if (!['ru','kk'].includes(lang)) throw Error('Unsupported language')
    files[lang] = lang === defaultLanguage ? 'index.html' : lang + '.html'
  }
  if (config.url) {
    const url = new URL(config.url)
    if (url.protocol !== 'https:' || url.search || url.hash || url.username || url.password || !config.url.endsWith('/')) {
      throw Error('Expected an HTTPS base URL ending in /')
    }
  }
  const [background,surface,accent,text,heading] = themes[theme]
  const colors = {background,surface,accent,text,...config.colors}
  for (const [key,value] of Object.entries(colors)) {
    if (!['background','surface','accent','text'].includes(key) || typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
      throw Error('Invalid palette')
    }
  }
  const typography = {heading,body:'inter',...config.typography}
  const seen = new Set()
  const sections = config.sections.map(entry => {
    const {id,layout=theme,enabled=true} = typeof entry === 'string' ? {id:entry} : entry
    if (!ids.includes(id) || seen.has(id) || typeof layout !== 'string' || !Object.hasOwn(themes,layout) || typeof enabled !== 'boolean') {
      throw Error('Invalid or duplicate section: ' + id)
    }
    seen.add(id)
    return {id,layout,enabled}
  }).filter(section => section.enabled)
  return {...config, colors, typography, files, motion, demo, sections}
}

export function visible(config, data) {
  const sections = config.sections.filter(({id}) => {
    if (id === 'header') return true
    if (!data[id]) return false
    if (collections.includes(id)) {
      if (!Array.isArray(data[id].items)) throw Error('Expected items for ' + id)
      return data[id].items.length > 0
    }
    return true
  })
  const active = sections.filter(({id}) => id !== 'cta' || sections.some(s => s.id === data.cta.target && s.id !== 'cta'))
  if (!active.some(({id}) => data[id]?.title)) throw Error('Page needs a title')
  return active
}

export function channels({demo,contacts = {}}) {
  if (demo) return []
  const result = []
  for (const id of ['phone','whatsapp','telegram']) {
    const value = contacts[id]
    if (!value) continue
    if (typeof value !== 'string' || !(id === 'telegram' ? /^[a-z][a-z0-9_]{4,31}$/i : /^\+[1-9]\d{7,14}$/).test(value)) {
      throw Error('Invalid ' + id)
    }
    const urls = {phone:'tel:' + value,whatsapp:'https://wa.me/' + value.slice(1),telegram:'https://t.me/' + value}
    result.push({id,label:{phone:value,whatsapp:'WhatsApp',telegram:'Telegram'}[id],href:urls[id]})
  }
  for (const {label,href} of contacts.social || []) {
    const url = new URL(href)
    if (url.protocol !== 'https:' || url.username || url.password) throw Error('Invalid social URL')
    result.push({id:'arrow',label,href:url.href})
  }
  return result
}
