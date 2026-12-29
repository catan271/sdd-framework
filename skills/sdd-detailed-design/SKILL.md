---
name: sdd-detailed-design
description: Write or update technical designs (API, DB, FE, BE docs and technical common rules) in an SDD project. Use after the REQ and SCR docs for a feature are approved, or when an endpoint, table, frontend structure or backend logic changes.
---

# Detailed design layer: how it's built

Derive these from the approved REQ and SCR docs. The default doc types are:

| Type | One doc per | Folder | Contains |
|---|---|---|---|
| API | endpoint | `docs/detailed-design/api/` | method + path, auth, request, response, errors, validation, side effects |
| DB | table or entity | `docs/detailed-design/database/` | columns, keys, indexes, constraints, relations, migration notes |
| FE | screen | `docs/detailed-design/frontend/` | route, components that matter to the design (optional), state, mapping of each SCR event to its API calls, client validation |
| BE | service or use case with real logic | `docs/detailed-design/backend/` | processing flow, transactions, rules applied, external calls, jobs |

Technical common rules go in `COM` docs under `docs/detailed-design/common/`: architecture, conventions, error format, auth, logging.

The project's `.sdd/config.json` may define other types, for example BAT for batch jobs. Use a type's template from `.sdd/rules/templates/` when one exists.

## Steps

1. **Read:**
   - the approved REQ and SCR docs
   - the existing detailed designs and technical common rules
   - `.sdd/rules/`
   - **the code**: the real architecture, naming, error handling and existing tables and endpoints. In a docs repo, that's the code in the sibling repos that `code.dirs` point into, read in place; each repo's `AGENTS.md` and `.sdd/rules/` tell you its conventions.

   Designs must fit the codebase as it is. A refactor is its own decision.
2. **List the docs needed** for this change, new and changed, each with a one-line purpose. Reuse existing endpoints and tables where they fit.
3. **Ask once,** with proposed answers. Cover only real technical choices the code and docs don't settle, such as paging style, soft or hard delete, sync or async.
4. **Write the docs** from the templates. Every SCR item and event that needs data has to trace to an API, and every API field to a DB column or a computed rule.
   - `status: review`, `rev: 1`.
   - `parents` pinned to their revs: an FE doc's parent is its SCR, an API doc's parent is the SCRs and REQs it serves.
   - `uses`: the technical common docs.
5. **Run `node .sdd/check.mjs check`** and fix any errors. Then run `coverage` and make sure every approved SCR and REQ in scope has something below it.
6. **Present** the doc list with one line each, and ask for one approval.
7. **When the user approves:** set `status: approved` on those docs. The design is ready to build:
   > "Design approved. I'll build it now. I'll tag the code with `@sdd`, then run `sdd-verify`."

   In a docs repo, build in a session opened in each code repo instead, so the work gets that repo's instructions, tooling and worktrees. Tell the user which docs each repo implements, for example "app_be: API-003, DB-002; app_fe: FE-004".

## Rules

- **Allowed:** schemas, field tables, signatures, status codes, payload examples, SQL DDL for tables, and sequence or flow diagrams (Mermaid).
- **Not allowed:** function bodies or step-by-step code. The implementation is the code.
- A design that only restates the SCR adds nothing. If an FE doc would be just "a form that calls API-003", put that mapping in one line of the SCR's events and skip the FE doc. Do this only when the project's config doesn't require one.
- **FE component structure is optional and is not a file plan.** List only the route entry, reused or shared components, and components with their own state or logic. Map SCR items where they are rendered or in the Events table. The code repo's conventions decide how to split; a part earns its own component when it is reused, owns state or logic, or the parent gets too long to read, not by handing its parent's state back through several callbacks.

## Red flags

| Thought | Reality |
|---|---|
| "Every SCR block gets its own component node" | List only reused or stateful components; the code repo decides the rest. |
