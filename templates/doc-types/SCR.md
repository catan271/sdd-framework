---
id: SCR-NNN
title: Screen name
status: draft
rev: 1
parents: [REQ-NNN@1]
uses: [COM-UI-001]
related: []
---

# SCR-NNN Screen name

## Purpose and access

- **Purpose:** what the user does here, and which requirements it implements (`REQ-NNN#FR-n`)
- **Route / entry points:**
- **Roles:**

## Layout

```
+----------------------------------+
| Breadcrumb: Home > ...           |
| [Filter form]                    |
| [Table]                          |
+----------------------------------+
```

## Items

| ID | Name | Type | Required | Format / validation | Default | Notes |
|---|---|---|---|---|---|---|
| ITM-1 | | Input | No | | | |
| ITM-2 | | Select | No | Options: … | | |
| ITM-3 | | Button | — | | | Triggers EVT-1 |
| ITM-4 | | Table | — | Columns below | | |

### Table columns (ITM-4)

| Column | Source | Format | Sortable |
|---|---|---|---|
| | | | |

## Events

| ID | Trigger | Behavior | Result |
|---|---|---|---|
| EVT-1 | Screen opens | Load … | Show ITM-4; empty → MSG-1 |
| EVT-2 | ITM-3 clicked | Validate ITM-1..2, search | Refresh ITM-4 |

## States

- **Loading:**
- **Empty:**
- **Error:**

## Messages

| ID | Type | Text | When |
|---|---|---|---|
| MSG-1 | info | | |

## Permissions per item

Only where they differ by role.
