const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { locales } = require("../locales");

test("yank commands are grouped by their default Vim behavior in every edition", async t => {
  const app = require("../app");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections?.();
  }));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;

  for (const route of ["/", ...locales.map(locale => "/lang/" + locale)]) {
    const response = await fetch(base + route, { signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 200, route);
    const html = await response.text();
    const rows = [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(match => match[1]);
    const yy = rows.find(row => row.includes("<kbd>yy</kbd>"));
    const yDollar = rows.find(row => row.includes("<kbd>y$</kbd>"));
    assert.ok(yy && yDollar, route);
    assert.match(yy, /<kbd>Y<\/kbd>/, route);
    assert.doesNotMatch(yDollar, /<kbd>Y<\/kbd>/, route);
  }

  const response = await fetch(base + "/");
  const html = await response.text();
  for (const description of [
    "insert before the first non-blank character of the line",
    "start characterwise visual mode",
    "put (paste) text from a register after the cursor (below the line for linewise text)",
    "put (paste) text from a register before the cursor (above the line for linewise text)",
    "like p, but leave the cursor after the new text",
    "like P, but leave the cursor after the new text",
    "write (save) all changed buffers and exit Vim"
  ]) {
    assert.ok(html.includes(description), description);
  }
});
