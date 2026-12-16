import {fonts, head, icon, language} from '../core/html.js'

const projects = [
  ['photographer', 'NOIR', 'Premium', 'Фотограф', 'Фотограф'],
  ['tutor', 'Forma', 'Business', 'Репетитор', 'Репетитор'],
  ['beauty', 'Aura', 'Lifestyle', 'Мастер красоты', 'Сұлулық шебері']
]
const logo = `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true" fill="currentColor">
  ${Array.from({length:12},(_,i)=>`<path transform="rotate(${30*i} 20 20)" d="M17.6 0h4.8v14h-4.8z"/>`).join('')}</svg>Qalyp`
const forma = '<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="M0 40V26L26 0h14zm0-20V6l6-6h14zm6 20 20-20h14L20 40Z"/></svg>'

export function showcase(lang, include = () => {}) {
  const asset = file => {
    const path = 'assets/' + file
    include(path)
    return path
  }
  const t = (ru, kk) => lang === 'ru' ? ru : kk
  const title = t('Витрина сайтов','Сайттар көрмесі')
  const description = t('Три примера сайтов-визиток для специалистов в Казахстане. Выберите проект, чтобы посмотреть сайт целиком.',
    'Қазақстандағы мамандарға арналған визитка сайттарының үш үлгісі. Сайтты толық көру үшін жобаны таңдаңыз.')
  const files = {ru:'index.html', kk:'kk.html'}
  const about = t('О проекте','Жоба туралы')
  return head({lang, files, title: title + ' — Qalyp', description, image:'assets/photographer/cover.webp',
    style: fonts(['inter','cormorant'], asset),
    css:['core/showcase.css'], script:'core/showcase.js'}) + `
<body>
<header>
  <div class="wordmark">${logo}</div>
  <a class="about" href="#about">${about}</a>
  ${language(lang, files)}
</header>
<main>
  <div class="toolbar">
    <h1>${title}<sup>(03)</sup></h1>
    <div class="toggle" hidden>
      <button type="button" aria-label="${t('Сетка','Тор')}" aria-pressed="true" data-view="grid">${icon('grid')}</button>
      <button type="button" aria-label="${t('Список','Тізім')}" aria-pressed="false" data-view="list">${icon('list')}</button>
    </div>
  </div>
  <div class="projects">
${projects.map(([slug,name,style,ru,kk],i)=>`
    <a class="project ${slug}" href="demos/${slug}/${files[lang]}">
      <div class="poster">
        <img src="${asset(slug + '/cover.webp')}" width="623" height="834" alt="" ${i ? '' : 'fetchpriority="high"'}>
        <span class="logotype">${i === 1 ? forma : ''}${name}</span>
      </div>
      <div class="caption"><h2>${t(ru,kk)}</h2><span>${style}</span></div>
      <span class="open">${icon('arrow')}</span>
    </a>`).join('')}
  </div>
</main>
<footer><span>© 2026 Qalyp</span><span>${icon('pin')}${t('Казахстан','Қазақстан')}</span></footer>
<div id="about">
  <h2>${about}</h2><p>${description}</p>
  <p>${t('В каждом проекте есть версии на русском и казахском языках. Имена, услуги, цены и контакты вымышлены. Иллюстрации созданы с помощью ИИ.','Әр жобаның қазақша және орысша нұсқасы бар. Есімдер, қызметтер, бағалар мен байланыс деректері ойдан шығарылған. Суреттер жасанды интеллект арқылы жасалған.')}</p>
  <a href="#">${t('Закрыть','Жабу')} ${icon('close')}</a>
</div>
</body>
</html>\n`
}
