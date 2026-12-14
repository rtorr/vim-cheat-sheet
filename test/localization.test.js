const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");

test("all locale files contain valid JSON", () => {
  const directory = path.join(__dirname, "../locales");
  for (const file of fs.readdirSync(directory).filter(name => name.endsWith(".json"))) {
    assert.doesNotThrow(() => JSON.parse(fs.readFileSync(path.join(directory, file), "utf8")), file);
  }
});

test("Arabic and English render localized tips and correct directions", async (t) => {
  const app = require("../app");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections?.();
  }));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;

  async function page(route) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    return response.text();
  }

  const ar = await page("/lang/ar/");
  assert.match(ar, /<html lang="ar" dir="rtl">/);
  assert.match(ar, /<strong>نصيحة<\/strong>/);
  assert.doesNotMatch(ar, /<strong>Tip<\/strong>/);
  assert.match(ar, /<kbd dir="ltr">4j<\/kbd>/);
  assert.match(ar, /<kbd dir="ltr">4G<\/kbd>/);
  assert.match(ar, /<bdi dir="ltr"><kbd>Ctrl<\/kbd> \+ <kbd>e<\/kbd><\/bdi>/);
  assert.doesNotMatch(ar, /&lt;kbd/);

  for (const [locale, lang, label] of [
    ["sv", "sv", "Tips"],
    ["si_lk", "si", "ඉඟිය"],
    ["ka_ge", "ka-GE", "რჩევა"],
    ["mn", "mn", "Зөвлөгөө"],
  ]) {
    const html = await page("/lang/" + locale + "/");
    assert.ok(html.includes('<html lang="' + lang + '" dir="ltr">'), locale);
    assert.ok(html.includes("<strong>" + label + "</strong>"), locale);
    assert.ok(html.includes("<kbd>4j</kbd>"), locale);
    assert.ok(html.includes("<kbd>4G</kbd>"), locale);
    assert.doesNotMatch(html, /<\/\s+kbd>|&lt;kbd/);
  }
  assert.ok(ar.includes("<title>ورقة مرجعية لأوامر Vim</title>"));
  assert.ok(ar.includes("أو"));
  assert.ok(!ar.includes("{page.words.file}"));

  // Regression checks for the untranslated text seen on production.
  assert.ok(ar.includes('شغّل <kbd dir="ltr">vimtutor</kbd> في الطرفية لتعلّم أوامر Vim الأساسية.'));
  assert.doesNotMatch(ar, /Run <kbd>vimtutor<\/kbd> in a terminal/);

  const ja = await page("/lang/ja/");
  assert.match(ja, /<html lang="ja" dir="ltr">/);
  assert.match(ja, /<strong>ヒント<\/strong>/);
  assert.doesNotMatch(ja, /<strong>Tip<\/strong>/);
  assert.match(ja, /<kbd>vimtutor<\/kbd>/);

  const en = await page("/");
  assert.match(en, /<html lang="en" dir="ltr">/);
  assert.match(en, /<strong>Tip<\/strong>/);
  assert.match(en, /<kbd>4j<\/kbd> moves down 4 lines, while <kbd>4G<\/kbd> jumps to line 4/);
  assert.doesNotMatch(en, /<strong>نصيحة<\/strong>/);
});
