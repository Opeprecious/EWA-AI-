/* Sample catalog for the prototype.
   Swatch hex values, prices and local-brand product/shade names are PLACEHOLDERS,
   not manufacturer data. Replace with measured swatches before any real use. */
window.EWA = window.EWA || {};

EWA.PRODUCTS = [
  {
    id: 'fenty-profiltr', brand: 'Fenty Beauty', name: "Pro Filt'r Soft Matte Longwear",
    finish: 'Matte', coverage: 'Medium–full', price: 52000, sweatProof: true, spf: false, local: false,
    shades: [
      ['330', '#B07C52', 'warm'], ['370', '#9E6B43', 'warm'], ['385', '#96633F', 'neutral'],
      ['420', '#835332', 'warm'], ['445', '#73472B', 'warm'], ['470', '#643B27', 'cool'],
      ['480', '#573322', 'neutral'], ['490', '#4A2B1D', 'neutral'], ['498', '#3D241A', 'cool']
    ]
  },
  {
    id: 'mac-studiofix', brand: 'MAC', name: 'Studio Fix Fluid SPF 15',
    finish: 'Natural matte', coverage: 'Medium–full', price: 48500, sweatProof: false, spf: true, local: false,
    shades: [
      ['NC45', '#A8713F', 'warm'], ['NC50', '#8F5C34', 'warm'], ['NW45', '#8A5638', 'cool'],
      ['NC55', '#7A4C2A', 'warm'], ['NW50', '#6F4129', 'cool'], ['NW55', '#5A3423', 'cool'],
      ['NW58', '#48291C', 'cool']
    ]
  },
  {
    id: 'maybelline-fitme', brand: 'Maybelline', name: 'Fit Me Matte + Poreless',
    finish: 'Matte', coverage: 'Medium', price: 14500, sweatProof: true, spf: false, local: false,
    shades: [
      ['330 Toffee', '#A8754C', 'warm'], ['338 Spicy Brown', '#9A6541', 'warm'],
      ['355 Coconut', '#8A5A3A', 'neutral'], ['360 Mocha', '#734A30', 'neutral'],
      ['375 Java', '#5A3724', 'cool'], ['380 Espresso', '#47291B', 'neutral']
    ]
  },
  {
    id: 'ordinary-serum', brand: 'The Ordinary', name: 'Serum Foundation',
    finish: 'Natural', coverage: 'Light–medium', price: 16000, sweatProof: false, spf: false, local: false,
    codeNote: 'Brand code like “3.2 N” = depth 3.2, N neutral / Y warm / R cool. We normalise every brand to one scale.',
    shades: [
      ['3.0 R', '#9B6548', 'cool'], ['3.1 Y', '#96673A', 'warm'], ['3.1 R', '#8A573C', 'cool'],
      ['3.2 N', '#7A4E33', 'neutral'], ['3.2 R', '#6C4130', 'cool'], ['3.3 N', '#573524', 'neutral']
    ]
  },
  {
    id: 'zaron-matte', brand: 'Zaron', name: 'Mattifying Liquid Foundation',
    finish: 'Matte', coverage: 'Full', price: 9500, sweatProof: true, spf: false, local: true,
    shades: [
      ['Honey Bronze', '#A06C40', 'warm'], ['Caramel', '#8E5D37', 'warm'], ['Chestnut', '#7B4E30', 'neutral'],
      ['Cocoa', '#653E28', 'warm'], ['Mahogany', '#55321F', 'cool'], ['Ebony', '#40251A', 'neutral']
    ]
  },
  {
    id: 'tara-luminous', brand: 'House of Tara', name: 'Luminous Skin Foundation',
    finish: 'Dewy', coverage: 'Medium', price: 12000, sweatProof: false, spf: true, local: true,
    shades: [
      ['Amber', '#A56F45', 'warm'], ['Tawny', '#91603A', 'olive'], ['Sienna', '#80513A', 'cool'],
      ['Umber', '#6A432B', 'olive'], ['Kola', '#5A3622', 'warm'], ['Onyx', '#432719', 'cool']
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
