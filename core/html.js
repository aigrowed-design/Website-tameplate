export function escape(value) {
  if (typeof value !== 'string') throw Error('Expected text, received ' + typeof value)
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

const icons = {
  arrow: '<path d="M5 19 19 5M5 5h14v14"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  up: '<path d="M12 21V3m-7 7 7-7 7 7"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  grid: '<path fill="currentColor" stroke="none" d="M2 2h8.5v8.5H2zM13.5 2H22v8.5h-8.5zM2 13.5h8.5V22H2zM13.5 13.5H22V22h-8.5z"/>',
  list: '<path stroke-width="2" d="M2 5h20M2 12h20M2 19h20"/>',
  globe: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.6" ry="10"/><path d="M2 12h20"/>',
  menu: '<path d="M2 8h20M2 16h20"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  plus: '<path d="M3 12h18M12 3v18"/>',
  pin: '<circle cx="12" cy="10" r="3"/><path d="M12 22s8-7 8-12a8 8 0 1 0-16 0c0 5 8 12 8 12Z"/>',
  phone: '<path d="M4 3h4l2 5-3 2c2 4 4 6 7 7l2-3 5 2v4c-1 4-11-1-14-4S0 4 4 3Z"/>',
  whatsapp: '<path d="M4 17a10 10 0 1 1 4 4l-6 1Z"/><path fill="currentColor" stroke="none" d="M8 6h1l1.5 4L9 11c1 2 2 3 4 4l1.5-2 3.5 1.5V16C16 22 3 11 8 6Z"/>',
  telegram: '<path d="m2 11 20-8-4 18-8-6 7-7-10 6Z"/>'
}

export function icon(name) {
  return `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${icons[name]}</svg>`
}

export const fontNames = {
  inter: 'Inter, Arial, sans-serif',
  cormorant: '"Cormorant Garamond", Georgia, serif',
  georgia: 'Georgia, serif',
  arial: 'Arial, sans-serif'
}

export function fonts(names, asset) {
  const result = []
  for (const key of new Set(names)) {
    if (typeof key !== 'string' || !Object.hasOwn(fontNames, key)) throw Error('Unknown font')
    if (!['inter','cormorant'].includes(key)) continue
    const family = key === 'inter' ? 'inter' : 'cormorant-garamond'
    asset('fonts/' + family + '.txt')
    for (const style of key === 'inter' ? ['normal'] : ['normal','italic']) {
      for (const [subset,range] of Object.entries({
        latin:'U+0000-024F,U+2000-20FF,U+2122,U+2190-21FF,U+2212,U+FEFF,U+FFFD',
        cyrillic:'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
        'cyrillic-ext':'U+0460-048F,U+0492-04AF,U+04B2-052F'
      })) {
        const file = asset(`fonts/${family}-${subset}-${key === 'inter' ? 'wght' : '500'}-${style}.woff2`)
        result.push(`@font-face{font-family:${fontNames[key].split(',')[0]};font-style:${style};font-weight:${key === 'inter' ? '100 900' : 500};font-display:swap;src:url("${file}") format("woff2");unicode-range:${range}}`)
      }
    }
  }
  return result.join('\n')
}

export function language(lang, files) {
  if (Object.keys(files).length < 2) return ''
  return `<div class="language">${icon('globe')}${['ru','kk'].map(code => {
    const label = code === 'ru' ? 'RU' : 'KZ'
    return code === lang ? `<span aria-current="page">${label}</span>` :
      `<a href="${files[code]}" hreflang="${code}" lang="${code}" aria-label="${label} · ${code === 'ru' ? 'Русский' : 'Қазақша'}">${label}</a>`
  }).join('<i></i>')}</div>`
}

export function head({lang, files, title, description, image, url, style, css, script}) {
  const page = code => url ? new URL(files[code] === 'index.html' ? '' : files[code], url).href : files[code]
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%23191919'/%3E%3Cpath stroke='white' stroke-width='3' d='M9 23 23 9M9 9H23V23' fill='none'/%3E%3C/svg%3E">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'kk' ? 'kk_KZ' : 'ru_KZ'}">
<meta property="og:description" content="${escape(description)}">
${image ? `<meta property="og:image" content="${escape(url ? new URL(image,url).href : image)}">` : ''}
${url ? `<link rel="canonical" href="${escape(page(lang))}"><meta property="og:url" content="${escape(page(lang))}">` : ''}
${Object.keys(url ? files : {}).map(code => `<link rel="alternate" hreflang="${code}" href="${escape(page(code))}">`).join('\n')}
<style>${style}</style>
${css.map(file => `<link rel="stylesheet" href="${file}">`).join('\n')}
<script defer src="${script}"></script>
</head>`
}
