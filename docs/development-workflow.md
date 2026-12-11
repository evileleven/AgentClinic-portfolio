# Spec-driven development workflow

The constitution separates project purpose, implementation constraints and sequencing. Feature specifications turn roadmap items into reviewable requirements, ordered task groups and acceptance checks. Codex turned the course's grouped coding-agent questions into a grouped interactive prompt and waited for human decisions before drafting or implementing.

| Document | Responsibility |
| --- | --- |
| [Mission](../specs/mission.md) | Audience, product purpose and success criteria |
| [Tech stack](../specs/tech-stack.md) | Approved technologies, styling and test conventions |
| [Roadmap](../specs/roadmap.md) | Phase scope and sequence |
| [MVP requirements](../specs/2026-12-10-mvp-completion/requirements.md) | Approved scope and behavioral constraints |
| [MVP plan](../specs/2026-12-10-mvp-completion/plan.md) | Dependency-ordered implementation groups |
| [MVP validation](../specs/2026-12-10-mvp-completion/validation.md) | Acceptance criteria, observed results and pending checks |
| [AGENTS.md](../AGENTS.md) | Repository conventions for contributors and coding agents |

## From approval to integration

The human developer made scope choices, approved specs and authorized Git actions. Codex inspected the code, implemented the task groups, ran tests and documented results. Work progressed through local feature branches into `main`, including the Hello Hono, Agent Profiles and Ailments, and MVP milestones. The MVP was merged locally at `594ba84` by explicit request. The validation record still lists human browser acceptance as pending.

Four specialized reviewers examined database integrity and concurrency, backend correctness and security, frontend usability and accessibility, and specification compliance and tests. Three ran concurrently and the fourth followed when a slot opened. Findings were consolidated, reproduced, prioritized and addressed after approval. Examples include loopback binding, stable fixture keys after staff creates records, preserving agent context, field-specific accessible errors, and separate-connection races across distinct overlapping slots. [Validation evidence](../specs/2026-12-10-mvp-completion/validation.md)
