---
name: VPS release guardrails
description: Safe release sequence for the self-hosted Docker Compose deployment
---

Self-hosted releases should fast-forward the VPS checkout from the verified GitHub main branch, apply tracked database migrations before restarting application services, and recreate only the API/web services while preserving PostgreSQL and upload volumes.

**Why:** This sequence was confirmed operational for a release that included both application code and a database migration, while the VPS also stores persistent product images and private artwork on named volumes.

**How to apply:** Refuse to deploy over uncommitted VPS changes; never use hard resets or `docker compose down --volumes` for routine updates; health-check the API and verify the upload mount after recreation.