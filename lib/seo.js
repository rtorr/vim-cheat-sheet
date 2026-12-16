const siteUrl = 'https://vim.rtorr.com';

function localeUrl(locale) {
  return locale === 'en_us' ? `${siteUrl}/` : `${siteUrl}/lang/${encodeURIComponent(locale)}`;
}

module.exports = { siteUrl, localeUrl };
