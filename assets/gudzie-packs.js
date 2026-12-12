(() => {
  const priceBySize = { 4: 1200, 6: 1800 };
  const packs = {
    'PACK-01': {
      name: 'Merry & Bright',
      style: 'funky',
      colors: ['pink', 'red', 'blue', 'white', 'orange', 'gold'],
      contents: [
        { sku: 'ART-15', name: 'Snowman', quantity: 2 },
        { sku: 'ART-12', name: 'Ho Ho Ho', quantity: 2 }
      ],
      gallery: ['03', '01', '02'].map(number => 'assets/gudzie-pack-01-' + number + '.webp')
    },
    'PACK-02': {
      name: 'Pinkmas',
      style: 'funky',
      colors: ['pink', 'red', 'white', 'green'],
      contents: [
        { sku: 'ART-13', name: 'Sparkle', quantity: 2 },
        { sku: 'ART-14', name: 'Pinky Christmas', quantity: 2 }
      ],
      gallery: ['01', '02', '03'].map(number => 'assets/gudzie-pack-02-' + number + '.webp')
    },
    'PACK-03': {
      name: 'Merry in Type',
      style: 'modern',
      colors: ['white', 'green', 'red', 'gold'],
      contents: [
        { sku: 'ART-18', name: 'Simple Christmas', quantity: 2 },
        { sku: 'ART-17', name: 'Simple Tree', quantity: 2 }
      ],
      gallery: ['01', '02', '03'].map(number => 'assets/gudzie-pack-03-' + number + '.webp')
    },
    'PACK-04': {
      name: 'Candy & Cheer',
      style: 'funky',
      colors: ['cream', 'pink', 'purple', 'green', 'orange', 'yellow', 'red', 'white', 'gold'],
      contents: [
        { sku: 'ART-19', name: 'Funky Christmas', quantity: 2 },
        { sku: 'ART-11', name: 'Jolly Season', quantity: 2 }
      ],
      gallery: ['01', '02', '03'].map(number => 'assets/gudzie-pack-04-' + number + '.webp')
    },
    'PACK-05': {
      name: 'Christmas Heritage',
      style: 'vintage',
      colors: ['red', 'green', 'white', 'gold'],
      contents: [
        { sku: 'ART-26', name: 'Red Stripe Christmas', quantity: 2 },
        { sku: 'ART-29', name: 'Little Christmas Tree', quantity: 2 },
        { sku: 'ART-27', name: 'Green Christmas', quantity: 2 }
      ],
      gallery: ['01', '02', '03', '04'].map(number => 'assets/gudzie-pack-05-' + number + '.webp')
    }
  };

  function size(pack) {
    return pack.contents.reduce((sum, card) => sum + card.quantity, 0);
  }

  window.GUDZIE_PACKS = {
    get: sku => Object.prototype.hasOwnProperty.call(packs, sku) ? packs[sku] : null,
    list: Object.entries(packs).map(([sku, pack]) => [
      pack.name, (priceBySize[size(pack)] / 100).toFixed(2).replace('.', ',') + ' €', sku
    ]),
    size,
    photo(sku) {
      return this.get(sku)?.gallery[0] || window.GUDZIE_IMAGES?.[sku] || '';
    },
    cents: price => Math.round(Number.parseFloat(price.replace(',', '.')) * 100),
    money: cents => (cents / 100).toFixed(2).replace('.', ',') + ' eur',
    shipping: subtotal => subtotal > 0 && subtotal <= 3000 ? 250 : 0
  };
})();
