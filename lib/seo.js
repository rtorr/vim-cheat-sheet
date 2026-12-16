const siteUrl = 'https://vim.rtorr.com';
const englishDescription = 'Vim command reference for cursor movement, editing, search and replace, registers, macros, windows and tabs.';

function localePath(locale) {
  return locale === 'en_us' ? '/' : `/lang/${encodeURIComponent(locale)}`;
}

function localeUrl(locale) {
  return siteUrl + localePath(locale);
}

// Only distinguish regions or scripts where separate editions exist.
const languageVariants = {
  no_nb: 'nb',
  pt_br: 'pt-BR',
  pt_pt: 'pt-PT',
  zh_cn: 'zh-Hans',
  zh_tw: 'zh-Hant'
};

function alternateLanguages(locales) {
  return [
    ...locales.map(locale => ({
      hreflang: languageVariants[locale] || locale.split('_')[0],
      href: localeUrl(locale)
    })),
    { hreflang: 'x-default', href: localeUrl('en_us') }
  ];
}

function sitemapXml(locales) {
  const alternates = alternateLanguages(locales);
  const links = alternates.map(({ hreflang, href }) =>
    `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`
  ).join('\n');
  const entries = locales.map(locale =>
    `  <url>\n    <loc>${localeUrl(locale)}</loc>\n${links}\n  </url>`
  );
  entries.push(`  <url><loc>${siteUrl}/sponsor/</loc></url>`);
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    entries.join('\n') + '\n</urlset>\n';
}

module.exports = { siteUrl, localePath, localeUrl, sitemapXml, englishDescription };
