import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {customerSummary, renderEmail} from './email.mjs';
import {brandAttachments, productPhotos} from './email-assets.mjs';
import {catalog} from './core.mjs';

for (const name of ['order-confirmation','new-order','dispatch','contact-received']) {
  for (const language of ['sl','en']) {
    const template=readFileSync(new URL('../emails/'+name+'.'+language+'.html',import.meta.url),'utf8');
    const fields=Object.fromEntries(Array.from(template.matchAll(/{{(\w+)}}/g),match=>[match[1],'<&>']));
    const message=renderEmail(template,fields);
    assert.ok(message.subject);
    assert.match(message.html,/&lt;&amp;&gt;/);
    assert.doesNotMatch(message.html,/{{\w+}}/);
  }
}
assert.throws(()=>renderEmail('<title>{{orderId}}</title>',{orderId:'x\r\ny'}),/EMAIL_SUBJECT/);
assert.throws(()=>renderEmail('<title>{{orderId}}</title>',{}),/EMAIL_TEMPLATE_FIELD/);

for (const sku of Object.keys(catalog)) {
  assert.ok(readFileSync(new URL('../' + productPhotos[sku], import.meta.url)).length, sku);
}
for (const language of ['sl', 'en']) {
  const template = readFileSync(new URL('../emails/order-confirmation.' + language + '.html', import.meta.url), 'utf8');
  const order = {
    language, subtotal: 2400, discount: 100, shipping: 250, total: 2550,
    items: [{sku: 'PACK-01', name: 'Merry & Bright', quantity: 2, unitCents: 1200}]
  };
  const {fields, markup} = customerSummary(order, ['<Kupec>', 'Slovenia']);
  const {html} = renderEmail(template, {...fields, orderId: 'GDZ-001'}, markup);
  assert.match(html, /Merry &amp; Bright/);
  assert.match(html, /gudzie-pack-01-01\.webp/);
  assert.match(html, /&lt;Kupec&gt;<br>Slovenia/);
  assert.match(html, language === 'sl' ? /25,50 eur/ : /25\.50 eur/);
  assert.match(html, language === 'sl' ? /Popust/ : /Discount/);
  assert.doesNotMatch(html, /{{\w+}}/);
  for (const attachment of brandAttachments) assert.ok(html.includes('cid:' + attachment.content_id));
  assert.equal(customerSummary({...order, discount: 0}, []).markup.discountRow, '');
}
