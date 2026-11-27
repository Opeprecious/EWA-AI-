/* Sample catalog for the prototype.
   Swatch hex values, prices and local-brand product/shade names are PLACEHOLDERS,
   not manufacturer data. Replace with measured swatches before any real use. */
window.EWA = window.EWA || {};

EWA.PRODUCTS = [
  {
    id: 'fenty-profiltr', brand: 'Fenty Beauty', name: "Pro Filt'r Soft Matte Longwear", image: 'img/products/fenty.jpg',
    finish: 'Matte', coverage: 'Medium–full', price: 52000, sweatProof: true, spf: false, local: false,
    shades: [
      ['330', '#B07C52', 'warm'], ['370', '#9E6B43', 'warm'], ['385', '#96633F', 'neutral'],
      ['420', '#835332', 'warm'], ['445', '#73472B', 'warm'], ['470', '#643B27', 'cool'],
      ['480', '#573322', 'neutral'], ['490', '#4A2B1D', 'neutral'], ['498', '#3D241A', 'cool']
    ]
  },
  {
    id: 'mac-studiofix', brand: 'MAC', name: 'Studio Fix Fluid SPF 15', image: 'img/products/mac.jpg',
    finish: 'Natural matte', coverage: 'Medium–full', price: 48500, sweatProof: false, spf: true, local: false,
    shades: [
      ['NC45', '#A8713F', 'warm'], ['NC50', '#8F5C34', 'warm'], ['NW45', '#8A5638', 'cool'],
      ['NC55', '#7A4C2A', 'warm'], ['NW50', '#6F4129', 'cool'], ['NW55', '#5A3423', 'cool'],
      ['NW58', '#48291C', 'cool']
    ]
  },
  {
    id: 'maybelline-fitme', brand: 'Maybelline', name: 'Fit Me Matte + Poreless', image: 'img/products/maybelline.jpg',
    finish: 'Matte', coverage: 'Medium', price: 14500, sweatProof: true, spf: false, local: false,
    shades: [
      ['330 Toffee', '#A8754C', 'warm'], ['338 Spicy Brown', '#9A6541', 'warm'],
      ['355 Coconut', '#8A5A3A', 'neutral'], ['360 Mocha', '#734A30', 'neutral'],
      ['375 Java', '#5A3724', 'cool'], ['380 Espresso', '#47291B', 'neutral']
    ]
  },
  {
    id: 'nars-radiant', brand: 'NARS', name: 'Natural Radiant Longwear Foundation', image: 'img/products/nars.jpg',
    finish: 'Natural', coverage: 'Medium–full', price: 58000, sweatProof: false, spf: false, local: false,
    shades: [
      ['Macao', '#9B6548', 'cool'], ['New Caledonia', '#96673A', 'warm'], ['Namibia', '#8A573C', 'cool'],
      ['Zambie', '#7A4E33', 'neutral'], ['Mali', '#6C4130', 'cool'], ['Khartoum', '#573524', 'neutral']
    ]
  },
  {
    id: 'elf-flawless', brand: 'e.l.f.', name: 'Flawless Satin Foundation', image: 'img/products/elf.jpg',
    finish: 'Dewy', coverage: 'Medium', price: 11000, sweatProof: false, spf: false, local: false,
    shades: [
      ['Tan', '#A9744A', 'warm'], ['Almond', '#98653F', 'neutral'], ['Nutmeg', '#875638', 'cool'],
      ['Mocha', '#724730', 'neutral'], ['Chestnut', '#5E3926', 'warm'], ['Rich Ebony', '#48291C', 'cool']
    ]
  },
  {
    id: 'zaron-matte', brand: 'Zaron', name: 'Mattifying Liquid Foundation', image: 'img/products/zaraa.jpg',
    finish: 'Matte', coverage: 'Full', price: 9500, sweatProof: true, spf: false, local: true,
    shades: [
      ['Honey Bronze', '#A06C40', 'warm'], ['Caramel', '#8E5D37', 'warm'], ['Chestnut', '#7B4E30', 'neutral'],
      ['Cocoa', '#653E28', 'warm'], ['Mahogany', '#55321F', 'cool'], ['Ebony', '#40251A', 'neutral']
    ]
  },
  {
    id: 'tara-luminous', brand: 'House of Tara', name: 'Luminous Skin Foundation', image: 'img/products/zarah.jpg',
    finish: 'Dewy', coverage: 'Medium', price: 12000, sweatProof: false, spf: true, local: true,
    shades: [
      ['Amber', '#A56F45', 'warm'], ['Tawny', '#91603A', 'olive'], ['Sienna', '#80513A', 'cool'],
      ['Umber', '#6A432B', 'olive'], ['Kola', '#5A3622', 'warm'], ['Onyx', '#432719', 'cool']
    ]
  }
  ,
  /* ---- Concealers and powders (shades and prices are placeholders) ----
     Concealers are matched one to two steps lighter than skin; powders are matched to skin and worn sheer. */
  {
    id: 'nars-concealer', category: 'concealer', brand: 'NARS', name: 'Radiant Creamy Concealer', image: 'img/products/nars-concealer.jpg',
    finish: 'Natural', coverage: 'Medium–full', price: 42000, sweatProof: false, spf: false, local: false,
    shades: [
      ['Amande', '#A9754F', 'neutral'], ['Hazelnut', '#96633F', 'warm'], ['Walnut', '#855537', 'neutral'],
      ['Cacao', '#6F4530', 'cool'], ['Dark Coffee', '#58352A', 'cool']
    ]
  },
  {
    id: 'lagirl-concealer', category: 'concealer', brand: 'L.A. Girl', name: 'HD Pro.Conceal', image: 'img/products/lagirl-concealer.jpg',
    finish: 'Natural', coverage: 'Full', price: 4500, sweatProof: false, spf: false, local: false,
    shades: [
      ['Fawn', '#B5845A', 'warm'], ['Toffee', '#A27148', 'warm'], ['Chestnut', '#8E5E3E', 'neutral'],
      ['Beautiful Bronze', '#7C4E33', 'warm'], ['Dark Cocoa', '#65402C', 'neutral'], ['Espresso', '#523222', 'cool']
    ]
  },
  {
    id: 'mac-conceal-palette', category: 'concealer', brand: 'MAC', name: 'Studio Conceal and Correct Palette', image: 'img/products/mac-conceal-palette.jpg',
    finish: 'Natural', coverage: 'Full', price: 55000, sweatProof: false, spf: false, local: false,
    shades: [['Medium Deep', '#A8754F', 'neutral'], ['Dark', '#8A5A3C', 'neutral'], ['Deep', '#6E4630', 'warm']]
  },
  {
    id: 'hd-palette', category: 'powder', brand: 'HD', name: 'Powder Palette', image: 'img/products/hd-palette.jpg',
    finish: 'Matte', coverage: 'Medium', price: 7500, sweatProof: true, spf: false, local: false,
    shades: [['Fawn', '#D2A67C', 'warm'], ['Toffee', '#C08A47', 'warm'], ['Chestnut', '#B57A3D', 'neutral'], ['Bronze', '#9C6235', 'warm'], ['Ebony', '#B98A2E', 'warm']]
  },
  {
    id: 'zikel-powder-palette', category: 'powder', brand: 'Zikel', name: 'Holy Grail Powder Palette', image: 'img/products/zikel-powder-palette.jpg',
    finish: 'Matte', coverage: 'Full', price: 9000, sweatProof: true, spf: false, local: true,
    shades: [
      ['Almond', '#C49A62', 'neutral'], ['Soft Honey', '#C9953F', 'warm'], ['Sunrise', '#C08A45', 'warm'], ['Golden Bronze', '#B8804A', 'warm'],
      ['Cafe', '#B07C52', 'neutral'], ['Cappuccino', '#8E5530', 'warm'], ['Noir', '#5A3A28', 'neutral']
    ]
  }
  ,
  {
    id: 'huda-powder', category: 'powder', brand: 'Huda Beauty', name: 'Easy Bake Loose Baking & Setting Powder', image: 'img/products/huda-powder.jpg',
    finish: 'Matte', coverage: 'Light', price: 45000, sweatProof: true, spf: false, local: false,
    shades: [
      ['Banana Bread', '#C99A5B', 'warm'], ['Kunafa', '#B8834C', 'warm'], ['Blondie', '#A8744A', 'neutral']
    ]
  }
  ,
  {
    id: 'huda-powder-deep', category: 'powder', brand: 'Huda Beauty', name: 'Easy Bake Loose Powder · Deep shades', image: 'img/products/huda-powder-deep.jpg',
    finish: 'Matte', coverage: 'Light', price: 45000, sweatProof: true, spf: false, local: false,
    shades: [
      ['Cinnamon Bun', '#8F5A3A', 'warm'], ['Coffee Cake', '#6E4330', 'cool'], ['Brownie', '#573424', 'neutral']
    ]
  }
  ,
  /* ---- Lip colours: ranked by how well they suit undertone and depth, not by matching skin ---- */
  {
    id: 'mac-lipstick', category: 'lips', brand: 'MAC', name: 'Matte Lipstick', image: 'img/products/mac-lipstick.jpg',
    finish: 'Matte', coverage: 'Full', price: 32000, sweatProof: false, spf: false, local: false,
    shades: [
      ['Chili', '#A63A2E', 'warm'], ['Ruby Woo', '#B0122A', 'cool'], ['Whirl', '#8E5A52', 'neutral'],
      ['Taupe', '#93503E', 'warm'], ['Mocha', '#A0604F', 'warm'], ['Diva', '#5E1A26', 'cool']
    ]
  },
  {
    id: 'dior-lipstick', category: 'lips', brand: 'Dior', name: 'Rouge Dior Lipstick', image: 'img/products/dior-lipstick.jpg',
    finish: 'Satin', coverage: 'Full', price: 65000, sweatProof: false, spf: false, local: false,
    shades: [
      ['999', '#B01020', 'neutral'], ['720 Icône', '#B4504A', 'warm'], ['434 Promenade', '#8C4A45', 'neutral'],
      ['869 Sophisticated', '#8E2E3B', 'cool'], ['964 Ambitious', '#7A2F2A', 'warm'], ['100 Nude Look', '#B9776A', 'cool']
    ]
  }
];

/* Typical conditions per city — simulated, stands in for a live weather API. */
EWA.CITIES = [
  { id: 'lagos', name: 'Lagos', temp: 31, humidity: 82, uv: 9 },
  { id: 'abuja', name: 'Abuja', temp: 33, humidity: 48, uv: 10 },
  { id: 'ph', name: 'Port Harcourt', temp: 30, humidity: 86, uv: 8 },
  { id: 'ibadan', name: 'Ibadan', temp: 31, humidity: 74, uv: 9 },
  { id: 'kano', name: 'Kano', temp: 36, humidity: 18, uv: 11 },
  { id: 'enugu', name: 'Enugu', temp: 30, humidity: 70, uv: 9 },
  { id: 'jos', name: 'Jos', temp: 24, humidity: 40, uv: 10 }
];

EWA.SKIN_TYPES = ['Oily', 'Combination', 'Dry', 'Normal', 'Not sure'];
EWA.CONCERNS = ['Dark spots', 'Uneven tone', 'Midday shine', 'Dry patches', 'Sensitive', 'Texture'];
EWA.UNDERTONES = ['warm', 'neutral', 'cool', 'olive'];
EWA.UNDERTONE_COPY = {
  warm: 'Golden, honey or red-brown glow. Gold jewellery tends to flatter you.',
  neutral: 'A balance of golden and red — most shade families sit well on you.',
  cool: 'Red, berry or blue-ish depth. Silver jewellery tends to flatter you.',
  olive: 'A muted, slightly green-gold cast. Many shades can read too orange on you.'
};
EWA.DEPTH_NAMES = ['', 'Fair', 'Light', 'Light medium', 'Medium', 'Tan', 'Medium deep', 'Deep', 'Rich deep', 'Very deep', 'Deepest'];
/* Demo models: free-licence portraits from Unsplash, hot-linked and face-cropped to fit the capture oval. */
EWA.DEMO_MODELS = [
  { id: 'photo-1613730317928-246094cb6a82', label: 'Model 1' },
  { id: 'photo-1613876215075-276fd62c89a4', label: 'Model 2' },
  { id: 'photo-1765607476376-9574ea76b2ee', label: 'Model 3' }
];
EWA.demoUrl = (id, w, h) => 'https://images.unsplash.com/' + id + '?w=' + w + '&h=' + h + '&fit=facearea&facepad=2.4&q=80';

/* Product categories. `lift` = how many L* units lighter than skin the ideal shade is;
   `zone` = where try-on paints; `wear` scales coverage; `soon` = planned, needs face landmarks. */
EWA.PRODUCTS.forEach((p) => { p.category = p.category || 'foundation'; });
EWA.CATEGORIES = [
  { id: 'foundation', label: 'Foundation', plural: 'Foundations', lift: 0, zone: 'face', wear: 1, note: '' },
  { id: 'concealer', label: 'Concealer', plural: 'Concealers', lift: 6, zone: 'undereye', wear: 1, note: 'Concealer is matched one to two steps lighter than your skin, in your undertone, to brighten under the eyes.' },
  { id: 'powder', label: 'Powder', plural: 'Powders', lift: 0, zone: 'face', wear: 0.6, note: 'Powder is matched to your skin and worn sheer. It mainly evens tone and takes shine down.' },
  { id: 'lips', label: 'Lips', one: 'lip colour', plural: 'Lip colours', flatter: true, fit: 'suits you', zone: 'lips', wear: 1, note: 'Lip colours are ranked by how well they suit your undertone and depth, not by matching your skin. Lip placement is estimated from the photo.' },
  { id: 'blush', label: 'Blush', soon: true }, { id: 'bronzer', label: 'Bronzer', soon: true }
];
