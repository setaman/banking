/**
 * W04 assistant engine check. Run: npx --yes tsx scripts/checks/assistant-engine.check.ts
 *
 * Unit-checks, on synthetic data: deriveSteps, the evidence summary / filters
 * / truncation text, message metadata, the persistence round trip (old blob
 * without metadata, new blob with the stopped flag), the outgoing-request
 * shell sanitiser, and that the AI SDK's own validator + converter accept a
 * stopped answer followed by a follow-up (the same calls the route makes).
 */
import assert from "node:assert/strict";

import { convertToModelMessages, safeValidateUIMessages } from "ai";
import type { UIMessage } from "ai";

import {
  MAX_PERSISTED_MESSAGES,
  buildPersistedMessages,
  parseStoredConversation,
  serialize,
  toUIMessage,
} from "../../src/hooks/use-chat-persistence";
import {
  buildEvidenceSummary,
  buildFiltersLine,
  formatDateRange,
  formatEvidenceDate,
  parseTransactionEvidence,
} from "../../src/lib/ai/parse-tool-evidence";
import {
  THINKING_STEP_ID,
  collectFirstSeen,
  deriveSteps,
  dropEmptyAssistantShells,
  finishedLookups,
  mergeMessageMetadata,
  readMessageMetadata,
  type StepPartLike,
} from "../../src/lib/ai/tool-steps";

let passed = 0;
function check(name: string, fn: () => void | Promise<void>): Promise<void> {
  return Promise.resolve(fn()).then(
    () => {
      passed++;
      console.log(`ok   ${name}`);
    },
    (err: unknown) => {
      console.error(`FAIL ${name}`);
      throw err;
    }
  );
}

const row = (date: string, amount = -10) => ({
  date,
  amount,
  description: "d",
  counterparty: "c",
  category: "Groceries",
});

const searchOutput = {
  transactions: [row("2026-11-03"), row("2026-11-28")],
  totalMatches: 2,
  totalMatched: 2,
  returned: 2,
  truncated: false,
  note: "n",
  appliedFilters: {
    search: null,
    category: "Groceries",
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    direction: "debit",
    minAmount: null,
    maxAmount: null,
    limit: 20,
  },
};

async function main(): Promise<void> {
  // ---- dates ---------------------------------------------------------------
  await check("date formatting", () => {
    assert.equal(formatEvidenceDate("2026-11-28"), "28 Nov 2026");
    assert.equal(
      formatDateRange("2026-11-01", "2026-11-28", "compact"),
      "1 to 28 Nov 2026"
    );
    assert.equal(
      formatDateRange("2026-10-01", "2026-11-28", "compact"),
      "1 Oct to 28 Nov 2026"
    );
    assert.equal(
      formatDateRange("2026-11-01", "2026-11-28", "detail"),
      "1 Nov to 28 Nov 2026"
    );
    assert.equal(
      formatDateRange("2026-11-01", "2026-11-30", "full"),
      "1 Nov 2026 to 30 Nov 2026"
    );
    assert.equal(
      formatDateRange("2025-12-01", "2026-11-28", "detail"),
      "1 Dec 2025 to 28 Nov 2026"
    );
    assert.equal(formatDateRange(null, null), null);
  });

  // ---- evidence ------------------------------------------------------------
  await check("filters line", () => {
    const e = parseTransactionEvidence("search_transactions", searchOutput);
    assert.ok(e);
    assert.equal(
      e.filtersLine,
      "Filters: Groceries, 1 Nov 2026 to 30 Nov 2026, expenses only"
    );
    assert.equal(buildFiltersLine(null), null);
  });

  await check("evidence summary: one search", () => {
    const summary = buildEvidenceSummary([
      { toolName: "search_transactions", output: searchOutput },
    ]);
    assert.equal(
      summary,
      "Searched your transactions: 2 found, 3 to 28 Nov 2026"
    );
  });

  await check("evidence summary: several lookups", () => {
    const summary = buildEvidenceSummary([
      { toolName: "get_monthly_cash_flow", output: { months: [] } },
      {
        toolName: "get_largest_expenses",
        output: { expenses: [row("2026-08-04")], totalMatches: 50 },
      },
    ]);
    assert.equal(summary, "2 lookups in your transactions");
    assert.equal(buildEvidenceSummary([]), null);
  });

  await check("counts and truncation note", () => {
    const e = parseTransactionEvidence("search_transactions", {
      transactions: Array.from({ length: 50 }, (_, i) =>
        row(`2026-10-${String((i % 28) + 1).padStart(2, "0")}`)
      ),
      totalMatches: 213,
      truncated: true,
    });
    assert.ok(e);
    assert.equal(e.shown, 50);
    assert.equal(e.total, 213);
    assert.equal(
      e.truncationNote,
      "Showing 50 of 213 matching transactions. Ask me to narrow the search for the full picture."
    );
    const largest = parseTransactionEvidence("get_largest_expenses", {
      expenses: Array.from({ length: 10 }, () => row("2026-10-15")),
      totalMatches: 63,
    });
    assert.ok(largest);
    assert.equal(largest.truncated, true);
    assert.equal(
      largest.detail,
      "10 largest of 63 expenses, 15 Oct to 15 Oct 2026"
    );
  });

  await check(
    "old persisted search output (no totalMatched) still parses",
    () => {
      const { totalMatched: _a, returned: _b, ...old } = searchOutput;
      void _a;
      void _b;
      const e = parseTransactionEvidence("search_transactions", old);
      assert.ok(e);
      assert.equal(e.total, 2);
    }
  );

  // ---- steps ---------------------------------------------------------------
  const NOW = 1_000_000_000_000;

  await check("deriveSteps: thinking row before any part", () => {
    const early = deriveSteps([], {}, NOW);
    assert.equal(early.length, 1);
    assert.equal(early[0].id, THINKING_STEP_ID);
    assert.equal(early[0].label, "Thinking…");
    assert.equal(early[0].status, "running");
    assert.equal(early[0].elapsedSec, null, "hidden under 3 s");
    const late = deriveSteps([], { [THINKING_STEP_ID]: NOW - 4500 }, NOW);
    assert.equal(late[0].elapsedSec, 4);
    // a text part means the answer is streaming: no placeholder
    assert.equal(
      deriveSteps([{ type: "text", text: "Hi" }], {}, NOW).length,
      0
    );
  });

  await check("deriveSteps: running, done, error, empty", () => {
    const parts: StepPartLike[] = [
      { type: "step-start" },
      {
        type: "tool-get_monthly_cash_flow",
        toolCallId: "a",
        state: "output-available",
        input: { startDate: "2026-06-01", endDate: "2026-10-31" },
        output: { months: [] },
      },
      {
        type: "tool-search_transactions",
        toolCallId: "b",
        state: "output-available",
        input: {},
        output: searchOutput,
      },
      {
        type: "tool-search_transactions",
        toolCallId: "c",
        state: "output-available",
        input: {},
        output: { transactions: [], totalMatches: 0, truncated: false },
      },
      {
        type: "tool-get_accounts",
        toolCallId: "d",
        state: "output-error",
        input: {},
        errorText: "boom",
      },
      {
        type: "tool-get_largest_expenses",
        toolCallId: "e",
        state: "input-available",
        input: {},
      },
      { type: "text", text: "partial" },
    ];
    const steps = deriveSteps(parts, { e: NOW - 6200 }, NOW);
    assert.deepEqual(
      steps.map((s) => [s.id, s.status]),
      [
        ["a", "done"],
        ["b", "done"],
        ["c", "error"],
        ["d", "error"],
        ["e", "running"],
      ]
    );
    assert.equal(steps[0].label, "Reviewed monthly cash flow");
    assert.equal(steps[0].detail, "1 Jun to 31 Oct 2026");
    assert.equal(steps[1].label, "Searched your transactions");
    assert.equal(steps[1].detail, "2 found, 3 Nov to 28 Nov 2026");
    assert.equal(
      steps[1].filtersLine,
      "Filters: Groceries, 1 Nov 2026 to 30 Nov 2026, expenses only"
    );
    assert.equal(
      steps[2].detail,
      "No matching transactions found for this search."
    );
    assert.equal(steps[3].detail, "boom");
    assert.equal(steps[4].label, "Finding your largest expenses…");
    assert.equal(steps[4].elapsedSec, 6);
    assert.equal(steps[0].elapsedSec, null);
  });

  await check("collectFirstSeen is stable and referentially cheap", () => {
    const parts: StepPartLike[] = [
      { type: "tool-get_accounts", toolCallId: "x", state: "input-available" },
    ];
    const first = collectFirstSeen(parts, {}, 5);
    assert.deepEqual(first, { x: 5 });
    assert.equal(collectFirstSeen(parts, first, 99), first);
    assert.deepEqual(collectFirstSeen([], {}, 7), { [THINKING_STEP_ID]: 7 });
    assert.equal(finishedLookups(parts).length, 0);
  });

  // ---- metadata + persistence ---------------------------------------------
  await check("metadata read/merge is defensive", () => {
    assert.deepEqual(readMessageMetadata(undefined), {});
    assert.deepEqual(readMessageMetadata("junk"), {});
    assert.deepEqual(
      readMessageMetadata({
        stopped: "yes",
        interrupted: true,
        stepSeenAt: { a: 1, b: "x" },
      }),
      { interrupted: true, stepSeenAt: { a: 1 } }
    );
    assert.deepEqual(
      mergeMessageMetadata(
        { stepSeenAt: { a: 1 } },
        { stopped: true, stepSeenAt: { b: 2 } }
      ),
      { stopped: true, stepSeenAt: { a: 1, b: 2 } }
    );
  });

  const user: UIMessage = {
    id: "u1",
    role: "user",
    parts: [{ type: "text", text: "Groceries in November?" }],
  };
  const stoppedAnswer: UIMessage = {
    id: "a1",
    role: "assistant",
    metadata: { stopped: true, stepSeenAt: { t1: 123 } },
    parts: [
      { type: "step-start" },
      {
        type: "tool-search_transactions",
        toolCallId: "t1",
        state: "output-available",
        input: { category: "Groceries" },
        output: searchOutput,
      } as UIMessage["parts"][number],
      // unfinished call + streaming text, as left behind by Stop
      {
        type: "tool-get_accounts",
        toolCallId: "t2",
        state: "input-streaming",
        input: undefined,
      } as UIMessage["parts"][number],
      { type: "text", text: "You spent 916,48", state: "streaming" },
    ],
  };

  await check(
    "persistence round trip: new blob keeps stopped + evidence",
    () => {
      const stamp = (id: string): string =>
        `2026-11-28T14:3${id === "u1" ? 1 : 2}:00.000Z`;
      const persisted = buildPersistedMessages([user, stoppedAnswer], stamp);
      const raw = serialize(persisted);
      const restored = parseStoredConversation(raw);
      assert.ok(restored);
      assert.equal(restored.length, 2);
      const answer = toUIMessage(restored[1]);
      assert.equal(readMessageMetadata(answer.metadata).stopped, true);
      assert.deepEqual(readMessageMetadata(answer.metadata).stepSeenAt, {
        t1: 123,
      });
      const types = answer.parts.map((p) => p.type);
      assert.deepEqual(types, [
        "step-start",
        "tool-search_transactions",
        "text",
      ]);
      const text = answer.parts[2];
      assert.ok(text.type === "text" && text.text === "You spent 916,48");
      assert.equal("state" in text ? text.state : undefined, undefined);
      // user message carries no stopped/steps
      assert.equal(
        readMessageMetadata(toUIMessage(restored[0]).metadata).stopped,
        undefined
      );
    }
  );

  await check("persistence: old blob without metadata restores", () => {
    const oldBlob = JSON.stringify({
      updatedAt: "2026-11-01T10:00:00.000Z",
      messages: [
        {
          id: "u0",
          role: "user",
          timestamp: "2026-11-01T10:00:00.000Z",
          parts: [{ type: "text", text: "hi" }],
        },
        {
          id: "a0",
          role: "assistant",
          timestamp: "2026-11-01T10:00:05.000Z",
          parts: [
            {
              type: "tool-search_transactions",
              toolCallId: "t0",
              state: "output-available",
              input: {},
              output: searchOutput,
            },
            { type: "text", text: "done" },
          ],
        },
      ],
    });
    const restored = parseStoredConversation(oldBlob);
    assert.ok(restored);
    assert.equal(restored.length, 2);
    assert.equal(restored[1].metadata, undefined);
    const ui = toUIMessage(restored[1]);
    assert.equal(ui.parts.length, 2);
    assert.equal("metadata" in ui, false);
  });

  await check(
    "persistence: malformed metadata is normalized, message kept",
    () => {
      const blob = JSON.stringify({
        messages: [
          {
            id: "u0",
            role: "user",
            timestamp: "t",
            parts: [{ type: "text", text: "hi" }],
            metadata: "garbage",
          },
        ],
      });
      const restored = parseStoredConversation(blob);
      assert.ok(restored);
      assert.equal(restored.length, 1);
      assert.equal(restored[0].metadata, undefined);
    }
  );

  await check(
    "persistence cap stays below the route's MAX_MESSAGES (50)",
    () => {
      assert.ok(MAX_PERSISTED_MESSAGES < 50);
    }
  );

  // ---- stopped answer + follow-up (what the route does) --------------------
  const followUp: UIMessage = {
    id: "u2",
    role: "user",
    parts: [{ type: "text", text: "And in October?" }],
  };

  await check(
    "follow-up after a stopped answer validates and converts",
    async () => {
      const stoppedWire = JSON.parse(
        JSON.stringify(stoppedAnswer)
      ) as UIMessage;
      const body = [user, stoppedWire, followUp];
      const validated = await safeValidateUIMessages<UIMessage>({
        messages: dropEmptyAssistantShells(body),
      });
      assert.ok(validated.success, "stopped message must be accepted");
      const model = await convertToModelMessages(validated.data, {
        ignoreIncompleteToolCalls: true,
      });
      assert.equal(model[model.length - 1].role, "user");
    }
  );

  await check(
    "stop before the first token: shell dropped, follow-up accepted",
    async () => {
      const shells: UIMessage[] = [
        { id: "s1", role: "assistant", parts: [] },
        { id: "s2", role: "assistant", parts: [{ type: "step-start" }] },
        {
          id: "s3",
          role: "assistant",
          parts: [
            { type: "step-start" },
            {
              type: "tool-get_accounts",
              toolCallId: "z",
              state: "input-streaming",
              input: undefined,
            } as UIMessage["parts"][number],
          ],
        },
      ];
      for (const shell of shells) {
        const body = [user, shell, followUp];
        const filtered = dropEmptyAssistantShells(body) as UIMessage[];
        assert.deepEqual(
          filtered.map((m) => m.id),
          ["u1", "u2"]
        );
        const validated = await safeValidateUIMessages<UIMessage>({
          messages: filtered,
        });
        assert.ok(validated.success);
      }
      // `ai` v7 no longer rejects an empty assistant shell: validation passes
      // and `convertToModelMessages` silently drops it. We keep the sanitiser
      // anyway so the shell never reaches a provider or the persisted history,
      // and so behaviour does not depend on this library detail. Pin what v7
      // does so a future change is noticed.
      const raw = await safeValidateUIMessages<UIMessage>({
        messages: [user, shells[0], followUp],
      });
      assert.ok(raw.success, "ai v7 accepts the empty shell");
      const rawModel = await convertToModelMessages(raw.data, {
        ignoreIncompleteToolCalls: true,
      });
      assert.ok(
        rawModel.every((m) => m.role !== "assistant"),
        "ai v7 drops the empty shell when converting"
      );
    }
  );

  await check("sanitiser leaves real and malformed messages alone", () => {
    const body = [user, stoppedAnswer, followUp];
    assert.equal((dropEmptyAssistantShells(body) as unknown[]).length, 3);
    assert.equal(dropEmptyAssistantShells("nope"), "nope");
    const hostile = [
      user,
      { role: "assistant", parts: [{ type: "data-steps", data: {} }] },
    ];
    // data-* parts are NOT silently dropped here; the route's allowlist rejects them
    assert.equal((dropEmptyAssistantShells(hostile) as unknown[]).length, 2);
  });

  console.log(`\n${passed} checks passed`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
