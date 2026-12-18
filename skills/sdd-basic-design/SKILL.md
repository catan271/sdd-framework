---
name: sdd-basic-design
description: Write or update screen designs (SCR docs), the screen list and common UI rules in an SDD project. Use after the feature's REQ docs are approved and the feature has UI, or when a screen's items, events, messages or layout change.
---

# Basic design layer: what the user sees and does

Each SCR doc covers one screen, or one dialog that is complex or reused. A simple dialog can be a section of its parent screen.

Rules shared by all screens go in `COM` docs under `docs/basic-design/common/`: layout, navigation, standard components, validation, message formats, date and number formats. A screen lists those docs under `uses` and documents only where it deviates from them.

## Steps

1. **Read:**
   - the approved parent REQ docs
   - `docs/basic-design/` (screen list, common UI rules, similar screens)
   - `.sdd/rules/`
   - the existing UI code, so new screens match the patterns already there
2. **Ask once**, with a proposed answer for each. Cover only what the REQ and existing screens don't settle:
   - entry points and navigation
   - which items each role sees
   - default sort and paging
   - empty, error and loading states
   - confirmations
3. **Write the doc** from the template: `.sdd/rules/templates/SCR.md` if the project has one, otherwise `SDD_HOME/templates/doc-types/SCR.md`.
   - File: `docs/basic-design/screens/SCR-NNN-short-name.md`.
   - `status: review`, `rev: 1`, `parents: [REQ-xxx@<rev>]` and `uses: [COM-UI-...]`.
   - Give every element an item ID (ITM-NNN) and every interaction an event ID (EVT-NNN). Events say what happens: validation, which data is loaded or saved, navigation, and which message appears.
   - Reference functional requirements where they're implemented, for example "implements REQ-002#FR-003".
4. **Update `docs/basic-design/screen-list.md`:** the screen table and the transition diagram.
5. **Run `node .sdd/check.mjs check`** and fix any errors.
6. **Present** each screen as its path and a 2–3 line summary, plus any new common rules. Ask for one approval.
7. **When the user approves:** set `status: approved` on those docs. The next step is `sdd-detailed-design`.

## Rules

- Describe behavior a tester could check without reading code. Leave out component libraries, state management and endpoint paths; those belong in detailed design.
- A layout sketch is optional. A short ASCII block or a list of regions is enough. Don't spend effort on visual mockups unless the project's rules ask for them.
- Messages get IDs (`MSG-NNN` in the doc, or a shared ID from a common doc). Write the exact text in the doc language.
