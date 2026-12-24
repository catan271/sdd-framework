---
name: sdd-basic-design
description: Write or update screen designs (SCR docs), their optional clickable prototypes, the screen list and common UI rules in an SDD project. Use after the feature's REQ docs are approved and the feature has UI, when a screen's items, events, messages or layout change, or when the user asks for a prototype or mockup of a screen.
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
4. **Prototype, if the user or `.sdd/rules/` asks for one** (see Prototypes below). Build it alongside the SCR doc, in either order, and revise both until they agree.
5. **Update `docs/basic-design/screen-list.md`:** the screen table and the transition diagram.
6. **Run `node .sdd/check.mjs check`** and fix any errors.
7. **Present** each screen as its path and a 2–3 line summary, plus its prototype path and any new common rules. Ask for one approval, covering docs and prototypes together.
8. **When the user approves:** set `status: approved` on those docs. The next step is `sdd-detailed-design`.

## Prototypes

A prototype lets the user see and click through screens before approving them. It belongs to this layer and is approved with its SCR docs.

- **Form:** one self-contained HTML file per screen or flow, with inline CSS and JS and fake data. No backend, no build step, no dependencies on the code repos. Follow the project's existing look where there is one.
- **File:** `docs/basic-design/prototypes/SCR-NNN-short-name.html`. A flow across screens may be one file named after its first screen.
- **Link:** the SCR doc links it at the top of its Layout section. No frontmatter field.
- **The SCR doc is the source of truth.** Every item, event, state and message the prototype shows must be in the doc, with the same text. Fix disagreements before presenting.
- **It is not code.** Don't copy it into the code repos, and don't tag it with `@sdd`. Real UI is built after detailed design is approved.
- **After approval** it is a picture of the design, not a spec. When a change touches the screen, update the SCR doc through `sdd-change`, and update the prototype only if the user wants it kept.

## Rules

- Describe behavior a tester could check without reading code. Leave out component libraries, state management and endpoint paths; those belong in detailed design.
- Without a prototype, a short ASCII layout block or a list of regions is enough.
- Messages get IDs (`MSG-NNN` in the doc, or a shared ID from a common doc). Write the exact text in the doc language.
