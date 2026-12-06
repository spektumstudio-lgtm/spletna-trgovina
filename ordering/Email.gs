function html_(text) {
  return String(text).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function fill_(template, fields) {
  return template.replace(/{{([A-Z_]+)}}/g, (match, key) => fields[key] ?? match);
}

function address_(customer) {
  return [customer.name, customer.company,
    customer.address + (customer.apartment ? ', stanovanje ' + customer.apartment : ''),
    customer.postal + ' ' + customer.city, 'Slovenija (EU)'].filter(Boolean);
}

function mailFor_(number, order, isTest, kind) {
  const prefix = isTest ? '[TEST] ' : '';
  const c = order.customer;
  const lines = order.items.map(i => i.name + ' (' + i.sku + ') × ' + i.qty +
    ' · ' + amount_(i.unit) + ' EUR/kos · ' + amount_(i.total) + ' EUR');
  const summary = [
    'Naročilo #' + number, '', ...lines, '',
    'Vmesni seštevek: ' + amount_(order.subtotal) + ' EUR',
    ...(order.discount ? ['Popust: ' + amount_(order.discount) + ' EUR'] : []),
    'Dostava: ' + amount_(order.shipping) + ' EUR',
    'Skupaj: ' + amount_(order.total) + ' EUR',
    'Plačilo: po povzetju', '', 'Naslov za dostavo', ...address_(c)
  ];
  if (kind === 'owner') {
    return {
      to: SHOP_OWNER, replyTo: isTest ? SHOP_OWNER : c.email, name: 'GUDZIE',
      subject: prefix + 'NOVO NAROČILO | #' + number + ' | ' + amount_(order.total) + ' EUR',
      body: [prefix + 'Novo naročilo', '', ...summary, '', 'E-pošta: ' + c.email,
        'Telefon: ' + c.phone, 'Opomba: ' + (c.note || '—')].join('\n')
    };
  }
  const inlineImages = {};
  Object.keys(INLINE_PNG).forEach(key => {
    inlineImages[key] = Utilities.newBlob(Utilities.base64Decode(INLINE_PNG[key]), 'image/png', key + '.png');
  });
  const items = order.items.map(i => {
    inlineImages[i.sku] = Utilities.newBlob(Utilities.base64Decode(PRODUCT_JPEG[i.sku]), 'image/jpeg', i.sku + '.jpg');
    return fill_(EMAIL_ITEM, { SKU: i.sku, NAME: html_(i.name), QTY: i.qty, LINE: amount_(i.total) });
  });
  const discountRow = order.discount
    ? '<tr><td>Popust</td><td align="right">−' + amount_(order.discount) + ' eur</td></tr>' : '';
  return { to: isTest ? SHOP_OWNER : c.email, name: 'GUDZIE', replyTo: SHOP_OWNER,
    subject: prefix + 'Potrditev naročila | #' + number,
    body: [prefix + 'Hvala za vaše naročilo!', '', ...summary].join('\n'),
    inlineImages,
    htmlBody: fill_(EMAIL_TEMPLATE, {
      TEST: isTest ? 'TEST · ' : '', NUMBER: number, ITEM_ROWS: items.join(''),
      SUBTOTAL: amount_(order.subtotal), DISCOUNT_ROW: discountRow, SHIPPING: amount_(order.shipping),
      TOTAL: amount_(order.total), ADDRESS: address_(c).map(html_).join('<br>'), PAYMENT: 'Po povzetju'
    })
  };
}
