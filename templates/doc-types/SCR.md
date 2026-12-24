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

- **Purpose:** what the user does here, and which requirements it implements (`REQ-NNN#FR-NNN`)
- **Route / entry points:**
- **Roles:**

## Layout

Prototype: [SCR-NNN-short-name.html](../prototypes/SCR-NNN-short-name.html) (delete this line if there is none)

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
| ITM-001 | | Input | No | | | |
| ITM-002 | | Select | No | Options: … | | |
| ITM-003 | | Button | — | | | Triggers EVT-001 |
| ITM-004 | | Table | — | Columns below | | |

### Table columns (ITM-004)

| Column | Source | Format | Sortable |
|---|---|---|---|
| | | | |

## Events

| ID | Trigger | Behavior | Result |
|---|---|---|---|
| EVT-001 | Screen opens | Load … | Show ITM-004; empty → MSG-001 |
| EVT-002 | ITM-003 clicked | Validate ITM-001..002, search | Refresh ITM-004 |

## States

- **Loading:**
- **Empty:**
- **Error:**

## Messages

| ID | Type | Text | When |
|---|---|---|---|
| MSG-001 | info | | |

## Permissions per item

Only where they differ by role.
