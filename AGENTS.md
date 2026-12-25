# Working on the SDD framework itself

These rules are for agents changing **this repository**. Agents using the framework in a project should follow `README.md` and the skills.

## Map

| Path | What | Notes |
|---|---|---|
| `skills/*/SKILL.md` | The workflow | Shared by every agent. `skills/sdd` is injected into every session. |
| `lib/bootstrap.mjs` | Builds the injected context from `skills/sdd` | The single source for all hosts |
| `hooks/` | SessionStart hooks | `session-start.mjs` prints the common `hookSpecificOutput` shape, used by `hooks.json` (Claude Code) and `codex-hooks.json` (Codex). A host with another shape gets `<host>-session-start.mjs`, such as `cursor-hooks.json` → `cursor-session-start.mjs` |
| `hooks.json` (root) | Antigravity's SessionStart hook | Antigravity reads hooks only from the plugin root; runs `hooks/antigravity-session-start.mjs` |
| `index.js` | OpenCode V2 plugin | Registers skills and injects the bootstrap |
| `.claude-plugin/`, `.codex-plugin/`, `.antigravity-plugin/`, `.cursor-plugin/`, `.agents/plugins/` | Manifests and marketplaces | No root `plugin.json`: it disables Codex plugin hooks (openai/codex#39895). The Cursor manifest must name `hooks/cursor-hooks.json`, or Cursor reads Claude Code's `hooks/hooks.json` |
| `scripts/sdd-check.mjs` | Checker | Copied into projects as `.sdd/check.mjs` |
| `templates/project/` | Files `sdd-init` copies into a project or docs repo | |
| `templates/code-repo/` | The `AGENTS.md` block and rules README for a code repo whose docs live in a docs repo | Its config is a copy of the docs repo's |
| `templates/doc-types/` | One template per doc type | |
| `templates/rules/` | Optional project rules `sdd-init` offers (such as `doc-groups.md`) | Copied only when the user opts in |
| `templates/AGENTS.block.md` | The block placed in a project's `AGENTS.md` | |
| `examples/user-management/` | A complete small project | Also the test fixture |
| `examples/multi-repo/` | The same project split into a docs repo and two code repos | Fixture for the multi-repo tests |

## Rules

1. **Keep `skills/sdd/SKILL.md` short.** It costs tokens in every session of every user. Put details in the layer skills.
2. **Keep the gates consistent.** If you change a rule (approval, layering, `rev` bumping), update every skill that states it, plus `templates/AGENTS.block.md` and `README.md`.
3. **Don't add mandatory subagents, plan documents, or one-at-a-time questioning.** The framework is meant to stay light, and these were deliberate exclusions.
4. **Checker:**
   - zero dependencies
   - Node 18+
   - every project-specific rule read from `.sdd/config.json`, never hard-coded
   - every new check gets an issue `code` and a test in `test/sdd-check.test.mjs`
5. **Anything that changes what a project contains needs a `CHANGELOG.md` Migration entry.** That covers config fields, frontmatter, folder layout, the `AGENTS.md` block, and new checks that turn existing docs into errors. Write the steps so an agent can follow them without guessing.
6. **Releases:** bump the version in `package.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`, `.antigravity-plugin/plugin.json`, `.cursor-plugin/plugin.json`, `templates/project/.sdd/config.json` (`sddVersion`), the configs under `examples/`, and `scripts/sdd-check.mjs` (`VERSION`). Add the CHANGELOG section, run `npm test` (it verifies the versions match), commit, then tag `vX.Y.Z`.
7. **Before committing,** run `npm test`. When you change hooks or `index.js`, also check them in a real host (see README, "Verify the install").
