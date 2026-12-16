var express = require('express');
var router = express.Router();
const { locales } = require('../locales');
const { siteUrl, localeUrl, sitemapXml, englishDescription } = require('../lib/seo');

router.get('/robots.txt', function(req, res) {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
});

router.get('/sitemap.xml', function(req, res) {
  res.type('application/xml').send(sitemapXml(locales));
});

router.get('/', function(req, res) {
  res.render('index', {
    cheatSheetPage: true,
    canonicalUrl: localeUrl('en_us'),
    pageDescription: englishDescription,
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
