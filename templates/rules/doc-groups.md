# Doc groups

Docs are grouped by business area. Each group owns a number range, shared by every doc type, and a subfolder in each type folder.

The groups, their ranges and folders are in `docs/INDEX.md`. Read it before you number a new doc.

- A doc's number comes from its group's range: if the user group owns 1xx, the user list screen is `SCR-101` and its APIs are `API-101`, `API-102`, and so on. Take the next free number in that range for the doc type.
- Each doc goes in its group's subfolder inside its type folder: `docs/basic-design/screens/user/SCR-101-user-list.md`, `docs/detailed-design/api/order/API-201-create-order.md`.
- Docs for the whole system use 0xx and stay at the top of their type folder. That includes common rules (COM) that every group uses.
- Before you write the first doc of a new group, add the group to `docs/INDEX.md` with the next free range, and include that change in the docs you show for approval.
- A doc keeps its ID when it moves to another group, even though its number then falls outside the new group's range. Move the file into the new group's folder.
