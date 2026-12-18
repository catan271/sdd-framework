---
id: API-NNN
title: Verb + resource (e.g. List users)
status: draft
rev: 1
parents: [SCR-NNN@1]
uses: [COM-TECH-001]
related: [DB-NNN]
---

# API-NNN Title

`GET /api/v1/...`

- **Auth / permission:**
- **Called by:** `SCR-NNN#EVT-NNN`

## Request

| Name | In | Type | Required | Validation | Notes |
|---|---|---|---|---|---|
| | query | string | No | max 100 | partial match |

## Response 200

| Field | Type | Source | Notes |
|---|---|---|---|
| | | `DB-NNN.column` / computed | |

```json
{ "items": [], "total": 0 }
```

## Errors

| Status | Code | When |
|---|---|---|
| 400 | VALIDATION_ERROR | |
| 403 | FORBIDDEN | |

## Side effects

Writes, events, emails, audit logs. Write "None" if there are none.
