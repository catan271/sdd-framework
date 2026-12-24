---
name: sdd
description: Spec-driven development entry point. Use in any project that has .sdd/config.json when a request adds a feature, changes behavior, or touches specs or designs; and whenever the user asks to set up, update or adapt SDD in a project.
---

# Spec-driven development (SDD)

## Is SDD on?

Once per session, before the first code change, check for `.sdd/config.json` at the project root.

- **Missing:** SDD is off for this project. Work as you normally would. Load `sdd-init` only if the user asks to set up SDD.
- **Present:** the rules below apply. If its `sddVersion` is older than the installed framework version, tell the user once and offer `sdd-init` (update).

The config shows the layout:
- **Single repo:** docs and code together.
- **Docs repo** (`code.dirs` point into sibling repos, such as `../app_be/src`): design here. Read those repos' code for context; build in sessions opened in them, which have their own instructions and tooling.
- **Code repo** (`docsDir` points into the docs repo, such as `../app_docs/docs`; `.sdd/config.local.json` may override it): build here from approved docs. The config is a copy of the docs repo's; read the docs repo's `.sdd/rules/` too. Don't write or approve docs from here: if one is wrong or missing, stop and say so; the change goes through `sdd-change` in the docs repo.

## When the workflow applies

**Applies:** a new feature, or a change to behavior that users or other systems can see: screens, APIs, data, business rules, permissions, messages.

**Skip it and just do the work:**
- code that disagrees with approved docs (fix the code to match)
- refactors with no behavior change, typos, dependency bumps, tests, tooling, build config
- questions and explanations

If you can't tell, ask once.

## Layers

| Layer | Folder | Doc types | Skill |
|---|---|---|---|
| Specs | `docs/specs/` | REQ, COM | `sdd-specs` |
| Basic design | `docs/basic-design/` | SCR, COM, optional HTML prototypes | `sdd-basic-design` |
| Detailed design | `docs/detailed-design/` | API, DB, FE, BE, COM | `sdd-detailed-design` |
| Implementation | the code | `@sdd` tags | your normal way of building |
| Verification | | | `sdd-verify` |

The project's `.sdd/config.json` is the source of truth for doc types and folders; the table is the default.

## Routing

- **New feature:** `sdd-specs` → `sdd-basic-design` (when there is UI) → `sdd-detailed-design` → build → `sdd-verify`
- **Change to existing behavior:** `sdd-change` first (impact analysis), then it routes through the layers it touches
- **Code is done, or the user asks whether code matches docs:** `sdd-verify`
- **Set up, update, or change the project's SDD conventions:** `sdd-init`

## Gates

1. **Layer by layer.** Don't write a layer's docs until the user has approved the layer above for this change.
2. **Only the user approves.** Set `status: approved` only after the user says yes to the docs you showed. Never infer approval.
3. **Docs before behavior code.** Don't write code that changes behavior until every doc in its chain is approved: the detailed design and everything it derives from.
4. **Approved docs win.** When docs and code disagree, fix the code. If the docs are what's wrong, change them through `sdd-change`.

## Keep it light

- Read the docs, the code and `.sdd/rules/` before asking anything. Never ask what they already answer.
- Ask all of a layer's questions in one message, each with your proposed answer, so the user can reply "all fine".
- Get one approval per layer per change. Show the doc list with a one-line summary each, and ask for one yes.
- Docs describe behavior and structure, not implementation. Schemas, signatures and payload examples belong in detailed design; function bodies belong nowhere.
- SDD needs no plan document and no subagents. Build the way you and the user normally work.

## Project rules

Before writing docs, read `.sdd/config.json` and every file in `.sdd/rules/`. Project rules override the layer skills. In a code repo, read the docs repo's `.sdd/rules/` too; this repo's rules win for its own code.

Paths in the skills (`docs/specs/`, ...) are relative to the docs repo when docs live in a separate repo.

Write docs in the config's `language`. IDs, frontmatter keys and file names stay in English.

## Doc format (all layers)

```yaml
---
id: SCR-002            # PREFIX-NNN; PREFIX is a type in .sdd/config.json
title: User list
status: draft          # draft | review | approved | deprecated
rev: 1                 # +1 whenever the meaning changes after approval
parents: [REQ-002@1]   # docs this one derives from, pinned to their rev
uses: [COM-UI-001]     # common rules it relies on (pin optional)
related: [SCR-003]     # see-also, no rules attached
---
```

- Items inside a doc get local IDs such as `ITM-003`, `EVT-001`, `FR-002`, `AC-001`. Refer to one from outside as `SCR-002#EVT-001`.
- Code that implements a doc carries a tag comment: `// @sdd FE-002 SCR-002#EVT-001`.

## Checker

`node .sdd/check.mjs check` (also `impact <ID>`, `trace <ID>`, `coverage`; add `--json` for parsing).

Run `check` after every doc edit. Fix its errors before you show docs to the user. A `stale` warning means a parent changed: review the child, then update its pin.

## Red flags

| Thought | Reality |
|---|---|
| "It's a small screen, skip basic design" | Small screens make short docs. Write it short. |
| "They'll obviously approve, I'll mark it approved" | Only the user approves. |
| "I'll write the docs after the code" | For behavior changes, docs come first. `sdd-verify` comes after. |
| "Let me ask these one at a time" | Batch them, with your proposed answers. |
| "It's a bug fix, but it changes what the docs say" | Then it's a change: `sdd-change`. |
| "This rule doesn't fit this project, I'll ignore it" | Propose a project rule in `.sdd/rules/` through `sdd-init`. |
