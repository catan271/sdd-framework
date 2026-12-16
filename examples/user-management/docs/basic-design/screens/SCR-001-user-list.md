---
id: SCR-001
title: User list
status: approved
rev: 1
parents: [REQ-001@1]
uses: [COM-UI-001]
---

# SCR-001 User list

- **Purpose:** search users (REQ-001#FR-1, REQ-001#FR-2)
- **Route:** `/admin/users`
- **Roles:** admin

## Items

| ID | Name | Type | Required | Format / validation | Default | Notes |
|---|---|---|---|---|---|---|
| ITM-1 | Name | Input | No | max 100 chars, partial match | empty | |
| ITM-2 | Status | Select | No | All / Active / Locked | All | |
| ITM-3 | Search | Button | — | | | Triggers EVT-2 |
| ITM-4 | User table | Table | — | Name, Email, Status, Created | | |

## Events

| ID | Trigger | Behavior | Result |
|---|---|---|---|
| EVT-1 | Screen opens | Load first page, no filters | Show ITM-4; empty → COM-UI-001#MSG-1 |
| EVT-2 | ITM-3 clicked | Validate ITM-1, search with ITM-1 and ITM-2 | Refresh ITM-4, back to page 1 |
