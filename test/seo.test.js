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

  assert.match(xml, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  const expectedLanguages = {
    ar: "ar", bn: "bn", ca: "ca", cs: "cs", da_dk: "da",
    de_de: "de", el_gr: "el", en_us: "en", eo: "eo", es_es: "es",
    fa_ir: "fa", fi: "fi", fr_fr: "fr", gl: "gl", he: "he",
    hr: "hr", hu_hu: "hu", id: "id", it: "it", ja: "ja",
    ka_ge: "ka", km: "km", ko: "ko", mn: "mn", my: "my",
    nl_nl: "nl", no_nb: "nb", pl_pl: "pl", pt_br: "pt-BR",
    pt_pt: "pt-PT", ro: "ro", ru: "ru", si_lk: "si", sk: "sk",
    sv: "sv", th: "th", tr: "tr", uk: "uk", uz: "uz",
    vi_vn: "vi", zh_cn: "zh-Hans", zh_tw: "zh-Hant"
  };
  assert.deepEqual(Object.keys(expectedLanguages).sort(), locales.slice().sort());
  const expectedAlternates = locales.map(locale => [
    expectedLanguages[locale],
    locale === "en_us" ? site + "/" : site + "/lang/" + encodeURIComponent(locale)
  ]);
  expectedAlternates.push(["x-default", site + "/"]);
  assert.equal(new Set(expectedAlternates.map(([lang]) => lang)).size, expectedAlternates.length);

  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  assert.equal(entries.length, urls.length);
  for (const [, entry] of entries) {
    const url = entry.match(/<loc>([^<]+)<\/loc>/)[1];
    const alternates = [...entry.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)]
      .map(match => [match[1], match[2]]);
    if (url === site + "/sponsor/") {
      assert.deepEqual(alternates, []);
    } else {
      assert.deepEqual(alternates, expectedAlternates, url);
      assert.ok(alternates.some(([lang, href]) => lang !== "x-default" && href === url), url);
    }
  }

  for (const { locale, path } of metaData) {
    assert.ok(locales.includes(locale), locale);
    assert.ok(urls.includes(site + path), path);
  }

  async function canonical(path, expectedUrl) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    const matches = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.deepEqual(matches.map(match => match[1]), [expectedUrl], path);
    const descriptions = [...html.matchAll(/<meta name="description" content="([^"]*)">/g)].map(match => match[1]);
    if (expectedUrl === site + "/") {
      assert.deepEqual(descriptions, ["Vim command reference for cursor movement, editing, search and replace, registers, macros, windows and tabs."], path);
    } else if (expectedUrl === site + "/sponsor/") {
      assert.deepEqual(descriptions, ["Sponsor Vim Cheat Sheet with an exclusive, developer-focused placement. Contact us for availability."], path);
    } else {
      assert.deepEqual(descriptions, [], path + " must not advertise an English description for translated content");
    }
    return html;
  }
  for (const url of urls) {
    await canonical(new URL(url).pathname, url);
  }
  await canonical("/?utm_source=test", site + "/");
  await canonical("/lang/en_us/", site + "/");
  await canonical("/lang/ar/", site + "/lang/ar");
  for (const { lang, locale, path } of metaData) {
    if (lang !== locale) {
      const oldHtml = await canonical("/lang/" + encodeURIComponent(lang), site + path);
      const newHtml = await canonical(path, site + path);
      assert.equal(oldHtml, newHtml, lang + " alias must render the same page");
    }
  }
  const home = await canonical("/", site + "/");
  for (const { path } of metaData) {
    assert.ok(home.includes('href="' + path + '"'), path);
  }

  const missing = await fetch(base + "/missing-seo-test");
  assert.equal(missing.status, 404);
  const missingHtml = await missing.text();
  assert.doesNotMatch(missingHtml, /rel="canonical"/);
  assert.doesNotMatch(missingHtml, /<meta name="description"/);
});
