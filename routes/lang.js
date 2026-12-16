var express = require('express');
var router = express.Router();
const { locales, metaData } = require('../locales');
const { localeUrl } = require('../lib/seo');

router.get('/:locale/', function(req, res) {
  const requestedLocale = req.params.locale;
  const locale = locales.find(value => value === requestedLocale) ||
    metaData.find(value => value.lang === requestedLocale)?.locale ||
    locales.find(value => value.toLowerCase() === requestedLocale.toLowerCase());
  res.render('index', {
    cheatSheetPage: true,
    canonicalUrl: locale ? localeUrl(locale) : null,
    locale: locale || requestedLocale,
    languagesMetaData: req.app.get('languagesMetaData'),
    version: req.app.get('packageVersion')
  });
});

module.exports = router;
