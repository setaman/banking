import { designImportRules, designRules } from "./design-rules.mjs";

/** One oxlint rule that re-implements no-restricted-syntax from the shared selector list. */
const restrictedSyntax = {
  create(ctx) {
    const visitors = {};
    for (const { selector, message } of designRules) {
      const prev = visitors[selector];
      visitors[selector] = (node) => {
        if (prev) prev(node);
        ctx.report({ node, message });
      };
    }
    return visitors;
  },
};

const restrictedImports = {
  create(ctx) {
    const visitors = {};
    for (const { selector, message } of designImportRules) {
      visitors[selector] = (node) => ctx.report({ node, message });
    }
    return visitors;
  },
};

export default {
  meta: { name: "design" },
  rules: {
    "restricted-syntax": restrictedSyntax,
    "restricted-imports": restrictedImports,
  },
};
