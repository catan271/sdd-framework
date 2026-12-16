---
name: sdd-init
description: Set up spec-driven development in a project, update a project to a newer SDD framework version, or change a project's SDD conventions (doc types, language, code folders, rules). Use when the user asks to set up, install, update, upgrade, adapt or configure SDD.
---

# Set up, update or adapt SDD in a project

The framework home (`SDD_HOME`) is the path given in the SDD bootstrap at the start of the session. It holds `templates/`, `scripts/sdd-check.mjs` and `CHANGELOG.md`. If you don't have the path, find the folder that contains this skill's `skills/` directory.

**Ownership rule:**
- **Framework files** are replaced on update and never edited in a project:
  - `.sdd/check.mjs`
  - the block between `<!-- sdd:start -->` and `<!-- sdd:end -->` in `AGENTS.md`
- **Project files** belong to the project and are never overwritten:
  - `.sdd/config.json`
  - `.sdd/rules/`
  - everything in `docs/`

Pick the mode:
- **Set up:** no `.sdd/config.json` yet.
- **Update:** the config's `sddVersion` is older than the framework.
- **Adapt:** the user wants to change conventions.

## Set up

1. **Look first.** Find out:
   - The code folders, languages and frameworks.
   - Whether there's a UI and what kind.
   - Existing docs, and their format.
   - Whether the project has git hooks tooling (husky, lefthook, pre-commit) and CI (`.github/workflows`).
   - Whether `AGENTS.md` and `CLAUDE.md` exist.
2. **Ask once, in one message, with a proposed answer for each:**
   - Doc language (`en`, `ja`, `vi`, ...).
   - Code folders to scan for `@sdd` tags.
   - Doc types. Start from the defaults and propose removals or additions that fit: no UI means drop SCR and FE; batch jobs means add BAT. A new type needs a prefix, a name, allowed parents, `requireParent`, and `code` (true when code should be tagged with it).
   - Existing docs:
     - **Progressive** (default): leave them, and write SDD docs only for what gets touched.
     - **Migrate:** convert them now. This is a separate task you plan with the user.
   - Optional enforcement: a git pre-commit hook and/or a CI check.
3. **Write the files** after the user answers:
   - Copy `SDD_HOME/templates/project/` into the project. Skip any file that already exists, and tell the user which ones you skipped.
   - Copy `SDD_HOME/scripts/sdd-check.mjs` to `.sdd/check.mjs`.
   - Fill in `.sdd/config.json`: `sddVersion` set to the framework version, plus the answers from step 2.
   - Put the contents of `SDD_HOME/templates/AGENTS.block.md` into `AGENTS.md`. Create the file if it's missing. If the block already exists, replace it.
   - If `CLAUDE.md` exists and doesn't mention `AGENTS.md`, add the line `@AGENTS.md` to it.
   - Translate the headings of the starter docs into the chosen language.
   - Optional: `SDD_HOME/templates/extras/pre-commit`, adapted to the project's hook tooling. If there is none, put it in `.git/hooks/pre-commit`, which isn't shared with the team, and tell the user so.
   - Optional: `SDD_HOME/templates/extras/sdd-check.yml` into `.github/workflows/`.
4. **Run `node .sdd/check.mjs check`.** It must report no errors. Then summarize what you created, and give the next step: "describe a feature and I'll start with the spec."

## Update

1. Read `SDD_HOME/CHANGELOG.md`. Collect the migration steps for every version after the project's `sddVersion`, up to the framework's version.
2. Show the user the list of steps. These are changes to docs and config, and they get one approval.
3. Apply them:
   - Replace `.sdd/check.mjs`.
   - Replace the `AGENTS.md` block.
   - Apply each migration step.
   - Never overwrite project rules or docs, except where a migration step says to.
4. Set `sddVersion`, run `check`, and report.

## Adapt

The user wants different conventions, for example a new doc type, another language, a different folder, or a stricter or looser rule.

- **Doc types, prefixes, parents, code folders, approval strictness** (`approvalRule`: `error` or `warn`): edit `.sdd/config.json`.
- **Writing and process rules:** add or edit a file in `.sdd/rules/`. Use one topic per file, in plain Markdown. Every layer skill reads them, and they override the skills.
  - Examples: a mandatory screen section, how to number messages, or "skip basic design for admin pages".
- **New doc type:** add it to the config and add a template for it at `.sdd/rules/templates/<PREFIX>.md`. The layer skills look there first.
- **Never edit framework files.** If a change would help every project, say so. It can go upstream to the framework repo, see its `AGENTS.md`.

Run `check` after adapting. Changes to IDs or types can break existing docs. Fix them, or list them for the user.
