import {brandAttachments, productPhotos} from './email-assets.mjs';

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

export function renderEmail(template, fields, markup = {}) {
  function replace(source, encode) {
    return source.replace(/{{(\w+)}}/g, (_, field) => {
      if (!Object.hasOwn(fields, field)) throw new Error('EMAIL_TEMPLATE_FIELD');
      return encode(fields[field]);
    });
  }
  const subject = replace(template.match(/<title>([^<]+)<\/title>/i)[1], String);
  if (/[\r\n]/.test(subject)) throw new Error('EMAIL_SUBJECT');
  const html = template.replace(/{{(\w+)}}/g, (placeholder, field) =>
    Object.hasOwn(markup, field) ? markup[field] : replace(placeholder, escapeHtml)
  );
  return {subject, html};
}

const photoBase = 'https://spektumstudio-lgtm.github.io/spletna-trgovina/';

export function customerSummary(order, addressLines) {
  const sl = order.language === 'sl';
  const money = cents => (cents / 100).toFixed(2).replace('.', sl ? ',' : '.') + ' eur';
  const itemRows = order.items.map(item => {
    const photo = Object.hasOwn(productPhotos, item.sku) && productPhotos[item.sku];
    const photoCell = photo ? `<td valign="middle" style="padding-right:14px"><img class="item-photo" src="${photoBase}${photo}" alt="" width="50" style="display:block;width:50px;height:auto;border:0"></td>` : '';
    const details = sl ? 'Velikost A6 · Papir 350 gsm' : 'A6 size · 350 gsm paper';
    const quantity = sl ? 'Količina' : 'Quantity';
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dedede;margin-bottom:13px">
      <tr><td class="item" style="padding:17px 22px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          ${photoCell}
          <td width="100%" valign="top"><strong>${escapeHtml(item.name)}</strong><br>
            <span style="color:#737373">${details}<br>${quantity}: ${item.quantity}</span></td>
          <td align="right" valign="top" style="white-space:nowrap;padding-left:9px">
            ${money(item.unitCents * item.quantity)}
            ${item.quantity > 1 ? `<br><span style="color:#737373;font-size:12px">${money(item.unitCents)} ${sl ? '/ kos' : '/ unit'}</span>` : ''}
          </td>
        </tr></table>
      </td></tr>
    </table>`;
  }).join('');
  const discountRow = order.discount > 0
    ? `<tr style="color:#737373"><td>${sl ? 'Popust' : 'Discount'}</td><td align="right">−${money(Number(order.discount))}</td></tr>`
    : '';
  return {
    fields: {subtotal: money(order.subtotal), shippingTotal: money(order.shipping), orderTotal: money(order.total)},
    markup: {itemRows, discountRow, addressLines: addressLines.map(escapeHtml).join('<br>')}
  };
}

export async function sendPending(env, templates, send = fetch) {
  if (!env.RESEND_API_KEY || !env.ORDER_FROM || !env.DB) return;
  const now = Math.floor(Date.now()/1000);
  const emailNamespace = env.ORDER_EMAIL_NAMESPACE ? 'gudzie/' + env.ORDER_EMAIL_NAMESPACE : 'gudzie';
  // Stop before the provider's 24-hour idempotency window expires.
  await env.DB.prepare(
    "UPDATE order_email SET status='review' WHERE status='pending' AND first_attempt_at<=?"
  ).bind(now-23*3600).run();
  const {results} = await env.DB.prepare(
    "SELECT order_id,kind,next_attempt_at FROM order_email WHERE status='pending' AND next_attempt_at<=? ORDER BY next_attempt_at LIMIT 8"
  ).bind(now).all();
  for (const row of results) {
    const job = await env.DB.prepare(
      "UPDATE order_email SET attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,?),next_attempt_at=? WHERE order_id=? AND kind=? AND status='pending' AND next_attempt_at=? RETURNING attempts"
    ).bind(now,now+300,row.order_id,row.kind,row.next_attempt_at).first();
    if (!job) continue;
    try {
      const record = await env.DB.prepare("SELECT * FROM orders WHERE order_id=?").bind(row.order_id).first();
      const order = JSON.parse(record.payload);
      const customer = order.customer;
      const owner = row.kind === 'owner';
      const language = owner ? 'sl' : order.language;
      const money = cents => (cents/100).toFixed(2).replace('.', ',')+' EUR';
      const addressLines = [customer.name, customer.company, customer.address, customer.apartment,
        customer.postal+' '+customer.city, language === 'sl' ? 'Slovenija (EU)' : 'Slovenia (EU)'].filter(Boolean);
      const fields = {
        orderId:row.order_id,customerName:customer.name,customerEmail:customer.email,customerPhone:customer.phone,
        customerNote:customer.note,carrier:record.carrier || '',trackingNumber:record.tracking_number || '',
        itemsText:order.items.map(i=>i.quantity+' × '+i.name+' ('+i.sku+') — '+money(i.quantity*i.unitCents)).join('\n'),
        shippingTotal:money(order.shipping),orderTotal:money(order.total),
        deliveryAddress:addressLines.join('\n')
      };
      const isConfirmation = row.kind === 'customer';
      const summary = isConfirmation ? customerSummary(order, addressLines) : null;
      if (summary) Object.assign(fields, summary.fields);
      const message = renderEmail(templates[row.kind][language], fields, summary?.markup);
      if (isConfirmation) message.attachments = brandAttachments;
      if (owner) message.subject = 'NOVO NAROČILO | #'+row.order_id+' | '+fields.orderTotal;
      const ownerAddress = 'gudzie.store@gmail.com';
      const response = await send('https://api.resend.com/emails',{
        method:'POST',signal:AbortSignal.timeout(15000),headers:{
          Authorization:'Bearer '+env.RESEND_API_KEY,
          'Content-Type':'application/json','Idempotency-Key':emailNamespace+'/'+row.kind+'/'+row.order_id
        },body:JSON.stringify({...message,from:env.ORDER_FROM,to:[env.TEST_RECIPIENT || (owner?ownerAddress:customer.email)],
          reply_to:ownerAddress,subject:(env.TEST_RECIPIENT?'TEST | ':'')+message.subject,
          text:[message.subject,fields.customerName,fields.itemsText,fields.shippingTotal,fields.orderTotal,
            fields.deliveryAddress,owner?fields.customerEmail:'',owner?fields.customerPhone:'',
            owner?fields.customerNote:'',fields.carrier,fields.trackingNumber,
            language==='sl'?'Plačilo po povzetju':'Cash on delivery'].filter(Boolean).join('\n\n')})
      });
      if (!response.ok) {
        if (response.status>=400 && response.status<500 && ![408,409,429].includes(response.status)) {
          await env.DB.prepare("UPDATE order_email SET status='review' WHERE order_id=? AND kind=?")
            .bind(row.order_id,row.kind).run();
        }
        continue;
      }
      const result = await response.json();
      if (typeof result.id !== 'string' || !result.id) continue;
      await env.DB.prepare("UPDATE order_email SET status='sent',provider_id=? WHERE order_id=? AND kind=?")
        .bind(result.id,row.order_id,row.kind).run();
    } catch {
      // The persisted retry time and provider idempotency cover a lost response.
    }
  }
}
