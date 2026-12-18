const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { locales } = require("../locales");

test("core command entries render correctly in every edition", async t => {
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
    for (const [command, key] of [
      ["ggVG", "markingText.commands.ggVG"],
      ["*", "searchAndReplace.commands.star"],
      ["#", "searchAndReplace.commands.hash"],
      ["gn", "searchAndReplace.commands.gn"],
      ["gN", "searchAndReplace.commands.gN"]
    ]) {
      const entries = rows.filter(row => row.trimStart().startsWith('<bdi dir="ltr"><kbd>' + command + '</kbd></bdi> - '));
      assert.equal(entries.length, 1, route + ": " + command);
      const description = entries[0].split("</bdi> - ")[1].trim();
      assert.ok(description && description !== key, route + ": " + key);
    }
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
    "write (save) all changed buffers and exit Vim",
    "select all lines in the current buffer",
    "search forward for the word nearest the cursor",
    "search backward for the word nearest the cursor",
    "select the current or next search match",
    "select the current or previous search match"
  ]) {
    assert.ok(html.includes(description), description);
  }
});
