---
id: FE-001
title: User list (frontend)
status: approved
rev: 1
parents: [SCR-001@1]
related: [API-001]
---

# FE-001 User list (frontend)

- **Route:** `/admin/users`
- **Entry component:** `UserListPage`

## Events → actions

| SCR event | Action | API |
|---|---|---|
| EVT-001 | fetch on mount | API-001 |
| EVT-002 | fetch with filters, page = 1 | API-001 |
