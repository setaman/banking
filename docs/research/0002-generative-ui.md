# Research 0002: Generative UI for the App-in-Agent assistant

- **Status:** Research complete. Three-tier model is the working direction; the tier 2 library choice (json-render vs A2UI) is deferred to the concrete architecture work (see §8)
- **Date:** 2026-12-17
- **Phase:** 0 (foundation and research)
- **Question:** How can the assistant go beyond the screens we ship and build whatever UI a request needs, without giving up the banking guarantees (visible, attributable, reversible, confirmed)?
- **Related:** `docs/research/0001` (App-in-Agent grilling), `docs/adr/0002-agent-acts-through-shared-command-bus.md`, `docs/design/ai-assistant-ui.md` (current assistant spec), `src/lib/ai/visualization.ts` (today's chart spec)

All versions below were checked against the npm registry and primary docs on 2026-12-17. Re-check before adopting; this space moves monthly.

---

## 1. Why this matters for App-in-Agent

In App-in-Agent the app is the agent's toolset. Today that toolset has two halves:

1. **UI-as-tools.** The agent drives screens we built (navigate, filter, fill, check, undo). Phase 1.
2. **Backend tools.** The agent calls read and write services directly.

Both stop at the edge of what we designed. If the user asks "show me what I spent on the kids versus last year, split by who paid, and let me move the overspend into savings", no screen fits. Today the agent answers in prose plus a fenced chart block. Generative UI is the third half: **the agent can make a new piece of the app on demand**, render it where the user is, and wire its controls to the same tools it already uses.

The goal is not "pretty charts in chat". It is that the agent's answer can be an _interactive, live, app-native surface_ that can later be pinned and kept as part of the app.

## 2. What we have today

- `src/lib/ai/visualization.ts`: a Zod discriminated union of five shapes (bar, line, pie, stat, table). The model writes them as fenced `visualization` JSON blocks inside Markdown; `visualization-renderer.tsx` parses and renders them.
- Typed tool parts (`InferUITools<typeof financeTools>`) and an evidence panel that renders real rows from `search_transactions` and `get_largest_expenses`.
- AI SDK `ai@^7.1.5`, `@ai-sdk/react@^4`, Zod 4, Next 16, React 19.2, Vivid design system with a closed token scale and `lint:design`.

Gaps that matter for generative UI:

- **Numbers are transcribed by the model.** A chart's `value` fields are typed by the LLM from tool output. One copy error and the user sees a wrong figure in a banking app. This is the biggest correctness risk in the current design.
- **Read-only and static.** No controls, no state, no actions, no way for the UI to talk back to the agent.
- **Inline only.** A visualization can only live inside a chat message. It cannot appear on the page, become a panel, or be kept.
- **Spec lives in text.** Parsing fenced JSON out of Markdown means no streaming of partial UI, no typed tool part, no validation feedback to the model.

## 3. The landscape (December 2026)

The industry has converged on three tiers, named by how much control the frontend keeps ([CopilotKit, Jan 2026](https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026)):

| Tier                      | Agent produces                                                                 | Frontend owns                        | Freedom        | Safety and consistency  |
| ------------------------- | ------------------------------------------------------------------------------ | ------------------------------------ | -------------- | ----------------------- |
| **Static (tool-bound)**   | Choice of a prebuilt component plus its props                                  | Layout, components, behaviour        | Low            | Highest                 |
| **Declarative (catalog)** | A JSON tree composed from a registered catalog, with data bindings and actions | Components, styling, action handling | Medium to high | High                    |
| **Open-ended (code)**     | HTML/JS rendered in a sandboxed iframe                                         | Only the frame and the bridge        | Highest        | Lowest; needs isolation |

### 3.1 Options examined

**Vercel AI SDK 7** (`ai@7.1.10`, `@ai-sdk/react@4.0.206`). We already use it. Its generative UI story is the static tier done well: typed `tool-<name>` parts with states (`input-streaming`, `input-available`, `output-available`, `output-error`, approval requested), typed and updatable `data-*` parts (same `id` updates in place, `transient` parts skip history), resumable streams, and `toolApproval` on `streamText` (replaces the deprecated `needsApproval`). Async generator `execute` yields preliminary results, which suits progressive UI. AI SDK RSC (`streamUI`) is still experimental and is not the production path. New in 7: an MCP Apps host (`mcpAppClientCapabilities`, `splitMCPAppTools`, `readMCPAppResource` in `@ai-sdk/mcp`, `MCPAppRenderer` in `@ai-sdk/react`). Sources: [Generative UI docs](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces), [Tools and tool calling](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling), [MCP Apps](https://ai-sdk.dev/docs/ai-sdk-core/mcp-apps), [AI SDK 7 streaming overview](https://www.developersdigest.tech/blog/streaming-and-generative-ui-for-agents).

**json-render** (Vercel Labs, `@json-render/core` and `/react` `0.24.0`, Apache-2.0). Declarative tier. You define a **catalog** (components and actions with Zod prop schemas), a **registry** maps catalog types to React components, the model emits a flat spec (`root` plus an `elements` map of `{type, props, children}`), and `<Renderer>` renders it. `StateProvider`, `VisibilityProvider` and `ActionProvider` give data binding, conditional visibility and actions. Streams progressively (`useUIStream`). `catalog.prompt()` generates the system prompt for the catalog. Ships shadcn definitions, which matches our primitives. 0.24 adds MCP tasks, elicitation, events and WebMCP via `@json-render/mcp`. Caveats: pre-1.0, fast-moving, a reviewer found the 0.24 package out of step with the repo's main branch. Sources: [repo](https://github.com/vercel-labs/json-render), [0.24 notes](https://news.sulat.com/2026/12/12/json-render/).

**A2UI** (Google, protocol 1.0, `@a2ui/react` `0.17.1`, Apache-2.0). Declarative tier as an open protocol. Agents send surfaces (`createSurface`, component updates, `updateDataModel`) that apps render with **their own registered components**. 1.0 adds **bidirectional function calls** (`callRendererFunction`, `callAgentFunction`), each function declaring `allowedCallers` (`rendererOnly` default, `agentOnly`, `rendererOrAgent`), and `requiresUserActivation` for sensitive actions, which forces renderer-only and blocks agent-triggered calls without a real user gesture. Multiple catalogs can mix on one surface. Data binding is resolved by the renderer, so sensitive values need not pass through the model. Renderers for React, Lit, Angular, Flutter, SwiftUI; Compose at 0.9. Travels over A2A or AG-UI. MIME `application/a2ui+json`. Adopters include Atlassian. Sources: [a2ui.org](https://a2ui.org/), [InfoQ on 1.0](https://www.infoq.com/news/2026/12/google-a2ui-1/).

**MCP Apps** (official MCP extension `io.modelcontextprotocol/ui`, spec 2026-01-26 stable, `@modelcontextprotocol/ext-apps` `2.2.0`). Open-ended tier, standardised. A tool links a `ui://` resource (`text/html;profile=mcp-app`) via `_meta.ui.resourceUri`. Hosts render it in a sandboxed iframe on a separate origin with a CSP built from declared domains (default: no network). App and host talk JSON-RPC over `postMessage`: the app can call `tools/call` (only tools whose `visibility` includes `app`), `ui/message`, `ui/update-model-context`, `ui/open-link`. Hosts may require approval for any of these. Supported by Claude, ChatGPT, VS Code, AI SDK 7, assistant-ui, TanStack AI. Source: [spec](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx).

**AG-UI** (`@ag-ui/core` `1.0.5`). An event protocol between agent backend and frontend (31 event types: runs, text, tool calls, reasoning, state snapshots plus JSON Patch, interrupts, subagents). It is a _transport_, not a UI format; A2UI can ride on it. It overlaps with the AI SDK UI message stream we already have. Worth it only if we add a non-TypeScript agent backend. Source: [docs](https://docs.ag-ui.com/introduction).

**WebMCP** (W3C draft, Chrome origin trial since Chrome 149). Pages register tools with `document.modelContext.registerTool` (older `navigator.modelContext` being phased out; feature-detect). Not generative UI, but directly relevant to App-in-Agent: our UI-as-tools registry could be exposed to _browser_ agents too. Only Gemini in Chrome consumes it today. Source: [overview](https://www.datacamp.com/tutorial/webmcp-tutorial).

**Hosted or framework products** (considered, not recommended):

- _Tambo_ (`@tambo-ai/react` 1.4.0): register React components with Zod, agent picks and streams props. Good, but brings its own hosted backend for threads and agent execution, which collides with owning context, threads and sub-agents ourselves.
- _CopilotKit_ (1.93): full agent frontend stack on AG-UI. Same issue: it wants to be the agent runtime.
- _Thesys C1_: hosted generative UI API. Sends financial context to a third party and owns the rendering; wrong fit for a bank.
- _assistant-ui_ (0.15): good chat primitives and an MCP Apps renderer; we already have our own assistant shell.

**Evidence that open-ended generation is worth having.** Google's paper "Generative UI: LLMs are Effective UI Generators" found raters strongly preferred generated interactive pages over Markdown answers when latency was ignored; it ships as Gemini "dynamic view" ([Google Research](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/)). The caveats are the ones we care about: latency, and the paper compares against plain text, not against a good catalog.

## 4. Banking constraints that decide the design

1. **No model-typed numbers.** Every money figure on a generated surface must come from a deterministic query, never from model-written literals. The spec references data; the host resolves it.
2. **Every action is a registered action.** (Per ADR-0002: a typed command on the shared command bus, with the same gating as agent actions.) A button on a generated surface can only invoke an action from the same registry the agent uses (UI-as-tools and backend tools), so it gets the same receipt, audit entry, undo and permission tier. Generated UI never gets its own side effects.
3. **Confirmation chrome is never generated.** Approval of a risky action (transfer, standing order, limit change) is rendered by trusted host components outside any generated surface, with a real user gesture. A generated surface can _request_ an action; it cannot _confirm_ one. This blocks UI spoofing and prompt-injected "click here to confirm" layouts.
4. **Generated content is labelled.** The user can always tell app-built UI from agent-built UI (subtle marker, provenance on hover: which thread, which data, when).
5. **Design-system conformance by construction.** Catalog components are Vivid components; the agent picks and composes, it does not style. Open-ended surfaces are fenced visually and functionally.
6. **Data minimisation.** Prefer bindings resolved on our side over pasting account data into prompts. No third-party rendering services.

## 5. Recommendation: catalog first, sandbox as escape hatch

Adopt a three-tier model with clear defaults:

### Tier 1: Tool-bound components (default for known tasks)

Typed AI SDK tool parts render existing app components: action receipts with undo (as in the earlier mobile prototype), transaction lists, account cards, the confirmation sheet. Zero new tech. This is also how Phase 1 UI-as-tools shows its work.

### Tier 2: Declarative surfaces from the Vivid catalog (default for "build me a view")

The agent composes a surface spec from a catalog of our own components. Proposed stack: **json-render** as the renderer and spec format, carried over AI SDK 7.

- **Catalog:** about 15 to 20 entries to start. Layout (Stack, Grid, Card, Section, Tabs), data display (Stat, Table, BarChart, LineChart, Donut, Sparkline, TransactionList, AccountCard), inputs (Select, DateRange, AmountInput, Toggle, Slider), and action (Button bound to a registry action). The five current `visualization` shapes migrate into it.
- **Data by reference.** Data props accept a binding, not a literal: `{ "$query": "spendByCategory", "args": { "from": "2026-11-01", "to": "2026-11-30" } }`. The host resolves bindings against whitelisted read queries (the existing finance tools' functions) and feeds the components. The model sees results only when it asked for them as a tool call. Literal numbers in money props fail validation.
- **Actions by reference.** `Button.action` names a registry action plus args. Dispatch goes through the same permission tier, receipt, audit and undo pipeline as an agent tool call. Write actions above the "safe" tier route to the host confirmation sheet (constraint 3), echoing A2UI's `requiresUserActivation`.
- **Transport.** A `render_surface` tool whose input is the spec. AI SDK 7 tool input streaming gives progressive render for free, the result is a typed tool part in history, and validation errors go back to the model as tool errors so it can self-correct. Updates to a live surface use `data-surface` parts with a stable `id` (update in place).
- **Placement (the App-in-Agent twist).** A surface has a placement: `inline` (assistant sheet), `panel` (docked beside the current page), or `page` (a generated route, e.g. `/views/:id`). The user can **pin** a surface; it is stored as a spec (not pixels) and re-resolves bindings on each open, so it stays live. Pinned surfaces become part of the user's app. The agent extends the app, which is the whole thesis.
- **Two-way state.** Inputs on a surface write to surface state; state changes are visible to the agent as context (via `ui/update-model-context`-style notifications) so "make it quarterly" or the user dragging a slider both work.

### Tier 3: Sandboxed canvas (opt-in for bespoke analysis)

For what no catalog can express (custom simulation, unusual chart, an explorable model), the agent may write HTML/JS that runs as an **MCP App** in a sandboxed iframe on a separate origin, using AI SDK 7's `MCPAppRenderer`. Rules: no network (default CSP), data passed in by the host through the bridge, read-only (the app-visible tool list contains only read queries), clearly framed as a canvas, never allowed to request write actions. If this tier proves its worth, a write path can be designed later; it is out of scope now.

### Why json-render over A2UI for tier 2

|                       | json-render                                                  | A2UI 1.0                                                               |
| --------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Fit with our stack    | Native: Zod catalogs, React, shadcn defs, made for AI SDK    | React renderer at 0.17; Zod not native                                 |
| Interop               | MCP Apps bridge; no cross-vendor standard                    | Open protocol, multi-platform renderers, Atlassian and others adopting |
| Security primitives   | Catalog-only rendering; action confirmation is ours to build | `allowedCallers`, `requiresUserActivation` built into the protocol     |
| Maturity              | 0.24, fast-moving, some package/repo drift                   | 1.0 spec, renderers still pre-1.0                                      |
| Effort to first spike | Low                                                          | Medium                                                                 |

json-render wins on velocity in a Next.js + AI SDK + Zod codebase; A2UI wins on standardisation and has the nicer security vocabulary, which we borrow regardless. Mitigation: keep our catalog definitions (Zod schemas plus action registry) as the single source of truth and keep json-render behind a thin adapter, so emitting A2UI later (for a mobile client, or to be rendered inside someone else's agent) is a projection, not a rewrite.

### What we explicitly do not do

- AI SDK RSC `streamUI` (experimental, server components in the stream, hard to persist and audit).
- Free-form generated React compiled in the main app origin.
- Hosted generative UI services (Thesys) or agent runtimes that own threads (Tambo, CopilotKit) while context, threads and sub-agents are our core work.
- AG-UI now. Revisit if a non-TS agent backend appears.

## 6. Open questions for the spikes

1. **Who composes?** The main agent writing specs inline is simple but bloats its context with catalog docs. Alternative: main agent calls `compose_view(intent, dataRefs)` and a fast **UI-composer sub-agent** with the catalog prompt returns the spec. Fits Phase 2 sub-agents. Measure quality and latency both ways.
2. **Latency budget.** Target first meaningful paint of a surface under 1.5 s after the tool call starts; streaming skeletons per element. Needs measurement with our providers.
3. **Binding language.** Named queries with typed args (safe, limited) versus a small expression language (flexible, harder to audit). Start with named queries.
4. **Pinned surface lifecycle.** Versioning when the catalog changes; migrations of stored specs; who owns a pinned view the agent later edits (receipts plus undo apply here too).
5. **Evaluation.** A golden set of 30 to 50 requests with expected surface properties (right components, all money bound, no literal figures, valid actions), run per model and per catalog change.
6. **WebMCP.** Whether to register UI-as-tools on `document.modelContext` once the origin trial stabilises, so external browser agents can drive BanKing too. Track, do not build.

## 7. Proposed next steps

1. **ADR:** record the three-tier model and the tier 2 library choice once decided (§8).
2. **Spike A (tier 2, about 3 days):** `render_surface` tool plus a 6-component Vivid catalog (Card, Stack, Stat, BarChart, Table, Button) with `$query` bindings over two existing finance tools; inline placement only. Exit criterion: the five current visualization shapes are replaced and no money literal reaches the screen.
3. **Spike B (placement):** panel and page placements plus pin/unpin with spec persistence in lowdb.
4. **Spike C (actions):** surface Button to registry action to receipt with undo, and a write action routed to host confirmation. Depends on the Phase 1 command bus (ADR-0002).
5. **Spike D (tier 3, later):** one MCP App canvas, read-only, via `MCPAppRenderer`, to judge whether the open-ended tier earns its keep.

## 8. Decision (deferred)

Fundamental architecture choice with trade-offs. Reviewed 2026-12-17: the tier model and guardrails are the working direction; json-render vs A2UI will be decided when the concrete architecture is designed, then recorded as an ADR. The proposal stands as:

> Adopt the three-tier model (tool-bound, declarative catalog, sandboxed canvas) with **json-render** behind an adapter for tier 2, data and actions only by reference, and confirmation chrome never generated.

Alternatives: A2UI as the tier 2 format from day one (standard first, slower start); code-first generation everywhere (maximum freedom, weakest guarantees); catalog only with no sandbox tier (safest, least ambitious).

## Sources

- AI SDK: [Generative UI](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces), [Tools and tool calling](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling), [MCP Apps](https://ai-sdk.dev/docs/ai-sdk-core/mcp-apps), [Vercel KB: AI SDK MCP Apps](https://vercel.com/kb/guide/ai-sdk-mcp-apps), [AI SDK 7 streaming and generative UI](https://www.developersdigest.tech/blog/streaming-and-generative-ui-for-agents)
- json-render: [GitHub](https://github.com/vercel-labs/json-render), [releases](https://github.com/vercel-labs/json-render/releases), [0.24 write-up](https://news.sulat.com/2026/12/12/json-render/)
- A2UI: [a2ui.org](https://a2ui.org/), [InfoQ: A2UI 1.0](https://www.infoq.com/news/2026/12/google-a2ui-1/)
- MCP Apps: [spec 2026-01-26](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx), [SEP-1865](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1865)
- AG-UI: [docs](https://docs.ag-ui.com/introduction); CopilotKit: [Developer's guide to generative UI in 2026](https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026), [generative-ui examples](https://github.com/CopilotKit/generative-ui)
- WebMCP: [DataCamp tutorial](https://www.datacamp.com/tutorial/webmcp-tutorial), [API status notes](https://mcpplaygroundonline.com/blog/what-is-webmcp)
- Tambo: [Introducing Tambo 1.0](https://tambo.co/blog/posts/introducing-tambo-generative-ui); Thesys: [C1 launch](https://www.businesswire.com/news/home/20250418761213/en)
- Google Research: [Generative UI](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/)
