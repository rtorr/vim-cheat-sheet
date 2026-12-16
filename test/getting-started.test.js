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
  assert.match(guide, /<pre><code>vim vim-practice\.txt<\/code><\/pre>/);
  assert.match(guide, /<pre><code>Hello, Vim!\nLearning Vim\.<\/code><\/pre>/);
  assert.match(guide, /class="first-file-guide"/);
  assert.match(guide, /class="guide-nav"/);
  assert.match(guide, /<h3>Vim tutor<\/h3>/);
  assert.match(guide, /<pre><code>vimtutor<\/code><\/pre>/);
  assert.match(guide, /<h3>Vim user manual<\/h3>/);
  assert.match(guide, /<kbd>:help usr_toc\.txt<\/kbd>/);
  assert.match(guide, /<dt><kbd>:help u<\/kbd><\/dt><dd>/);
  assert.match(guide, /<dt><kbd>:help usr_toc\.txt<\/kbd><\/dt><dd>/);
  assert.match(guide, /<dt><kbd>Ctrl \+ \]<\/kbd><\/dt><dd>/);
  assert.match(guide, /<dt><kbd>Ctrl \+ t<\/kbd><\/dt><dd>/);
  assert.match(guide, /<dl class="guide-commands">/);
  assert.doesNotMatch(guide, /<p>[^<]*<kbd>/);
  assert.match(guide, /href="https:\/\/vimhelp\.org\/usr_toc\.txt\.html"/);
  assert.deepEqual([...guide.matchAll(/<h2>(.*?)<\/h2>/g)].map(match => match[1]), [
    "Open a file", "Insert text", "Move, edit and undo", "Save and exit", "Keep practicing"
  ]);
  assert.match(guide, /href=['"]\/stylesheets\/getting-started\.css['"]/);
  assert.doesNotMatch(guide, /id="footer"|class="link-to-repo"/);
  assert.match(guide, /<dt><kbd>:q!<\/kbd><\/dt><dd>Quit and discard unsaved changes\.<\/dd>/);
  assert.match(guide, /<a href="\/">Vim Cheat Sheet<\/a>/);
  assert.doesNotMatch(guide, /class="sponsorship-banner/);
  assert.doesNotMatch(guide, /class="commands-container"/);

  const home = await page("/");
  assert.match(home, /<title>Vim Cheat Sheet<\/title>/);
  assert.match(home, /content="Explore Vim Cheat Sheet for concise Vim commands and shortcuts in many languages\."/);
  assert.match(home, /class="commands-container"/);
  assert.equal((home.match(/<a href="\/getting-started\/">Getting started with Vim<\/a>/g) || []).length, 1);
  assert.doesNotMatch(home, /vim-practice\.txt|first-file-guide|getting-started\.css/);
  const ar = await page("/lang/ar/");
  assert.match(ar, /<html lang="ar" dir="rtl">/);
  assert.match(ar, /<title>ورقة مرجعية لأوامر Vim<\/title>/);
  assert.doesNotMatch(ar, /Getting started with Vim|vim-practice\.txt|getting-started\.css/);
  const sponsor = await page("/sponsor/");
  assert.match(sponsor, /<title>Sponsor Vim Cheat Sheet<\/title>/);
  assert.doesNotMatch(sponsor, /getting-started\.css|href="\/getting-started\/"/);
  const styles = await fetch(base + "/stylesheets/getting-started.css", { signal: AbortSignal.timeout(5000) });
  assert.equal(styles.status, 200);
  assert.match(styles.headers.get("content-type"), /^text\/css/);
  const css = await styles.text();
  assert.match(css, /\.first-file-guide/);
  assert.match(css, /white-space: nowrap/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
});
