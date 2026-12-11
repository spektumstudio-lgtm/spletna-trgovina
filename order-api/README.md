# GUDZIE order API

This Worker is separate from the public GitHub Pages site. Leave the public frontend and its checkout endpoint untouched until the staging test and launch approval.

## Staging setup

1. Run `npm ci` in this directory and copy `wrangler.example.jsonc` to an ignored `wrangler.local.jsonc`. Keep the staging Worker and D1 database separate from production. Set the real staging D1 ID, and apply `schema.sql`, `admin.sql`, then `outbox.sql` once, in that order. Run the same files locally first through `wrangler d1 execute DB --local --config wrangler.local.jsonc --file FILE`.
2. Staging must use its own test frontend origin. Set the exact origin in `STORE_ORIGIN`, and point only the test frontend's `window.GUDZIE_ORDER_API` to the staging Worker’s HTTPS `/orders`. Use a Worker route that supports staging and restrict access to testers. D1 is a private binding. Set a Resend API key using a Worker secret and `ORDER_FROM` to the verified sender. Keep `TEST_RECIPIENT` set to the shop inbox so both emails are marked TEST and sent only there. Set `ORDERS_ENABLED=true` only after this setup.
3. For the admin interface, protect the staging admin route with a Cloudflare Access application restricted to the operator. Set `ACCESS_ISSUER` (full https origin), `ACCESS_AUDIENCE`, `ADMIN_HOST` (hostname), and `ADMIN_EMAIL` to the operator. Set `ADMIN_ENABLED=true` and verify both denial without Access and authenticated viewing and updates. The Worker serves the admin UI itself so it can enforce Access on all admin paths.
4. Submit a synthetic order, verify the private D1 row and both inbox messages, then verify the same request ID produces the same order ID. Test dispatch only with synthetic data. The Cron trigger checks pending recipient jobs every minute. D1 tracks provider acceptance per message, which still needs inbox verification. Inspect `review` jobs manually before resending, especially after an ambiguous response. Automatic retries stop before Resend’s 24-hour idempotency window expires.
5. Before any production merge reconcile updates on `main`, verify the final domain and sender, agree data retention, and obtain launch approval. Use separate production bindings, configuration and secrets. Remove the staging recipient override in production only.

## Local verification

`node --test *.test.mjs`, `python3 outbox.test.py` and `wrangler deploy --dry-run --config wrangler.example.jsonc`. The latter bundles the existing SL/EN HTML templates and admin assets without publishing.

## Existing Cloudflare staging deployment

Cloudflare Workers Builds is connected to `gudzie-performance` and uses `order-api` as its root. The checked-in `wrangler.jsonc` targets only `gudzie-order-staging` and its existing D1. Preview builds are disabled. Keep production credentials and production D1 separate from this deployment. The runtime registration of `ORDERS_ENABLED` stays `false` until the staging storefront origin and verified test sender are configured. After every deployment, verify the Worker version and runtime bindings in Cloudflare before sending a test order.
