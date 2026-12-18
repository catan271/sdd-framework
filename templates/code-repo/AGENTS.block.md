<!-- sdd:start -->
## Spec-driven development

This repo implements docs that live in a separate docs repo: see `docsDir` in `.sdd/config.json` (or `.sdd/config.local.json`). Approved docs win over code.

- Build only from approved docs. Specs and designs are written in a session opened in the docs repo, not here.
- If a doc looks wrong or is missing, stop and say so. The change goes through `sdd-change` in the docs repo.
- Tag code that implements a doc: `// @sdd API-003`.
- Repo-specific rules: `.sdd/rules/`. Shared rules: the docs repo's `.sdd/rules/`.
- Check: `node .sdd/check.mjs check` (this repo's tags), `node .sdd/check.mjs trace <ID>`.
<!-- sdd:end -->
