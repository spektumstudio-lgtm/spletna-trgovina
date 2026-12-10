# GUDZIE – launch checklist

## Implemented on development branch
- SEO metadata, sitemap, robots; shared CSS and JS; lazy image loading; combined font request.
- SL/EN dictionary additions and English withdrawal form.
- Eight transactional HTML email templates (4 events × 2 languages).

## Open before launch
- Verify SEO product structured data, canonical URLs, sitemap and final domain; Search Console.
- Compress large WebP images without visible quality loss; measure performance before/after.
- Browser regression tests desktop/mobile: layout, navigation, SL/EN including dynamic strings, forms, cart, checkout, legal pages, cookie notice. Check translation reverse-map collisions and legal translation accuracy.
- Email preview in major clients, final wordmark, plain-text alternatives, verified sender, safe placeholder rendering and real delivery tests.
- Order backend: trusted SKU/price/shipping validation, input validation, durable order ID, idempotency, secure secrets, owner/customer emails. Reconcile separate gudzie-orders branch with development branch. Formspree order endpoint/account access still pending; provider alone does not validate prices. Contact acknowledgement and dispatch trigger need integration.
- End-to-end test order and contact, check email receipt, failure handling and no duplicate orders. Remove or guard demo confirmation page.
- Review seller/privacy disclosures against actual processing, merge reviewed changes and deploy; final domain configuration and post-deploy smoke test.

Public main remains unchanged by these development changes.

## Phase 05 update
- Draft Worker, D1 schema, trusted 33-SKU catalogue, price and customer validation, request-ID deduplication and checkout integration implemented on development branch.
- Pending: provision Cloudflare account resources, configure endpoint, persistent retry across reloads, rate limiting, privacy/security controls, email delivery/outbox, operator workflow, automated and live tests. No production order acceptance enabled. See order-api/README.md. Separate order branch is superseded by this draft; review before merging.

## Phases 06–13 update
- Static inspection of ten pages; translation fallback and demo confirmation fixes; order validation test file and GitHub Actions workflow added. Workflow execution not yet verified.
- Worker now requires ORDER_LIMITER binding, checks content type, bounds body stream and validates UUID v4. Configure limiter and test before launch; bot protection and persistent retry remain open.
- Private admin SQL migration and operator guide prepared; no dashboard or dispatch automation yet.
- Analytics/consent and conversion specification, domain cutover checklist, bilingual launch copy and story sequence prepared in launch/. No analytics or domain configured, no posts published.
- Remaining: external account provisioning, email integration, browser testing, image compression, security/privacy review, actual order test, workflow result verification, domain and production release. Public main unchanged.

## 2026-12-10 staging update
- [x] Local Node and SQLite tests for existing price validation, bilingual template substitution and HTML escaping, sequential IDs, atomic recipient queue, and duplicate insert/dispatch prevention. Wrangler dry-run compiled the Worker with its templates and dashboard assets.
- [x] Local Wrangler Worker and D1 accepted synthetic GDZ-001 at 6,00 EUR, returned the same ID on retry, rejected the wrong total and a changed retry, and blocked a different origin and unauthenticated admin.
- [ ] Staging checkout retry across reload and tabs persists the request ID and a fingerprint, without persisting form values. Verify browser retry, success handling and confirmed total on staging. The public checkout remains disconnected.
- [ ] Staging Worker and private D1 are pending Cloudflare dashboard sign-in and provisioning, binding and applying the three SQL files. Confirm server catalogue against refreshed storefront after reconciling changes on main.
- [ ] Transactional email queue and Resend integration are implemented locally. Verify sender domain, configure secret in Worker, test both inbox deliveries in SL/EN, dispatch email and failure/recovery. Product images and full itemized totals in the email need review against the approved design. Formspree contact delivery and acknowledgement still need an end-to-end test.
- [ ] Admin list, details, status change, tracking and dispatch queue are implemented locally. Configure Cloudflare Access and verify unauthenticated denial, authenticated operation and privacy retention. Verify bot mitigation, monitoring and manual handling of email jobs needing review.
- [ ] Complete mobile/desktop and bilingual browser regression, performance baseline and visually verified image optimization, SEO review, domain setup, Search Console and consent-gated analytics.
- [ ] Keep public main and production checkout unchanged until successful staging order and final launch approval.

## Cloudflare staging checkpoint
- [x] Created the existing EU-jurisdiction staging D1 database and applied the order, dispatch and outbox schema. Verified database tables, indexes and triggers through the private D1 console.
- [x] Existing staging Worker has DB, ORDER_LIMITER (1001, 5 requests/60 seconds), ORDERS_ENABLED=false and TEST_RECIPIENT=gudzie.store@gmail.com. Cloudflare’s active script still showed Hello World before the Git deployment.
- [x] Connected Workers Builds to gudzie-performance with root order-api and previews disabled. Build c8e55e3 successfully deployed Cloudflare version ee47f096-d3f9-4a54-ade5-376864679f84 and the every-minute trigger. Verified DB and rate-limit bindings, test recipient and disabled ordering in the dashboard.
- [x] Configured STORE_ORIGIN=http://localhost:8000 for local staging checkout. A non-order probe against the deployed /orders returned 503 NOT_CONFIGURED and the expected CORS origin while ORDERS_ENABLED=false.
- [ ] Resend sign-in, verified sender and encrypted send-only key still pending. Test both inbox deliveries, price/delivery/deduplication and the private record before any production change. Keep ORDERS_ENABLED=false until staging access and test email routing are ready.
- [ ] Before launch verify Formspree and the private D1 console workflow for the operator. Admin UI, SEO, analytics and image work are deferred per launch scope. Prepare separate production resources after staging validation and obtain final approval before changing main or enabling public checkout.
