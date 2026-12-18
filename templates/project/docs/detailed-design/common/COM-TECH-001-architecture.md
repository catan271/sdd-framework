---
id: COM-TECH-001
title: Architecture and technical conventions
status: draft
rev: 1
---

# Architecture and technical conventions

Detailed designs list this doc under `uses` and document only where they deviate from it. Describe the system as it is, taken from the code.

## Architecture

- Stack:
- Layers / modules:

## API conventions

- Base path, versioning:
- Auth:
- Error response format:
- Paging / sorting parameters:

## Data conventions

- Naming (tables, columns):
- Common columns (id, created_at, ...):
- Deletion (soft / hard):

## Frontend conventions

- Routing:
- State management:
- API client:

## Per-environment settings

Behavior that differs between environments is configuration, recorded here once. Don't write separate docs per environment. A feature enabled only in some environments says so in its REQ (for example "FR-003 applies only when flag X is on").

| Setting | dev | stg | prd |
|---|---|---|---|
| | | | |
