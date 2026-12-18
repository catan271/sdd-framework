---
id: DB-001
title: users
status: approved
rev: 1
parents: [REQ-001@1]
---

# DB-001 users

## Columns

| Column | Type | Null | Default | Key | Description |
|---|---|---|---|---|---|
| id | bigint | No | auto | PK | |
| name | varchar(100) | No | | | |
| email | varchar(255) | No | | unique | |
| status | varchar(10) | No | 'active' | | active / locked |
| created_at | timestamp | No | now() | | |
