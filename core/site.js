const menu = document.querySelector('.menu')
if (menu) {
  const nav = document.querySelector('#navigation')
  const header = menu.closest('header')
  menu.hidden = false
  function setMenu(open) {
    menu.setAttribute('aria-expanded', open)
    header.classList.toggle('expanded', open)
  }
  menu.onclick = () => {
    const open = !header.classList.contains('expanded')
    setMenu(open)
    if (open) nav.querySelector('a').focus({preventScroll:true})
  }
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      setMenu(false)
      menu.focus()
    }
  })
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false)
  })
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}
for (const link of document.querySelectorAll('[data-demo]')) {
  link.onclick = event => {
    event.preventDefault()
    document.querySelector('#channel-name').textContent = link.textContent
    document.querySelector('.sample').showModal()
  }
}
const box = document.querySelector('.lightbox')
if (box) {
  const photos = Array.from(document.querySelectorAll('.photos a'))
  let index
  function show(i) {
    index = (i + photos.length) % photos.length
    const img = box.querySelector('img')
    img.src = photos[index].href
    img.alt = photos[index].querySelector('img').alt
    box.querySelector('figcaption').textContent = img.alt
  }
  photos.forEach((photo,i) => {
    photo.onclick = event => {
      event.preventDefault()
      show(i)
      box.showModal()
    }
  })
  for (const [direction,step] of [['prev',-1],['next',1]]) {
    const button = box.querySelector('.'+direction)
    button.hidden = photos.length < 2
    button.onclick = () => show(index + step)
  }
  box.onkeydown = event => {
    if (event.key === 'ArrowRight') show(index + 1)
    if (event.key === 'ArrowLeft') show(index - 1)
  }
}
const motion = document.body.dataset.motion
if (motion !== 'off' && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue
      target.classList.add('enter')
      observer.unobserve(target)
    }
  })
  for (const section of document.querySelectorAll('main section')) observer.observe(section)
}
