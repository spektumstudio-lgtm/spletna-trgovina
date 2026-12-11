# Private order administration
Use the authenticated Cloudflare D1 console until a dedicated authenticated dashboard is built. Never publish customer records on GitHub Pages.

List: SELECT order_id, created_at, status, email_status FROM orders ORDER BY created_at DESC;
Inspect a specific order using a parameterized query on order_id. Status lifecycle: received → processing → dispatched; cancellation is separate and must not silently erase the record. Record actual carrier, tracking number and dispatch timestamp before sending dispatch email. Use parameterized updates, verify current status, and maintain an audit log before enabling multi-user administration. No public admin endpoint is provided.
