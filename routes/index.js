var express = require('express');
var router = express.Router();

router.get('/', function(req, res) {
  res.render('index', {
    cheatSheetPage: true,
    gettingStartedLink: true,
    locale: 'en_us',
    languagesMetaData: req.app.get('languagesMetaData'),
    version: req.app.get('packageVersion')
  });
});

router.get('/getting-started/', function(req, res) {
  res.render('getting-started', {
    locale: 'en_us',
    gettingStartedPage: true,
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
    sponsorshipPage: true
  });
});

module.exports = router;
