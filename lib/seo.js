const siteUrl = 'https://vim.rtorr.com';

function localePath(locale) {
  return locale === 'en_us' ? '/' : `/lang/${encodeURIComponent(locale)}`;
}

function localeUrl(locale) {
  return siteUrl + localePath(locale);
}

module.exports = { siteUrl, localePath, localeUrl };
