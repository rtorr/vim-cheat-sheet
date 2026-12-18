const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { locales } = require("../locales");

test("composable editing examples and text objects render in every edition", async t => {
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
    for (const command of ["iw", "a&quot;", "i&quot;"]) {
      const matches = rows.filter(row => row.includes("<kbd>" + command + "</kbd>"));
      assert.equal(matches.length, 1, route + ": " + command);
      assert.ok(matches[0].split("</bdi> - ")[1]?.trim(), route + ": " + command);
    }
    for (const prefix of ["a", "i"]) {
      const row = rows.find(entry => entry.includes("<kbd>" + prefix + "&quot;</kbd>"));
      assert.ok(row.includes("<kbd>" + prefix + "&#39;</kbd>"), route);
      assert.ok(row.includes("<kbd>" + prefix + String.fromCharCode(96) + "</kbd>"), route);
    }
    for (const command of ["d2w", "ci&quot;"]) {
      assert.ok(html.includes("<kbd>" + command + "</kbd></bdi> - "), route);
    }
    assert.doesNotMatch(html, /editing\.composition\.|markingText\.commands\.(iw|aQuote|iQuote)/, route);
    if (route === "/") {
      assert.ok(html.includes("In Normal mode, combine an operator (delete, change or yank) with a motion or text object."));
      assert.ok(html.includes("select a word without surrounding whitespace"));
      assert.ok(html.includes("select text inside quotes on the current line"));
    }
  }
});
