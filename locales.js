const fs = require('fs');
const { localePath } = require('./lib/seo');

const directory = __dirname + '/locales';
const localesFiles = fs.readdirSync(directory);
const locales = localesFiles.map(fileName => fileName.split('.')[0]);

const metaData = localesFiles.map(fileName => {
  const { id, title, lang } = JSON.parse(
    fs.readFileSync(`${directory}/${fileName}`, { encoding: 'utf-8' })
  );
  const locale = fileName.split('.')[0];
  return { id, title, lang, locale, path: localePath(locale) };
});

module.exports = { directory, locales, metaData };
