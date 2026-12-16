# Changelog

Each version lists the **Migration** steps a project needs when it updates to that version. The `sdd-init` skill (update mode) follows them in order, from the project's `sddVersion` up to the new version. "None" means only the framework files are replaced (`.sdd/check.mjs` and the `AGENTS.md` block).

## 0.1.0

First release.

- Skills: `sdd` (entry), `sdd-init`, `sdd-specs`, `sdd-basic-design`, `sdd-detailed-design`, `sdd-change`, `sdd-verify`.
- Checker: `check`, `impact`, `trace`, `coverage`, `--json`. It covers rev pinning and stale detection, parent-before-child approval, and `@sdd` code tags.
- Plugins for Claude Code, Codex and OpenCode V2.

**Migration:** none. This is the first version.
