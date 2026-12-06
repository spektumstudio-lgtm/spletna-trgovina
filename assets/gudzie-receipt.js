(() => {
  let receipt;
  try {
    receipt = JSON.parse(sessionStorage.getItem('gudzie-receipt') || 'null');
  } catch {
    receipt = null;
  }

  const confirmation = document.querySelector('.confirmation-content');
  if (!/^(TEST-)?GDZ-\d{3,}$/.test(receipt?.number || '') ||
      !Number.isSafeInteger(receipt.total) || receipt.total < 350) {
    document.title = 'Naročilo | Gudzie';
    document.getElementById('receipt-missing').hidden = false;
    return;
  }
  document.getElementById('receipt-number').textContent = '#' + receipt.number;
  document.getElementById('receipt-total').textContent = (receipt.total / 100).toFixed(2).replace('.', ',') + ' eur';
  if (!receipt.emailSent) document.getElementById('receipt-email').textContent = gudzieLanguage === 'en'
    ? 'We are preparing your confirmation email.' : 'Potrditveno e-pošto pripravljamo.';
  if (receipt.test) document.getElementById('receipt-title').prepend('TEST · ');
  document.title = 'Potrditev naročila | Gudzie';
  confirmation.hidden = false;
})();
