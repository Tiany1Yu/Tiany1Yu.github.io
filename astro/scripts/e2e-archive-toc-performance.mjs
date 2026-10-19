import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const origin = process.env.E2E_ORIGIN || "http://127.0.0.1:4322";
const out = ".astro/e2e/timeline-toc";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});
let checks = 0;
try {
  for (const theme of ["light", "dark"]) {
    for (const viewport of [
      { label: "desktop", width: 1760, height: 900 },
      { label: "mobile", width: 390, height: 844 },
    ]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);

      await page.goto(origin + "/archive/", { waitUntil: "networkidle" });
      await page.locator(".card-base a[href*='/posts/']").first().waitFor();
      const timeline = await page.evaluate(() => ({
        title: document.title,
        labels: document.body.innerText,
        rows: [...document.querySelectorAll(".card-base a[href*='/posts/']")].map(
          (a) => ({ title: a.getAttribute("title"), displayed: a.innerText.trim(), width: a.getBoundingClientRect().width }),
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
        largeBlurCount: [...document.querySelectorAll(".card-base")].filter(
          (el) => getComputedStyle(el).backdropFilter !== "none",
        ).length,
      }));
      assert.match(timeline.title, /时间轴/);
      assert.ok(!timeline.labels.includes("归档"), "outdated label is present");
      assert.ok(timeline.rows.length > 0, "timeline rows missing");
      assert.ok(timeline.rows.every((r) => r.title && r.displayed.length), "timeline title is missing");
      assert.equal(timeline.largeBlurCount, 0, "large cards still have GPU blur");
      assert.ok(timeline.overflow <= 4, "timeline horizontal overflow");
      await page.screenshot({ path: `${out}/timeline-${theme}-${viewport.label}.png` });
      checks++;

      await page.goto(origin + "/posts/notes/dqn/", { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      const toc = await page.evaluate(() => {
        const panel = document.querySelector("#toc-inner-wrapper");
        const item = document.querySelector("#toc a[href^='#']");
        const inner = item?.lastElementChild;
        const css = panel ? getComputedStyle(panel) : null;
        const matches = !!document.querySelector("#toc table-of-contents");
        return {
          exists: matches,
          bg: css?.backgroundColor,
          mask: css?.maskImage,
          backdrop: css?.backdropFilter,
          text: inner ? getComputedStyle(inner).color : null,
          visible: panel ? panel.getBoundingClientRect().width > 0 : false,
          cardBlurCount: [...document.querySelectorAll(".card-base")].filter(
            (el) => getComputedStyle(el).backdropFilter !== "none",
          ).length,
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      assert.equal(toc.cardBlurCount, 0, "reading cards still have GPU blur");
      assert.ok(toc.overflow <= 4, "article horizontal overflow");
      if (viewport.label === "desktop") {
        assert.ok(toc.exists && toc.visible, "desktop TOC is not visible");
        assert.ok(toc.bg?.startsWith("rgba(") && Number(toc.bg.match(/,\s*([\d.]+)\)$/)?.[1]) >= .90,
          `TOC background is not stable: ${toc.bg}`);
        assert.equal(toc.mask, "none", "TOC panel background should not fade away");
        const before = await page.locator("#toc a[href^='#']").first().evaluate((el) => getComputedStyle(el).backgroundColor);
        await page.locator("#toc a[href^='#']").first().hover();
        const after = await page.locator("#toc a[href^='#']").first().evaluate((el) => getComputedStyle(el).backgroundColor);
        await page.waitForTimeout(250);
        const settled = await page.locator("#toc a[href^='#']").first().evaluate((el) => getComputedStyle(el).backgroundColor);
        assert.notEqual(before, settled, "TOC hover feedback missing");
        console.log("TOC_HOVER", theme, before, after, settled);
      }
      await page.screenshot({ path: `${out}/article-${theme}-${viewport.label}.png` });
      checks++;
      console.log("VISUAL_CHECK", theme, viewport.label, JSON.stringify({
        timelineRows: timeline.rows.length, timelineBlur: timeline.largeBlurCount, toc, archiveOverflow: timeline.overflow,
      }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
console.log("TIMELINE_TOC_VISUAL_OK", checks);
