import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Design rules (redesign W05). Warn-level until W30 raises them to error.
 * Selectors match string literals and template elements inside `className`
 * attributes and inside cn()/cva()/clsx() calls. esquery regexes cannot hold a
 * literal slash, so `\x2f` stands for "/".
 */
const CLASS_CONTEXTS = [
  "JSXAttribute[name.name='className']",
  "CallExpression[callee.name=/^(cn|cva|clsx)$/]",
];

/** One selector per (context, node kind) for a class-name regex. */
function classSelectors(re, message) {
  return CLASS_CONTEXTS.flatMap((ctx) => [
    { selector: `${ctx} Literal[value=/${re}/]`, message },
    { selector: `${ctx} TemplateElement[value.raw=/${re}/]`, message },
  ]);
}

const COLOUR_LITERAL = "#[0-9a-fA-F]{3,8}\\b|\\b(rgb|rgba|hsl|hsla|oklch)\\(";
const STYLE_COLOUR_PROPS =
  "^(color|background|backgroundColor|borderColor|borderTopColor|borderBottomColor|borderLeftColor|borderRightColor|outlineColor|fill|stroke|boxShadow|caretColor|accentColor)$";

const designRules = [
  ...classSelectors(
    "\\b(text|bg|border|ring|fill|stroke|from|to|via|divide|outline|shadow|accent|decoration|caret|placeholder)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]|-(white|black)\\x2f[0-9\\[]",
    "Design: raw palette class or white/black opacity. Use a token (bg-card, text-muted-foreground, border-border, ...)."
  ),
  ...classSelectors(
    "\\b(text|rounded|shadow|p|m|w|h|gap|space|inset|top|left|right|bottom|leading|tracking)-\\[",
    "Design: arbitrary value. Use the type, spacing and radius scales."
  ),
  ...classSelectors(
    "backdrop-blur|bg-gradient|bg-linear|glass-|text-glow|(^|[\\s:!])uppercase($|[\\s])|tracking-wid|hover:scale|animate-(pulse|bounce|ping)",
    "Design: banned mannerism (spec section 2)."
  ),
  {
    selector: `Literal[value=/${COLOUR_LITERAL}/]`,
    message:
      "Design: colour literal. Use a design token (var(--bk-*) or a Tailwind token class).",
  },
  {
    selector: `TemplateElement[value.raw=/${COLOUR_LITERAL}/]`,
    message:
      "Design: colour literal. Use a design token (var(--bk-*) or a Tailwind token class).",
  },
  {
    selector: `JSXAttribute[name.name='style'] Property[key.name=/${STYLE_COLOUR_PROPS}/] > Literal[value=/^(?!var\\(--bk-|transparent$|currentColor$|inherit$|none$|unset$|initial$|#|rgb|hsl|oklch)/]`,
    message: "Design: inline style colours must be var(--bk-*).",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/chart-theme.ts"],
    rules: {
      "no-restricted-syntax": ["warn", ...designRules],
      "no-restricted-imports": [
        "warn",
        {
          paths: [
            {
              name: "motion/react",
              message:
                "Design: no motion/react. Use CSS transitions (spec section 2).",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // One-time QA scripts and screenshots (gitignored, not part of the app):
    "qa/**",
  ]),
]);

export default eslintConfig;
