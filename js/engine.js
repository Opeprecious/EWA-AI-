/* On-device image pipeline: photo intake, quality checks, skin-tone estimate, try-on render.
   Heuristic stand-ins for the production CV models — everything runs in the browser,
   no image ever leaves the page. */
(function () {
  const C = EWA.color;
  const W = 600, H = 800;
  // Face guide — must match the oval overlay in CSS (.oval).
  const FACE = { cx: 0.5 * W, cy: 0.44 * H, rx: 0.30 * W, ry: 0.31 * H };
  const E = { W, H, FACE };

  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const newCanvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };

  /* Cover-crop any image/video source into the 3:4 working canvas. */
  E.fromSource = (src, sw, sh, mirror) => {
    const c = newCanvas(), ctx = c.getContext('2d');
    const scale = Math.max(W / sw, H / sh);
    const dw = sw * scale, dh = sh * scale;
    if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return c;
  };

  /* Load a demo model portrait (real photo) into the working canvas. CORS-enabled so pixels stay readable. */
  E.loadDemo = (id) => new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(E.fromSource(img, img.naturalWidth, img.naturalHeight, false));
    img.onerror = reject;
    img.src = EWA.demoUrl(id, W, H);
  });

  /* Lighting score 1–5 for the face region of any drawable (used live on the camera feed). */
  E.lighting = (canvas) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const x0 = (FACE.cx - FACE.rx * 0.7) | 0, y0 = (FACE.cy - FACE.ry * 0.7) | 0;
    const w = (FACE.rx * 1.4) | 0, h = (FACE.ry * 1.4) | 0;
    const d = ctx.getImageData(x0, y0, w, h).data;
    let sum = 0, left = 0, right = 0, n = 0, clipped = 0;
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * 4, l = lum(d[i], d[i + 1], d[i + 2]);
      sum += l; n++; if (x < w / 2) left += l; else right += l;
      if (l > 245) clipped++;
    }
    const mean = sum / n, imbalance = Math.abs(left - right) / Math.max(1, left + right) * 2;
    const issues = [];
    if (mean < 38) issues.push('Too dark — move closer to a window.');
    if (mean > 215 || clipped / n > 0.12) issues.push('Too bright — step out of direct sun and turn off flash.');
    if (imbalance > 0.3) issues.push('Light is uneven — face the window so both cheeks are lit.');
    let score = 5;
    if (mean < 38 || mean > 215) score -= 2; else if (mean < 55 || mean > 195) score -= 1;
    if (imbalance > 0.3) score -= 2; else if (imbalance > 0.18) score -= 1;
    if (clipped / n > 0.12) score -= 1;
    return { score: Math.max(1, score), mean, imbalance, issues };
  };

  /* Full quality check for a captured photo: lighting + sharpness. */
  E.quality = (canvas, isDemo) => {
    const q = E.lighting(canvas);
    if (isDemo) return { ...q, score: 5, issues: [], sharp: true };
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const w = (FACE.rx * 1.4) | 0, h = (FACE.ry * 1.4) | 0;
    const d = ctx.getImageData((FACE.cx - w / 2) | 0, (FACE.cy - h / 2) | 0, w, h).data;
    const g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = lum(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    let s = 0, s2 = 0, n = 0;
    for (let y = 2; y < h - 2; y += 2) for (let x = 2; x < w - 2; x += 2) {
      const v = 4 * g[y * w + x] - g[y * w + x - 2] - g[y * w + x + 2] - g[(y - 2) * w + x] - g[(y + 2) * w + x];
      s += v; s2 += v * v; n++;
    }
    const variance = s2 / n - (s / n) * (s / n);
    q.sharp = variance > 18;
    if (!q.sharp) q.issues.push('Looks blurry — hold still and tap to retake.');
    return q;
  };

  /* Estimate skin colour: sample the inner face, drop shadows/highlights, average in linear light. */
  E.analyze = (canvas) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const d = ctx.getImageData(0, 0, W, H).data;
    const px = [];
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) {
      const nx = (x - FACE.cx) / (FACE.rx * 0.62), ny = (y - FACE.cy) / (FACE.ry * 0.62);
      if (nx * nx + ny * ny > 1) continue;
      const i = (y * W + x) * 4;
      px.push([lum(d[i], d[i + 1], d[i + 2]), d[i], d[i + 1], d[i + 2]]);
    }
    px.sort((a, b) => a[0] - b[0]);
    const lo = (px.length * 0.45) | 0, hi = (px.length * 0.85) | 0;
    let r = 0, g = 0, b = 0;
    for (let i = lo; i < hi; i++) { r += C.LIN[px[i][1]]; g += C.LIN[px[i][2]]; b += C.LIN[px[i][3]]; }
    const n = hi - lo;
    const rgb = [C.toSrgb(r / n), C.toSrgb(g / n), C.toSrgb(b / n)];
    const lab = C.rgb2lab(rgb);
    return { rgb, hex: C.rgb2hex(rgb), lab, depth: C.depthOf(lab), undertone: C.undertoneOf(lab) };
  };

  /* Render a foundation shade onto the photo.
     Skin mask = feathered face oval x chroma similarity to the estimated skin colour.
     Colour = Kubelka–Munk mix per band; the shade is scaled by local shading so light and shadow survive. */
  E.tryOn = (source, skinRgb, shadeRgb, coverage) => {
    const sctx = source.getContext('2d', { willReadFrequently: true });
    const src = sctx.getImageData(0, 0, W, H), s = src.data;
    const painted = new ImageData(W, H), p = painted.data;
    const L = C.LIN;
    const sk = [L[skinRgb[0]], L[skinRgb[1]], L[skinRgb[2]]];
    const fo = [L[shadeRgb[0]], L[shadeRgb[1]], L[shadeRgb[2]]];
    const skLum = lum(sk[0], sk[1], sk[2]), skSum = skinRgb[0] + skinRgb[1] + skinRgb[2];
    const skR = skinRgb[0] / skSum, skG = skinRgb[1] / skSum;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const nx = (x - FACE.cx) / (FACE.rx * 1.12), ny = (y - (FACE.cy + 10)) / (FACE.ry * 1.16);
        const rad = nx * nx + ny * ny;
        if (rad >= 1) continue;
        const r = s[i], g = s[i + 1], b = s[i + 2], sum = r + g + b + 1;
        const chroma = Math.hypot(r / sum - skR, g / sum - skG);
        const lr = L[r], lg = L[g], lb = L[b];
        const shade = lum(lr, lg, lb) / skLum;
        const w = smooth(1, 0.72, rad) * smooth(0.07, 0.03, chroma) * smooth(0.22, 0.45, shade) * smooth(2.6, 1.9, shade);
        if (w < 0.01) continue;
        const k = Math.max(0.35, Math.min(1.9, shade));
        p[i] = C.toSrgb(C.kmMix(lr, Math.min(0.98, fo[0] * k), coverage));
        p[i + 1] = C.toSrgb(C.kmMix(lg, Math.min(0.98, fo[1] * k), coverage));
        p[i + 2] = C.toSrgb(C.kmMix(lb, Math.min(0.98, fo[2] * k), coverage));
        p[i + 3] = (w * 255) | 0;
      }
    }
    const layer = newCanvas(); layer.getContext('2d').putImageData(painted, 0, 0);
    const out = newCanvas(), octx = out.getContext('2d');
    octx.drawImage(source, 0, 0);
    if ('filter' in octx) octx.filter = 'blur(1.2px)'; // soften mask edges where supported
    octx.drawImage(layer, 0, 0);
    octx.filter = 'none';
    return out;
  };

  EWA.engine = E;
})();
