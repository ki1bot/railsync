## RailSync Project Instructions

RailSync is a railway ticketing and reservation simulation system developed using Agentic Spec-Driven Development.

### Required Project Documentation

Before implementing or modifying any feature, inspect the following project documents:

- PRD.md — Product requirements and scope.
- ARCHITECTURE.md — System architecture and module boundaries.
- TECH_STACK.md — Approved technologies and dependencies.
- DATABASE.md — Database design, constraints, and migration strategy.
- API.md — Application communication and API contracts.
- DESIGN.md — UI/UX requirements and design system.
- TASKS.md — Implementation roadmap, priorities, and progress.
- README.md — Project setup and operational documentation.

### Development Rules

- Treat PRD.md as the authoritative product specification.
- Inspect the existing repository before implementing any requirement.
- Preserve the Laravel Go modular monolith architecture.
- Preserve React, TypeScript, Inertia.js, Tailwind CSS, PostgreSQL, Redis, and Docker Compose.
- Do not introduce additional technology stacks without approval.
- Prioritize MVP requirements before Post-MVP features.
- Preserve working functionality and existing transactional data.
- Enforce authentication, authorization, database integrity, and transaction consistency on the server.
- Prevent double booking, duplicate payments, and duplicate ticket check-ins.
- Never perform destructive database operations without approval.
- Never create commits, branches, pull requests, or push changes without approval.
- Run relevant tests after implementing changes.
- Update TASKS.md using actual implementation and testing evidence.
- Do not claim that a feature is completed or verified unless the relevant tests have passed.
- Document blockers, unresolved business decisions, and limitations.
- Load the applicable Laravel Go skills before modifying framework-specific code.
