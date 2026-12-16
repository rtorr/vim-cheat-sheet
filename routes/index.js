var express = require('express');
var router = express.Router();
const { locales } = require('../locales');
const { siteUrl, localeUrl } = require('../lib/seo');

router.get('/robots.txt', function(req, res) {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
});

router.get('/sitemap.xml', function(req, res) {
  const urls = [...new Set(locales.map(localeUrl)), `${siteUrl}/sponsor/`];
  res.type('application/xml').send(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(url => `  <url><loc>${url}</loc></url>`).join('\n') +
    '\n</urlset>\n'
  );
});

router.get('/', function(req, res) {
  res.render('index', {
    cheatSheetPage: true,
    canonicalUrl: localeUrl('en_us'),
    locale: 'en_us',
    languagesMetaData: req.app.get('languagesMetaData'),
    version: req.app.get('packageVersion')
  });
});

router.get('/sponsor/', function(req, res) {
  res.render('sponsor', {
    locale: 'en_us',
    languagesMetaData: req.app.get('languagesMetaData'),
    version: req.app.get('packageVersion'),
    sponsor: null,
    sponsorshipPage: true,
    canonicalUrl: `${siteUrl}/sponsor/`
  });
});

module.exports = router;
