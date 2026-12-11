# GUDZIE transactional emails

Eight HTML templates, four events in SL/EN. Use the HTML title as subject after interpolation. All placeholders are plain text and must be HTML-escaped by the sender; reject CR/LF in subject fields. Render a plain-text alternative and validate all required fields before sending. Use a verified sender and reply-to gudzie.store@gmail.com. Never expose API keys in GitHub Pages.

- order-confirmation: send to validated customer email only after server-side order acceptance.
- new-order: send to gudzie.store@gmail.com after durable order creation; use owner-selected language.
- dispatch: send only after actual dispatch; carrier and trackingNumber must be supplied (or a truthful no-tracking label).
- contact-received: send only after confirmed receipt of contact message.

Fields: orderId, customerName, itemsText, shippingTotal, deliveryAddress, orderTotal, customerEmail, customerPhone, customerNote, carrier, trackingNumber. Totals and item text must come from validated server-side catalogue and order record, never directly from browser totals. Optional note may be empty. Use idempotent event delivery. Templates use a text wordmark for email compatibility; final logo asset and email client preview pending. No email delivery is configured yet.
