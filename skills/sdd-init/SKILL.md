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
  - `.sdd/config.local.json` (personal path overrides, gitignored)
  - `.sdd/rules/`
  - everything in `docs/`

**Layouts:**
- **Single repo:** docs and code in one repo. The default.
- **Docs repo + code repos:** for a system split across repos (backend, frontend, mobile). One docs repo holds `.sdd/` and `docs/` for the whole system; its `code.dirs` point into the code repos (`["../app_be/src", "../app_fe/src"]`). Each code repo has its own `.sdd/` with a copy of the docs repo's `config.json`, where `docsDir` points into the docs repo (`../app_docs/docs`) and `code.dirs` lists the same folders, written relative to the code repo (`["src", "../app_fe/src"]`).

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
   - Sibling folders that look like other parts of the same system (such as `app_be`, `app_fe`, `app_docs`), and whether any of them already has `.sdd/`.
2. **Ask once, in one message, with a proposed answer for each:**
   - Layout, and this repo's role in it: single repo, docs repo, or code repo. Propose docs repo + code repos when the system clearly spans sibling repos.
   - For a code repo: the path to the docs repo (relative, e.g. `../app_docs`). Nothing else: the config is copied from the docs repo. If the docs repo isn't set up yet, set it up first. If the docs repo's `code.dirs` don't include this repo yet, add its folders there too.
   - Doc language (`en`, `ja`, `vi`, ...).
   - Code folders to scan for `@sdd` tags. For a docs repo, these are paths into the code repos (`../app_be/src`).
   - Doc types. Start from the defaults and propose removals or additions that fit: no UI means drop SCR and FE; batch jobs means add BAT. A new type needs a prefix, a name, allowed parents, `requireParent`, and `code` (true when code should be tagged with it).
   - Screen prototypes (only when SCR is kept): **on request** (default), or **for every new screen**.
   - Doc groups (not for a code repo): group docs by business area, with a number range and a subfolder per group (`SCR-1xx` in `screens/user/`)? Propose **no** for a single-module project, and **yes, with these groups** when the code or existing docs show several clear modules or teams. IDs are hard to change later, so ask now.
   - Existing docs:
     - **Progressive** (default): leave them, and write SDD docs only for what gets touched.
     - **Migrate:** convert them now. This is a separate task you plan with the user.
   - Optional enforcement: a git pre-commit hook and/or a CI check.
3. **Write the files** after the user answers:
   - Copy the template into the repo: `SDD_HOME/templates/project/` for a single repo or docs repo, `SDD_HOME/templates/code-repo/` for a code repo. Skip any file that already exists, and tell the user which ones you skipped.
   - Copy `SDD_HOME/scripts/sdd-check.mjs` to `.sdd/check.mjs`. Code repos get it too.
   - Fill in `.sdd/config.json`: `sddVersion` set to the framework version, plus the answers from step 2.
     - Docs repo: `code.dirs` lists the code repos' folders (`"../app_be/src"`).
     - Code repo: copy the docs repo's `config.json`, then rewrite `docsDir` and every `code.dirs` entry relative to this repo. For example, in `app_be`: `"docsDir": "../app_docs/docs"`, `"dirs": ["src", "../app_fe/src"]`. Don't copy `templates/project/`; use `templates/code-repo/` for the rules README and `AGENTS.md` block.
   - If the repo uses git, add `.sdd/*.local.json` to `.gitignore`.
   - If prototypes are for every new screen, write `.sdd/rules/prototypes.md` saying so (not for a code repo).
   - If docs are grouped, copy `SDD_HOME/templates/rules/doc-groups.md` to `.sdd/rules/doc-groups.md` and `SDD_HOME/templates/rules/INDEX.md` to `docs/INDEX.md`, then fill in the groups table in `docs/INDEX.md`.
   - Put the template's `AGENTS.block.md` (`SDD_HOME/templates/AGENTS.block.md`, or `SDD_HOME/templates/code-repo/AGENTS.block.md` for a code repo) into `AGENTS.md`. Create the file if it's missing. If the block already exists, replace it.
   - If `CLAUDE.md` exists and doesn't mention `AGENTS.md`, add the line `@AGENTS.md` to it.
   - Translate the headings of the starter docs into the chosen language (not for a code repo, which has no docs).
   - In a docs repo whose code repos aren't set up yet, offer to set them up next, from a session opened in each code repo.
   - Optional: `SDD_HOME/templates/extras/pre-commit`, adapted to the project's hook tooling. If there is none, put it in `.git/hooks/pre-commit`, which isn't shared with the team, and tell the user so.
   - Optional: `SDD_HOME/templates/extras/sdd-check.yml` into `.github/workflows/`.
4. **Run `node .sdd/check.mjs check`.** It must report no errors. Then summarize what you created, and give the next step: "describe a feature and I'll start with the spec."

## Update

1. Read `SDD_HOME/CHANGELOG.md`. Collect the migration steps for every version after the project's `sddVersion`, up to the framework's version.
2. Show the user the list of steps. These are changes to docs and config, and they get one approval.
3. Apply them:
   - Replace `.sdd/check.mjs`.
   - Replace the `AGENTS.md` block, from the template that matches the repo's role.
   - Apply each migration step.
   - In a docs + code repos layout, update every repo of the system. Each is updated from its own session; tell the user which repos remain.
   - Never overwrite project rules or docs, except where a migration step says to.
4. Set `sddVersion`, run `check`, and report.

## Adapt

The user wants different conventions, for example a new doc type, another language, a different folder, or a stricter or looser rule.

- **Doc types, prefixes, parents, code folders, approval strictness** (`approvalRule`: `error` or `warn`): edit `.sdd/config.json`. With a docs repo, edit the docs repo's config first, then copy the change to every code repo's config (paths stay relative to each repo). The checker reports `config-drift` in a code repo until its doc types and `approvalRule` match.
- **A teammate's repos sit elsewhere:** they put the paths in `.sdd/config.local.json` (`{ "docsDir": "...", "code": { "dirs": [...] } }`). That file can only change paths. Worktrees need nothing: relative paths are retried from the main checkout.
- **Split a single repo into docs repo + code repos:** move `docs/`, `.sdd/config.json` and `.sdd/rules/` to the docs repo, point its `code.dirs` at the code repo (`../app_be/src`), then set up the code repo with `templates/code-repo/`. Plan it with the user first; it's a migration.
- **Writing and process rules:** add or edit a file in `.sdd/rules/`. Use one topic per file, in plain Markdown. Every layer skill reads them, and they override the skills.
  - Examples: a mandatory screen section, how to number messages, or "skip basic design for admin pages".
  - **Doc groups** (number ranges and subfolders per business area): start from `SDD_HOME/templates/rules/doc-groups.md` and `SDD_HOME/templates/rules/INDEX.md` (the groups table, copied to `docs/INDEX.md`). Existing docs keep their IDs. Moving them into group folders is optional, and the checker doesn't care where a doc sits.
- **New doc type:** add it to the config and add a template for it at `.sdd/rules/templates/<PREFIX>.md`. The layer skills look there first.
- **Never edit framework files.** If a change would help every project, say so. It can go upstream to the framework repo, see its `AGENTS.md`.

Run `check` after adapting. Changes to IDs or types can break existing docs. Fix them, or list them for the user.
