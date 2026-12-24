#!/usr/bin/env node
/**
 * Design lint (redesign W05).
 *
 * 1. Runs oxlint and keeps only the design rules (the design/restricted-syntax
 *    JS plugin in tools/, and no-restricted-imports), so unrelated lint issues
 *    do not get in the way.
 * 2. Scans src/styles/bk/**\/*.css: no colour literals (keywords transparent,
 *    currentColor and white are allowed) and font-size must be var() or on the
 *    allowlist (see risk R5 in the implementation plan).
 *
 * Usage: npm run lint:design [-- file ...]
 * Exit code 1 when anything is found. Warn-level findings count.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = process.cwd();
const args = process.argv.slice(2).map((a) => resolve(root, a));
const DESIGN_RULES = new Set([
  "design(restricted-syntax)",
  "design(restricted-imports)",
]);
const FONT_SIZES = new Set([
  "11px",
  "12px",
  "13px",
  "13.5px",
  "14px",
  "15px",
  "17px",
  "20px",
  "24px",
  "28px",
  "36px",
  "56px",
  "0.72em",
  "0.57em",
]);

/** @type {{ file: string; line: number; column: number; rule: string; message: string }[]} */
const findings = [];

// ---- ESLint part -----------------------------------------------------------
const isLintable = (f) =>
  /\.(ts|tsx)$/.test(f) && f.startsWith(join(root, "src") + "/");
const isBkCss = (f) =>
  f.endsWith(".css") && f.startsWith(join(root, "src/styles/bk") + "/");

const lintTargets = args.length ? args.filter(isLintable) : ["src"];
if (lintTargets.length) {
  let raw = "";
  try {
    raw = execFileSync(
      "npx",
      [
        "oxlint",
        "--format",
        "json",
        "--no-error-on-unmatched-pattern",
        ...lintTargets,
      ],
      { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
    );
  } catch (err) {
    // oxlint exits non-zero when it reports anything; stdout still holds the JSON.
    raw = err.stdout ?? "";
    if (!raw) throw err;
  }
  const parsed = JSON.parse(raw);
  const diagnostics = Array.isArray(parsed)
    ? parsed
    : (parsed.diagnostics ?? []);
  const seen = new Set();
  for (const d of diagnostics) {
    if (!DESIGN_RULES.has(d.code)) continue;
    const span = d.labels?.[0]?.span ?? {};
    const file = relative(root, resolve(root, d.filename ?? ""));
    const line = span.line ?? 0;
    const column = span.column ?? 0;
    const key = `${file}:${line}:${column}:${d.message}`;
    if (seen.has(key)) continue; // overlapping selectors report a node twice
    seen.add(key);
    findings.push({
      file,
      line,
      column,
      rule:
        d.code === "design(restricted-imports)"
          ? "imports"
          : classify(d.message),
      message: d.message,
    });
  }
}

function classify(message) {
  if (/raw palette/.test(message)) return "raw-palette";
  if (/arbitrary value/.test(message)) return "arbitrary-value";
  if (/mannerism/.test(message)) return "banned-mannerism";
  if (/inline style/.test(message)) return "inline-style-colour";
  if (/colour literal/.test(message)) return "colour-literal";
  return "other";
}

// ---- CSS part --------------------------------------------------------------
function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".css") ? [p] : [];
  });
}

const cssDir = join(root, "src/styles/bk");
let cssFiles = [];
try {
  cssFiles = args.length ? args.filter(isBkCss) : walk(cssDir);
} catch {
  /* directory missing: nothing to scan */
}

for (const file of cssFiles) {
  const text = readFileSync(file, "utf8");
  // Blank out comments but keep line numbers.
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, (c) =>
    c.replace(/[^\n]/g, " ")
  );
  clean.split("\n").forEach((line, i) => {
    const add = (rule, message, column) =>
      findings.push({
        file: relative(root, file),
        line: i + 1,
        column,
        rule,
        message,
      });
    for (const m of line.matchAll(
      /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color-mix)\(/g
    )) {
      add(
        "css-colour-literal",
        `Colour literal "${m[0]}" in bk CSS. Use a var(--bk-*) token.`,
        m.index + 1
      );
    }
    for (const m of line.matchAll(/(?<![\w-])font-size\s*:\s*([^;}]+)/g)) {
      const v = m[1].trim();
      if (v.startsWith("var(") || FONT_SIZES.has(v) || v === "inherit")
        continue;
      add(
        "css-font-size",
        `font-size "${v}" is not a var() or on the allowlist.`,
        m.index + 1
      );
    }
    // The `font:` shorthand carries a size too: weight/style? size[/line-height] family.
    for (const m of line.matchAll(
      /(?<![\w-])font\s*:\s*(?:[a-z0-9.]+\s+)*?(\d+(?:\.\d+)?(?:px|em|rem))(?:\s*\/|\s)/g
    )) {
      if (!FONT_SIZES.has(m[1])) {
        add(
          "css-font-size",
          `font shorthand size "${m[1]}" is not on the allowlist.`,
          m.index + 1
        );
      }
    }
  });
}

// ---- Report ----------------------------------------------------------------
findings.sort(
  (a, b) =>
    a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column
);
for (const f of findings) {
  console.log(`${f.file}:${f.line}:${f.column}  ${f.rule}  ${f.message}`);
}
const byRule = {};
for (const f of findings) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
console.log(`\nlint:design: ${findings.length} finding(s)`);
for (const [rule, n] of Object.entries(byRule).sort(([a], [b]) =>
  a < b ? -1 : a > b ? 1 : 0
))
  console.log(`  ${rule}: ${n}`);
process.exit(findings.length ? 1 : 0);
