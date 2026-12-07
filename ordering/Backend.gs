const SHOP_OWNER = 'gudzie.store@gmail.com';
const HEADERS = [
  'Naročilo', 'Datum in čas', 'Status', 'Ime in priimek', 'Podjetje', 'E-pošta',
  'Telefon', 'Naslov', 'Stanovanje', 'Poštna številka', 'Kraj', 'Država',
  'Artikli in šifre', 'Količine', 'Cene na kos (EUR)', 'Vmesni seštevek (EUR)',
  'Popust (EUR)', 'Dostava (EUR)', 'Skupaj (EUR)', 'Plačilo', 'Opomba',
  'E-pošta lastniku', 'E-pošta stranki', 'Poskus pošiljanja', 'Napaka pošiljanja',
  'Prstni odtis', 'Ključ oddaje', 'Podatki za pošiljanje', 'Ključ stika'
];
const COL = { number: 1, date: 2, status: 3, owner: 22, customer: 23, attempted: 24,
  error: 25, fingerprint: 26, request: 27, snapshot: 28, contact: 29 };
const STATUS = ['Novo', 'V pripravi', 'Odposlano', 'Zaključeno', 'Preklicano'];
const CARD_PRICE = 350;
const PACK_PRICES = { 4: 1200, 6: 1700 };
const PACK_SIZES = { 'PACK-01': 4, 'PACK-02': 4, 'PACK-03': 4, 'PACK-04': 4 };
const SHIPPING = 250;
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function setupGudzie() {
  checkOwner_();
  const props = PropertiesService.getScriptProperties();
  withLock_(() => {
    if (!props.getProperty('SHEET_ID')) {
      const book = SpreadsheetApp.create('GUDZIE – NAROČILA');
      props.setProperty('SHEET_ID', book.getId());
      book.setSpreadsheetTimeZone('Europe/Ljubljana');
      book.setSpreadsheetLocale('sl_SI');
      book.getSheets()[0].setName('Naročila');
    }
    const book = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
    ['Naročila', 'Test'].forEach(name => {
      const sheet = book.getSheetByName(name) || book.insertSheet(name);
      if (sheet.getLastRow()) return;
      if (sheet.getMaxColumns() < HEADERS.length) {
        sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
      }
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
        .setBackground('#222222').setFontColor('white').setFontWeight('bold').setWrap(true);
      sheet.setFrozenRows(1);
      sheet.setColumnWidths(1, HEADERS.length, 135);
      sheet.setColumnWidth(13, 290);
      sheet.setColumnWidth(21, 240);
      sheet.hideColumns(COL.fingerprint, 4);
      sheet.getRange('B2:B').setNumberFormat('dd.MM.yyyy HH:mm:ss');
      sheet.getRange('P2:S').setNumberFormat('0.00');
      sheet.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(STATUS, true).setAllowInvalid(false).build());
      sheet.getRange(1, 1, sheet.getMaxRows(), COL.error).createFilter();
    });
    if (!props.getProperty('SIGNING_KEY')) props.setProperty('SIGNING_KEY', Utilities.getUuid() + Utilities.getUuid());
    if (!props.getProperty('TEST_KEY')) props.setProperty('TEST_KEY', Utilities.getUuid() + Utilities.getUuid());
    if (!props.getProperty('MODE')) props.setProperty('MODE', 'TEST');
    if (!props.getProperty('STORE_ORIGIN')) {
      props.setProperty('STORE_ORIGIN', 'https://spektumstudio-lgtm.github.io');
    }
    if (!ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'retryGudzieEmails_')) {
      ScriptApp.newTrigger('retryGudzieEmails_').timeBased().everyMinutes(15).create();
    }
    console.log(book.getUrl());
  });
}

function checkOwner_() {
  if (Session.getActiveUser().getEmail() !== SHOP_OWNER ||
      Session.getEffectiveUser().getEmail() !== SHOP_OWNER) throw new Error('Dostop je omejen na lastnika.');
}

function config_() {
  const values = PropertiesService.getScriptProperties().getProperties();
  const isTest = values.MODE === 'TEST';
  if (!values.SHEET_ID || !values.SIGNING_KEY || !values.TEST_KEY ||
      !/^https:\/\/[a-z0-9.-]+$/.test(values.STORE_ORIGIN || '') ||
      (!isTest && (values.MODE !== 'LIVE' || /\.github\.io$/.test(values.STORE_ORIGIN)))) {
    fail_('unavailable');
  }
  return { isTest, origin: values.STORE_ORIGIN, testKey: values.TEST_KEY,
    signingKey: values.SIGNING_KEY, sheetId: values.SHEET_ID };
}

function doGet() {
  try {
    const { origin } = config_();
    const bridge = `<!doctype html><meta charset="utf-8"><script>
      const shopOrigin = ${JSON.stringify(origin)};
      const methods = ['requestChallenge', 'submitOrder'];
      addEventListener('message', event => {
        if (event.origin !== shopOrigin || event.source !== window.top) return;
        const data = event.data;
        if (!data || !methods.includes(data.method) || typeof data.channel !== 'string') return;
        const send = result => window.top.postMessage({ gudzie: data.channel, result }, shopOrigin);
        google.script.run.withSuccessHandler(send).withFailureHandler(() => send({ error: 'unavailable' }))
          [data.method](data.payload);
      });
      if (window.top !== window) window.top.postMessage({ gudzie: 'ready' }, shopOrigin);
    </script>`;
    return HtmlService.createHtmlOutput(bridge).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (error) {
    return HtmlService.createHtmlOutput('Oddaja naročil trenutno ni na voljo.');
  }
}

function requestChallenge(payload) {
  return publicResult_(() => {
    const cfg = config_();
    authorise_(payload, cfg);
    const expires = Date.now() + 5 * 60 * 1000;
    const unsigned = [payload.id, expires, cfg.isTest ? 'TEST' : 'LIVE'].join('.');
    return { challenge: unsigned + '.' + signature_(unsigned, cfg.signingKey) };
  });
}

function submitOrder(payload) {
  return publicResult_(() => {
    const cfg = config_();
    authorise_(payload, cfg);
    if (payload.trap || !verifyProof_(payload, cfg)) fail_('challenge');
    const order = validateOrder_(payload);
    const sheet = sheet_(cfg);
    const receipt = withLock_(() => recordOrder_(sheet, cfg, payload.id, order));
    // The row is the order receipt. Gmail errors never turn a saved order into a failed order.
    let emailSent = false;
    try {
      processMail_(sheet, receipt.number, cfg.isTest, 'owner');
      emailSent = processMail_(sheet, receipt.number, cfg.isTest, 'customer');
    } catch (error) {
      console.error('E-pošta ' + receipt.number + ': ' + error.name);
    }
    return { number: receipt.number, total: receipt.total, test: cfg.isTest, emailSent };
  });
}

function authorise_(payload, cfg) {
  if (!payload || !UUID.test(payload.id || '') || (cfg.isTest && payload.testKey !== cfg.testKey)) {
    fail_('unavailable');
  }
}

function verifyProof_(payload, cfg) {
  if (typeof payload.challenge !== 'string' || payload.challenge.length > 150 ||
      !Number.isSafeInteger(payload.work) || payload.work < 0 || payload.work >= 500000) return false;
  const [id, expires, mode, mac, extra] = payload.challenge.split('.');
  const time = Number(expires);
  if (extra !== undefined || id !== payload.id || !Number.isSafeInteger(time) ||
      time < Date.now() || time > Date.now() + 5 * 60 * 1000 ||
      mode !== (cfg.isTest ? 'TEST' : 'LIVE')) return false;
  if (mac !== signature_([id, expires, mode].join('.'), cfg.signingKey)) return false;
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, payload.challenge + ':' + payload.work);
  return digest[0] === 0 && (digest[1] & 0xFC) === 0;
}

function signature_(value, secret) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value, secret));
}

function fail_(code) {
  throw Object.assign(new Error(code), { publicCode: code });
}

function publicResult_(operation) {
  try {
    return operation();
  } catch (error) {
    if (!error.publicCode) console.error('Oddaja naročila: ' + error.name);
    return { error: error.publicCode || 'unavailable' };
  }
}

function validateOrder_(payload) {
  const { customer, items } = payload;
  if (payload.terms !== true || !customer || customer.country !== 'SI' ||
      !Array.isArray(items) || !items.length || items.length > Object.keys(CATALOG).length) fail_('validation');
  const limits = { name: 120, company: 120, email: 254, phone: 30, address: 160, apartment: 30,
    postal: 4, city: 80, note: 1000 };
  const clean = {};
  Object.keys(limits).forEach(key => {
    const value = customer[key];
    if (typeof value !== 'string' || value.length > limits[key] ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value) ||
        (key !== 'note' && /[\r\n\t]/.test(value))) fail_('validation');
    clean[key] = value.trim();
  });
  clean.country = 'SI';
  clean.email = clean.email.toLowerCase();
  clean.phone = clean.phone.replace(/[ ().-]/g, '');
  if (!/^\S+\s+\S/.test(clean.name) || !clean.address || !clean.city || !/^[1-9]\d{3}$/.test(clean.postal) ||
      !/^(?:0\d{8}|(?:\+|00)[1-9]\d{6,14})$/.test(clean.phone) ||
      !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(clean.email)) {
    fail_('validation');
  }
  const seen = new Set();
  const lines = items.map(item => {
    if (!item || typeof item.sku !== 'string' || !Object.prototype.hasOwnProperty.call(CATALOG, item.sku) ||
        seen.has(item.sku) || !Number.isSafeInteger(item.qty) || item.qty < 1 || item.qty > 999) fail_('items');
    seen.add(item.sku);
    const unit = item.sku.startsWith('PACK-') ? PACK_PRICES[PACK_SIZES[item.sku]] : CARD_PRICE;
    if (!unit) fail_('items');
    return { sku: item.sku, name: CATALOG[item.sku], qty: item.qty, unit, total: item.qty * unit };
  }).sort((a, b) => a.sku.localeCompare(b.sku));
  const subtotal = lines.reduce((sum, item) => sum + item.total, 0);
  const shipping = subtotal > 3000 ? 0 : SHIPPING;
  return { customer: clean, items: lines, subtotal, discount: 0, shipping, total: subtotal + shipping };
}

function sheet_(cfg) {
  return SpreadsheetApp.openById(cfg.sheetId).getSheetByName(cfg.isTest ? 'Test' : 'Naročila');
}

function withLock_(operation) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) fail_('busy');
  try {
    const value = operation();
    SpreadsheetApp.flush();
    return value;
  } finally {
    lock.releaseLock();
  }
}

function safeCell_(text) {
  return /^[\s]*[=+\-@']/.test(text) ? "'" + text : text;
}

function recordOrder_(sheet, cfg, id, order) {
  const now = new Date();
  const start = sheet.getLastRow();
  const fingerprint = signature_(JSON.stringify(order), cfg.signingKey);
  const request = signature_(id, cfg.signingKey);
  const contact = signature_(order.customer.email, cfg.signingKey);
  const numbers = start > 1 ? sheet.getRange(2, 1, start - 1, 2).getValues() : [];
  const keys = start > 1 ? sheet.getRange(2, COL.fingerprint, start - 1, 4).getValues() : [];
  let highest = 0;
  let recent = 0;
  let recentContact = 0;
  for (let i = 0; i < numbers.length; i++) {
    const [number, date] = numbers[i];
    const [savedFingerprint, savedRequest, snapshot, savedContact] = keys[i];
    const age = now - date;
    if (savedRequest === request && savedFingerprint !== fingerprint) fail_('changed');
    if (savedRequest === request || (age < 10 * 60000 && savedFingerprint === fingerprint)) {
      return { number, total: JSON.parse(snapshot).total };
    }
    highest = Math.max(highest, Number(String(number).match(/\d+$/)?.[0] || 0));
    if (age < 60 * 60000) {
      recent++;
      if (savedContact === contact) recentContact++;
    }
  }
  if (recent >= 50 || recentContact >= 5) fail_('rate');
  const props = PropertiesService.getScriptProperties();
  const counter = cfg.isTest ? 'TEST_SEQUENCE' : 'LIVE_SEQUENCE';
  const sequence = Math.max(highest, Number(props.getProperty(counter)) || 0) + 1;
  const number = (cfg.isTest ? 'TEST-GDZ-' : 'GDZ-') + String(sequence).padStart(3, '0');
  const c = order.customer;
  sheet.appendRow([
    number, now, 'Novo', ...[c.name, c.company, c.email, c.phone, c.address, c.apartment, c.postal, c.city].map(safeCell_),
    'Slovenija', order.items.map(i => i.sku + ' · ' + i.name).join('\n'),
    order.items.map(i => i.qty).join('\n'), order.items.map(i => amount_(i.unit)).join('\n'),
    order.subtotal / 100, order.discount / 100, order.shipping / 100, order.total / 100,
    'Po povzetju', safeCell_(c.note), 'Čaka', 'Čaka', '', '', fingerprint, request,
    JSON.stringify(order), contact
  ]);
  SpreadsheetApp.flush();
  props.setProperty(counter, String(sequence));
  return { number, total: order.total };
}

function retryGudzieEmails_() {
  if (Session.getEffectiveUser().getEmail() !== SHOP_OWNER) throw new Error('Dostop je omejen na lastnika.');
  const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  for (const name of ['Naročila', 'Test']) {
    const sheet = book.getSheetByName(name);
    if (!sheet || sheet.getLastRow() < 2) continue;
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, COL.attempted).getValues();
    let processed = 0;
    for (const row of rows) {
      const [owner, customer, last] = row.slice(COL.owner - 1, COL.attempted);
      const due = !last || Date.now() - last >= 15 * 60 * 1000;
      if (!due || ![owner, customer].some(status => ['Čaka', 'Napaka', 'Pošiljanje'].includes(status))) continue;
      if (MailApp.getRemainingDailyQuota() < 1 || processed++ >= 15) break;
      processMail_(sheet, row[0], name === 'Test', 'owner');
      processMail_(sheet, row[0], name === 'Test', 'customer');
    }
  }
}

function findOrderRow_(sheet, number) {
  if (sheet.getLastRow() < 2) return 0;
  const cell = sheet.getRange(2, COL.number, sheet.getLastRow() - 1)
    .createTextFinder(number).matchEntireCell(true).findNext();
  return cell ? cell.getRow() : 0;
}

function processMail_(sheet, number, isTest, kind) {
  const column = kind === 'owner' ? COL.owner : COL.customer;
  const claim = withLock_(() => {
    const row = findOrderRow_(sheet, number);
    if (!row) return null;
    const range = sheet.getRange(row, column);
    const status = range.getValue();
    if (status === 'Poslano') return { sent: true };
    if (status === 'Pošiljanje') {
      const last = sheet.getRange(row, COL.attempted).getValue();
      if (Date.now() - last >= 15 * 60 * 1000) range.setValue('Preveri');
    }
    if ((status !== 'Čaka' && status !== 'Napaka') || MailApp.getRemainingDailyQuota() < 1) return null;
    const order = JSON.parse(sheet.getRange(row, COL.snapshot).getValue());
    sheet.getRange(row, COL.attempted).setValue(new Date());
    range.setValue('Pošiljanje');
    return { order };
  });
  if (!claim || claim.sent) return Boolean(claim?.sent);
  let status = 'Poslano';
  let message = '';
  try {
    MailApp.sendEmail(mailFor_(number, claim.order, isTest, kind));
  } catch (error) {
    status = 'Napaka';
    message = new Date().toISOString() + ' · ' + kind + ' · ' + error.name;
    console.error('E-pošta ' + number + ': ' + error.name);
  }
  withLock_(() => {
    const row = findOrderRow_(sheet, number);
    if (!row) return;
    sheet.getRange(row, column).setValue(status);
    if (message) sheet.getRange(row, COL.error).setValue(message);
  });
  return status === 'Poslano';
}

function amount_(cents) {
  return (cents / 100).toFixed(2).replace('.', ',');
}

function testGudzieSetup() {
  checkOwner_();
  const cfg = config_();
  if (!cfg.isTest) throw new Error('Najprej nastavite način TEST.');
  const id = 'a4e7caea-5585-49f5-9f75-04b56467779f';
  const base = { id, testKey: cfg.testKey };
  const draft = {
    terms: true,
    customer: { name: 'Testna Stranka', company: '', email: 'gudzie-test@example.com',
      phone: '040 000 000', address: 'Testna ulica 1', apartment: '2', postal: '3240',
      city: 'Šmarje pri Jelšah', country: 'SI', note: 'TEST · Brez odpreme.' },
    items: [{ sku: 'ART-07', qty: 4 }, { sku: 'ART-27', qty: 5 }]
  };
  if (validateOrder_(draft).total !== 3150 ||
      validateOrder_({ ...draft, items: [{ sku: 'ART-07', qty: 8 }] }).total !== 3050) {
    throw new Error('Izračun zneska ali dostave ni pravilen.');
  }
  const { challenge } = requestChallenge(base);
  let work = 0;
  for (; work < 500000; work++) {
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, challenge + ':' + work);
    if (digest[0] === 0 && (digest[1] & 0xFC) === 0) break;
  }
  if (work === 500000) throw new Error('Testno preverjanje oddaje ni uspelo.');
  const receipt = submitOrder({ ...draft, ...base, challenge, work });
  if (receipt.error || receipt.total !== 3150 || !receipt.emailSent) {
    throw new Error('Test naročila ali e-pošte ni uspel. Preverite zavihek Test.');
  }
  const orderSheet = sheet_(cfg);
  const row = findOrderRow_(orderSheet, receipt.number);
  if (!row || orderSheet.getRange(row, COL.owner, 1, 2).getValues()[0].some(status => status !== 'Poslano')) {
    throw new Error('Preverite status testnih e-poštnih sporočil.');
  }
  console.log(receipt.number + ' · 31,50 EUR · oba testna e-maila poslana.');
}
