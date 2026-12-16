# Project SDD rules

The files in this folder adapt the SDD framework to this project. Every SDD skill reads them before it writes docs, and **they override the framework's skills**.

- Use one topic per file, in plain Markdown, for example `screens.md`, `api-naming.md` or `approval.md`.
- `templates/<PREFIX>.md` replaces the framework's template for that doc type, or adds one for a type this project defines in `.sdd/config.json`.
- Keep rules short and testable. "Every list screen has a CSV export button (ITM) unless REQ says otherwise" is better than "screens should be consistent".

Framework updates never touch this folder.
