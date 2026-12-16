const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");

test("first-file walkthrough is separate from the cheat sheet", async t => {
  const app = require("../app");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections?.();
  }));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  async function page(route) {
    const response = await fetch(base + route, { signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 200, route);
    return response.text();
  }

  const guide = await page("/getting-started/");
  assert.match(guide, /<html lang="en" dir="ltr">/);
  assert.match(guide, /<title>Getting started with Vim \| Vim Cheat Sheet<\/title>/);
  assert.match(guide, /<h1>\s*Getting started with Vim\s*<\/h1>/);
  assert.equal((guide.match(/<h1>/g) || []).length, 1);
  assert.match(guide, /<kbd>vim vim-practice\.txt<\/kbd>/);
  assert.match(guide, /<kbd>:q!<\/kbd>: quit and discard unsaved changes/);
  assert.match(guide, /<a href="\/">Full Vim Cheat Sheet<\/a>/);
  assert.doesNotMatch(guide, /class="sponsorship-banner/);
  assert.doesNotMatch(guide, /class="commands-container"/);

  const home = await page("/");
  assert.match(home, /<title>Vim Cheat Sheet<\/title>/);
  assert.match(home, /content="Explore Vim Cheat Sheet for concise Vim commands and shortcuts in many languages\."/);
  assert.match(home, /class="commands-container"/);
  assert.doesNotMatch(home, /Getting started with Vim|vim-practice\.txt/);
  const ar = await page("/lang/ar/");
  assert.match(ar, /<html lang="ar" dir="rtl">/);
  assert.match(ar, /<title>ورقة مرجعية لأوامر Vim<\/title>/);
  assert.doesNotMatch(ar, /Getting started with Vim|vim-practice\.txt/);
  const sponsor = await page("/sponsor/");
  assert.match(sponsor, /<title>Sponsor Vim Cheat Sheet<\/title>/);
});
