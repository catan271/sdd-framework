# Changelog

Each version lists the **Migration** steps a project needs when it updates to that version. The `sdd-init` skill (update mode) follows them in order, from the project's `sddVersion` up to the new version. "None" means only the framework files are replaced (`.sdd/check.mjs` and the `AGENTS.md` block).

## 0.1.6

Acceptance criteria in separate columns.

- `templates/doc-types/REQ.md`: acceptance criteria use separate `Given | When | Then` columns instead of one combined column. Given may be empty; When and Then are always filled. `sdd-specs` states the same rule.

**Migration:** none. Set `sddVersion` to `0.1.6` and replace `.sdd/check.mjs`. Existing REQ docs with the combined column stay valid; the checker does not read the table. A project with its own `.sdd/rules/templates/REQ.md` may adopt the new columns.

## 0.1.5

FE component structure is no longer a file plan.

- `templates/doc-types/FE.md`: "Component structure" is optional. It lists only components that matter to the design (the route entry, reused or shared components, components with their own state or logic), not one node per screen block, and says the code repo's conventions decide how to split.
- `sdd-detailed-design` states the same rule and adds a red flag against one component node per SCR block.
- `sdd-verify`: a component listed in the FE doc but kept inline in the code, or the reverse, is not a mismatch by itself; behavior and the API mapping are what it checks.

**Migration:** none. Set `sddVersion` to `0.1.5` and replace `.sdd/check.mjs`. Existing FE docs stay valid. A project with its own `.sdd/rules/templates/FE.md` may adopt the new Component structure wording.

## 0.1.4

- Antigravity plugin (App, CLI, IDE): `.antigravity-plugin/plugin.json` and a root `hooks.json` whose SessionStart hook injects the bootstrap. Skills load from `skills/` as for the other hosts.
- Cursor plugin: `.cursor-plugin/plugin.json` and `hooks/cursor-hooks.json`, whose sessionStart hook adds the bootstrap to the initial system context.
- Each host whose hook output differs from the common `hookSpecificOutput` shape gets its own `hooks/<host>-session-start.mjs`; the `--codex` flag is gone.
- README: the multi-repo layout shows `.sdd/check.mjs` and `.sdd/rules/` in the docs repo too.

**Migration:** none. Set `sddVersion` to `0.1.4` and replace `.sdd/check.mjs`. Projects are otherwise unchanged.

## 0.1.3

Optional doc groups.

- `templates/rules/doc-groups.md`: an optional project rule that groups docs by business area. Each group has a number range shared by every doc type (`SCR-1xx`, `API-1xx`) and a subfolder in each type folder (`screens/user/`).
- `templates/rules/INDEX.md`, copied to `docs/INDEX.md`: the one place for the groups table (name, range, folder). It lists groups, not docs, so it changes only when a group is added.
- `sdd-init` asks about groups at setup. It proposes no for a single-module project and yes when there are several modules. Adapt mode can add groups later.

**Migration:** none. Set `sddVersion` to `0.1.3` and replace `.sdd/check.mjs` and the `AGENTS.md` block. Groups are opt-in, and existing docs keep their IDs and folders.

## 0.1.2

Prototypes in basic design.

- `sdd-basic-design` can build a clickable prototype for a screen, when the user or `.sdd/rules/` asks for one: a self-contained HTML file with fake data in `docs/basic-design/prototypes/`, linked from the SCR doc's Layout section. It is built alongside the SCR doc and approved with it. The SCR doc stays the source of truth, and the prototype never becomes production code or carries `@sdd` tags.
- The SCR template has a prototype link line. The `AGENTS.md` block mentions prototypes.
- `sdd-change` lists prototypes linked from changed SCR docs in the impact summary. `sdd-init` asks whether prototypes are made on request (default) or for every new screen, and writes `.sdd/rules/prototypes.md` for the latter.

**Migration:** none. Set `sddVersion` to `0.1.2`, replace `.sdd/check.mjs` and the `AGENTS.md` block. Existing SCR docs need no change; a project with its own `.sdd/rules/templates/SCR.md` may add the prototype link line if it wants prototypes.

## 0.1.1

Multi-repo layout: one docs repo for a whole system, and code repos (backend, frontend, mobile) that point to it.

- `docsDir` and `code.dirs` may point into sibling repos (`"../app_docs/docs"`, `"../app_be/src"`). `impact`, `trace` and `coverage` then show code from every repo.
- **Code repo:** a repo whose `docsDir` points outside it. Its config is a copy of the docs repo's with paths relative to itself, and its `check` reports only the tags in its own folders.
- **Path overrides:** `.sdd/config.local.json` (gitignored) can override `docsDir` and `code.dirs`, never rules. `SDD_DOCS_DIR` overrides `docsDir` (meant for CI).
- **Worktrees:** in a git worktree, relative paths that don't exist are retried from the main checkout, and the worktree's own code is scanned in place of the main checkout's.
- New checker warnings: `missing-code-dir` (a folder in another repo is missing), `no-own-code` (a code repo lists none of its own folders), `config-drift` (a code repo's doc types or `approvalRule` differ from the docs repo's).
- Skills and README describe the layout: design in a session opened in the docs repo, build in sessions opened in each code repo.
- Templates: `templates/code-repo/` for code repos; `COM-TECH-001` gets a per-environment settings table; README notes how to version docs with releases.
- Local item IDs are zero-padded like doc IDs (`EVT-001`, `FR-002`, `SCR-001#EVT-001`), so a search for one never matches another (`EVT-1` also matched `EVT-10`). New layer docs are written with `status: review` in every layer.

**Migration:** none. Single-repo projects work unchanged. Existing docs may keep unpadded item IDs (`EVT-1`); the checker matches anchors exactly, so a doc and the references to it just have to use the same form. Set `sddVersion` to `0.1.1` and replace `.sdd/check.mjs`. If the project uses git, add `.sdd/*.local.json` to `.gitignore`.

## 0.1.0

First release.

- Skills: `sdd` (entry), `sdd-init`, `sdd-specs`, `sdd-basic-design`, `sdd-detailed-design`, `sdd-change`, `sdd-verify`.
- Checker: `check`, `impact`, `trace`, `coverage`, `--json`. It covers rev pinning and stale detection, parent-before-child approval, and `@sdd` code tags.
- Plugins for Claude Code, Codex and OpenCode V2.

**Migration:** none. This is the first version.
