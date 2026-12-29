---
name: sdd-verify
description: Check that code matches the approved SDD docs, add @sdd tags, and report or fix mismatches. Use after implementing a designed change, before calling a feature done, or when the user asks whether the code matches the specs.
---

# Verify code against docs

## Steps

1. **Set the scope.**
   - Take the docs of the change just built, or the IDs or area the user names.
   - Run `node .sdd/check.mjs trace <ID>` for each to find tagged code.
   - Use `git diff` / `git status` to find changed files that have no tag yet.
2. **Tag the code.** Each unit that implements a doc gets one `@sdd` comment at its declaration:
   - a component
   - a route handler
   - a service function
   - a model, entity or migration

   For example, `// @sdd API-003` or `// @sdd FE-002 SCR-002#EVT-001`. Tag declarations, not individual lines. Add an anchor only when a unit implements specific items or events.
3. **Compare item by item:**
   - **SCR / FE:** items (type, required, format, default), events (validation, calls, navigation, messages and their text), states, permissions.
   - **API:** path, method, auth, request and response fields, error codes, validation.
   - **DB:** columns, types, nullability, defaults, indexes and constraints against the migrations and models.
   - **BE:** flow steps, transactions, the business rules (BR-NNN) that apply.
   - **REQ:** each acceptance criterion (AC-NNN) has a test or a manual check you actually ran.

   Run the project's tests if it has them.
4. **Report** one table: `Doc#anchor | Expected | Found | Verdict`. The verdict is one of:
   - **match**
   - **code wrong:** fix it now. The code breaks approved docs, so this is a bug.
   - **doc outdated:** the code is intended. Propose the doc change through `sdd-change`. Don't edit approved docs yourself. In a code repo, list the proposed changes for the user to make in the docs repo.
   - **unclear:** ask the user.

   List only the mismatches, plus a count of the matches.
5. **Run `check` and `coverage`.** In a code repo, `check` covers this repo's tags, and `coverage` lists docs untagged in every repo checked out; judge only the docs this repo implements. Finish with no errors, every in-scope doc whose type has `code: true` tagged, and no `unapproved-impl` warnings in scope.

## Rules

- Use your normal tools. SDD needs no subagents here. Split the work only if the scope is large and your environment makes that cheap.
- A component the FE doc lists but the code keeps inline, or the reverse, is not a mismatch by itself; check behavior and the API mapping. If the doc's component structure forced a bad split, fix the doc through `sdd-change`.
- Don't weaken a test or change the code's behavior to make a mismatch go away unless the docs call for it.
