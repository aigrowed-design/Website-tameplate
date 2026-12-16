"""Run after npm run build and npm run preview. No external messages or calls."""
import os
import shutil
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

base = os.getenv("BASE_URL", "http://127.0.0.1:8000/")
shots = os.getenv("SCREENSHOTS")
widths = [320, 375, 390, 768, 1024, 1440, 1920, 2560]
projects = ["", "demos/photographer/", "demos/tutor/", "demos/beauty/"]
problems = []
checks = """() => {
  const issues = []
  const all = selector => [...document.querySelectorAll(selector)]
  if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal overflow')
  if (all('h1').length !== 1) issues.push('h1')
  for (const a of all('a[href^="#"]')) {
    if (a.hash && !document.getElementById(a.hash.slice(1))) issues.push(a.hash)
  }
  for (const node of all('h1,h2,h3,p,summary,.caption,article,section,.wrap,header,.button,.brand,nav,dt,dd')) {
    if (node.clientWidth && node.scrollWidth > node.clientWidth + 2) issues.push('overflow ' + node.outerHTML.slice(0,55))
  }
  for (const selector of ['.header .wrap','header:not(.header)','.toolbar','.projects','.photos','.hero .wrap','.steps','.offerings','.cases']) {
    for (const parent of all(selector)) {
      const boxes = [...parent.children].map(n=>n.getBoundingClientRect()).filter(b=>b.width)
      for (const [i,a] of boxes.entries()) {
        for (const b of boxes.slice(i+1)) {
          if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
              Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1) issues.push('overlap: '+selector)
        }
      }
    }
  }
  for (const el of all('h1,h2,h3')) {
    if (!el.offsetWidth) continue
    const text=el.firstChild
    if (!text || text.nodeType!==3) continue
    for (const word of text.data.matchAll(/[а-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ]+/gu)) {
      const r=document.createRange()
      r.setStart(text, word.index)
      r.setEnd(text, word.index+word[0].length)
      if (r.getClientRects().length>1) issues.push('split: '+word[0])
    }
  }
  return issues
}"""

def monitor(page):
    page.set_default_timeout(6000)
    page.on("pageerror", lambda error: problems.append(str(error)))
    page.on("console", lambda msg: problems.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda res: problems.append(res.url) if res.status >= 400 else None)

def check_page(page, path):
    response = page.goto(urljoin(base,path))
    assert response.status == 200
    assert page.locator("html").get_attribute("lang") == ("kk" if "kk.html" in path else "ru")
    page.evaluate("""async () => {
        await Promise.all([...document.images].filter(img=>img.hasAttribute('src')).map(img=>{
          img.loading='eager'
          return img.decode()
        }))
        await document.fonts.ready
    }""")
    for width in widths:
        page.set_viewport_size({"width":width,"height":900})
        page.evaluate("document.fonts.ready")
        for problem in page.evaluate(checks):
            problems.append((path,width,problem))
        if not path.startswith('demos/'):
            page.locator('[data-view="list"]').click()
            for problem in page.evaluate(checks):
                problems.append((path,width,'list',problem))
            page.locator('[data-view="grid"]').click()
        if shots and width in (320,390,768,1440):
            name = path.replace('/','_') + f"-{width}.png"
            page.screenshot(path=Path(shots)/name, full_page=True)
    print('HTTP + 8 widths',path,flush=True)

def interact(page,project):
    page.goto(urljoin(base,project))
    page.locator(".menu").tap()
    assert page.locator("nav").is_visible()
    page.keyboard.press("Escape")
    assert page.locator(".menu").evaluate("el=>el===document.activeElement")
    page.locator(".menu").tap()
    page.locator('nav [href="#pricing"]').tap()
    page.wait_for_url("**/#pricing")
    assert not page.locator('nav').is_visible()
    page.locator("summary").first.focus()
    page.keyboard.press("Enter")
    assert page.locator("details[open]").count()==1
    page.locator(".photos a").first.tap()
    assert page.locator(".lightbox").is_visible()
    page.keyboard.press("ArrowLeft")
    assert page.locator(".lightbox img").get_attribute("alt")==page.locator(".photos img").last.get_attribute("alt")
    page.locator(".next").tap()
    page.keyboard.press("Escape")
    assert page.locator(".photos a").first.evaluate("el=>el===document.activeElement")
    for link in page.locator(".channel").all():
        link.tap()
        assert page.locator(".sample").is_visible()
        page.locator(".sample .close").tap()
    page.locator('.language a').tap()
    page.wait_for_url('**/kk.html')
    page.locator('.demo-bar a').tap()
    page.wait_for_url(urljoin(base,"kk.html"))
    print("Touch + keyboard",project,flush=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or shutil.which("chromium"))
    page = browser.new_page(reduced_motion="reduce")
    monitor(page)
    for project in projects:
        for filename in ["index.html","kk.html"]:
            check_page(page,project+filename)

    mobile = browser.new_page(viewport={"width":375,"height":780},has_touch=True,is_mobile=True,reduced_motion="reduce")
    monitor(mobile)
    mobile.goto(base)
    mobile.locator('.about').tap()
    assert mobile.locator('dialog').is_visible()
    mobile.keyboard.press("Escape")
    mobile.locator(".project").first.tap()
    mobile.wait_for_url("**/photographer/index.html")
    mobile.go_back()
    for project in projects[1:]:
        interact(mobile,project)
    basic = browser.new_page(java_script_enabled=False,viewport={"width":320,"height":720})
    monitor(basic)
    for project in projects:
        basic.goto(urljoin(base,project))
        assert basic.locator('h1').is_visible() and basic.locator('.language a').is_visible()
        if project:
            assert basic.locator('nav').is_visible() and basic.locator('.pricing').is_visible()
            basic.locator('summary').first.click()
            assert basic.locator('details p').first.is_visible()
    browser.close()
for problem in problems:
    print(problem)
assert not problems, f"{len(problems)} issues"
print("Passed: 64 viewport checks, interactions, 4 no-JS pages")
