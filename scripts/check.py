"""Browser regression test. Run against a local HTTP server with the original demos."""
import os
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
output = Path(sys.argv[2]) if len(sys.argv) > 2 else None
errors = []


def inspect(page):
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)


def layout(page, width, name):
    page.set_viewport_size({"width": width, "height": max(680, min(1400, round(width * .625)))})
    page.evaluate("document.fonts.ready")
    issues = page.evaluate("""() => {
      const issues = [];
      if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
      if (document.querySelectorAll('h1').length !== 1) issues.push('h1');
      for (const a of document.querySelectorAll('a[href^="#"]'))
        if (!document.getElementById(a.hash.slice(1))) issues.push(a.hash);
      for (const el of document.querySelectorAll('a,button,select,summary,h1,h2,.intro,.copy,.bar')) {
        if (!el.offsetWidth) continue;
        const rect = el.getBoundingClientRect();
        if (rect.left < -1 || rect.right > innerWidth + 1) issues.push(el.outerHTML.slice(0,95));
      }
      return issues;
    }""")
    if issues:
        errors.append((name, width, issues))


def capture(page, filename):
    if output:
        output.mkdir(exist_ok=True, parents=True)
        page.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')")
        page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
        page.screenshot(path=output / filename, full_page=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which("chromium"))
    page = browser.new_page(reduced_motion="reduce")
    page.set_default_timeout(3500)
    inspect(page)
    page.goto(url)
    layout(page, 1440, 'default')
    capture(page, 'desktop.png')
    page.locator('.hero .round').last.click()
    assert page.locator('.counter span').first.text_content() == '02'
    page.locator('.hero .round').first.click()
    page.locator('.thumb').last.click()
    assert page.locator('.counter span').first.text_content() == '03'
    for i, total in [(1, 3), (2, 2), (3, 1), (0, 6)]:
        page.locator('.filters button').nth(i).click()
        assert page.locator('.tile').count() == total
    page.locator('.tile').first.press('Enter')
    page.keyboard.press('ArrowRight')
    assert '02 / 06' in page.locator('.caption').text_content()
    page.locator('.viewer .round').first.click()
    assert '01 / 06' in page.locator('.caption').text_content()
    page.keyboard.press('Escape')
    assert page.evaluate("document.activeElement.matches('.tile')")
    page.locator('.reviews .round').first.click()
    assert page.locator('figcaption').text_content() == 'София'
    page.locator('.reviews .round').last.click()
    for summary in page.locator('summary').all():
        summary.press('Enter')
        assert summary.evaluate('el => el.parentElement.open')
        summary.press('Space')
    for channel in page.locator('.channels button').all():
        channel.click()
        assert page.locator('dialog[open] .note').count() == 1
        page.locator('dialog .tool').click()
    page.locator('footer a').click()
    page.locator('.hero .cta').click()
    assert page.url.endswith('#contacts')
    page.go_back()
    page.locator('.secondary').first.click()
    assert page.url.endswith('#portfolio')
    page.locator('.tools button').first.click()
    page.reload()
    assert page.locator('html').get_attribute('data-theme') == 'dark'
    page.locator('.tools button').first.click()
    page.select_option('select', 'kk')
    assert page.locator('html').get_attribute('lang') == 'kk'
    page.select_option('select', 'ru')
    for i, name in enumerate(['Minimal', 'Luxury', 'Corporate', 'Soft', 'Creative']):
        page.locator('.settings').click()
        page.locator('.choices').last.locator('button').nth(i).click()
        assert page.locator('html').get_attribute('data-preset') == name
    for i, name in enumerate(['Алина', 'Айдана', 'Данияр']):
        page.locator('.settings').click()
        page.locator('.choices').first.locator('button').nth(i).click()
        assert name in page.locator('h1').text_content()

    for profile in ['photographer', 'tutor', 'repair']:
        for preset in ['Minimal','Luxury','Corporate','Soft','Creative']:
            for lang in ['ru','kk']:
                query = f'?profile={profile}&preset={preset}&lang={lang}'
                page.goto(url + query)
                for width in [320, 390, 480, 760, 768, 1024, 1100, 1440, 1920, 2560]:
                    layout(page, width, query)
                page.locator('.tools button').first.click()
                layout(page, 360, query + ' opposite theme')
    mobile = browser.new_page(has_touch=True, is_mobile=True, viewport={'width':390,'height':844}, reduced_motion="reduce")
    inspect(mobile)
    mobile.goto(url)
    capture(mobile, 'mobile.png')
    mobile.tap('.menu')
    mobile.tap('.drawer a[href="#services"]')
    assert mobile.url.endswith('#services')
    mobile.wait_for_selector('.quick', state='visible')
    mobile.tap('.quick')
    assert mobile.url.endswith('#contacts')
    mobile.tap('.tile')
    mobile.tap('dialog .tool')
    mobile.tap('.hero .round:last-child')
    assert mobile.locator('.counter span').first.text_content() == '02'
    mobile.close()

    # Intercept a local script response in memory. Never edit the user's configuration.
    variants = [
        "SITE.hidden=['about','contacts','portfolio','services'];",
        "SITE.hidden=['hero','footer']; SITE.order.reverse();",
        "SITE.order=['faq','nav','hero','contacts','about','reviews'];",
        "SITE.hidden=['nav'];SITE.style.motion=0;",
        "SITE.demo=false; SITE.profiles.photographer.name='<b>unsafe</b>'; SITE.profiles.photographer.contacts.socials=[{name:'x',url:'javascript:alert(1)'},{name:'test',url:'https://example.com/'}];"
    ]
    for index, variant in enumerate(variants):
        def override(route):
            response = route.fetch()
            route.fulfill(response=response, body=response.text() + '\n' + variant)
        page.route('**/js/config.js', override)
        page.goto(url)
        layout(page, 320, variant)
        layout(page, 1366, variant)
        assert page.evaluate("""() => SITE.order.filter(k=>!SITE.hidden.includes(k)).join() ===
          [...document.querySelectorAll('section,header,footer')].map(el=>el.id).join()""")
        if index == 4:
            assert not page.locator('h1 b, .settings, a[href^="javascript:"]').count()
            hrefs = page.locator('.channels a').evaluate_all('nodes=>nodes.map(el=>el.href)')
            assert hrefs == ['https://wa.me/70000000000', 'https://t.me/demo_example', 'tel:+70000000000', 'mailto:demo@example.com', 'https://example.com/']
        page.unroute('**/js/config.js')
    browser.close()
assert not errors, errors[:10]
print('OK: controls, navigation, touch, keyboard, 330 layouts, section variants, links and DOM safety')
