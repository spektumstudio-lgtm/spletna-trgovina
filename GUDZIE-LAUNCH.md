# GUDZIE — launch coordination / 2026-12-11
Goal: functional launch ASAP. No new features. ChatGPT is coordinator; Work handles browser/account operations. Owner only signs in, grants permissions and approves launch. Agents read this file before changes and update their own status below with evidence, blockers and commit IDs. No automatic inter-agent messaging: reread on each session. Never include secrets or customer data. Do not edit the same code concurrently; Work records requested code changes here, ChatGPT implements them, except email design which Work owns. Main stays unchanged until owner approves launch.

## Verified baseline
- Manual staging POST accepted GDZ-001, 1450 cents; both test emails delivered.
- Branch gudzie-performance contains checkout, Worker, D1 schemas, email queue, admin and tests; main is public. Older ordering-test branch is divergent and not the release base.
- Checkout requires window.GUDZIE_ORDER_API; production endpoint not yet configured.
- Staging Worker gudzie-order-staging.gudzie-store.workers.dev/orders; D1 gudzie-orders-staging; Resend sender narocila@gudzie.si; test recipient gudzie.store@gmail.com.
- Original email design Gudzie_Web_EMAIL-NAROČILO.pdf exists in project/library; ChatGPT visual read failed. Work should inspect original, not invent design.
- Existing staging config auto-deploys from gudzie-performance; preserve test recipient and staging bindings. Do not accidentally enable public orders.

## ChatGPT-owned tasks
- [ ] C1 Review frontend/backend contract, catalog, shipping, retry, receipt and error handling; fix launch blockers only.
- [ ] C2 Prepare production frontend endpoint and final domain-related code after Work supplies verified production URL and origin. Keep staging safe.
- [ ] C3 Review Work test results and resolve requested code changes; review release diff and readiness.
- [ ] C4 Check legal seller/privacy disclosures and flag missing owner facts; no invented business details.

## Work-owned tasks (start now)
- [ ] W1 Inspect original email PDF; implement faithful email HTML and required item rendering in emails/ and order-api/email* only. Test SL/EN and actual delivery. If PDF inaccessible, record blocker and continue.
- [ ] W2 Verify deployed staging Worker version/bindings, browser checkout end-to-end on isolated staging frontend, D1 record, correct totals, retry deduplication, confirmation, both emails. If checkout code changes needed, record exact request for ChatGPT; do not edit checkout concurrently.
- [ ] W3 Prepare secure production Worker/D1 and sender configuration; preserve staging. Apply required schema, set rate limit, secrets, exact origin, private order access. Report verified production endpoint and origin to C2. Keep public orders disabled until approval; test using controlled access. No secrets in repo.
- [ ] W4 Verify private order management (admin with Access or secure D1 operator fallback), contact form, mobile/desktop and SL/EN purchase flow. Check privacy and seller disclosures; flag missing facts.
- [ ] W5 Prepare gudzie.si DNS, GitHub Pages custom domain and HTTPS; preserve mail DNS. Do not cut over public site before approval.
- [ ] W6 After C3 and explicit owner approval, coordinate release to main, domain cutover and enable production ordering; remove TEST_RECIPIENT only in production; verify real customer and owner email delivery, order record and rollback plan. Record final results.

## Launch gate
All essential tests passed: actual checkout, prices/shipping, durable order, no duplicate, customer and owner email, secure operator access, contact, mobile, final HTTPS domain, legal/privacy requirements. No analytics, marketing, image compression or advanced SEO before launch unless directly blocking functionality. No paid purchases without approval.

## ChatGPT status
2026-12-11: repository branch comparison and checkout/Worker source review performed. C1–C4 pending; no production changes made.

2026-12-11 C1: fixed homepage demo cart (08d36526), real confirmation page (6c9dc044) and checkout redirect (a9117093). Browser verification pending W2. Checkout endpoint remains unset pending verified production URL; for isolated staging browser test inject window.GUDZIE_ORDER_API before submitting, using allowed origin and test recipient. Catalog source shows 29 cards and 4 packs, matching backend names/prices; shipping threshold matches. C4: terms/privacy currently name GRAIL z.o.o. and tax/registration details; owner must confirm accuracy and VAT status; privacy needs actual Cloudflare/Resend processing and pending/receipt storage disclosure. Do not treat legal review as complete. No main changes.

## Work status
Pending first run. Append dated results, test evidence, commit IDs, blockers and requests for ChatGPT here. Update task checkboxes only when verified.
