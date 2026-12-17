# ADR-0002: Let the agent act through a shared command bus, with the UI showing what it did

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** owner (decision), Claude (recommendation and write-up)
- **Phase / roadmap item:** Phase 1, UI-as-tools contract
- **Related:** [research 0001, section A2](../research/0001-grill-the-idea.md#a2--acting-through-the-ui-via-dom-or-pixels-is-the-wrong-abstraction), [vision](../vision.md), [ADR-0001](0001-branching-and-adr-process.md)

## Context

The vision says the agent acts on the user's behalf "through the UI (navigate, fill, check, undo) or through backend tools". That sentence allows two very different mechanisms: the agent operates the rendered UI the way a computer-use agent does, or the agent calls the same actions the UI calls and the UI reflects the result.

Findings from [research 0001](../research/0001-grill-the-idea.md) (checked 2026-12-17):

- Computer-use agents improved fast, but long-horizon real workflows still succeed only about 20% of the time on OSWorld 2.0, and each tool step adds about a second of latency in voice pipelines.
- Agents that read and click pages inherit indirect prompt injection from page content, and they act with the user's authenticated session (Brave's Comet findings). In BanKing, transaction descriptions are attacker-controlled text that would sit right in the DOM the agent reads.
- BanKing is a first-party app: we own every screen and every action, so there is nothing to scrape.
- Receipts, undo, risk tiers and audit (vision principles) need each action to have a stable identity, a schema and a declared reversibility. DOM clicks have none of these.

## Options considered

### Option A: Shared command bus, UI reflects agent actions

Every user-visible action is a typed command (id, input schema, permission tier, reversibility class, inverse or compensation, owning view). Buttons, keyboard palette, agent and automations all dispatch through the same bus. When the agent dispatches, the UI makes it visible: navigates to the view, highlights affected objects, shows a receipt with undo.

- Pros: fast (one call per intent), deterministic and testable (eval by ledger state diff), a natural place for permissions, receipts and undo, no DOM-level injection surface, commands can later be exported as MCP, WebMCP or Android AppFunctions tools.
- Cons: every screen must declare its commands before the agent can use it; risk that the UI and the command set drift apart; "watching the agent work" has to be designed explicitly instead of coming for free.

### Option B: Agent drives the rendered UI

The agent reads the DOM or screenshots and clicks, types and scrolls.

- Pros: works on any screen without instrumentation; the visible "agent operates the app" effect comes for free.
- Cons: slower and less reliable, especially on multi-step tasks; inherits prompt injection from page content; no natural hook for typed permissions, reversibility or audit; brittle against UI changes.

### Option C: Hybrid, bus first with DOM fallback

Commands for known actions; DOM driving only for screens not yet instrumented, behind extra confirmation.

- Pros: coverage from day one.
- Cons: keeps the whole DOM attack surface and a second execution path to secure and test; the fallback tends to become permanent and removes the pressure to declare commands.

## Decision

**Option A.** The agent acts only through the shared command bus. "Acting through the UI" means the UI visibly reflects each command the agent dispatches (navigation, highlight, receipt with undo); the agent does not click DOM elements or read screenshots. A ghost cursor or similar animation is allowed as presentation, never as the execution mechanism.

It beats B and C because it is the only option that gives every agent action an identity, a schema, a permission tier and a reversibility class, which the vision's receipt, undo and confirmation principles require, while avoiding the reliability and injection problems of UI driving.

## Consequences

- **Easier:** receipts and undo (a command knows its inverse), permission tiers and confirmation (declared per command), evals (seeded state plus ledger diff), keyboard command palette and automations for free, later export of the same commands to external agents.
- **Harder:** each screen must register its commands and publish a structured view model before the agent can act there. A screen without commands is invisible to the agent. We accept this as the cost of a typed contract.
- **Design work:** "visible agency" (how the UI shows an agent-dispatched command) becomes an explicit Phase 1 design task, not a side effect.
- **Generative UI:** buttons on generated surfaces dispatch commands through the same bus and go through the same gating; generated surfaces never get a separate side-effect path.
- **Follow-up ADRs:** command schema and registry (shape, registration per view, view model publishing); reversibility classes and action ledger; trust model (provenance tags, capability gating after external input, trusted chrome for confirmations).
- **Signals to revisit:** if more than a small share of real user requests need actions that no command covers, or if keeping commands in sync with the UI costs more than building the features, reconsider a constrained fallback (Option C) for read-only navigation.
