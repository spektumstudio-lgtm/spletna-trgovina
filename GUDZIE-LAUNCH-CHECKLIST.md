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
