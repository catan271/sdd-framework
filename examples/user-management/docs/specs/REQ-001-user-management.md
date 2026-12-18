---
id: REQ-001
title: User management
status: approved
rev: 1
uses: [COM-SPEC-001]
---

# REQ-001 User management

## Purpose

Admins need to find users quickly to support them.

## Actors and permissions

| Actor / role | Can |
|---|---|
| admin | Search and view all users (COM-SPEC-001#BR-001) |

## Scope

- **In:** search and list users
- **Out:** creating and editing users

## Functional requirements

| ID | Requirement |
|---|---|
| FR-001 | The system shall list users with name, email, status and created date. |
| FR-002 | The system shall filter users by partial name and by status. |

## Acceptance criteria

| ID | Given / When / Then |
|---|---|
| AC-001 | Given 3 users named "An", "Anh", "Binh", when an admin searches "an", then "An" and "Anh" are listed. |
