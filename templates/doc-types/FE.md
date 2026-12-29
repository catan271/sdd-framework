---
id: FE-NNN
title: Screen name (frontend)
status: draft
rev: 1
parents: [SCR-NNN@1]
uses: [COM-TECH-001]
related: [API-NNN]
---

# FE-NNN Screen name (frontend)

- **Route:**
- **Entry component:**

## Component structure (optional)

List only components that matter to the design: the route entry, reused or shared components, and components with their own state or logic (a modal with a form, a table with selection, a filter bound to the URL). Map SCR items where they are rendered or in the Events table, not one node per screen block. This is not a file plan: the code repo's conventions decide how to split the code.

```
PageComponent
└── EditUserModal   (own form state; SCR-NNN#EVT-003)
```

## State

| State | Type | Source | Notes |
|---|---|---|---|
| | | URL query / API / local | |

## Events → actions

| SCR event | Action | API |
|---|---|---|
| EVT-001 | | API-NNN |

## Client-side validation and errors

Only where they differ from COM-UI-001 and COM-TECH-001.
