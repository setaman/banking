# Research 0002: Generative UI for the App-in-Agent assistant

- **Status:** Research complete. Three-tier model is the working direction; the tier 2 library choice (json-render vs A2UI) is deferred to the concrete architecture work (see §8)
- **Date:** 2026-12-17; updated 2026-12-18 with OpenAI Intelligent UI and a scan of recent work (§3.2, §3.3, spikes E to I)
- **Phase:** 0 (foundation and research)
- **Question:** How can the assistant go beyond the screens we ship and build whatever UI a request needs, without giving up the banking guarantees (visible, attributable, reversible, confirmed)?
- **Related:** `docs/research/0001` (App-in-Agent grilling), `docs/adr/0002-agent-acts-through-shared-command-bus.md`, `docs/design/ai-assistant-ui.md` (current assistant spec), `src/lib/ai/visualization.ts` (today's chart spec)

All versions below were checked against the npm registry and primary docs on 2026-12-17 (re-checked 2026-12-18 in §3.3). Re-check before adopting; this space moves monthly.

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

### 3.2 OpenAI Intelligent UI (added 2026-12-18)

ChatGPT shipped "Intelligent UI" with GPT-6 on 2026-10-07: answers can contain charts, forms, buttons and small tools composed per request, and plain text is still used when it fits best. On 2026-12-18 OpenAI published how it is built ([How we built Intelligent UI in ChatGPT](https://openai.com/index/how-we-built-intelligent-ui/)). There is **no developer API** for it; ChatGPT apps for third parties still go through the MCP Apps based Apps SDK. So we can copy the patterns, not the product.

How it works, in seven parts:

1. **Format.** The model writes Markdown plus JSX plus JavaScript, "MDX-like but uses our own component library". Markdown because models know it and it is cheap in tokens; JSX to compose primitives (`box`, `text`, `checkbox`, `button`); JS for React-style state, bindings and callbacks, delimited so a control's code arrives just before the control. Inline HTML is an escape hatch (3D, Web Audio) and inherits shared styles.
2. **Primitive library with good defaults.** Components look right with no props, alone or combined. Granularity is deliberate: low enough for layouts nobody planned, high enough that the model does not rebuild a design system per answer.
3. **Streaming auto-close.** The compiler supplies the implicit end tag once a start tag is complete, so a component renders while its children are still streaming and a control is usable before the answer finishes.
4. **Server compiler, early async work.** Each response is compiled on the server into a JS program for the client. Async work starts as soon as its tag closes (an image search runs while the rest streams) and its result is patched in later.
5. **Sandboxed runtime and reconciler.** The program runs in an isolated sandbox, not with page privileges. A custom reconciler diffs program versions and keeps component identity and state across streamed updates, so a slider the user moved survives the next chunk.
6. **Native mobile renderers.** On mobile the same components render as native views (gestures, navigation, maps, image viewers). The component library updates over the air. Their stated reason: HTML is slow to generate and multiple WebViews crashed apps.
7. **Bridge safety model.** The sandbox talks to the host only through a bridge that carries UI updates and a limited set of allowed actions; direct network requests are blocked at the boundary. They red-teamed it with exfiltration attempts against a honeypot endpoint. Cost note: the compiler, runtime and renderer first more than doubled server CPU; profiling brought it to a low single-digit percentage.

**What it confirms for us.** OpenAI chose, for ChatGPT, _a fixed primitive library plus a compiler_ over raw HTML and over prebuilt cards. That is the same bet as our tier 2, and the same "narrow bridge" idea as ADR-0002.

**Where we differ.** They let the model write real JavaScript with its own state and callbacks. In banking that is the open-ended tier, not the default. Anything that shows or moves money stays declarative: no model-written logic, money only from `$query` bindings, actions only as registry references, confirmation only in host chrome (§4).

**Mapping onto tiers 2 and 3 and the command bus** (tier 1 already has typed, streamed tool parts and native components, so it is unaffected):

| Their technique                       | Tier 2 (declarative catalog)                                                                                                                                                                                                                           | Tier 3 (sandboxed canvas)                                                                                         | Command bus (ADR-0002)                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Markdown + JSX + JS format            | **Take the declarative half only.** Markdown + catalog markup, no JS. Token cost of our JSON spec is a real question (spike G)                                                                                                                         | **Candidate format.** JSX + JS over Vivid primitives, compiled on the server, run in the MCP App iframe (spike H) | n/a                                                                                                        |
| Primitives with good defaults         | **Adopt as a catalog rule:** every entry renders correctly with only its required props; no style props. Keep money-showing domain components (Stat, TransactionList, AccountCard) because they own formatting; add a few layout primitives below them | Bundle the same primitives into the canvas so it looks native instead of like a foreign page                      | n/a                                                                                                        |
| Streaming auto-close                  | **Adopt with a gate:** an element renders when its subtree is structurally complete; it becomes interactive only when its own props validate and its action reference resolves. Write actions stay disabled until the whole surface validates          | Free to adopt                                                                                                     | A half-streamed button never dispatches                                                                    |
| Compiler starts async work early      | **Adopt directly:** the host resolves a `$query` binding the moment its object closes in the stream, in parallel, and patches results in via `data-surface` parts (spike E)                                                                            | Host pre-resolves data passed in through the bridge                                                               | Read queries only; prefetch never writes                                                                   |
| Sandboxed runtime                     | Not needed: no generated code runs                                                                                                                                                                                                                     | **Same model:** separate origin, no network (CSP), MCP Apps already gives this                                    | n/a                                                                                                        |
| Reconciler keeps state across updates | **Adopt:** stable element ids; surface state keyed by id; agent edits ("make it quarterly") are patches; user input survives unless its element is removed or changes type (spike F). Also applies to pinned surfaces                                  | Their reconciler is the pattern if we run compiled programs (spike H)                                             | Each agent patch to a pinned surface is a command with a receipt and undo                                  |
| Native mobile renderers               | Keep the spec platform-neutral. Strengthens the "A2UI projection later" adapter, since A2UI and OpenUI both ship SwiftUI and Compose renderers                                                                                                         | WebView only; their WebView crash note argues for keeping canvases rare                                           | n/a                                                                                                        |
| Bridge with a limited action API      | Buttons name registry actions; the host dispatches                                                                                                                                                                                                     | Bridge exposes read queries only (app-visible tools); no writes in this tier                                      | **This is the bus.** Generated UI reaches the app only through it, with the same tiers, receipts and audit |
| Red-teaming with a honeypot           | Prompt injection via transaction text must not produce a spoofed confirmation or an unbound money figure (spike I)                                                                                                                                     | Exfiltration from the canvas to a honeypot must fail (spike I)                                                    | Audit shows the attempted command and its rejection                                                        |

### 3.3 Other recent work (scan 2026-12-18)

- **OpenUI (Thesys, open source, MIT).** Not the hosted C1 API we rejected: a self-hostable, compact, streaming-first language ("OpenUI Lang") with Zod-defined component libraries and renderers for React, Vue, Svelte, Angular, Swift and Compose, plus an A2UI bridge. `@openuidev/react-lang` and `@openuidev/lang-core` 1.3.1 (published 2026-12-17), `@openuidev/a2ui` 0.5.0. Vendor benchmark claims about 50% fewer tokens than json-render's JSON. It is the open counterpart to OpenAI's markup approach and becomes a **third candidate for the tier 2 format** next to json-render and A2UI (spike G). Sources: [repo](https://github.com/thesysdev/openui), [README](https://raw.githubusercontent.com/thesysdev/openui/main/README.md).
- **Google: A2UI and MCP Apps together** (June 2026). Three patterns: A2UI JSON returned by MCP tools (`application/a2ui+json`, no iframe), MCP Apps embedded inside an A2UI component, and an A2UI renderer bundled inside an MCP App. Google is considering an MCP extension for A2UI. This is our tier 2 plus tier 3 split, standardised. Source: [Google Developers Blog](https://developers.googleblog.com/en/a2ui-and-mcp-apps/).
- **MCP Apps as the cross-vendor tier 3.** Claude renders MCP Apps in chat (since January 2026) and added interactive visuals in March 2026; Microsoft 365 Copilot Chat shows interactive widgets from MCP-based agents (preview from early 2026); ChatGPT's Apps SDK is MCP Apps based. Our choice of MCP Apps for tier 3 holds. Sources: [MacRumors on Claude apps](https://www.macrumors.com/2026/01/27/claude-app-integration-asana-slack-figma-canva/), [MacRumors on Claude visuals](https://www.macrumors.com/2026/03/12/claude-visuals-conversations/), [MC1227627 summary](https://pupuweb.com/mc1227627-enhancing-model-context-protocol-mcp-based-agents-with-rich-interactive-ui-widgets-support).
- **Gemini dynamic view and visual layout.** No new generative UI release found since the November 2025 launch.
- **Versions re-checked 2026-12-18:** `ai` 7.1.15, `@ai-sdk/react` 4.0.211; json-render 0.24.0, `@a2ui/react` 0.17.1, ext-apps 2.2.0 and `@ag-ui/core` 1.0.5 unchanged.

Several late-2026 "AI news" aggregator items could not be confirmed against primary sources and are left out.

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
6. **Early interactivity.** Which controls may become live before a surface finishes streaming? Proposal: read-only inputs (filters, toggles) as soon as they validate; anything bound to a write action only after the whole surface validates.
7. **Wire format cost.** JSON specs are verbose; markup formats (OpenAI's MDX-like format, OpenUI Lang) claim large token savings. Measure tokens, time to first element and validity rate before choosing (spike G).
8. **WebMCP.** Whether to register UI-as-tools on `document.modelContext` once the origin trial stabilises, so external browser agents can drive BanKing too. Track, do not build.

## 7. Proposed next steps

1. **ADR:** record the three-tier model and the tier 2 library choice once decided (§8).
2. **Spike A (tier 2, about 3 days):** `render_surface` tool plus a 6-component Vivid catalog (Card, Stack, Stat, BarChart, Table, Button) with `$query` bindings over two existing finance tools; inline placement only. Exit criterion: the five current visualization shapes are replaced and no money literal reaches the screen.
3. **Spike B (placement):** panel and page placements plus pin/unpin with spec persistence in lowdb.
4. **Spike C (actions):** surface Button to registry action to receipt with undo, and a write action routed to host confirmation. Depends on the Phase 1 command bus (ADR-0002).
5. **Spike D (tier 3, later):** one MCP App canvas, read-only, via `MCPAppRenderer`, to judge whether the open-ended tier earns its keep.

Added 2026-12-18 from OpenAI's Intelligent UI (§3.2). Spike A also gains one exit criterion: every catalog component renders correctly with only its required props, and the catalog has no style props.

6. **Spike E (early binding resolution, about 1 day, on top of A):** resolve each `$query` binding on the server as soon as its object closes in the `render_surface` input stream, in parallel, and patch results in with `data-surface` parts. Render each element once its subtree is complete. Measure time to first real figure against resolving after the full spec, and against the 1.5 s budget in §6.2.
7. **Spike F (stable identity and state, about 1 day, on top of A):** stable element ids, surface state keyed by id, agent edits as patches. Exit criterion: the user sets a date range and a toggle, asks "make it quarterly", and both survive the agent's update; removing or retyping an element drops only its own state.
8. **Spike G (format bake-off, about 2 days):** json-render JSON vs OpenUI Lang vs a JSX-like catalog markup without JS (our own small parser), all compiled to the same internal spec. Run the §6.5 golden set per model; compare tokens, time to first element, validity rate and binding discipline (no money literals). Feeds the deferred tier 2 decision (§8).
9. **Spike H (tier 3 as compiled primitives, after D):** instead of free HTML, let the model write JSX plus JS over bundled Vivid primitives, compiled on the server and run inside the MCP App iframe with a reconciler that keeps state. Compare look, latency and failure rate with the HTML canvas from spike D. Bridge stays read-only.
10. **Spike I (red team, after C):** seed transaction descriptions and merchant names with prompt injections that try to make a surface show a fake confirmation, a literal money figure or a button bound to a write action, and make a canvas call a honeypot endpoint. Every attempt must fail validation or be blocked by CSP, and appear in the audit log.

## 8. Decision (deferred)

Fundamental architecture choice with trade-offs. Reviewed 2026-12-17: the tier model and guardrails are the working direction; json-render vs A2UI will be decided when the concrete architecture is designed, then recorded as an ADR. The proposal stands as:

> Adopt the three-tier model (tool-bound, declarative catalog, sandboxed canvas) with **json-render** behind an adapter for tier 2, data and actions only by reference, and confirmation chrome never generated.

Since 2026-12-18 OpenUI Lang is a third tier 2 format candidate; spike G compares all three before the ADR.

Alternatives: A2UI as the tier 2 format from day one (standard first, slower start); code-first generation everywhere (maximum freedom, weakest guarantees); catalog only with no sandbox tier (safest, least ambitious).

## Sources

- AI SDK: [Generative UI](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces), [Tools and tool calling](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling), [MCP Apps](https://ai-sdk.dev/docs/ai-sdk-core/mcp-apps), [Vercel KB: AI SDK MCP Apps](https://vercel.com/kb/guide/ai-sdk-mcp-apps), [AI SDK 7 streaming and generative UI](https://www.developersdigest.tech/blog/streaming-and-generative-ui-for-agents)
- json-render: [GitHub](https://github.com/vercel-labs/json-render), [releases](https://github.com/vercel-labs/json-render/releases), [0.24 write-up](https://news.sulat.com/2026/12/12/json-render/)
- A2UI: [a2ui.org](https://a2ui.org/), [InfoQ: A2UI 1.0](https://www.infoq.com/news/2026/12/google-a2ui-1/)
- MCP Apps: [spec 2026-01-26](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx), [SEP-1865](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/1865)
- AG-UI: [docs](https://docs.ag-ui.com/introduction); CopilotKit: [Developer's guide to generative UI in 2026](https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026), [generative-ui examples](https://github.com/CopilotKit/generative-ui)
- WebMCP: [DataCamp tutorial](https://www.datacamp.com/tutorial/webmcp-tutorial), [API status notes](https://mcpplaygroundonline.com/blog/what-is-webmcp)
- Tambo: [Introducing Tambo 1.0](https://tambo.co/blog/posts/introducing-tambo-generative-ui); Thesys: [C1 launch](https://www.businesswire.com/news/home/20250418761213/en)
- OpenAI: [How we built Intelligent UI in ChatGPT](https://openai.com/index/how-we-built-intelligent-ui/), [GPT-6 and Intelligent UI for everyone](https://openai.com/index/gpt-6-for-everyone/)
- OpenUI: [GitHub](https://github.com/thesysdev/openui); Google: [A2UI and MCP Apps](https://developers.googleblog.com/en/a2ui-and-mcp-apps/)
- Google Research: [Generative UI](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/)
