const projects = document.querySelector('.projects')
const toggle = document.querySelector('.toggle')
function setView(view) {
  projects.classList.toggle('list', view === 'list')
  for (const button of toggle.children) {
    button.setAttribute('aria-pressed', button.dataset.view === view)
  }
}
toggle.hidden = false
toggle.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  setView(button.dataset.view)
  try { sessionStorage.setItem('qalypView', button.dataset.view) } catch {}
})
try { setView(sessionStorage.getItem('qalypView') || 'grid') } catch {}

const about = document.querySelector('#about')
const dialog = document.createElement('dialog')
dialog.setAttribute('aria-labelledby', 'about-title')
about.querySelector('h2').id = 'about-title'
document.body.append(dialog)
dialog.append(about)
document.querySelector('.about').onclick = event => {
  event.preventDefault()
  dialog.showModal()
}
about.querySelector('a').onclick = event => {
  event.preventDefault()
  dialog.close()
}
dialog.onclick = event => {
  if (event.target === dialog) dialog.close()
}
