var express = require('express');
var router = express.Router();
const { locales } = require('../locales');
const { localeUrl } = require('../lib/seo');

router.get('/:locale/', function(req, res) {
  res.render('index', {
    cheatSheetPage: true,
    canonicalUrl: locales.includes(req.params.locale) ? localeUrl(req.params.locale) : null,
    locale: req.params.locale,
    languagesMetaData: req.app.get('languagesMetaData'),
    version: req.app.get('packageVersion')
  });
});

module.exports = router;
