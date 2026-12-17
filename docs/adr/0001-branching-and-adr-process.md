# ADR-0001: Develop on a long-lived `agentic` integration branch and record decisions as ADRs

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** owner (direction), Claude (details)
- **Phase / roadmap item:** Phase 0, foundation
- **Related:** [vision](../vision.md), [current-state audit](../architecture/current-state.md)

## Context

The [vision](../vision.md) is a multi-phase rebuild of how the assistant relates to the app. It will take many iterations, and for long stretches the work will be incomplete: a shell without tools, tools without permissions, and so on. `main` holds a working, released app that should stay usable throughout.

The owner works on this as an engineer and wants every technical decision documented with its reasoning, while routine decisions are taken by Claude without asking. Work is done by several parallel agent sessions as well as by hand, so the process has to be explicit and written down where every session can find it.

## Options considered

### Option A: Trunk-based on `main` with feature flags

All work merges into `main` behind flags.

- Pros: no long-lived branch, no merge drift, continuous integration with the existing app.
- Cons: half-built agent infrastructure lands in the released app; every early experiment needs flag plumbing; `main` merges need the owner's approval, which would turn every routine step into an escalation.

### Option B: Long-lived `agentic` integration branch with feature branches

`agentic` branches from `main`; feature branches branch from `agentic` and merge back through PRs. `agentic` merges into `main` only at milestones the owner approves.

- Pros: freedom to restructure while `main` stays stable; Claude can merge routine PRs into `agentic` without escalation; milestones into `main` are deliberate, reviewable events.
- Cons: drift from `main` grows over time and needs regular syncing; the final merge into `main` can be large.

### Option C: A separate repository or fork

- Pros: complete isolation.
- Cons: loses history and shared fixes, doubles setup, and makes the eventual merge back the hardest of all options.

## Decision

**Option B.** The cost of drift is manageable because `main` changes slowly now, and the freedom to restructure is essential for this kind of work.

### Branching rules

1. `agentic` is the integration branch. It is created from `main` and never rebased or force-pushed.
2. Feature work happens on short-lived branches off `agentic`, named `agentic/<topic>` (for example `agentic/assistant-shell`). Agent sessions may use the branch name their environment assigns (for example `claude/<name>`); what matters is that the branch starts from `agentic` and its PR targets `agentic`.
3. PRs into `agentic` are small and reviewable, and each one references the ADR or roadmap item it implements. They are squash-merged. Claude may merge them once checks pass; the owner is asked only when the PR carries a decision that needs escalation (see below).
4. `main` is merged into `agentic` (merge commit, not rebase) whenever `main` changes, so drift stays small.
5. `agentic` is merged into `main` only with the owner's explicit approval, at the end of a phase or a milestone, through a PR.

### ADR process

1. Every technical decision is an ADR in `docs/adr/`, numbered sequentially (`NNNN-short-title.md`) from the [template](0000-template.md), and listed in the [index](README.md).
2. Statuses: **Proposed** (open for review), **Accepted** (in force), **Superseded by ADR-NNNN**, **Deprecated**. An accepted ADR is not rewritten; a change of mind is a new ADR that supersedes it. Typos and broken links may be fixed in place.
3. An ADR records the options considered and why the chosen one wins. Research comes first: library versions and APIs are checked against current documentation at the time of writing, and the ADR says when.
4. Who decides:
   - **Claude decides** routine matters (naming, file layout, tooling with a clear winner, minor scope calls, merges into `agentic`) and records them, as an ADR when the choice is technical and not obvious, otherwise in the PR description.
   - **The owner decides** fundamental architecture choices with real trade-offs, anything that changes the vision or the goal, merges into `main`, and anything that needs the owner's access or credentials. Claude brings these as a Proposed ADR with a recommendation.
5. Architecture documents in `docs/architecture/` describe what is true on `agentic` and are updated in the same PR as the code they describe.

## Consequences

- `main` stays a working app; experiments and partial layers live on `agentic`.
- Routine progress does not wait for the owner; fundamental choices reach the owner as a written proposal with a recommendation.
- Someone has to keep `agentic` in sync with `main`. Any session that notices `main` has moved merges it in.
- The eventual merge into `main` will be large. To limit the pain, phases should end in a state that could ship, even if behind a flag.
- The repository's `AGENTS.md` role-play (non-technical customer, all code by one agent role) does not fit this track. `AGENTS.md` now points agents on `agentic` to the vision and this ADR, which win where they conflict.
- Signal to revisit: if drift between `main` and `agentic` causes repeated painful merges, or if `main` stops changing entirely, reconsider moving to trunk-based work on `agentic` itself.
