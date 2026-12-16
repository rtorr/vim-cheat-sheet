const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { locales } = require("../locales");

const sectionIds = [
  "global", "cursor-movement", "insert-mode", "editing", "marking-text",
  "visual-commands", "registers", "marks", "macros", "cut-and-paste",
  "indent-text", "exiting", "search-and-replace", "search-multiple-files",
  "tabs", "working-with-multiple-files", "diff"
];

test("cheat sheet section links are stable across languages", async t => {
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
    const headings = [...html.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)];
    assert.deepEqual(headings.map(match => match[1]), sectionIds, route);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, route + " contains duplicate IDs");
  }

  const sponsor = await fetch(base + "/sponsor/");
  assert.equal(sponsor.status, 200);
  const html = await sponsor.text();
  for (const id of sectionIds) {
    assert.ok(!html.includes('id="' + id + '"'), id);
  }
});
