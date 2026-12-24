<!-- sdd:start -->
## Spec-driven development

This project uses SDD. The specs and designs in `docs/` come before code, and approved docs win over code.

- Before a new feature or a behavior change, follow the SDD skills: start with `sdd` (or `sdd-change` for changes to existing behavior). Without the skills, follow `docs/README.md`.
- Layers: `docs/specs` (REQ) → `docs/basic-design` (SCR, optional HTML prototypes) → `docs/detailed-design` (API, DB, FE, BE). The user approves each layer, and only the user sets `status: approved`.
- Project-specific rules: `.sdd/rules/`. Doc types: `.sdd/config.json`.
- If `code.dirs` in `.sdd/config.json` point into sibling repos (`../app_be/src`), this is the docs repo for them: design here, build in a session opened in each code repo.
- Tag code that implements a doc: `// @sdd API-003`.
- After editing docs, run `node .sdd/check.mjs check` and fix its errors.
<!-- sdd:end -->
