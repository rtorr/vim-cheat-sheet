const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright");
const fs = require("node:fs/promises");
const { spawn } = require("node:child_process");

const base = process.env.BASE_URL || "http://127.0.0.1:3100";
const server = process.env.BASE_URL ? null : spawn(process.execPath, ["./bin/www"], { env: {...process.env, PORT:"3100"}, stdio:"inherit" });
const cases = [
  { name:"duo-landscape", width:720, height:540, touch:true, compact:true, columns:2 },
  { name:"duo-narrow", width:600, height:420, touch:true, compact:true, columns:1 },
  { name:"phone-portrait", width:390, height:844, touch:true, compact:false, columns:1 },
  { name:"phone-small-landscape", width:480, height:320, touch:true, compact:false, columns:1 },
  { name:"tablet-portrait", width:820, height:1180, touch:true, compact:false, columns:1 },
  { name:"desktop", width:1280, height:800, touch:false, compact:false, columns:3 },
  { name:"desktop-narrow", width:800, height:600, touch:false, compact:false, columns:1 },
];
(async () => {
  try {
    await fs.mkdir("visual-evidence", { recursive:true });
    for (let n=0;;n++) {
      try { if ((await fetch(base)).ok) break; } catch {}
      if(n>=40) throw Error("Server unavailable");
      await new Promise(r=>setTimeout(r,500));
    }
    for (const [engine, type] of [["chromium",chromium],["webkit",webkit]]) {
      const browser = await type.launch();
      try {
        for (const c of cases) {
          const context = await browser.newContext({ viewport:{width:c.width,height:c.height}, hasTouch:c.touch, isMobile:c.touch, deviceScaleFactor:1 });
          try {
            const page = await context.newPage();
            for (const [locale, route] of [["en","/"],["ar","/lang/ar/"]]) {
              for (const colorScheme of ["light","dark"]) {
                await page.emulateMedia({media:"screen",colorScheme});
                const response = await page.goto(base + route, {waitUntil:"load"});
                assert.equal(response.status(),200);
                const m = await page.evaluate(() => {
                  const grid=document.querySelector(".commands-container > .grid-block");
                  const child=grid.querySelector(".grid-lg-1-3");
                  return { font:getComputedStyle(document.body).fontSize, title:getComputedStyle(document.querySelector("h1")).fontSize, ratio:child.getBoundingClientRect().width/grid.clientWidth, viewport:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth, direction:getComputedStyle(grid).direction };
                });
                const name=[engine,c.name,locale,colorScheme].join("-");
                assert.equal(m.font,c.compact?"14px":"16px",name);
                assert.equal(m.title,c.compact?"32px":"45px",name);
                assert.ok(Math.abs(m.ratio-1/c.columns)<0.03, name+" columns "+m.ratio);
                assert.ok(m.scroll<=m.viewport+1,name+" horizontal overflow");
                assert.equal(m.direction,locale==="ar"?"rtl":"ltr",name);
                await page.screenshot({path:"visual-evidence/"+name+".png",fullPage:false});
                console.log(name, JSON.stringify(m));
              }
            }
            if(c.name==="duo-landscape"){
              await page.emulateMedia({media:"print",colorScheme:"light"});
              assert.equal(await page.locator("body").evaluate(e=>getComputedStyle(e).fontSize),"10px");
            }
          } finally { await context.close(); }
        }
      } finally { await browser.close(); }
    }
  } finally { if(server) server.kill(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
