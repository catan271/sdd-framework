# Project documentation

This project uses spec-driven development (SDD). The docs come first. Code is written from approved docs and tagged with `@sdd <ID>`.

| Layer | Folder | Doc types |
|---|---|---|
| Specs: what and why | `specs/` | REQ, COM |
| Basic design: what users see and do | `basic-design/` | SCR, COM, prototypes (optional HTML) |
| Detailed design: how it's built | `detailed-design/` | API, DB, FE, BE, COM |

- Every doc has frontmatter: `id`, `title`, `status` (draft / review / approved / deprecated), `rev`, `parents`, `uses`, `related`.
- `parents` are pinned to a revision (`REQ-002@1`), so the checker can tell when a parent has changed since.
- Doc types and the project's own rules are in `../.sdd/config.json` and `../.sdd/rules/`.

Check the docs:

```bash
node .sdd/check.mjs check           # errors and warnings
node .sdd/check.mjs impact REQ-002  # what depends on REQ-002
node .sdd/check.mjs trace SCR-002   # where SCR-002 comes from and what implements it
node .sdd/check.mjs coverage        # gaps
```
