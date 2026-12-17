# Architecture Decision Records

Every technical decision on the `agentic` track is recorded here. The process is defined in [ADR-0001](0001-branching-and-adr-process.md); new records start from the [template](0000-template.md).

| ADR                                                   | Title                                                                             | Status   | Date       |
| ----------------------------------------------------- | --------------------------------------------------------------------------------- | -------- | ---------- |
| [0001](0001-branching-and-adr-process.md)             | Develop on a long-lived `agentic` integration branch and record decisions as ADRs | Accepted | 2026-12-17 |
| [0002](0002-agent-acts-through-shared-command-bus.md) | Let the agent act through a shared command bus, with the UI showing what it did   | Accepted | 2026-12-17 |

## Quick rules

- One decision per ADR, numbered sequentially: `NNNN-short-title.md`.
- Accepted ADRs are not rewritten. To change a decision, write a new ADR that supersedes the old one, and update both statuses and this index.
- Include the options you rejected and why. Note the date and version of any library or API you checked.
- Fundamental choices with real trade-offs are written as **Proposed** with a recommendation and decided by the owner. Routine choices are decided and recorded directly.
