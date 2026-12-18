---
id: SCR-001
title: User list
status: approved
rev: 1
parents: [REQ-001@1]
uses: [COM-UI-001]
---

# SCR-001 User list

- **Purpose:** search users (REQ-001#FR-001, REQ-001#FR-002)
- **Route:** `/admin/users`
- **Roles:** admin

## Items

| ID | Name | Type | Required | Format / validation | Default | Notes |
|---|---|---|---|---|---|---|
| ITM-001 | Name | Input | No | max 100 chars, partial match | empty | |
| ITM-002 | Status | Select | No | All / Active / Locked | All | |
| ITM-003 | Search | Button | — | | | Triggers EVT-002 |
| ITM-004 | User table | Table | — | Name, Email, Status, Created | | |

## Events

| ID | Trigger | Behavior | Result |
|---|---|---|---|
| EVT-001 | Screen opens | Load first page, no filters | Show ITM-004; empty → COM-UI-001#MSG-001 |
| EVT-002 | ITM-003 clicked | Validate ITM-001, search with ITM-001 and ITM-002 | Refresh ITM-004, back to page 1 |
