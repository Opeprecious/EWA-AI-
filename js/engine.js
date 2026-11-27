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

  /* Separable box blur on a Float32 plane (in place via a scratch buffer). */
  const boxBlur = (src, r) => {
    const tmp = new Float32Array(src.length), n = 2 * r + 1;
    for (let y = 0; y < H; y++) {
      let acc = 0; const o = y * W;
      for (let x = -r; x <= r; x++) acc += src[o + Math.max(0, Math.min(W - 1, x))];
      for (let x = 0; x < W; x++) {
        tmp[o + x] = acc / n;
        acc += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.max(0, Math.min(H - 1, y)) * W + x];
      for (let y = 0; y < H; y++) {
        src[y * W + x] = acc / n;
        acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x];
      }
    }
    return src;
  };

  /* Render a foundation shade onto the photo.
     Mask  = feathered face oval x skin likeness, smoothed so coverage is continuous across the face.
             Shiny highlights count as skin; hair, brows, lashes and eye whites are kept out.
     Colour = each pixel is split into a diffuse base and a specular highlight. The base is mixed with the
             foundation (Kubelka–Munk, per band, scaled by local shading so light and shadow survive);
             the highlight is added back, dulled by the formula's finish (matte dulls most, dewy least). */
  E.tryOn = (source, skinRgb, shadeRgb, coverage, gloss = 0.45, zone = 'face') => {
    const sctx = source.getContext('2d', { willReadFrequently: true });
    const s = sctx.getImageData(0, 0, W, H).data;
    const L = C.LIN, N = W * H;
    const sk = [L[skinRgb[0]], L[skinRgb[1]], L[skinRgb[2]]];
    const fo = [L[shadeRgb[0]], L[shadeRgb[1]], L[shadeRgb[2]]];
    const skLum = lum(sk[0], sk[1], sk[2]), skSum = skinRgb[0] + skinRgb[1] + skinRgb[2];
    const skR = skinRgb[0] / skSum, skG = skinRgb[1] / skSum;

    // pass 1: per-pixel shading, raw skin mask, and a map of very dark pixels (hair, lashes, pupils)
    const shadeMap = new Float32Array(N), mask = new Float32Array(N), dark = new Float32Array(N);
    const x0 = Math.max(0, Math.floor(FACE.cx - FACE.rx * 1.14)), x1 = Math.min(W, Math.ceil(FACE.cx + FACE.rx * 1.14));
    const y0 = Math.max(0, Math.floor(FACE.cy + 10 - FACE.ry * 1.18)), y1 = Math.min(H, Math.ceil(FACE.cy + 10 + FACE.ry * 1.18));
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const nx = (x - FACE.cx) / (FACE.rx * 1.12), ny = (y - (FACE.cy + 10)) / (FACE.ry * 1.16);
        const rad = nx * nx + ny * ny;
        if (rad >= 1) continue;
        const i = y * W + x, j = i * 4, r = s[j], g = s[j + 1], b = s[j + 2], sum = r + g + b + 1;
        const sh = lum(L[r], L[g], L[b]) / skLum;
        shadeMap[i] = sh;
        if (sh < 0.33) dark[i] = 1;
        const hi = smooth(1.15, 1.9, sh);                         // how much of a highlight this is
        const tol = 0.07 + 0.13 * hi;                             // highlights desaturate, so loosen the colour test
        const chroma = Math.hypot(r / sum - skR, g / sum - skG);
        mask[i] = smooth(1, 0.7, rad) * smooth(tol, tol * 0.45, chroma) * smooth(0.22, 0.45, sh);
      }
    }
    // Under-eye zone (concealer): find each eye from the dark lash/brow pixels in the upper face,
    // then paint a soft patch just below it. Falls back to typical positions if an eye isn't found.
    let eyes = null, spots = Array.isArray(zone) ? zone : null;
    if (zone === 'undereye') {
      eyes = [-1, 1].map((side) => {
        let sx = 0, sy = 0, n = 0;
        for (let y = Math.round(FACE.cy - FACE.ry * 0.45); y < FACE.cy + FACE.ry * 0.12; y += 2) {
          for (let x = Math.round(FACE.cx + side * FACE.rx * 0.12); side * (x - FACE.cx) < FACE.rx * 0.78; x += side * 2) {
            const i = y * W + x, sh = shadeMap[i];
            if (sh > 0 && sh < 0.33) { sx += x; sy += y; n++; }
          }
        }
        return n > 25 ? { x: sx / n, y: sy / n + FACE.ry * 0.3 } : { x: FACE.cx + side * FACE.rx * 0.42, y: FACE.cy + FACE.ry * 0.14 };
      });
    }
    if (eyes) spots = eyes.map((e) => ({ x: e.x, y: e.y, rx: FACE.rx * 0.4, ry: FACE.ry * 0.2 }));
    const inSpots = (x, y) => { let z = 0; for (const s of spots) { const dx = (x - s.x) / s.rx, dy = (y - s.y) / s.ry; z = Math.max(z, smooth(1, 0.2, dx * dx + dy * dy) * (s.a || 1)); } return z; };
    // bright pixels hugging very dark ones are eye whites / catchlights, not skin
    boxBlur(dark, 8);
    for (let i = 0; i < N; i++) if (mask[i] > 0 && shadeMap[i] > 1.2) mask[i] *= 1 - smooth(0.1, 0.28, dark[i]);
    // smooth the mask so coverage is even, then re-apply the crisp exclusions so features stay sharp
    boxBlur(mask, 5); boxBlur(mask, 3);

    // pass 2: paint
    const out = newCanvas(), octx = out.getContext('2d');
    octx.drawImage(source, 0, 0);
    const img = octx.getImageData(0, 0, W, H), p = img.data;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * W + x;
        let w = Math.min(1, mask[i] * 1.2);
        if (spots) w *= inSpots(x, y);
        if (w < 0.01) continue;
        const sh = shadeMap[i];
        w *= smooth(0.2, 0.4, sh);
        if (sh > 1.2) w *= 1 - smooth(0.14, 0.3, dark[i]);
        if (w < 0.01) continue;
        const j = i * 4, lr = L[s[j]], lg = L[s[j + 1]], lb = L[s[j + 2]];
        const hi = smooth(1.15, 1.9, sh);
        const kd = 1.25;                                           // diffuse skin never gets brighter than this
        const br = lr + (sk[0] * kd - lr) * hi, bg = lg + (sk[1] * kd - lg) * hi, bb = lb + (sk[2] * kd - lb) * hi;
        const k = Math.max(0.35, Math.min(kd, sh));
        const g2 = gloss * (1 - 0.35 * coverage);                  // fuller coverage hides more shine
        const pr = C.kmMix(br, Math.min(0.98, fo[0] * k), coverage) + Math.max(0, lr - br) * g2;
        const pg = C.kmMix(bg, Math.min(0.98, fo[1] * k), coverage) + Math.max(0, lg - bg) * g2;
        const pb = C.kmMix(bb, Math.min(0.98, fo[2] * k), coverage) + Math.max(0, lb - bb) * g2;
        p[j] = C.toSrgb(lr + (pr - lr) * w);
        p[j + 1] = C.toSrgb(lg + (pg - lg) * w);
        p[j + 2] = C.toSrgb(lb + (pb - lb) * w);
      }
    }
    octx.putImageData(img, 0, 0);
    return out;
  };

  /* ---------- Face landmarks (MediaPipe Face Landmarker, runs fully in the browser) ----------
     The model and its runtime are downloaded once from public CDNs; photos are never uploaded. */
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  let landmarker = null;
  const LM = new WeakMap();
  E.loadLandmarker = () => landmarker || (landmarker = (async () => {
    const v = await import(MP + '/vision_bundle.mjs');
    const files = await v.FilesetResolver.forVisionTasks(MP + '/wasm');
    return v.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MP_MODEL }, runningMode: 'IMAGE', numFaces: 1 });
  })().catch((e) => { landmarker = null; throw e; }));
  /* undefined = not looked for yet, null = looked and not found (or detector unavailable) */
  E.cachedLandmarks = (canvas) => LM.get(canvas);
  E.landmarks = async (canvas) => {
    if (LM.has(canvas)) return LM.get(canvas);
    let pts = null;
    try {
      const fl = await E.loadLandmarker(), res = fl.detect(canvas);
      if (res.faceLandmarks && res.faceLandmarks[0]) pts = res.faceLandmarks[0].map((p) => [p.x * W, p.y * H]);
    } catch (e) { pts = null; }
    LM.set(canvas, pts);
    return pts;
  };
  /* Soft painting zones placed from face landmarks. Returns null when there are no landmarks. */
  E.zones = (kind, lm) => {
    if (!lm) return null;
    const P = (i) => lm[i], mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const fw = Math.hypot(P(454)[0] - P(234)[0], P(454)[1] - P(234)[1]), fh = Math.hypot(P(152)[0] - P(10)[0], P(152)[1] - P(10)[1]);
    if (kind === 'undereye') return [145, 374].map((i) => ({ x: P(i)[0], y: P(i)[1] + fh * 0.06, rx: fw * 0.115, ry: fh * 0.055 }));
    if (kind === 'blush') return [[50, 234], [280, 454]].map(([c, e]) => { const q = mid(P(c), P(e), 0.12); return { x: q[0], y: q[1] - fh * 0.005, rx: fw * 0.15, ry: fh * 0.085 }; });
    if (kind === 'bronzer') return [
      ...[[50, 234], [280, 454]].map(([c, e]) => { const q = mid(P(c), P(e), 0.5); return { x: q[0], y: q[1] + fh * 0.07, rx: fw * 0.14, ry: fh * 0.055 }; }),
      ...[54, 284].map((i) => ({ x: P(i)[0], y: P(i)[1] + fh * 0.02, rx: fw * 0.11, ry: fh * 0.07, a: 0.8 }))
    ];
    return null;
  };

  const LIP_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
  const LIP_INNER = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];

  /* Lip colour: paint inside the lip outline (minus the mouth opening), keeping shading and wet highlights. */
  E.lips = (source, shadeRgb, coverage, gloss = 0.6) => {
    const out = newCanvas(), octx = out.getContext('2d', { willReadFrequently: true });
    octx.drawImage(source, 0, 0);
    const lm = LM.get(source);
    if (!lm) return out;
    const mc = newCanvas(), mctx = mc.getContext('2d', { willReadFrequently: true });
    const poly = (idx) => { mctx.beginPath(); idx.forEach((k, n) => (n ? mctx.lineTo(lm[k][0], lm[k][1]) : mctx.moveTo(lm[k][0], lm[k][1]))); mctx.closePath(); mctx.fill(); };
    if ('filter' in mctx) mctx.filter = 'blur(1.6px)';
    mctx.fillStyle = '#fff'; poly(LIP_OUTER);
    mctx.globalCompositeOperation = 'destination-out'; poly(LIP_INNER);
    const m = mctx.getImageData(0, 0, W, H).data;
    const xs = LIP_OUTER.map((k) => lm[k][0]), ys = LIP_OUTER.map((k) => lm[k][1]);
    const xa = Math.max(0, Math.floor(Math.min(...xs)) - 6), xb = Math.min(W, Math.ceil(Math.max(...xs)) + 6);
    const ya = Math.max(0, Math.floor(Math.min(...ys)) - 6), yb = Math.min(H, Math.ceil(Math.max(...ys)) + 6);
    const img = octx.getImageData(0, 0, W, H), p = img.data, L = C.LIN;
    const fo = [L[shadeRgb[0]], L[shadeRgb[1]], L[shadeRgb[2]]];
    let lipLum = 0, n = 0;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
      const j = (y * W + x) * 4;
      if (m[j + 3] > 128) { lipLum += lum(L[p[j]], L[p[j + 1]], L[p[j + 2]]); n++; }
    }
    if (n < 30) return out;
    lipLum /= n;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
      const j = (y * W + x) * 4, w = m[j + 3] / 255;
      if (w < 0.02) continue;
      const lr = L[p[j]], lg = L[p[j + 1]], lb = L[p[j + 2]];
      const sh = lum(lr, lg, lb) / lipLum, k = Math.max(0.4, Math.min(1.35, sh));
      const hi = smooth(1.4, 2.2, sh), base = lipLum * 1.4;     // wet highlight stays as shine on top
      const br = lr + (base - lr) * hi, bg = lg + (base - lg) * hi, bb = lb + (base - lb) * hi;
      const pr = C.kmMix(br, Math.min(0.98, fo[0] * k), coverage) + Math.max(0, lr - br) * gloss;
      const pg = C.kmMix(bg, Math.min(0.98, fo[1] * k), coverage) + Math.max(0, lg - bg) * gloss;
      const pb = C.kmMix(bb, Math.min(0.98, fo[2] * k), coverage) + Math.max(0, lb - bb) * gloss;
      p[j] = C.toSrgb(lr + (pr - lr) * w); p[j + 1] = C.toSrgb(lg + (pg - lg) * w); p[j + 2] = C.toSrgb(lb + (pb - lb) * w);
    }
    octx.putImageData(img, 0, 0);
    return out;
  };

  EWA.engine = E;
})();
