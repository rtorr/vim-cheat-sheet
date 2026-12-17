const assert = require("node:assert/strict");
const { test } = require("node:test");
const { once } = require("node:events");
const http = require("node:http");
const { sponsorConfig } = require("../lib/sponsorship");

const env = {
  SPONSOR_ENABLED: "true",
  SPONSOR_NAME: "Example Developer Tool",
  SPONSOR_MESSAGE: "A useful tool for developers.",
  SPONSOR_URL: "https://example.com/"
};

test("sponsorship is opt-in, bounded and HTTPS-only", () => {
  assert.equal(sponsorConfig({}), null);
  assert.equal(sponsorConfig({...env, SPONSOR_ENABLED: "false"}), null);
  assert.equal(sponsorConfig({...env, SPONSOR_URL: "javascript:alert(1)"}), null);
  assert.equal(sponsorConfig({...env, SPONSOR_URL: "http://example.com"}), null);
  assert.equal(sponsorConfig({...env, SPONSOR_URL: "https://user:pass@example.com"}), null);
  assert.equal(sponsorConfig({...env, SPONSOR_NAME: " "}), null);
  assert.equal(sponsorConfig({...env, SPONSOR_MESSAGE: "x".repeat(141)}), null);
  assert.equal(sponsorConfig(env).url, "https://example.com/");
});

test("sponsorship page and optional banner render correctly", async t => {
  const oldEthicalAds = process.env.ETHICAL_ADS_ENABLED;
  process.env.ETHICAL_ADS_ENABLED = "false";
  t.after(() => {
    if (oldEthicalAds === undefined) delete process.env.ETHICAL_ADS_ENABLED;
    else process.env.ETHICAL_ADS_ENABLED = oldEthicalAds;
  });
  const app = require("../app");
  app.locals.sponsor = null;
  assert.equal(app.locals.sponsorInvitation, process.env.SPONSOR_INVITATION_ENABLED === "true");
  app.locals.sponsorInvitation = false;
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections?.();
  }));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  // Node fetch may normalize Host; use raw HTTP to exercise Express hostname handling.
  function request(path, production = true) {
    return new Promise((resolve, reject) => {
      const req = http.get(base + path, { headers: production ? { Host: "vim.rtorr.com" } : {} }, res => {
        res.setEncoding("utf8");
        let body = "";
        res.on("data", chunk => { body += chunk; });
        res.on("error", reject);
        res.on("end", () => resolve({ status: res.statusCode, text: async () => body }));
      });
      req.on("error", reject);
      req.setTimeout(5000, () => req.destroy(new Error("HTTP test timeout")));
    });
  }
  async function page(path, production = true) {
    const response = await request(path, production);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal((html.match(/https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js/g) || []).length, production && process.env.WEB_ANALYTICS_ENABLED !== "false" ? 1 : 0);
    if (production && process.env.WEB_ANALYTICS_ENABLED !== "false") {
      assert.match(html, /data-cf-beacon=/);
    }
    return html;
  }
  for (const route of ["/", "/lang/ar/", "/lang/ja/"]) {
    const html = await page(route);
    assert.doesNotMatch(html, /class="sponsorship-banner/);
    assert.doesNotMatch(html, /href=['"]\/stylesheets\/sponsorship\.css['"]/);
    assert.match(html, /href="\/sponsor\/"/);
    assert.match(html, /href=['"]\/stylesheets\/style\.css['"]/);
  }
  app.locals.sponsorInvitation = true;
  const disabled = await page("/");
  assert.match(disabled, /href=['"]\/stylesheets\/sponsorship\.css['"]/);
  await page("/", false);
  const oldAnalytics = process.env.WEB_ANALYTICS_ENABLED;
  try {
    process.env.WEB_ANALYTICS_ENABLED = "false";
    await page("/");
  } finally {
    if (oldAnalytics === undefined) delete process.env.WEB_ANALYTICS_ENABLED;
    else process.env.WEB_ANALYTICS_ENABLED = oldAnalytics;
  }
  const missing = await request("/nonexistent-sponsorship-test");
  assert.equal(missing.status, 404);
  const errorPage = await missing.text();
  assert.doesNotMatch(errorPage, /class="sponsorship-banner sponsorship-(invitation|live)"/);
  assert.doesNotMatch(errorPage, /static\.cloudflareinsights\.com/);
  assert.doesNotMatch(disabled, /class="sponsorship-banner sponsorship-live"/);
  assert.match(disabled, /href="\/sponsor\/"/);
  assert.match(disabled, /class="sponsorship-banner sponsorship-invitation"/);
  assert.match(disabled, /Reach developers worldwide\./);
  assert.match(disabled, /Become a sponsor/);
  assert.ok(disabled.indexOf('class="sponsorship-banner sponsorship-invitation"') < disabled.indexOf("<h1>"));
  assert.match(await page("/lang/ar/"), /class="sponsorship-banner sponsorship-invitation"/);
  app.locals.sponsorInvitation = false;
  assert.doesNotMatch(await page("/"), /class="sponsorship-banner sponsorship-invitation"/);
  app.locals.sponsorInvitation = true;
  app.locals.sponsor = sponsorConfig({...env, SPONSOR_NAME: "<script>example</script>"});
  for (const route of ["/", "/lang/ar/", "/lang/ja/"]) {
    const html = await page(route);
    assert.match(html, /class="sponsorship-banner sponsorship-live"/);
    assert.match(html, /href=['"]\/stylesheets\/sponsorship\.css['"]/);
    assert.match(html, /rel="sponsored noopener noreferrer"/);
    assert.ok(html.indexOf('class="sponsorship-banner sponsorship-live"') < html.indexOf("<h1>"));
    assert.doesNotMatch(html, /class="sponsorship-banner sponsorship-invitation"/);
    assert.match(html, /&lt;script&gt;example&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<script>example<\/script>/);
  }
  const info = await page("/sponsor/");
  assert.match(info, /href=['"]\/stylesheets\/sponsorship\.css['"]/);
  assert.match(info, /<title>Sponsor Vim Cheat Sheet<\/title>/);
  assert.match(info, /Previous campaign with Warp\. Not an active advertisement\./);
  assert.match(info, /src="\/images\/svg\/warp-logo\.svg"/);
  assert.match(info, /A new terminal focused on developer productivity/);
  assert.doesNotMatch(info, /href="https?:\/\/(?:www\.)?warp\.dev/);
  assert.doesNotMatch(disabled, /class="sponsorship-history"/);
  assert.equal((await request("/images/svg/warp-logo.svg")).status, 200);
  assert.ok(info.includes('href="mailto:sponsor@rtorr.com"'));
  assert.doesNotMatch(info, /class="sponsorship-banner sponsorship-live"/);
  assert.doesNotMatch(info, /class="sponsorship-banner sponsorship-invitation"/);
  app.locals.sponsor = null;
  assert.doesNotMatch(await page("/sponsor/"), /class="sponsorship-banner sponsorship-invitation"/);

  // EthicalAds is active on production reference pages only, and a direct
  // sponsorship takes precedence. Do not request ads from local/preview hosts.
  delete process.env.ETHICAL_ADS_ENABLED;
  const client = /https:\/\/media\.ethicalads\.io\/media\/client\/ethicalads\.min\.js/g;
  const placement = /data-ea-publisher="vimrtorrcom"/g;
  function assertAds(html, count) {
    assert.equal((html.match(client) || []).length, count);
    assert.equal((html.match(placement) || []).length, count);
    assert.equal((html.match(/href="\/stylesheets\/ethicalads\.css"/g) || []).length, count);
    if (count) {
      assert.ok(html.indexOf('href="/stylesheets/ethicalads.css"') < html.indexOf("</head>"));
      assert.ok(html.indexOf('href="/stylesheets/ethicalads.css"') < html.indexOf('class="ethicalads-banner"'));
    }
  }
  for (const route of ["/", "/lang/ar/", "/lang/ja/"]) {
    const html = await page(route);
    assertAds(html, 1);
    assert.match(html, /class="flat adaptive" data-ea-publisher="vimrtorrcom" data-ea-type="text"/);
    assert.ok(html.indexOf('class="ethicalads-banner"') < html.indexOf("<h1>"));
    assert.doesNotMatch(html, /class="sponsorship-banner sponsorship-(invitation|live)"/);
    assertAds(await page(route, false), 0);
  }
  assertAds(await page("/sponsor/"), 0);
  assertAds(await page("/getting-started/"), 0);
  assertAds(await (await request("/nonexistent-ethicalads-test")).text(), 0);
  app.locals.sponsor = sponsorConfig(env);
  assertAds(await page("/"), 0);
  app.locals.sponsor = null;
  process.env.ETHICAL_ADS_ENABLED = "false";
  assertAds(await page("/"), 0);
});
