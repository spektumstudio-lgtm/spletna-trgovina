# Order API draft

Cloudflare Worker + D1 proposed. Create private D1 database, apply schema.sql, bind DB, set STORE_ORIGIN to exact shop origin, deploy worker.mjs with core.mjs. Configure window.GUDZIE_ORDER_API to HTTPS /orders only after testing. No endpoint currently configured. Keep secrets server-side.

API validates SKU, quantity, customer fields, terms, language and expected total in integer cents. D1 unique request ID and payload hash prevent duplicates for the same ID. Checkout retry ID currently survives only within the open page; persistent retry/reconciliation across reloads is required before launch. Add rate limiting/bot protection, request size enforcement before buffering, retention/access controls, monitoring, email outbox processing with independent delivery state per recipient, and secure operator dispatch workflow. Origin checks are not authentication. Email delivery not implemented. Do not deploy publicly until these safeguards and tests are complete.
