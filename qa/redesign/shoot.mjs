#!/usr/bin/env node
/**
 * Redesign QA harness (W05).
 *
 *   node qa/redesign/shoot.mjs --route /sync-history --proto sync-history.html \
 *        [--state <name>] [--tag W29] [--base http://localhost:3000]
 *
 * Shoots the app route and the prototype page at 1920x1080, 1440x900, 1024x768 and 390x844,
 * each in dark and light, with demo mode on. Output goes to
 * qa/redesign/out/<tag>/ as <slug>-<w>-<theme>-app.png / -proto.png (paired names).
 * Hard-fails (exit 1) on, for the app: horizontal overflow, visible text under
 * 11px (HTML and SVG text), console errors and page errors. The prototype is
 * only checked for overflow and small text and reported as a warning.
 *
 * --proto takes a file name in docs/design/redesign/prototype/ (or a path).
 * --state is appended to the prototype URL as ?state=<state>.
 * --route may be omitted to shoot only the prototype, --proto to shoot only the app.
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  const candidates = [
    "playwright",
    join(process.execPath, "../../lib/node_modules/playwright"),
  ];
  for (const c of candidates) {
    try {
      return require(c);
    } catch {
      /* try next */
    }
  }
  throw new Error(
    "playwright is not installed (do not run playwright install; use the preinstalled one)"
  );
}
const { chromium } = loadPlaywright();

// ---- args ------------------------------------------------------------------
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const route = opt("route");
const protoArg = opt("proto");
const state = opt("state");
const base = (opt("base") ?? "http://localhost:3000").replace(/\/$/, "");
const slug =
  (route ?? protoArg ?? "page")
    .replace(/\.html$/, "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^\w-]+/g, "_") || "root";
const tag = opt("tag") ?? slug;
if (!route && !protoArg) {
  console.error(
    "Usage: node qa/redesign/shoot.mjs --route <route> --proto <file.html> [--state <s>] [--tag <t>]"
  );
  process.exit(2);
}
let protoUrl = null;
if (protoArg) {
  const p = isAbsolute(protoArg)
    ? protoArg
    : existsSync(resolve(repo, "docs/design/redesign/prototype", protoArg))
      ? resolve(repo, "docs/design/redesign/prototype", protoArg)
      : resolve(process.cwd(), protoArg);
  if (!existsSync(p)) {
    console.error(`Prototype file not found: ${p}`);
    process.exit(2);
  }
  protoUrl = pathToFileURL(p).href;
}

const SIZES = [
  { w: 1920, h: 1080 },
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];
const THEMES = ["dark", "light"];
const outDir = join(repo, "qa/redesign/out", tag);
mkdirSync(outDir, { recursive: true });

// ---- in-page checks --------------------------------------------------------
function pageChecks() {
  const problems = [];
  const de = document.documentElement;
  if (de.scrollWidth > window.innerWidth + 1) {
    problems.push(
      `horizontal overflow: scrollWidth ${de.scrollWidth} > viewport ${window.innerWidth}`
    );
  }
  const small = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = (n.nodeValue ?? "").trim();
    const el = n.parentElement;
    if (!text || !el) continue;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/i.test(el.tagName)) continue;
    const cs = getComputedStyle(el);
    if (
      cs.display === "none" ||
      cs.visibility === "hidden" ||
      cs.opacity === "0"
    )
      continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    // Clipped away by an ancestor with zero size is rare; ignore.
    let px = parseFloat(cs.fontSize);
    if (el instanceof SVGElement && typeof el.getScreenCTM === "function") {
      const m = el.getScreenCTM();
      if (m) px *= Math.hypot(m.a, m.b);
    }
    if (px < 10.95) {
      const key = `${el.tagName.toLowerCase()}.${(el.getAttribute("class") ?? "").split(/\s+/)[0]}|${px.toFixed(1)}`;
      if (!small.has(key)) small.set(key, { text: text.slice(0, 30), px });
    }
  }
  for (const [key, v] of small) {
    problems.push(
      `text under 11px: <${key.split("|")[0]}> ${v.px.toFixed(1)}px "${v.text}"`
    );
  }
  return problems;
}

// ---- demo mode -------------------------------------------------------------
async function ensureDemo(page, url) {
  await page.goto(url, { waitUntil: "networkidle" });
  // Locate the switch by role and accessible name, not by position or test id.
  const sw = page.getByRole("switch", { name: /demo/i }).first();
  await sw.waitFor({ state: "visible", timeout: 4000 }).catch(() => {});
  if (await sw.count()) {
    // The switch is hidden on some viewports; open nothing, just try it.
    if (await sw.isVisible()) {
      if ((await sw.getAttribute("aria-checked")) === "false") {
        await sw.click();
        const dlg = page.getByRole("alertdialog");
        await dlg.waitFor({ timeout: 5000 });
        // Confirm button is the last one (Cancel, then the action).
        await dlg.getByRole("button").last().click();
        await page.waitForTimeout(3500);
        await page.goto(url, { waitUntil: "networkidle" });
      }
      return "switch";
    }
  }
  // Fallback: no usable switch (e.g. collapsed shell). Set the flag and reload.
  await page.evaluate(() => localStorage.setItem("demo-mode", "true"));
  await page.goto(url, { waitUntil: "networkidle" });
  if (!warnedFallback) {
    warnedFallback = true;
    console.warn(
      "warn: no visible Demo switch, fell back to localStorage demo-mode (server state may be off)"
    );
  }
  return "localStorage";
}
let warnedFallback = false;

// ---- run -------------------------------------------------------------------
const browser = await chromium.launch();
const failures = [];
const warnings = [];
const files = [];
let demoVia = "n/a";

try {
  for (const theme of THEMES) {
    for (const { w, h } of SIZES) {
      const label = `${w}-${theme}`;

      if (route) {
        const ctx = await browser.newContext({
          viewport: { width: w, height: h },
          deviceScaleFactor: 1,
          colorScheme: theme,
        });
        await ctx.addInitScript((t) => {
          localStorage.setItem("theme", t);
        }, theme);
        // Demo mode is a server cookie, so it works at every width (the
        // sidebar switch is hidden on phones).
        await ctx.addCookies([
          { name: "bk-demo-mode", value: "demo", url: base },
        ]);
        const page = await ctx.newPage();
        const errs = [];
        page.on("pageerror", (e) =>
          errs.push(`page error: ${String(e).slice(0, 300)}`)
        );
        page.on("console", (m) => {
          if (m.type() !== "error") return;
          const t = m.text();
          if (
            /favicon/i.test(t) ||
            (/Failed to load resource/.test(t) &&
              /404/.test(t) &&
              /favicon/i.test(m.location().url ?? ""))
          )
            return;
          errs.push(`console error: ${t.slice(0, 300)}`);
        });
        // Demo mode lives in server memory and can reset when the dev server
        // reloads modules, so make sure it is on for every context.
        demoVia = await ensureDemo(page, base + route);
        await page.waitForTimeout(2500);
        const problems = [...(await page.evaluate(pageChecks)), ...errs];
        const file = `${slug}-${label}-app.png`;
        await page.screenshot({ path: join(outDir, file), fullPage: true });
        files.push(file);
        for (const p of problems) failures.push(`app ${label}: ${p}`);
        await ctx.close();
      }

      if (protoUrl) {
        const ctx = await browser.newContext({
          viewport: { width: w, height: h },
          deviceScaleFactor: 1,
          colorScheme: theme,
        });
        const page = await ctx.newPage();
        const q = [];
        if (theme === "light") q.push("theme=light");
        if (state) q.push(`state=${encodeURIComponent(state)}`);
        await page.goto(protoUrl + (q.length ? `?${q.join("&")}` : ""), {
          waitUntil: "load",
        });
        await page.waitForTimeout(1200);
        const problems = await page.evaluate(pageChecks);
        const file = `${slug}-${label}-proto.png`;
        await page.screenshot({ path: join(outDir, file), fullPage: true });
        files.push(file);
        for (const p of problems) warnings.push(`proto ${label}: ${p}`);
        await ctx.close();
      }
    }
  }
} finally {
  await browser.close();
}

const report = {
  tag,
  route,
  proto: protoArg,
  state,
  demoVia,
  files,
  failures,
  warnings,
};
writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(`Output: ${outDir}`);
for (const f of files) console.log(`  ${f}`);
for (const w of warnings) console.log(`WARN ${w}`);
for (const f of failures) console.log(`FAIL ${f}`);
console.log(
  failures.length
    ? `\n${failures.length} hard failure(s)`
    : "\nAll hard checks passed"
);
process.exit(failures.length ? 1 : 0);
