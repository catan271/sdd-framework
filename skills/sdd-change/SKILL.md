---
name: sdd-change
description: Handle a change to existing behavior in an SDD project, from impact analysis through updating approved docs layer by layer. Use when a request changes something already specified or designed, when a doc must be edited after approval, or when the checker reports stale docs.
---

# Change an approved design

## Steps

1. **Find what the request touches.**
   - Search `docs/` for the REQ, SCR, API or other docs involved.
   - For each one, run `node .sdd/check.mjs impact <ID>`, and run `trace <ID>` where you need the upstream picture.
   - With a docs repo, do this from the docs repo: `impact` there lists code in every code repo. From a code repo you also see the other repos' tags, as far as they're checked out.
2. **Show the impact** in one message:
   - **Changes:** each doc that changes, with one line on how.
   - **Review only:** docs downstream that probably stay the same but need a look.
   - **Code:** files from the `impact` output.
   - **Prototypes:** any linked from a changed SCR doc (`impact` doesn't list them). Propose whether to update each one.
   - **Questions:** batched, each with a proposed answer.

   Ask the user to confirm the scope.
3. **Update the docs top-down,** starting at the highest layer touched. The gates from the `sdd` skill apply to each layer:
   - **Editing an approved doc in a way that changes its meaning:** increase `rev` by 1 and set `status: review`. Typos and formatting don't count; leave `rev` as it is.
   - **Next layer down:** update the docs that change. Then review each doc on the "review only" list. If one still holds, just update its pin to the new rev (`REQ-002@2`) and say so in the summary.
   - **Removing something:** set `status: deprecated` and keep the file. Delete it only if it was never approved or implemented.
   - Run `check` after each layer. Before you ask for approval, the layer must have no errors and no `stale` warnings on docs in scope.
4. **Get approval per layer** for the docs you changed. Then set `status: approved` again.
5. **Build** the change in the code, keeping the `@sdd` tags current. Then run `sdd-verify`. With a docs repo, build in a session opened in each affected code repo.

## Rules

- Never edit an approved doc silently, not even "just to match the code". The user approves every change in meaning.
- If the change starts below specs, for example only an API detail, start at that layer. The layers above don't change.
- A `stale` warning with no related request means someone changed a parent without following through. Treat it as a change: review the child, then either update its pin or edit it.
