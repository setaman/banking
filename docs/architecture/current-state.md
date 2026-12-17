# Current state of the codebase (audit)

**Audited:** 2026-12-17, at `main` commit `fad217e` (the starting point of the `agentic` branch).
**Purpose:** a factual baseline for the `agentic` track. It records what exists, what we can build on, and what stands in the way of the [vision](../vision.md). Update this file when the facts change, or replace it with the target architecture docs once Phase 1 lands.

---

## 1. Summary

BanKing is a local-first personal finance app: a single Next.js process that imports DKB transactions into a local JSON file and shows dashboards, insights, a what-if sandbox and an AI assistant. It already uses the Vercel AI SDK v7 with 15 typed, read-only finance tools, a grounding gate and inline visualizations. The assistant, however, lives on one page (`/assistant`), holds one conversation in `localStorage`, and cannot touch the UI or change any data. The codebase has no test framework and no CI.

The good news for the vision: the tool layer, provider abstraction and evidence UI are a solid base. The work ahead is mostly new layers (shell, UI-action contract, threads, permissions, audit), not a rewrite.

## 2. Stack (installed versions)

| Area         | Choice                                                                                 | Version                                                     |
| ------------ | -------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Framework    | Next.js App Router, React Server Components                                            | next 16.1.4, react 19.2.3                                   |
| Language     | TypeScript, strict                                                                     | 5.x                                                         |
| Runtime      | Node.js                                                                                | `engines.node >= 22` (required by the Claude Code provider) |
| Styling      | Tailwind CSS 4, shadcn/ui (Radix), Vivid design system (`.bk-*` classes)               | tailwindcss 4                                               |
| Charts       | ECharts via `echarts-for-react`                                                        | echarts 6                                                   |
| Validation   | Zod                                                                                    | 4.3.6                                                       |
| Persistence  | LowDB (JSON files under `data/`)                                                       | lowdb 7.0.1                                                 |
| AI           | Vercel AI SDK, `@ai-sdk/react` `useChat`                                               | ai 7.1.5, @ai-sdk/react 4.x                                 |
| AI providers | OpenAI, Anthropic, Google, Ollama, Claude Code (community provider over the local CLI) | provider packages v4                                        |

## 3. Structure

```
src/
  app/                    App Router pages: / (dashboard), /insights, /transactions,
                          /sandbox, /assistant, /settings, /sync-history
    api/chat/route.ts     Streaming chat endpoint (about 1,040 lines)
    api/sync/route.ts     DKB sync trigger
  actions/                8 server-action modules ("use server"): accounts, transactions,
                          stats, insights, sync, demo, credentials, ai
  lib/
    banking/              Unified banking types + DKB adapter (api, mapper), sync, transfers
    db/                   LowDB setup, schema, demo seed, backup
    stats/                Pure calculation engine (dashboard, insights, sandbox projector)
    ai/                   Provider factory, system prompt, 15 tools, visualization schema,
                          Claude Code lockdown
  components/             Feature folders (assistant, dashboard, insights, sandbox, ...),
                          shared building blocks, shadcn/ui primitives
  contexts/               DemoProvider, SyncProvider (React context)
  hooks/                  use-chat-persistence, use-date-range, use-scenarios
  config/ai.ts            AI profiles in banking.config.json (gitignored)
scripts/checks/           Engine checks run with tsx (no test framework)
```

## 4. How it works today

### Data flow

- Pages are mostly Server Components that call server actions, which read LowDB through `getDb()`.
- Two databases: `data/db.json` (real) and `data/db-demo.json` (demo). The mode is chosen per browser by the `bk-demo-mode` cookie. Demo data is generated per day.
- DKB sync uses a session cookie the user pastes at sync time. It is not persisted. The DKB integration is **import only**: there is no way to move money.
- Client state is local: React context for demo and sync status, `localStorage` for chat history and sandbox scenarios. There is no global client store and no URL-level state contract beyond normal routes and query params.

### AI assistant

- `/assistant` is a client page using `useChat` with `DefaultChatTransport` against `POST /api/chat`.
- The route validates `UIMessage[]` with `safeValidateUIMessages`, trims history to 10 pairs, rate limits in memory (30 requests per minute), and calls `streamText` with `financeTools`, `stopWhen: stepCountIs(5)`, and a `prepareStep` that forces a tool call on step 0 for likely data questions.
- For the Claude Code provider, which runs its own agent loop, a stream-level gate (`requireToolResult`) holds the answer until a finance tool result exists, with one retry.
- Tools (`src/lib/ai/tools/*`) wrap existing server actions and stats functions. All 15 are **read-only**. `search_transactions` returns at most 50 PII-stripped rows.
- Answers can embed visualizations (bar, line, pie, stat, table) through a Zod-validated spec, and each answer has a collapsed "How I got this" evidence panel.
- Conversation state: one conversation, persisted in `localStorage` with a part allowlist. No server-side threads.
- Provider profiles (several, one active, switchable per conversation) live in `banking.config.json`.

### Quality gates

- `npm run lint`, `npm run lint:design` (design-system rules, must be 0), `npm run check:engine` (calculation checks via tsx), `npx tsc --noEmit`.
- No unit or end-to-end test framework. No `.github/` directory, so no CI.
- A Playwright screenshot harness exists under `qa/redesign/` for visual review.

### Repository conventions

- `AGENTS.md` sets an "agency role-play" for coding agents (non-technical customer, `react-specialist` writes all code, `docs/PROJECT-STATE.md` updated every session). The `agentic` track keeps the coding conventions but replaces the role-play where it conflicts; see the "Agentic track" section at the top of `AGENTS.md` and [ADR-0001](../adr/0001-branching-and-adr-process.md).
- The repository is **public**. Everything in `docs/` (vision, ADRs, research) is visible to anyone.

## 5. What we can build on

| Asset                                                                               | Why it matters for the vision                                                                                       |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Typed tool layer with Zod schemas                                                   | Directly reusable as the backend half of the capability surface.                                                    |
| AI SDK v7 already in place, incl. `prepareStep`, stop conditions, typed `UIMessage` | Client-side tools, tool approval and multi-step control are available without a stack change (to verify in an ADR). |
| Grounding gate and evidence panel                                                   | A first version of "every answer is attributable"; receipts can extend it.                                          |
| Visualization spec                                                                  | A pattern for the agent rendering structured UI, which UI actions can generalise.                                   |
| Provider abstraction with five providers                                            | Model choice per thread or per sub-agent is mostly configuration.                                                   |
| Demo mode with a separate database                                                  | A safe playground for agent write actions and evals.                                                                |
| Pure stats engine with checks                                                       | Sub-agents and tools can rely on deterministic, tested calculations.                                                |

## 6. Gaps against the vision

| Gap                | Today                                                                                | Needed (phase)                                                   |
| ------------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Assistant presence | A page at `/assistant`; state lost on navigation unless reloaded from `localStorage` | A shell at the root layout that survives navigation (1)          |
| UI actions         | None; the agent cannot navigate, filter or fill                                      | A typed UI-action contract executed on the client (1)            |
| Receipts and undo  | Evidence panel only, nothing to undo                                                 | Receipts and an undo stack for every action (1, 2)               |
| Write tools        | All tools read-only                                                                  | Write tools behind risk tiers and confirmation (2, 4)            |
| Threads            | One conversation in `localStorage`                                                   | Server-side threads and messages (2)                             |
| Context management | Last 10 message pairs, coverage dates in the system prompt                           | Page context, selection, summaries, budgets (2)                  |
| Sub-agents         | None                                                                                 | Background jobs with visible progress (2)                        |
| Audit log          | None                                                                                 | Append-only record of every agent action (2)                     |
| Voice              | None                                                                                 | LiveKit realtime voice sharing the same tools (3)                |
| Tests and CI       | Engine checks only, no CI                                                            | Unit tests, agent evals, CI on PRs into `agentic` (1 onwards)    |
| Request limits     | `maxDuration = 60` s, in-memory rate limit, single process                           | Long-running agents may need a different runtime (open question) |
| Code size          | `api/chat/route.ts` about 1,040 lines mixing validation, gates and streaming         | Split into an agent runtime module before extending it (1)       |

## 7. Risks and constraints

- **Local-first versus agent infrastructure.** Threads, audit and background sub-agents usually assume a server database and a long-lived worker. LowDB and a single Next.js process may not carry that. This needs an ADR early in Phase 1 or 2.
- **Public repository.** Research and ADRs are public; no secrets, personal data or employer-specific material may go into them.
- **Prompt injection through bank data.** Transaction descriptions are untrusted text that reaches the model. Today the tools are read-only, which limits the blast radius; write tools change that.
- **Provider limits.** The step budget was lowered to 5 because of free-tier rate limits. Sub-agents multiply requests; cost and rate budgets need to be explicit.
- **No safety net.** Without tests and CI, refactoring the chat route and adding a shell is risky. Adding a test runner and CI is an early Phase 1 task.
