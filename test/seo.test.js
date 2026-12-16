const assert = require("node:assert/strict");
const { test } = require("node:test");
const { once } = require("node:events");
const { locales, metaData } = require("../locales");

test("crawl discovery lists canonical pages without changing existing routes", async t => {
  const app = require("../app");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections?.();
  }));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const site = "https://vim.rtorr.com";

  const robots = await fetch(base + "/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type"), /^text\/plain/);
  assert.match(await robots.text(), /Sitemap: https:\/\/vim\.rtorr\.com\/sitemap\.xml/);

  const sitemap = await fetch(base + "/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /^application\/xml/);
  const xml = await sitemap.text();
  assert.match(xml, /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const expected = [
    site + "/",
    ...locales.filter(locale => locale !== "en_us").map(locale => site + "/lang/" + encodeURIComponent(locale)),
    site + "/sponsor/"
  ];
  assert.deepEqual(urls.slice().sort(), expected.slice().sort());
  assert.equal(new Set(urls).size, urls.length);

  for (const { lang } of metaData) {
    assert.ok(locales.includes(lang), "Footer link must match a configured locale: " + lang);
  }

  async function canonical(path, expectedUrl) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const matches = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.deepEqual(matches.map(match => match[1]), [expectedUrl], path);
  }
  for (const url of urls) {
    await canonical(new URL(url).pathname, url);
  }
  await canonical("/?utm_source=test", site + "/");
  await canonical("/lang/en_us/", site + "/");
  await canonical("/lang/ar/", site + "/lang/ar");

  const missing = await fetch(base + "/missing-seo-test");
  assert.equal(missing.status, 404);
  assert.doesNotMatch(await missing.text(), /rel="canonical"/);
});
