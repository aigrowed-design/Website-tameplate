// Optional prepublication step for crawlers that do not execute JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';
import '../js/config.js';
const file = new URL('../index.html', import.meta.url);
const cfg = globalThis.SITE;
const profile = cfg.profiles[cfg.profile];
const lang = cfg.language;
const tr = value => typeof value === 'string' ? value : value?.[lang] ?? value?.ru ?? '';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const seo = cfg.seo;
const title = escape(tr(seo.title || profile.seo?.title || profile.name));
const description = escape(tr(seo.description || profile.seo?.description || profile.hero?.description));
const url = seo.url;
const src = seo.image || profile.seo?.image || profile.hero?.slides[0]?.src;
if (url && !/^https?:\/\//.test(url)) throw Error('seo.url requires http(s)');
if (src && !/^https?:/.test(new URL(src, 'https://example.org/').protocol)) throw Error('Invalid seo.image');
if (!['ru', 'kk'].includes(lang)) throw Error('Invalid language');
const first = profile.hero?.slides[0];
const preload = (path, media = '') => {
  if (!path || cfg.hidden.includes('hero') || !cfg.order.includes('hero')) return '';
  if (!['http:', 'https:'].includes(new URL(path, 'https://example.org/').protocol)) throw Error('Invalid hero source');
  return '<link rel="preload" as="image" fetchpriority="high" href="' + escape(path) + '"' +
    (media ? ' media="' + media + '"' : '') + '>';
};
const lines = [
  '<!-- seo -->',
  '<title>' + title + '</title>',
  '<meta name="description" content="' + description + '">',
  '<meta property="og:type" content="website">',
  '<meta property="og:title" content="' + title + '">',
  '<meta property="og:description" content="' + description + '">',
  '<meta property="og:locale" content="' + (lang === 'kk' ? 'kk_KZ' : 'ru_KZ') + '">',
  src && '<meta property="og:image" content="' + escape(url ? new URL(src, url).href : src) + '">',
  url && '<meta property="og:url" content="' + escape(url) + '">',
  url && '<link rel="canonical" href="' + escape(url) + '">',
  preload(first?.mobile, '(max-width: 650px)'),
  preload(first?.src, first?.mobile ? '(min-width: 650.01px)' : ''),
  '<!-- /seo -->'
];
const html = readFileSync(file, 'utf8').replace(/<html lang="\w+">/, '<html lang="' + lang + '">')
  .replace(/<!-- seo -->[\s\S]*?<!-- \/seo -->/, () => lines.filter(Boolean).join('\n  '));
writeFileSync(file, html);
