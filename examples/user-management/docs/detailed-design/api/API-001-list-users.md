---
id: API-001
title: List users
status: approved
rev: 1
parents: [SCR-001@1, REQ-001@1]
related: [DB-001]
---

# API-001 List users

`GET /api/users`

- **Auth:** admin only
- **Called by:** SCR-001#EVT-001, SCR-001#EVT-002

## Request

| Name | In | Type | Required | Validation |
|---|---|---|---|---|
| name | query | string | No | max 100 |
| status | query | `active` \| `locked` | No | |
| page | query | integer | No | ≥ 1, default 1 |

## Response 200

| Field | Type | Source |
|---|---|---|
| items[].name | string | DB-001.name |
| items[].email | string | DB-001.email |
| total | integer | count |

## Errors

| Status | Code | When |
|---|---|---|
| 400 | VALIDATION_ERROR | name longer than 100 |
| 403 | FORBIDDEN | caller is not admin |
