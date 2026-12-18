# Code repo SDD rules

This repo builds part of a system whose specs and designs live in a docs repo: `docsDir` in `../config.json` points there (for example `"../app_docs/docs"`).

`../config.json` is a copy of the docs repo's config. Only `docsDir` and `code.dirs` differ, because their paths are relative to this repo. When the docs repo changes its doc types or `approvalRule`, copy them here; the checker warns with `config-drift` until you do.

Put rules here only when they're specific to this repo's code, for example:
- where `@sdd` tags go in this stack ("tag the controller class, not each method")
- which folders hold which kind of code

The docs repo's `.sdd/rules/` still apply. When the two conflict, this repo's rules win for code in this repo.

`../config.local.json` (gitignored) can override `docsDir` and `code.dirs` when your repos aren't laid out as the config expects.
