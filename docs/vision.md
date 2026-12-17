# Vision: App in Agent

**Status:** Living document. Owner-approved direction for the `agentic` track.
**Last updated:** 2026-12-17

This document states what the `agentic` track is building and why. Every decision that changes it goes through an ADR (see [`docs/adr/`](adr/README.md)). For how the code works today, see [`docs/architecture/current-state.md`](architecture/current-state.md).

---

## 1. The thesis

Most products integrate AI agents **into** the app. We want to invert that: the AI assistant **wraps** the app, and the app (its UI and its backend) becomes the agent's toolset.

> **App in Agent, not Agent in App.**

### How agent integration has evolved so far

| Stage                | Pattern                                                                     | Where the agent lives                       |
| -------------------- | --------------------------------------------------------------------------- | ------------------------------------------- |
| 1                    | A chat window on one view                                                   | Inside a page                               |
| 2                    | Several chat windows across the app                                         | Inside several pages                        |
| 3                    | An agentic workbench with chats and tasks (e.g. issue trackers with agents) | Inside a dedicated area of the app          |
| 4                    | Always-on bots that run in the background                                   | Next to the app, talking to it through APIs |
| **5 (this project)** | **The assistant is the outer shell; the app is its tool**                   | **Around the app**                          |

At stages 1 to 4 the app is in charge and the agent is a feature. At stage 5 the assistant is always present, on every screen, and acts on the user's behalf through the same UI the user sees, or through backend tools when that is the better route.

### What that means in practice

- **Always there.** One assistant, reachable from every page at any time, by text or by voice. It does not reset when the user navigates.
- **The UI is a tool.** The agent can navigate, open, select, filter, fill, check, highlight and undo, and the user watches it happen in the real interface instead of reading about it in a chat bubble.
- **The backend is a tool too.** Queries, analytics, simulations and (later) mutations are exposed as typed tools, so the agent can work without driving the UI when that is faster or safer.
- **The agent manages its own work.** It keeps threads, decides what context each one needs, and can hand a job to a sub-agent (for example "categorise last month" while the user keeps talking).
- **Every action is a receipt.** Each thing the agent does shows up as an inline, attributable receipt ("6 transactions recategorised") with **Undo** where the action is reversible.

### Reference interaction

The direction comes from an earlier mobile prototype: a detail screen with a persistent assistant sheet at the bottom and realtime voice. The user says _"Mark all inspections as done, except the oil change."_ The assistant answers in one line, performs the checks in the visible form, and lists receipts underneath: "6 items checked", "Oil change left open", with an **Undo** link. This project takes that pattern further: production-grade context management, threads, sub-agents, permissions and audit, in the banking domain.

---

## 2. Principles

1. **Production-oriented, not a demo.** Real context management, threads, sub-agents, permissions, undo and audit for every agent action.
2. **Visible, attributable, reversible.** The user can always see what the agent did, that the agent (not the user) did it, and undo it where possible.
3. **Confirmation for risk.** Actions that move money, share data or cannot be undone require explicit user confirmation, every time. The agent may prepare them, never execute them silently.
4. **One capability surface.** UI actions and backend tools are declared through one typed contract, so the agent, tests and the audit log all speak the same language.
5. **Peak current stack, verified.** We use the best available tools (Vercel AI SDK well beyond basic chat, LiveKit for realtime voice, and so on). Versions and APIs are verified against current documentation at decision time and recorded in an ADR, never assumed.
6. **Research before building.** Options are compared and trade-offs written down before committing to a library or pattern.
7. **Local-first stays.** BanKing keeps user data on the user's machine. Any data that leaves it (to an LLM provider, to a voice service) is explicit, minimal and documented.

## 3. Non-goals

- A nicer chat page. The existing `/assistant` page is a starting point, not the destination.
- Autonomous money movement. The agent never executes a risky banking action without a confirmation step the user sees.
- A demo that only works on the happy path. Errors, interruptions, rate limits and undo are part of the design.

---

## 4. Roadmap

Each phase runs through several threads, rounds and iterations. A phase ends when its exit criteria hold on the `agentic` branch, not when a single PR merges.

### Phase 0: Foundation and research

**Goal:** a shared understanding of the idea, the repo and the way we work.

- Audit of the existing codebase ([current-state.md](architecture/current-state.md)).
- Integration branch `agentic` and the ADR process ([ADR-0001](adr/0001-branching-and-adr-process.md)).
- A critical research review of the idea: prior art, pros and cons, feasibility, what already exists, where it breaks ([research 0001](research/0001-grill-the-idea.md)).
- A proof of concept that tests the riskiest assumption (likely: can an agent reliably drive the real UI through a typed contract, with receipts and undo?).

**Exit:** the research and PoC results are written up, and the first architecture ADRs for Phase 1 are proposed.

### Phase 1: Assistant shell and UI-as-tools contract

**Goal:** the assistant wraps every page, and the app exposes a typed capability surface.

- A persistent assistant shell mounted at the root layout, surviving navigation, on desktop and phone.
- The UI-as-tools contract: how a page declares actions (navigate, filter, select, fill, highlight) the agent can call, how the client executes them, and how results flow back.
- Action receipts and undo for UI actions.
- Migration of the existing read-only finance tools onto the same contract.

**Exit:** from any page, the agent can drive at least the transactions, dashboard and sandbox views through the contract, with receipts and undo.

### Phase 2: Threads, context, sub-agents and permissions

**Goal:** the agent manages its own work like a capable colleague.

- Server-side thread and message persistence (replacing the single localStorage conversation).
- Context management: what each thread sees (current page, selection, earlier results), summarisation and budgets.
- Sub-agents for longer background jobs, with progress visible to the user.
- A permission model: tool risk tiers, confirmation rules, and an audit log for every agent action.

**Exit:** a user can run parallel threads, delegate a background job, and review an audit trail of everything the agent did.

### Phase 3: Realtime voice

**Goal:** talking to the assistant is as natural as typing.

- Realtime voice through LiveKit (agent framework, transport, turn detection, interruption).
- The same tools, receipts and confirmations as the text path; voice is another input, not another agent.

**Exit:** a full task (for example "show me what I spent on restaurants in November and flag anything unusual") works end to end by voice, including interruption and undo.

### Phase 4: Banking domain hardening

**Goal:** the pattern holds up in a domain where mistakes cost money.

- Write actions in the banking domain (categorisation, budgets, rules, and simulated or sandboxed payments) behind the permission model.
- Security review: prompt injection through transaction text, data minimisation towards providers, confirmation UX for risky actions.
- Evaluation suite for agent behaviour (grounding, tool choice, refusal of unsafe actions).

**Exit:** a documented threat model, passing evals, and confirmation flows for every risky action.

---

## 5. Open questions

These become ADRs as they are decided:

- Where does the agent runtime live: in the browser, on the Next.js server, or in a separate agent service? How does it survive navigation and reloads?
- How do UI actions reach the client: client-side tool execution in the AI SDK, a command bus, or a protocol such as MCP or an agent-UI protocol?
- How are threads and audit records stored, given the local-first constraint (LowDB today)?
- Which model and provider setup do sub-agents use, and how is cost bounded?
- How does voice share state and tools with the text path?
- Which banking write actions are real, and which are simulated, given that the DKB integration is read-only?

## 6. How we work

- Integration branch `agentic`, feature branches off it, PRs into `agentic`. Merges into `main` only with the owner's approval. See [ADR-0001](adr/0001-branching-and-adr-process.md).
- Every technical decision is an ADR in [`docs/adr/`](adr/README.md). Architecture lives in [`docs/architecture/`](architecture/README.md) and is updated in the same PR as the code it describes.
- Small, reviewable PRs, each referencing the ADR or roadmap item it implements.
