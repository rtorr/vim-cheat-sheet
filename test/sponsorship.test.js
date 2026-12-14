const assert = require("node:assert/strict");
const { test } = require("node:test");
const { once } = require("node:events");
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
  const app = require("../app");
  app.locals.sponsor = null;
  app.locals.sponsorInvitation = true;
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections?.();
  }));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  async function page(path) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal((html.match(/https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js/g) || []).length, 1);
    assert.ok(html.includes('data-cf-beacon=\'{"token": "68816a6962844eb982f64d15bd49579d"}\''));
    return html;
  }
  const disabled = await page("/");
  assert.doesNotMatch(disabled, /class="sponsorship-banner sponsorship-live"/);
  assert.match(disabled, /href="\/sponsor\/"/);
  assert.match(disabled, /class="sponsorship-banner sponsorship-invitation"/);
  assert.match(disabled, /Reach developers worldwide\./);
  assert.match(disabled, /Become a sponsor/);
  assert.match(await page("/lang/ar/"), /class="sponsorship-banner sponsorship-invitation"/);
  app.locals.sponsorInvitation = false;
  assert.doesNotMatch(await page("/"), /class="sponsorship-banner sponsorship-invitation"/);
  app.locals.sponsorInvitation = true;
  app.locals.sponsor = sponsorConfig({...env, SPONSOR_NAME: "<script>example</script>"});
  for (const route of ["/", "/lang/ar/", "/lang/ja/"]) {
    const html = await page(route);
    assert.match(html, /class="sponsorship-banner sponsorship-live"/);
    assert.match(html, /rel="sponsored noopener noreferrer"/);
    assert.doesNotMatch(html, /class="sponsorship-banner sponsorship-invitation"/);
    assert.match(html, /&lt;script&gt;example&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<script>example<\/script>/);
  }
  const info = await page("/sponsor/");
  assert.match(info, /<title>Sponsor Vim Cheat Sheet<\/title>/);
  assert.match(info, /Sponsored · Example/);
  assert.ok(info.includes('href="mailto:sponsor@rtorr.com"'));
  assert.doesNotMatch(info, /class="sponsorship-banner sponsorship-live"/);
  assert.doesNotMatch(info, /class="sponsorship-banner sponsorship-invitation"/);
  app.locals.sponsor = null;
  assert.doesNotMatch(await page("/sponsor/"), /class="sponsorship-banner sponsorship-invitation"/);
});
