(() => {
  'use strict';
  const cfg = globalThis.SITE;
  const root = document.documentElement;
  const site = document.getElementById('site');
  const modal = document.getElementById('modal');
  const presets = ['Minimal', 'Luxury', 'Corporate', 'Soft', 'Creative'];
  const langs = cfg.languages.filter(code => ['ru', 'kk'].includes(code));
  const query = new URLSearchParams(location.search);
  const stored = key => {
    try { return localStorage.getItem('visit:' + cfg.profile + ':' + key); } catch { return null; }
  };
  const remember = (key, value) => {
    try { localStorage.setItem('visit:' + cfg.profile + ':' + key, value); } catch { /* private browsing */ }
  };
  let profileId = cfg.demo && Object.hasOwn(cfg.profiles, query.get('profile')) ? query.get('profile') : cfg.profile;
  let data = cfg.profiles[profileId];
  let lang = [query.get('lang'), stored('lang'), cfg.language, ...langs].find(v => langs.includes(v)) || 'ru';
  let preset = [cfg.demo && query.get('preset'), cfg.preset, data.preset, 'Minimal'].find(v => presets.includes(v));
  const defaultTheme = () => cfg.theme || (preset === 'Luxury' ? 'dark' : 'light');
  let theme = stored('theme') || defaultTheme();
  let order, observer, quickEvents, slide = 0, review = 0, filter = 0;
  const tr = value => typeof value === 'string' ? value : value?.[lang] ?? value?.ru ?? '';
  const ui = key => tr(data.ui?.[key] ?? cfg.ui[key]);
  const pad = number => String(number).padStart(2, '0');

  // Text is always a text node. No HTML is parsed from configuration.
  function el(tag, cls, ...children) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...children.filter(item => item != null && item !== false));
    return node;
  }
  function label(node, name) {
    node.setAttribute('aria-label', name);
    return node;
  }
  const paths = {
    next: 'M2 12h19m-7-7 7 7-7 7', prev: 'M22 12H3m7-7-7 7 7 7',
    out: 'M5 19 19 5M6 5h13v13', down: 'M12 2v19m-7-7 7 7 7-7',
    top: 'M12 22V3m-7 7 7-7 7 7', close: 'M5 5l14 14M19 5 5 19',
    menu: 'M2 8h20M2 16h20', chevron: 'm5 9 7 7 7-7', plus: 'M2 12h20M12 2v20',
    dark: 'M21 14A9.3 9.3 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z',
    light: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M4 20l1.6-1.6M18.4 5.6 20 4',
    settings: 'M2 7h4m6 0h10M2 17h10m6 0h4M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm6 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }
  function button(cls, action, ...content) {
    const node = el('button', cls, ...content);
    node.type = 'button';
    node.onclick = action;
    return node;
  }
  function control(key, action, cls = 'tool') {
    const node = label(button(cls, action, icon(key)), ui(key));
    node.title = ui(key);
    return node;
  }
  function link(href, cls, ...children) {
    const node = el('a', cls, ...children);
    node.href = href;
    return node;
  }
  function safeURL(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value, document.baseURI);
      if (['http:', 'https:'].includes(url.protocol) ||
          (location.protocol === 'file:' && url.protocol === 'file:' && !url.host)) return url.href;
    } catch { /* Skip invalid URLs. */ }
    return '';
  }
  function photo(item, eager = false, alt = tr(item.alt)) {
    const img = el('img');
    img.alt = alt;
    img.width = item.width || 800;
    img.height = item.height || 1000;
    img.loading = eager ? 'eager' : 'lazy';
    if (eager) img.fetchPriority = 'high';
    img.style.objectPosition = item.focus || 'center';
    const url = safeURL(item.src);
    if (url) img.src = url;
    return img;
  }
  function stamp() {
    const logo = data.logo || {};
    const src = safeURL(logo.src);
    return label(link('#top', 'brand' + (logo.signature && !src ? ' signature' : ''),
      src ? photo({ src }, false, '') : tr(logo.text || data.name)), tr(logo.text || data.name));
  }
  const close = () => modal.close();
  function show(title, cls, ...body) {
    modal.className = cls;
    const heading = el('h2', '', title);
    heading.id = 'dialog-title';
    modal.replaceChildren(el('div', 'dialog-head', heading, control('close', close)), ...body);
    modal.showModal();
  }
  modal.onclick = event => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  };
  function choose(title, options, value, renderLabel, select) {
    return el('div', 'choices', el('h3', '', title), ...options.map(key => {
      const node = button('choice', () => { close(); select(key); }, renderLabel(key));
      node.setAttribute('aria-pressed', key === value);
      return node;
    }));
  }
  function switchDesign(id, style) {
    profileId = id;
    data = cfg.profiles[id];
    preset = style;
    theme = defaultTheme();
    remember('theme', theme);
    slide = review = filter = 0;
    query.set('profile', id);
    query.set('preset', preset);
    updateAddress('');
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
    site.querySelector('.settings')?.focus({ preventScroll: true });
  }
  function updateAddress(hash) {
    if (location.protocol !== 'file:') history.replaceState(null, '', '?' + query + hash);
  }
  function settings() {
    show(ui('settings'), 'panel',
      choose(ui('profile'), Object.keys(cfg.profiles), profileId, id => tr(cfg.profiles[id].label),
        id => switchDesign(id, cfg.profiles[id].preset)),
      choose(ui('preset'), presets, preset, name => name, name => switchDesign(profileId, name)),
      el('p', 'note', ui('notice')));
  }
  function tools() {
    const box = el('div', 'tools');
    if (langs.length > 1) {
      const language = label(el('select'), ui('lang'));
      for (const code of langs) language.add(new Option(code === 'kk' ? 'KZ' : 'RU', code));
      language.value = lang;
      language.onchange = () => {
        lang = language.value;
        remember('lang', lang);
        query.set('lang', lang);
        updateAddress(location.hash);
        render();
        site.querySelector('select')?.focus({ preventScroll: true });
      };
      box.append(el('div', 'language', language, icon('chevron')));
    }
    const toggle = control(theme === 'light' ? 'dark' : 'light', () => {
      theme = theme === 'light' ? 'dark' : 'light';
      remember('theme', theme);
      stylePage();
      const key = theme === 'light' ? 'dark' : 'light';
      toggle.replaceChildren(icon(key));
      label(toggle, ui(key));
      toggle.title = ui(key);
    });
    box.append(toggle);
    if (cfg.demo) box.append(control('settings', settings, 'tool settings'));
    return box;
  }
  function navigation() {
    const links = () => order.filter(key => cfg.menu.includes(key)).map(key => {
      const node = link('#' + key, '', ui(key));
      node.onclick = close;
      return node;
    });
    const nav = label(el('nav', 'desktop', ...links()), ui('nav'));
    const menu = control('menu', () => show(ui('menu'), 'drawer', el('nav', '', ...links())), 'tool menu');
    const actions = tools();
    if (nav.childElementCount) actions.append(menu);
    return el('header', 'header', el('div', 'wrap bar', stamp(), nav, actions));
  }
  function swipe(node, move) {
    let start;
    node.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    node.addEventListener('touchend', e => {
      if (!start) return;
      const dx = start.clientX - e.changedTouches[0].clientX;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(start.clientY - e.changedTouches[0].clientY)) move(Math.sign(dx));
      start = null;
    });
  }
  function arrows(move) {
    const group = el('div', 'arrows', control('prev', () => move(-1), 'round'), control('next', () => move(1), 'round'));
    group.onkeydown = event => {
      if (event.key === 'ArrowLeft') move(-1);
      if (event.key === 'ArrowRight') move(1);
    };
    return group;
  }
  function hero() {
    const info = data.hero;
    const slides = info.slides;
    const stage = el('div', 'stage');
    const actions = el('div', 'actions');
    if (order.includes('contacts')) actions.append(link('#contacts', 'cta', tr(info.action), icon('out')));
    if (order.includes('portfolio')) actions.append(link('#portfolio', 'secondary', ui('see'), icon('down')));
    const copy = el('div', 'copy', el('p', 'kicker', tr(info.kicker)), el('h1', '', tr(info.title || data.name)),
      el('p', 'intro', tr(info.description)), actions);
    const body = el('div', 'wrap hero-body', copy);
    const split = ['Corporate', 'Soft', 'Creative'].includes(preset);
    const section = el('section', split ? 'hero split' : 'hero', stage, body);
    const thumbs = el('div', 'thumbs');
    const count = el('span', '', pad(slide + 1));
    count.setAttribute('aria-live', 'polite');
    const bar = el('i');
    function draw() {
      const current = slides[slide];
      stage.classList.toggle('bright', Boolean(current.bright));
      const picture = el('picture');
      picture.style.setProperty('--mobile-focus', current.mobileFocus || current.focus || 'center');
      if (safeURL(current.mobile)) {
        const source = el('source');
        source.media = '(max-width: 650px)';
        source.srcset = safeURL(current.mobile);
        picture.append(source);
      }
      const img = photo({ ...current, src: '' }, true);
      picture.append(img);
      const src = safeURL(current.src);
      if (src) img.src = src;
      stage.append(picture);
      if (stage.childElementCount > 1) {
        const previous = picture.previousElementSibling;
        while (previous.previousElementSibling) previous.previousElementSibling.remove();
        previous.setAttribute('aria-hidden', 'true');
        const ready = () => {
          picture.classList.add('incoming');
          setTimeout(() => previous.remove(), 700);
        };
        if (img.complete) ready();
        else img.onload = img.onerror = ready;
      }
      count.textContent = pad(slide + 1);
      bar.style.width = ((slide + 1) / slides.length * 100) + '%';
      Array.from(thumbs.children).forEach((btn, i) => btn.setAttribute('aria-pressed', i === slide));
    }
    if (slides.length > 1) {
      const move = step => { slide = (slide + step + slides.length) % slides.length; draw(); };
      slides.forEach((item, i) => thumbs.append(label(button('thumb', () => move(i - slide),
        photo({ ...item, src: item.thumb || item.src }, false, '')), tr(item.alt))));
      const counter = el('div', 'counter', count, el('span', 'track', bar), pad(slides.length));
      body.append(el('div', 'slide-controls', arrows(move), counter, thumbs));
      swipe(section, move);
    }
    draw();
    return section;
  }
  function viewer(items, index) {
    const frame = el('div', 'frame');
    const caption = el('p', 'caption');
    caption.setAttribute('aria-live', 'polite');
    const move = step => {
      index = (index + step + items.length) % items.length;
      const item = items[index][1];
      frame.replaceChildren(photo(item, true));
      caption.textContent = pad(index + 1) + ' / ' + pad(items.length) + '  ·  ' + tr(item.alt);
    };
    move(0);
    show(ui('portfolio'), 'viewer', frame, el('div', 'viewer-bottom', caption, items.length > 1 && arrows(move)));
    modal.onkeydown = event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        if (!event.target.closest('.arrows')) move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    modal.onclose = () => { modal.onkeydown = null; };
    swipe(frame, move);
  }
  function block(cls, ...children) {
    return el('section', 'block ' + cls, el('div', 'wrap', ...children));
  }
  const heading = key => el('h2', '', ui(key));
  function portfolio() {
    const categories = [...new Set(data.portfolio.map(row => tr(row[0])).filter(Boolean))];
    const tabs = el('div', 'filters');
    const grid = el('div', 'grid');
    function populate() {
      const items = data.portfolio.filter(([category]) => !filter || tr(category) === categories[filter - 1]);
      grid.replaceChildren(...items.map(([, item], i) =>
        button('tile', () => viewer(items, i), photo(item), icon('out'))));
      Array.from(tabs.children).forEach((btn, i) => btn.setAttribute('aria-pressed', i === filter));
    }
    if (categories.length > 1) {
      [ui('all'), ...categories].forEach((text, i) => tabs.append(button('', () => { filter = i; populate(); }, text)));
    }
    populate();
    return block('gallery', el('div', 'gallery-head', heading('portfolio'), tabs), grid);
  }
  function about() {
    const info = data.about;
    const content = el('div', 'bio', el('h2', '', tr(info.heading)), el('p', '', tr(info.text)));
    if (order.includes('services')) content.append(link('#services', 'secondary', ui('pricing'), icon('down')));
    return block('about', info.image && photo(info.image), content);
  }
  function services() {
    return block('services', heading('pricing'), el('ul', 'rates', ...data.services.map(([title, desc, price]) =>
      el('li', '', el('h3', '', tr(title)), el('p', '', tr(desc)), el('strong', '', tr(price))))));
  }
  function benefits() {
    return block('benefits', heading('benefits'), el('ol', '', ...data.benefits.map(([title, text], i) =>
      el('li', '', el('span', '', pad(i + 1)), el('h3', '', tr(title)), el('p', '', tr(text))))));
  }
  function reviews() {
    const content = el('figure');
    content.setAttribute('aria-live', 'polite');
    function move(step) {
      review = (review + step + data.reviews.length) % data.reviews.length;
      const [quote, name] = data.reviews[review];
      content.replaceChildren(el('blockquote', '', '«' + tr(quote) + '»'), el('figcaption', '', tr(name)));
    }
    move(0);
    swipe(content, move);
    return block('reviews', heading('reviews'), cfg.demo && el('p', 'note', ui('example')),
      content, data.reviews.length > 1 && arrows(move));
  }
  function faq() {
    return block('faq', heading('questions'), el('div', 'questions', ...data.faq.map(([q, a]) =>
      el('details', '', el('summary', '', tr(q), icon('plus')), el('p', '', tr(a))))));
  }
  function contacts() {
    const c = data.contacts;
    const channels = el('div', 'channels');
    function add(title, value, href, cls = 'cta') {
      if (!value || !href) return;
      const children = [title, icon('out')];
      if (cfg.demo) {
        channels.append(button(cls, () => show(title, 'panel', el('p', '', value), el('p', 'note', ui('offline'))), ...children));
      } else {
        channels.append(link(href, cls, ...children));
      }
    }
    const phone = value => {
      const clean = value?.replace(/[ ()-]/g, '') || '';
      return /^\+?[1-9]\d{6,14}$/.test(clean) ? clean.replace('+', '') : '';
    };
    const wa = phone(c.whatsapp), tel = phone(c.phone), tg = c.telegram?.replace(/^@/, '');
    if (wa) add('WhatsApp', c.whatsapp, 'https://wa.me/' + wa);
    if (/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(tg || '')) add('Telegram', '@' + tg, 'https://t.me/' + tg);
    if (tel) add(ui('call'), c.phone, 'tel:+' + tel);
    if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(c.email)) add(c.email, c.email, 'mailto:' + c.email, 'secondary');
    for (const social of c.socials || []) {
      const href = safeURL(social.url);
      if (href.startsWith('https://')) add(tr(social.name), href, href, 'secondary');
    }
    return block('contacts', el('h2', '', tr(c.heading)), el('p', '', tr(c.text)),
      cfg.demo && el('p', 'note', ui('notice')), channels);
  }
  function footer() {
    return el('footer', '', el('div', 'wrap', el('span', '', '© ' + new Date().getFullYear() + ' ' + tr(data.name)),
      cfg.demo && el('span', 'note', ui('notice')), link('#top', '', ui('top'), icon('top'))));
  }
  function stylePage() {
    root.dataset.preset = preset;
    root.dataset.theme = theme;
    const style = cfg.style;
    for (const key of ['bg', 'ink', 'muted', 'panel', 'accent', 'onAccent']) {
      const color = style[theme]?.[key];
      root.style.setProperty('--' + key, CSS.supports('color', color) ? color : '');
    }
    for (const key of ['heading', 'body']) root.style.setProperty('--' + key, style[key]);
    if (Number.isFinite(style.radius)) root.style.setProperty('--radius', Math.max(0, style.radius) + 'px');
    root.style.setProperty('--motion', Math.max(0, Math.min(2, style.motion)));
    root.dataset.still = style.motion === 0;
  }
  function metadata() {
    root.lang = lang;
    const seo = cfg.seo;
    document.title = tr(seo.title || data.seo?.title || data.name);
    const description = tr(seo.description || data.seo?.description || data.hero?.description);
    const canonical = safeURL(seo.url);
    const image = safeURL(seo.image || data.seo?.image || data.hero?.slides[0]?.src);
    if (canonical) {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = el('link');
        link.rel = 'canonical';
        document.head.append(link);
      }
      link.href = canonical;
    }
    const tags = {
      description, 'og:description': description, 'og:title': document.title,
      'og:locale': lang === 'kk' ? 'kk_KZ' : 'ru_KZ', 'og:image': image, 'og:url': canonical
    };
    for (const [key, value] of Object.entries(tags)) {
      let node = document.querySelector('meta[name="' + key + '"],meta[property="' + key + '"]');
      if (!value) continue;
      if (!node) {
        node = el('meta');
        node.setAttribute(key.startsWith('og:') ? 'property' : 'name', key);
        document.head.append(node);
      }
      node.content = value;
    }
  }
  const sections = { nav: navigation, hero, portfolio, about, services, benefits, reviews, faq, contacts, footer };
  function render() {
    observer?.disconnect();
    quickEvents?.abort();
    stylePage();
    metadata();
    order = [...new Set(cfg.order)].filter(key => Object.hasOwn(sections, key) && !cfg.hidden.includes(key)
      && (['nav', 'footer'].includes(key) || (data[key] && data[key].length !== 0)));
    const nodes = order.map(key => {
      const node = sections[key]();
      node.id = key;
      return node;
    });
    const main = el('main');
    main.id = 'content';
    main.tabIndex = -1;
    const header = order[0] === 'nav' && nodes.shift();
    const end = order.at(-1) === 'footer' && nodes.pop();
    const overlay = header && nodes[0]?.id === 'hero' && ['Minimal', 'Luxury'].includes(preset);
    if (overlay) header.classList.add('overlay');
    main.append(...nodes);
    if (!order.includes('hero')) {
      const title = main.querySelector('h2');
      if (title) title.replaceWith(el('h1', 'section-title', title.textContent));
    }
    site.replaceChildren(link('#content', 'skip', ui('skip')));
    if (header) site.append(header);
    site.append(main);
    if (end) site.append(end);
    if (order.includes('contacts') && order.length > 1) {
      const quick = link('#contacts', 'quick', ui('contacts'), icon('out'));
      quick.hidden = true;
      site.append(quick);
      const contactsNode = document.getElementById('contacts');
      const updateQuick = () => {
        quick.hidden = innerWidth > 760 || window.scrollY < innerHeight * .8 || contactsNode.getBoundingClientRect().top < innerHeight;
      };
      quickEvents = new AbortController();
      for (const event of ['resize', 'scroll']) {
        window.addEventListener(event, updateQuick, { passive: true, signal: quickEvents.signal });
      }
      requestAnimationFrame(updateQuick);
    }
    if ('IntersectionObserver' in window && cfg.style.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      observer = new IntersectionObserver((entries, source) => {
        for (const entry of entries) {
          const below = !entry.isIntersecting && entry.boundingClientRect.top > 0;
          entry.target.classList.toggle('waiting', below);
          if (!below) source.unobserve(entry.target);
        }
      }, { rootMargin: '0px 0px 50px' });
      main.querySelectorAll('.block > .wrap').forEach(node => observer.observe(node));
    }
  }
  render();
  if (order.includes(location.hash.slice(1))) {
    document.getElementById(location.hash.slice(1)).scrollIntoView({ behavior: 'instant' });
  }
})();
