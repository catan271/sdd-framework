# SDD Framework

Spec-driven development for AI coding agents (Claude Code, Codex, OpenCode).

The agent writes and maintains layered docs, and **you approve each layer before the next one starts**:

```
Specs (REQ)  →  Basic design (SCR)  →  Detailed design (API · DB · FE · BE)  →  Code (@sdd tags)  →  Verify
  what & why      what users see/do      how it's built
```

The layers follow the Japanese 要件定義 → 基本設計 → 詳細設計 process.

- Every doc has an ID and frontmatter that links it to its parents, so a change can be traced from a requirement to the code.
- A zero-dependency checker reports broken links, docs that are outdated because a parent changed, approvals out of order, and gaps in coverage.

It's deliberately light:
- no plan documents
- no mandatory subagents
- questions batched once per layer, each with a proposed answer
- one approval per layer

Agents build code their usual way, then verify it against the docs.

---

## Install

The plugin adds the skills and injects a short set of rules at the start of every session. The rules do nothing in projects without `.sdd/config.json`.

### Claude Code

```
/plugin marketplace add catan271/sdd-framework
/plugin install sdd-framework@sdd-framework
```

To update: `/plugin marketplace update sdd-framework`, then restart Claude Code.

### OpenCode (V2, 2.0.4+)

Add this to `opencode.json`, either globally (`~/.config/opencode/opencode.json`) or per project:

```json
{ "plugins": ["sdd-framework@git+https://github.com/catan271/sdd-framework.git"] }
```

- To pin a version: `...sdd-framework.git#v0.1.0`
- For a local checkout, use the folder path: `"plugins": ["D:/path/to/sdd-framework"]`

If an update doesn't show up after a restart, clear OpenCode's package cache or reinstall the plugin.

### Codex

```bash
codex plugin marketplace add catan271/sdd-framework
```

1. Install **SDD Framework** from the plugin browser.
2. When Codex asks, review and trust its SessionStart hook. Codex skips plugin hooks until you trust them.

To update: `codex plugin marketplace upgrade sdd-framework`.

### Any other agent (no plugin)

1. Copy `skills/*` into the agent's skills folder.
2. Add these lines to the agent's global instructions file (for example `AGENTS.md`):

   ```
   SDD_HOME is <absolute path to this repo>. In projects that contain .sdd/config.json,
   load the "sdd" skill before working on any feature or behavior change.
   ```

### Verify the install

Start a new session and ask: *"What is your SDD_HOME and SDD framework version?"* The agent should answer with the plugin path and the version from `package.json`.

---

## Use it

| You say | What happens |
|---|---|
| "Set up SDD in this project" | `sdd-init` inspects the project, asks once (language, code folders, doc types, hooks/CI), then creates `.sdd/`, `docs/` and the `AGENTS.md` block |
| "Add a user list screen with search" | `sdd-specs` → you approve → `sdd-basic-design` → you approve → `sdd-detailed-design` → you approve → build → `sdd-verify` |
| "Users should also filter by role" | `sdd-change`: impact analysis, then the affected docs are updated top-down, with `rev` bumped and approved per layer |
| "Does the code match the docs?" | `sdd-verify`: adds tags, compares item by item, fixes code bugs, and proposes doc changes |
| "We also have batch jobs, add a doc type for them" | `sdd-init` (adapt): edits `.sdd/config.json` and adds a template in `.sdd/rules/templates/` |

Bug fixes that bring code back in line with approved docs, refactors and tooling changes skip the workflow.

---

## What a project looks like

```
AGENTS.md                  # contains the <!-- sdd:start --> … <!-- sdd:end --> block
.sdd/
├── config.json            # project-owned: version, language, doc types, code folders
├── check.mjs              # framework-owned: replaced on update
└── rules/                 # project-owned: rules and templates that override the skills
docs/
├── README.md, glossary.md
├── specs/                 # REQ-*.md, common/COM-SPEC-*.md
├── basic-design/          # screens/SCR-*.md, screen-list.md, common/COM-UI-*.md
└── detailed-design/       # api/ database/ frontend/ backend/ common/
```

See [`examples/user-management`](examples/user-management) for a complete small project.

### Doc frontmatter

```yaml
---
id: SCR-002            # PREFIX-NNN; PREFIX must be a type in .sdd/config.json
title: User list
status: approved       # draft | review | approved | deprecated
rev: 2                 # +1 when the meaning changes after approval
parents: [REQ-002@1]   # docs this one derives from, pinned to a rev
uses: [COM-UI-001]     # common rules it follows (pin optional)
related: [SCR-003]     # see-also, no rules attached
---
```

- Items inside a doc have local IDs (`ITM-3`, `EVT-1`, `FR-2`, `AC-1`, `MSG-1`). Refer to them from outside as `SCR-002#EVT-1`.
- Code that implements a doc carries a comment like `// @sdd FE-002 SCR-002#EVT-1`, at the declaration of a component, handler, service or model.
- The frontmatter is a YAML subset: `key: value`, `key: [a, b]`, or a `- item` list.

### Checker

```bash
node .sdd/check.mjs check            # errors + warnings; exit 1 on errors
node .sdd/check.mjs impact REQ-002   # everything that depends on REQ-002, plus code files
node .sdd/check.mjs trace SCR-002    # where it comes from, what depends on it, its code
node .sdd/check.mjs coverage         # REQ/SCR with nothing derived; code-type docs with no tags
# add --json for machine-readable output, --root <dir> to point at a project
```

| Issue | Level | Meaning |
|---|---|---|
| `unknown-ref`, `missing-anchor`, `unknown-tag` | error | A link or `@sdd` tag points to something that doesn't exist |
| `duplicate-id`, `bad-id`, `unknown-type`, `bad-status`, `bad-rev`, `bad-ref` | error | Malformed doc |
| `missing-parent`, `bad-parent-type`, `cycle` | error | The layering rules from `config.json` are broken |
| `approval-order` | error (or warn via `approvalRule`) | A doc is approved while its parent is not |
| `bad-pin` | error | A pin points to a rev that doesn't exist yet |
| `stale` | warning | The parent changed since this doc was written: review the doc, then update the pin |
| `unpinned` | warning | A parent link without `@rev` |
| `unapproved-impl`, `deprecated-tag`, `deprecated-ref` | warning | Code or docs rely on something that isn't approved, or is deprecated |
| `no-id` | warning | A file has frontmatter but no `id` |

Optional enforcement:
- `templates/extras/pre-commit` (git hook)
- `templates/extras/sdd-check.yml` (GitHub Actions)

`sdd-init` offers both.

---

## For agents: adapting and updating a project

These steps are also in the `sdd-init` skill. In short:

**Who owns which file:**
- **Framework-owned** (replace on update, never edit in a project): `.sdd/check.mjs`, and the `AGENTS.md` block between `<!-- sdd:start -->` and `<!-- sdd:end -->`.
- **Project-owned** (never overwrite): `.sdd/config.json`, `.sdd/rules/**`, `docs/**`.

**Adapting.** Change the project, never the framework:
- **Doc types, parents, code folders, language, approval strictness:** edit `.sdd/config.json`.
  - A type has `name`, `parents` (allowed parent prefixes), `requireParent`, and `code` (true if code should carry `@sdd` tags for it).
  - `dir` and `layer` are hints for the agent.
- **Writing and process rules:** add Markdown files to `.sdd/rules/`. They override the skills.
- **Templates for new or changed doc types:** `.sdd/rules/templates/<PREFIX>.md`.

**Updating** (when the project's `sddVersion` is older than the plugin):
1. Read `CHANGELOG.md` from the project's version up to the current one.
2. Show the user the Migration steps and get one approval.
3. Replace `.sdd/check.mjs` and the `AGENTS.md` block.
4. Apply the migration steps.
5. Set `sddVersion`.
6. Run `check`.

## Changing the framework

Read [`AGENTS.md`](AGENTS.md) first. It covers the layout, the version bump list, and what needs a migration entry. Run `npm test` before committing.

## License

MIT
