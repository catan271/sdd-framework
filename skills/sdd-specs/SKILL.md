---
name: sdd-specs
description: Write or update requirement specs (REQ docs) and spec-level common rules in an SDD project. Use when a new feature starts, or when what the system must do changes, before any design or code.
---

# Specs layer: what we build and why

Each REQ doc covers one feature, meaning a capability a user or system recognizes ("user management", "CSV export"). It is not one per screen and not one per endpoint. Common business rules that many REQs share go in `COM` docs under `docs/specs/common/`, and REQs list them under `uses`.

## Steps

1. **Read:**
   - `docs/specs/` and its common docs
   - `docs/glossary.md`
   - `.sdd/rules/`
   - the code areas the feature touches

   Decide whether this is a new REQ or a change to an existing one. A change to an approved REQ goes through `sdd-change`.
2. **Ask once.** Cover only what you can't infer from what you read, and give a proposed answer for each:
   - who uses it, and why
   - scope: what's in, and what's explicitly out
   - business rules and limits
   - edge cases and failure cases
   - permissions
   - how we'll know it works (acceptance)
3. **Write the doc** from the template: `.sdd/rules/templates/REQ.md` if the project has one, otherwise `SDD_HOME/templates/doc-types/REQ.md`.
   - File: `docs/specs/REQ-NNN-short-name.md`. Use the next free number.
   - `status: review`, `rev: 1`, `uses:` the common docs it relies on.
   - Number functional requirements (FR-NNN), business rules (BR-NNN) and acceptance criteria (AC-NNN). Each one should be testable, one statement per line.
   - Acceptance criteria have separate Given, When and Then columns. Given may be empty when there is no precondition; When and Then are always filled.
   - Add new terms to `docs/glossary.md`.
4. **Run `node .sdd/check.mjs check`** and fix any errors.
5. **Present** each doc as its path plus a 2–3 line summary, any open questions, and one request for approval.
6. **When the user approves:**
   - Set `status: approved` on exactly the docs they approved.
   - Next step: `sdd-basic-design` if the feature has UI, otherwise `sdd-detailed-design`.

## Rules

- Specs say **what** and **why**. Screens, endpoints and tables come later. Mention them only when the requirement itself names them, for example "must export CSV".
- Write non-functional requirements only when they're specific and testable ("list loads in < 1 s for 10k rows"). Leave out generic quality wishes.
- Put unresolved points under **Open questions**. Don't guess them into requirements.
