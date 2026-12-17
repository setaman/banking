# Architecture

This folder describes how BanKing's `agentic` track is built. It is kept current with the code: a PR that changes the architecture updates the relevant document in the same PR.

| Document                             | What it covers                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| [current-state.md](current-state.md) | Audit of the codebase at the start of the `agentic` track: stack, structure, AI assistant, gaps and risks |
| [../vision.md](../vision.md)         | The goal, principles and phased roadmap                                                                   |
| [../adr/](../adr/README.md)          | Architecture Decision Records: every technical decision and its reasoning                                 |

Documents to add as the phases progress (one per subject, created when the first decision on it is made):

- `assistant-shell.md`: how the always-present assistant is mounted and survives navigation (Phase 1)
- `capability-contract.md`: the UI-as-tools and backend-tools contract, receipts and undo (Phase 1)
- `agent-runtime.md`: where the agent loop runs, threads, context management, sub-agents (Phase 2)
- `permissions-and-audit.md`: risk tiers, confirmation, audit log (Phase 2)
- `voice.md`: realtime voice pipeline (Phase 3)
- `threat-model.md`: security review of the agent in the banking domain (Phase 4)

## Target shape (working hypothesis)

The diagram below is the direction from the vision, not a decision. Each box gets an ADR before it is built, and the diagram is updated when one is accepted.

```mermaid
flowchart TB
  user([User: text or voice])

  subgraph shell[Assistant shell: always present, every page]
    composer[Composer and voice input]
    receipts[Receipts, confirmations, undo]
    threads[Thread switcher]
  end

  subgraph app[The app as a toolset]
    ui[UI actions: navigate, filter, select, fill, highlight]
    pages[Pages: dashboard, transactions, insights, sandbox, settings]
  end

  subgraph runtime[Agent runtime]
    loop[Agent loop]
    ctx[Context manager]
    subagents[Sub-agents]
    perms[Permission and confirmation policy]
  end

  subgraph backend[Backend tools and data]
    tools[Domain tools: queries, analytics, simulations, writes]
    audit[(Audit log)]
    store[(Threads and messages)]
    db[(Banking data: LowDB today)]
  end

  user --> shell
  shell <--> loop
  loop --> ctx
  loop --> subagents
  loop --> perms
  perms --> ui
  perms --> tools
  ui --> pages
  tools --> db
  loop --> store
  perms --> audit
```

## Conventions

- Diagrams are Mermaid in Markdown, so they diff and review like code.
- A document states what is true on the `agentic` branch. Plans and options belong in ADRs, not here.
- Each document names the ADRs it depends on.
