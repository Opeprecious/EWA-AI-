/* Colour maths: sRGB <-> linear, CIELAB, ΔE2000, simplified Kubelka–Munk mixing. */
(function () {
  const C = {};
  const LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  C.LIN = LIN;
  C.toSrgb = (l) => {
    const v = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(v * 255)));
  };
  C.hex2rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  C.rgb2hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

  C.rgb2lab = (rgb) => {
    const r = LIN[rgb[0] | 0], g = LIN[rgb[1] | 0], b = LIN[rgb[2] | 0];
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
    const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
    const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };

  C.deltaE = (l1, l2) => {
    const rad = Math.PI / 180, deg = 180 / Math.PI;
    const [L1, a1, b1] = l1, [L2, a2, b2] = l2;
    const cBar = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
    const G = 0.5 * (1 - Math.sqrt(Math.pow(cBar, 7) / (Math.pow(cBar, 7) + Math.pow(25, 7))));
    const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
    const C1 = Math.hypot(a1p, b1), C2 = Math.hypot(a2p, b2);
    const h = (b, a) => { const v = Math.atan2(b, a) * deg; return v < 0 ? v + 360 : v; };
    const h1 = C1 === 0 ? 0 : h(b1, a1p), h2 = C2 === 0 ? 0 : h(b2, a2p);
    const dL = L2 - L1, dC = C2 - C1;
    let dh = h2 - h1;
    if (C1 * C2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
    const dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * rad);
    const Lb = (L1 + L2) / 2, Cb = (C1 + C2) / 2;
    let hb = h1 + h2;
    if (C1 * C2 !== 0) hb = Math.abs(h1 - h2) <= 180 ? hb / 2 : (hb < 360 ? (hb + 360) / 2 : (hb - 360) / 2);
    const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) +
      0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad);
    const SL = 1 + (0.015 * Math.pow(Lb - 50, 2)) / Math.sqrt(20 + Math.pow(Lb - 50, 2));
    const SC = 1 + 0.045 * Cb, SH = 1 + 0.015 * Cb * T;
    const RC = 2 * Math.sqrt(Math.pow(Cb, 7) / (Math.pow(Cb, 7) + Math.pow(25, 7)));
    const RT = -RC * Math.sin(2 * (30 * Math.exp(-Math.pow((hb - 275) / 25, 2))) * rad);
    return Math.sqrt(Math.pow(dL / SL, 2) + Math.pow(dC / SC, 2) + Math.pow(dH / SH, 2) + RT * (dC / SC) * (dH / SH));
  };

  /* Kubelka–Munk, one band: reflectance -> K/S, mix, back to reflectance. */
  const ks = (R) => { const r = Math.max(0.004, Math.min(0.996, R)); return ((1 - r) * (1 - r)) / (2 * r); };
  C.kmMix = (rSkin, rFound, c) => {
    const m = (1 - c) * ks(rSkin) + c * ks(rFound);
    return 1 + m - Math.sqrt(m * m + 2 * m);
  };
  /* Predicted colour of skin wearing a shade at a given coverage (sRGB in, sRGB out). */
  C.wear = (skin, shade, c) => [0, 1, 2].map((i) => C.toSrgb(C.kmMix(LIN[skin[i] | 0], LIN[shade[i] | 0], c)));

  C.depthOf = (lab) => Math.max(1, Math.min(10, Math.round(1 + ((75 - lab[0]) / 55) * 9)));
  C.undertoneOf = (lab) => {
    const chroma = Math.hypot(lab[1], lab[2]);
    let hue = Math.atan2(lab[2], lab[1]) * 180 / Math.PI;
    if (hue < 0) hue += 360;
    let tone = 'neutral';
    if (hue >= 66 && chroma < 20) tone = 'olive';
    else if (hue >= 60) tone = 'warm';
    else if (hue < 50) tone = 'cool';
    // how far from the nearest decision boundary, 0..1
    const margin = Math.min(Math.abs(hue - 50), Math.abs(hue - 60)) / 8;
    return { tone, hue, chroma, certainty: Math.max(0.15, Math.min(1, margin * Math.min(1, chroma / 14))) };
  };
  EWA.color = C;
})();
