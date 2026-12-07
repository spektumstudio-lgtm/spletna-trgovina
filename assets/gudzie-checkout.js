(() => {
  const checkout = document.getElementById('checkout-form');
  const button = document.getElementById('order');
  const note = document.getElementById('order-note');
  // Set to the deployed Google Apps Script /exec URL after the private test passes.
  const endpoint = document.querySelector('meta[name="gudzie-order-endpoint"]').content;
  const receiptKey = 'gudzie-receipt';
  const attemptKey = 'gudzie-order-attempt';
  const cartKey = 'gudzie-cart';
  let inProgress = false;

  const messages = {
    pending: ['Oddajamo naročilo …', 'Submitting your order…'],
    validation: ['Preverite ime in priimek, naslov, poštno številko, e-pošto in telefonsko številko.', 'Check your full name, address, postcode, email and phone number.'],
    items: ['Preverite artikle in količine v košarici.', 'Check the items and quantities in your cart.'],
    rate: ['Oddaja je začasno omejena. Poskusite znova pozneje ali nam pišite.', 'Order submissions are temporarily limited. Try again later or contact us.'],
    unavailable: ['Oddaja naročila trenutno ni na voljo.', 'Checkout is currently unavailable.'],
    retry: ['Prejem naročila še ni potrjen. Poskusite oddati znova z istimi podatki. Košarica je shranjena.', 'Receipt is still unconfirmed. Submit again with the same details. Your cart is saved.']
  };
  Object.values(messages).forEach(([sl, en]) => {
    gudzieDictionary.set(sl, en);
    gudzieReverse.set(en, sl);
  });

  function status(key) {
    note.textContent = gudzieTranslate(messages[key][0]);
    note.hidden = false;
  }

  let testKey = '';
  try {
    const fragment = new URLSearchParams(location.hash.slice(1));
    if (fragment.has('gudzie-test')) {
      const key = fragment.get('gudzie-test');
      if (/^[a-f0-9-]{72}$/i.test(key)) sessionStorage.setItem('gudzie-test-key', key);
      history.replaceState(null, '', location.pathname + location.search);
    }
    testKey = sessionStorage.getItem('gudzie-test-key') || '';
  } catch {
    // Checkout will report unavailable if required browser storage cannot be used.
  }

  function connect() {
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = 'GUDZIE – oddaja naročila';
      const allowedOrigin = /^https:\/\/(?:[a-z0-9-]+-script\.googleusercontent\.com|script\.google\.com)$/;
      function receive(event) {
        if (event.data?.gudzie !== 'ready' || !allowedOrigin.test(event.origin) ||
            !event.source || (event.source !== frame.contentWindow &&
              event.source.parent !== frame.contentWindow)) return;
        clearTimeout(timeout);
        removeEventListener('message', receive);
        resolve({
          close: () => frame.remove(),
          call(method, payload) {
            return new Promise((done, failed) => {
              const channel = crypto.randomUUID();
              function receiveResult(response) {
                if (response.source !== event.source || response.origin !== event.origin ||
                    response.data?.gudzie !== channel) return;
                clearTimeout(deadline);
                removeEventListener('message', receiveResult);
                done(response.data.result);
              }
              const deadline = setTimeout(() => {
                removeEventListener('message', receiveResult);
                failed(new Error('retry'));
              }, 40000);
              addEventListener('message', receiveResult);
              event.source.postMessage({ method, payload, channel }, event.origin);
            });
          }
        });
      }
      const timeout = setTimeout(() => {
        removeEventListener('message', receive);
        frame.remove();
        reject(new Error('retry'));
      }, 15000);
      addEventListener('message', receive);
      frame.src = endpoint;
      document.body.append(frame);
    });
  }

  const encoder = new TextEncoder();
  async function digest(text) {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
  }

  async function solve(challenge) {
    for (let start = 0; start < 500000; start += 100) {
      const batch = await Promise.all(Array.from({ length: 100 }, async (_, offset) => {
        const result = await digest(challenge + ':' + (start + offset));
        return result[0] === 0 && (result[1] & 252) === 0;
      }));
      const index = batch.indexOf(true);
      if (index >= 0) return start + index;
    }
    throw new Error('retry');
  }

  async function attemptId(order) {
    const fingerprint = Array.from(await digest(JSON.stringify(order)), byte => byte.toString(16).padStart(2, '0')).join('');
    let previous;
    try {
      previous = JSON.parse(localStorage.getItem(attemptKey) || 'null');
    } catch {
      previous = null;
    }
    if (previous?.fingerprint === fingerprint && /^[a-f0-9-]{36}$/i.test(previous.id) &&
        Date.now() - previous.time < 7 * 86400000) return previous.id;
    const id = crypto.randomUUID();
    localStorage.setItem(attemptKey, JSON.stringify({ id, fingerprint, time: Date.now() }));
    return id;
  }

  function cartSignature(cart) {
    return JSON.stringify(Object.entries(cart).sort(([left], [right]) => left.localeCompare(right)));
  }

  checkout.addEventListener('submit', async event => {
    event.preventDefault();
    if (inProgress || !checkout.reportValidity()) return;
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(endpoint) || !crypto.subtle) {
      status('unavailable');
      return;
    }

    const items = cartCatalog.filter(([, , sku]) => Number(cartData[sku]) > 0)
      .map(([, , sku]) => ({ sku, qty: Number(cartData[sku]) }));
    if (!items.length || items.some(item => !Number.isSafeInteger(item.qty) || item.qty > 999)) {
      status('items');
      return;
    }

    const formData = new FormData(checkout);
    const customer = { country: 'SI' };
    ['name', 'company', 'email', 'phone', 'address', 'apartment', 'postal', 'city', 'note'].forEach(key => {
      customer[key] = String(formData.get(key) || '').trim();
    });
    const order = { customer, items, terms: formData.get('terms') === 'on' };
    inProgress = true;
    const enabled = Array.from(checkout.elements).filter(element => !element.disabled);
    enabled.forEach(element => { element.disabled = true; });
    status('pending');
    let bridge;
    let completed = false;
    try {
      sessionStorage.removeItem(receiptKey);
      sessionStorage.setItem(receiptKey, '');
      const id = await attemptId(order);
      bridge = await connect();
      const challenge = await bridge.call('requestChallenge', { id, testKey });
      if (challenge?.error) throw new Error(challenge.error);
      if (typeof challenge?.challenge !== 'string') throw new Error('retry');
      const work = await solve(challenge.challenge);
      const receipt = await bridge.call('submitOrder', {
        ...order, id, testKey, challenge: challenge.challenge, work, trap: formData.get('website') || ''
      });
      if (receipt?.error) throw new Error(receipt.error);
      if (!/^(TEST-)?GDZ-\d{3,}$/.test(receipt?.number || '') ||
          !Number.isSafeInteger(receipt.total) || receipt.total < 350) throw new Error('retry');
      sessionStorage.setItem(receiptKey, JSON.stringify(receipt));
      try {
        const currentCart = JSON.parse(localStorage.getItem(cartKey) || '{}');
        if (cartSignature(cartData) === cartSignature(currentCart)) localStorage.removeItem(cartKey);
        localStorage.removeItem(attemptKey);
      } catch {
        // The order still exists even if browser storage cannot be cleared.
      }
      completed = true;
      location.assign('potrditev.html');
    } catch (error) {
      status(['items', 'validation', 'rate', 'unavailable'].includes(error.message) ? error.message : 'retry');
    } finally {
      bridge?.close();
      if (!completed) {
        enabled.forEach(element => { element.disabled = false; });
        inProgress = false;
      }
    }
  });

  // Browsers can restore a previously disabled form from their navigation cache.
  addEventListener('pageshow', event => { if (event.persisted && inProgress) location.reload(); });
  button.disabled = !subtotal;
})();
