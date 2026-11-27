/* Ewà prototype — screens, routing and flow state. Frontend only; all state lives in memory. */
(function () {
  const { color: C, engine: E, PRODUCTS, CITIES } = EWA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app'), nav = $('#nav');

  const fresh = () => ({
    consent: false, photos: [null, null], demo: [false, false], demoModel: null, quality: [null, null],
    analysis: null, toneOverride: null, toneVote: null,
    profile: { type: null, concerns: [], city: null },
    saved: [], filters: new Set(), query: '', category: 'foundation'
  });
  let S = fresh();

  /* ---------- on-device storage: skin profile, tone result and photos stay in this browser ---------- */
  const KEY = 'ewa.v1';
  const persist = () => {
    if (!S.analysis) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({
        consent: S.consent, profile: S.profile, analysis: S.analysis, toneOverride: S.toneOverride, toneVote: S.toneVote,
        demo: S.demo, quality: S.quality, photoData: S.photoData || [],
        saved: S.saved.map((s) => ({ pid: s.pid, shade: s.shade, idx: s.idx, hex: s.hex, pct: s.pct }))
      }));
    } catch (e) { /* storage full or blocked — the session still works */ }
  };
  const restore = async () => {
    let d;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return; }
    if (!d || !d.analysis || !d.photoData || !d.photoData[0]) return;
    const load = (url) => new Promise((res) => {
      if (!url) return res(null);
      const img = new Image();
      img.onload = () => res(EWA.engine.fromSource(img, img.naturalWidth, img.naturalHeight, false));
      img.onerror = () => res(null);
      img.src = url;
    });
    const photos = await Promise.all(d.photoData.map(load));
    if (!photos[0]) return;
    Object.assign(S, { consent: true, profile: d.profile, analysis: d.analysis, toneOverride: d.toneOverride, toneVote: d.toneVote, demo: d.demo, quality: d.quality, photoData: d.photoData, photos });
    S.saved = (d.saved || []).filter((s) => EWA.PRODUCTS.some((p) => p.id === s.pid)).map((s) => ({ ...s, thumb: EWA.engine.tryOn(photos[0], d.analysis.rgb, EWA.color.hex2rgb(s.hex), 0.55) }));
  };
  let cam = { stream: null, timer: null };
  let cap = { step: 0, pending: null, pendingDemo: false, q: null };
  let T = null;

  /* ---------- icons ---------- */
  const P = {
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    upload: '<path d="M12 16V4m0 0l-4 4m4-4l4 4M5 20h14"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
    up: '<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 012 2v4h5a2 2 0 012 2.3l-1 6a2 2 0 01-2 1.7H7"/>',
    down: '<path d="M17 13V4h3v9zM17 13l-4 8a2 2 0 01-2-2v-4H6a2 2 0 01-2-2.3l1-6A2 2 0 017 5h10"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    face: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M9 15c1.5 1.3 4.5 1.3 6 0"/>',
    bag: '<path d="M6 8h12l1 12H5zM9 8V6a3 3 0 016 0v2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17h.01"/>',
    lr: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    shirt: '<path d="M8 4l4 2 4-2 5 4-3 3-2-1v10H8V10l-2 1-3-3z"/>', wall: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
    nofilter: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>', drop: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.500 6-11 6-11z"/>'
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
  const naira = (n) => '₦' + n.toLocaleString('en-NG');
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const go = (h) => { location.hash = h; };

  /* ---------- small UI helpers ---------- */
  let toastTimer;
  const toast = (msg) => {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
  };
  const closeSheet = () => { $('#sheet-root').innerHTML = ''; };
  const openSheet = (html, bind) => {
    const root = $('#sheet-root');
    root.innerHTML = `<div class="scrim"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
    $('.scrim', root).addEventListener('click', (e) => { if (e.target.classList.contains('scrim')) closeSheet(); });
    if (bind) bind($('.sheet', root));
  };
  const bar = (back, step, right = '') => `
    <header class="bar">
      ${back ? `<a class="icon-btn" href="${back}" aria-label="Back">${ic('back')}</a>` : '<span style="width:44px"></span>'}
      ${step ? `<div class="steps" aria-label="Step ${step} of 4">${[1, 2, 3, 4].map((i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>` : ''}
      ${right || '<span style="width:44px"></span>'}
    </header>`;
  const copyCanvas = (src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; };
  const mount = (sel, canvas) => { const host = $(sel); if (host && canvas) host.appendChild(copyCanvas(canvas)); };

  /* ---------- matching logic ---------- */
  const tone = () => S.toneOverride || S.analysis.undertone.tone;
  const tonePenalty = (a, b) => {
    if (a === b) return 0;
    if (a === 'neutral' || b === 'neutral') return 1.5;
    if ((a === 'olive' && b === 'warm') || (a === 'warm' && b === 'olive')) return 2;
    return 4;
  };
  const pct = (score) => Math.max(40, Math.min(99, Math.round(100 - score * 4)));
  const catOf = (p) => EWA.CATEGORIES.find((c) => c.id === p.category);
  const glossOf = (p) => (p.category === 'powder' ? 0.15 : /dewy|satin/i.test(p.finish) ? 0.6 : /natural/i.test(p.finish) ? 0.45 : 0.3);
  const render = (src, p, shade, coverage) => (catOf(p).zone === 'lips' ? E.lips(src, shade.rgb, Math.min(0.92, coverage + 0.2), glossOf(p)) : E.tryOn(src, S.analysis.rgb, shade.rgb, coverage * catOf(p).wear, glossOf(p), catOf(p).zone));
  const shadesFor = (p) => p.shades.map(([name, hex, t], idx) => {
    const rgb = C.hex2rgb(hex), lab = C.rgb2lab(rgb), k = catOf(p), dE = C.deltaE([S.analysis.lab[0] + (k.lift || 0), S.analysis.lab[1], S.analysis.lab[2]], lab);
    return { idx, name, hex, rgb, lab, tone: t, depth: C.depthOf(lab), dE, score: k.flatter ? 2 + tonePenalty(tone(), t) * 1.6 + Math.max(0, lab[0] - (S.analysis.lab[0] + 10)) * 0.5 : dE + tonePenalty(tone(), t) };
  });
  const ranked = (p) => shadesFor(p).sort((a, b) => a.score - b.score);
  const city = () => CITIES.find((c) => c.id === S.profile.city);
  const climate = () => {
    const c = city(); if (!c) return null;
    if (c.humidity >= 70) return { kind: 'humid', text: `Humid in ${c.name} — matte, sweat-resistant formulas hold best.` };
    if (c.humidity <= 35) return { kind: 'dry', text: `Dry air in ${c.name} — dewy or natural finishes stay comfortable.` };
    return { kind: 'mild', text: `Balanced conditions in ${c.name} — most finishes will wear well.` };
  };
  const reasons = (p) => {
    const out = [], cl = climate(), type = S.profile.type, matte = /matte/i.test(p.finish);
    if (cl && cl.kind === 'humid' && (p.sweatProof || matte)) out.push(`Holds up in ${city().name} humidity`);
    if (cl && cl.kind === 'dry' && !matte) out.push('Comfortable in dry air');
    if ((type === 'Oily' || type === 'Combination' || S.profile.concerns.includes('Midday shine')) && matte) out.push('Controls shine');
    if ((type === 'Dry' || S.profile.concerns.includes('Dry patches')) && !matte) out.push('Kind to dry skin');
    if (S.profile.concerns.includes('Dark spots') && /full/i.test(p.coverage)) out.push('Coverage for dark spots');
    if (city() && city().uv >= 8 && p.spf) out.push('Has SPF for high UV');
    return out;
  };
  const productScore = (p) => ranked(p)[0].score - reasons(p).length * 1.2;
  const confidence = () => {
    const a = S.analysis, q = a.qualityScore;
    const deep = a.lab[0] < 28;
    const level = q <= 2 ? 'Low' : (q >= 4 && !deep && a.undertone.certainty > 0.45 ? 'High' : 'Medium');
    return { level, deep, range: (2 + (5 - q) * 0.8 + (deep ? 1.5 : 0)).toFixed(1) };
  };
  const shiftWords = (d) => d < 2 ? 'Virtually no visible shift' : d < 4 ? 'Very slight colour shift' : d < 7 ? 'Small visible shift' : d < 11 ? 'Noticeable shift' : 'Clearly different from your skin';

  /* ---------- camera ---------- */
  const stopCam = () => {
    clearInterval(cam.timer);
    if (cam.stream) cam.stream.getTracks().forEach((t) => t.stop());
    cam = { stream: null, timer: null };
  };
  const startCam = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast('Camera not available here — upload a photo instead');
    try {
      cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      views.capture();
    } catch (e) { toast('Camera blocked — upload a photo or try the demo'); }
  };
  const setSuns = (n) => { $$('#suns i').forEach((el, i) => el.classList.toggle('on', i < n)); const o = $('.oval'); if (o) o.classList.toggle('good', n >= 4); };

  /* ---------- screens ---------- */
  const views = {};

  views.welcome = () => {
    app.innerHTML = `<section class="screen">
      <header class="bar"><span class="brand" style="margin-left:8px"><i></i>Ewà</span><a class="icon-btn" href="#/help" aria-label="Help">${ic('help')}</a></header>
      <div class="welcome-grid"><div class="w-head">
      <h1 class="display" style="margin-top:10px">See your shade <em>before</em> you buy it.</h1>
      </div><div class="sliders" aria-hidden="true">${[['a', 'up'], ['b', 'down']].map(([set, dir]) => `<div class="slider slider-${set}"><div class="slider-track ${dir}">${[1, 2, 3, 1, 2, 3].map((n) => `<img src="img/models/model-${set}${n}.jpg" alt="" loading="eager">`).join('')}</div></div>`).join('')}</div>
      <div class="w-rest">
      <ul class="list" style="margin-top:16px">
        <li><span class="ico">${ic('camera')}</span><div><b>Choose your Product</b><span>Snap two pictures, straight on and at 45°, in window light.</span></div></li>
        <li><span class="ico">${ic('sparkle')}</span><div><b>Find your shade match</b><span>See which foundation shades suit your skin tone and undertone.</span></div></li>
        <li><span class="ico">${ic('lr')}</span><div><b>Try it on your face</b><span>Preview each foundation shade before you buy.</span></div></li>
      </ul>
      <div class="actions">
        <a class="btn btn-red" href="#/consent">Find my match</a>
        <p class="tiny" style="text-align:center">Takes about 2 minutes · Photos stay on your device</p>
      </div>
      </div></div>
    </section>`;
  };

  views.consent = () => {
    app.innerHTML = `<section class="screen narrow">
      ${bar('#/', 1)}
      <h1 class="h1">Your face, <em>your</em> data.</h1>
      <p class="lede" style="margin-top:10px">Photos of your face are sensitive biometric data. Here is exactly what happens to yours.</p>
      <ul class="list" style="margin-top:8px">
        <li><span class="ico">${ic('lock')}</span><div><b>Processed on this device</b><span>Your photos are analysed in your browser. They are never uploaded.</span></div></li>
        <li><span class="ico">${ic('trash')}</span><div><b>Saved on this device only</b><span>Your skin profile and photos are kept in this browser so you don’t repeat setup. Erase them any time with “Delete my data”.</span></div></li>
        <li><span class="ico">${ic('shield')}</span><div><b>Used for shade matching only</b><span>Never for ads, training or identification. Handled in line with NDPR.</span></div></li>
        <li><span class="ico">${ic('info')}</span><div><b>Cosmetic, not medical</b><span>We suggest makeup. We never assess or diagnose skin conditions.</span></div></li>
      </ul>
      <div class="spacer"></div>
      <label class="check"><input type="checkbox" id="agree" ${S.consent ? 'checked' : ''}><span>I agree to Ewà processing my face photos on this device to estimate my skin tone and preview foundation shades.</span></label>
      <div class="actions">
        <button class="btn btn-red" id="next" ${S.consent ? '' : 'disabled'}>Agree and continue</button>
        <a class="btn btn-ghost" href="#/">No thanks</a>
      </div>
    </section>`;
    $('#agree').addEventListener('change', (e) => { S.consent = e.target.checked; $('#next').disabled = !S.consent; });
    $('#next').addEventListener('click', () => go('#/profile'));
  };

  views.tips = () => {
    app.innerHTML = `<section class="screen narrow">
      ${bar('#/profile', 3)}
      <h1 class="h1">Good light, <em>true</em> colour.</h1>
      <p class="lede" style="margin-top:10px">Deep skin is the first thing cameras get wrong. Thirty seconds of setup makes your match far more accurate.</p>
      <ul class="list" style="margin-top:8px">
        <li><span class="ico">${ic('sun')}</span><div><b>Face a window in daylight</b><span>Indirect natural light. No harsh sun, no yellow bulbs mixed in.</span></div></li>
        <li><span class="ico">${ic('nofilter')}</span><div><b>Filters, flash and beauty mode off</b><span>Also turn off HDR and night mode if you can.</span></div></li>
        <li><span class="ico">${ic('wall')}</span><div><b>Plain, pale background</b><span>A white or light-grey wall keeps colour casts off your skin.</span></div></li>
        <li><span class="ico">${ic('shirt')}</span><div><b>White or grey top</b><span>Bright clothes bounce their colour onto your jaw.</span></div></li>
        <li><span class="ico">${ic('face')}</span><div><b>Bare skin, eye level, arm’s length</b><span>No makeup. Hold the phone level with your eyes.</span></div></li>
      </ul>
      <div class="spacer"></div>
      <div class="note note-info">${ic('info')}<span>Have a sheet of white paper? Hold it beside your cheek in the first photo — it helps us judge the light.</span></div>
      <div class="actions"><a class="btn btn-red" href="#/capture">I’m ready</a></div>
    </section>`;
  };

  views.capture = () => {
    const step = cap.step, angled = step === 1;
    const title = angled ? 'Now turn 45°' : 'Straight on';
    const hint = angled ? 'Turn your head slightly to one side, keeping your face in the oval.' : 'Fill the oval with your face. Relax, look into the lens.';
    const q = cap.q;
    app.innerHTML = `<section class="screen mid">
      ${bar(angled ? null : '#/tips', 4, `<a class="icon-btn" href="#/" aria-label="Close">${ic('close')}</a>`)}
      <div class="cap-grid">
      <div class="row between c-head"><div><p class="eyebrow">Photo ${step + 1} of 2</p><h1 class="h2">${title}</h1><p class="lede d-only" style="margin-top:8px">${hint}</p></div>
        <div class="thumbs" id="thumbs"></div></div>
      <div class="stage" style="margin-top:14px">
        ${cap.pending ? '' : (cam.stream ? '<video class="mirror" autoplay playsinline muted></video>' : `<div class="stage-empty"><p>Camera is off. Turn it on, upload a photo, or try the demo model.</p></div>`)}
        <div id="preview"></div>
        ${cap.pending ? '' : '<div class="oval"></div>'}
        <div class="stage-top"><span class="pill pill-glass">${cap.pending ? 'Review' : (cam.stream ? 'Live' : 'Camera off')}</span></div>
        ${cap.pending ? '' : `<p class="stage-msg">${hint}</p>`}
      </div>
      <div class="c-ctl">
      ${cap.pending ? `
        <div class="stack" style="margin-top:16px">
          ${q.issues.length ? q.issues.map((m) => `<div class="note note-warn">${ic('alert')}<span>${m}</span></div>`).join('') : `<div class="note note-ok">${ic('shield')}<span>Nice — even light and a clear, sharp photo.</span></div>`}
          <div class="meter"><span>Lighting quality</span><span class="suns">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= q.score ? 'on' : ''}"></i>`).join('')}</span></div>
        </div>
        <div class="actions two"><button class="btn btn-soft" id="retake">Retake</button><button class="btn btn-red" id="use">${q.issues.length ? 'Use anyway' : 'Use photo'}</button></div>` : `
        <div class="meter"><span>Lighting quality</span><span class="suns" id="suns"><i></i><i></i><i></i><i></i><i></i></span></div>
        <div class="cam-row">
          <label class="cam-side" tabindex="0">${ic('upload')}Upload<input type="file" id="file" accept="image/*" hidden></label>
          <button class="shutter" id="shutter" aria-label="${cam.stream ? 'Take photo' : 'Turn on camera'}"></button>
          <button class="cam-side" id="demo">${ic('sparkle')}Demo</button>
        </div>
        ${angled ? `<div class="proceed-row"><span class="tiny">Happy with one photo?</span><a class="btn btn-dark btn-sm" href="#/analyzing">Proceed ${ic('back').replace('<svg', '<svg style="transform:rotate(180deg);width:16px;height:16px"')}</a></div>` : ''}`}
      </div></div>
    </section>`;

    if (S.photos[0] && angled) mount('#thumbs', S.photos[0]);
    if (cap.pending) {
      $('#preview').appendChild(copyCanvas(cap.pending));
      $('#retake').addEventListener('click', () => { cap.pending = null; views.capture(); });
      $('#use').addEventListener('click', () => {
        S.photos[step] = cap.pending; S.demo[step] = cap.pendingDemo; S.quality[step] = q;
        if (step === 0) { S.photos[1] = null; S.demo[1] = false; S.quality[1] = null; }
        cap = { step: step + 1, pending: null, pendingDemo: false, q: null };
        if (step === 0) views.capture(); else { stopCam(); cap.step = 0; go('#/analyzing'); }
      });
      return;
    }
    const take = (canvas, isDemo) => { cap.pending = canvas; cap.pendingDemo = isDemo; cap.q = E.quality(canvas, isDemo); views.capture(); };
    const video = $('video');
    if (video) {
      video.srcObject = cam.stream;
      clearInterval(cam.timer);
      cam.timer = setInterval(() => {
        if (!video.videoWidth) return;
        setSuns(E.lighting(E.fromSource(video, video.videoWidth, video.videoHeight, true)).score);
      }, 600);
    }
    $('#shutter').addEventListener('click', () => {
      if (!cam.stream) return startCam();
      if (video.videoWidth) take(E.fromSource(video, video.videoWidth, video.videoHeight, true), false);
    });
    $('#file').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image();
      img.onload = () => { take(E.fromSource(img, img.naturalWidth, img.naturalHeight, false), false); URL.revokeObjectURL(img.src); };
      img.onerror = () => toast('Could not read that image');
      img.src = URL.createObjectURL(f);
    });
    $('#demo').addEventListener('click', () => {
      const useModel = (id) => E.loadDemo(id).then((c) => take(c, true)).catch(() => toast('Could not load the model photo — check your connection'));
      if (S.demoModel && angled) return useModel(S.demoModel);
      openSheet(`<h2 class="h2">Try with a demo model</h2>
        <p class="small" style="margin:6px 0 18px">No camera handy? Pick a model and we’ll run the whole flow on her photo.</p>
        <div class="models">${EWA.DEMO_MODELS.map((m) => `<button data-model="${m.id}" aria-label="${m.label}"><img src="${EWA.demoUrl(m.id, 240, 320)}" alt="${m.label}" loading="lazy"></button>`).join('')}</div>
        <p class="tiny" style="margin-top:14px">Model photos from Unsplash. The demo reuses one photo for both angles.</p>`,
      (sheet) => $$('[data-model]', sheet).forEach((b) => b.addEventListener('click', () => { S.demoModel = b.dataset.model; closeSheet(); useModel(S.demoModel); })));
    });
  };

  views.profile = () => {
    const p = S.profile, c = city(), editing = !!S.analysis;
    app.innerHTML = `<section class="screen narrow">
      ${editing ? bar('#/results', 0) : bar('#/consent', 2, `<a class="btn btn-ghost btn-sm" href="#/tips">Skip</a>`)}
      <h1 class="h1">${editing ? 'Your <em>skin</em> details.' : 'First, tell us about your <em>skin</em>.'}</h1>
      <p class="lede" style="margin-top:10px">${editing ? 'Change anything and your recommendations update.' : 'Three quick questions so we can recommend the right formulas, not just the right shade. Photos come next.'}</p>
      <div class="stack-lg" style="margin-top:24px">
        <div><h2 class="h3">Skin type</h2>
          <div class="chips" style="margin-top:10px" id="types">${EWA.SKIN_TYPES.map((t) => `<button class="chip" aria-pressed="${p.type === t}" data-v="${t}">${t}</button>`).join('')}</div></div>
        <div><h2 class="h3">Anything you’d like makeup to help with?</h2>
          <div class="chips" style="margin-top:10px" id="concerns">${EWA.CONCERNS.map((t) => `<button class="chip" aria-pressed="${p.concerns.includes(t)}" data-v="${t}">${t}</button>`).join('')}</div>
          <p class="tiny" style="margin-top:8px">Used only to suggest products. We don’t diagnose skin conditions.</p></div>
        <div><h2 class="h3">Where will you wear it?</h2>
          <select class="select" id="city" style="margin-top:10px" aria-label="City"><option value="">Choose a city (optional)</option>${CITIES.map((x) => `<option value="${x.id}" ${p.city === x.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select>
          ${c ? `<div class="weather" style="margin-top:12px"><span class="big">${c.temp}°</span><div><b>${c.name}</b><div class="small">Humidity ${c.humidity}% · UV ${c.uv}</div><div class="small" style="color:var(--ink)">${climate().text}</div></div></div><p class="tiny" style="margin-top:6px">Typical conditions — sample data in this prototype.</p>` : ''}
        </div>
      </div>
      <div class="spacer"></div>
      <div class="actions"><a class="btn btn-red" href="${editing ? '#/home' : '#/tips'}">${editing ? 'Save and see recommendations' : 'Next: take my photos'}</a></div>
    </section>`;
    $$('#types .chip').forEach((b) => b.addEventListener('click', () => { p.type = p.type === b.dataset.v ? null : b.dataset.v; persist(); views.profile(); }));
    $$('#concerns .chip').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.v; p.concerns = p.concerns.includes(v) ? p.concerns.filter((x) => x !== v) : [...p.concerns, v]; persist(); views.profile(); }));
    $('#city').addEventListener('change', (e) => { p.city = e.target.value || null; persist(); views.profile(); });
  };

  views.analyzing = () => {
    if (!S.photos[0]) return go('#/');
    const steps = ['Finding your face and skin', 'Separating light from skin colour', 'Reading depth and undertone', 'Matching against the shade library'];
    app.innerHTML = `<section class="screen narrow">
      <div class="spacer"></div>
      <p class="eyebrow" style="text-align:center">On-device analysis</p>
      <h1 class="h1" style="text-align:center;margin-top:8px">Reading your <em>true</em> tone…</h1>
      <div class="scan" id="scan"></div>
      <ul class="list progress" style="max-width:300px;margin:0 auto">${steps.map((s) => `<li style="border:0"><span class="tick"></span>${s}</li>`).join('')}</ul>
      <div class="spacer"></div>
      <p class="tiny" style="text-align:center">Your photos never leave this device.</p>
    </section>`;
    mount('#scan', S.photos[0]);
    // real work happens immediately; the staged progress just makes it legible
    const parts = S.photos.filter(Boolean).map((c) => E.analyze(c));
    const rgb = [0, 1, 2].map((i) => Math.round(parts.reduce((s, a) => s + a.rgb[i], 0) / parts.length));
    const lab = C.rgb2lab(rgb);
    S.analysis = { rgb, hex: C.rgb2hex(rgb), lab, depth: C.depthOf(lab), undertone: C.undertoneOf(lab), qualityScore: Math.min(...S.quality.filter(Boolean).map((q) => q.score)) };
    S.toneOverride = null; S.toneVote = null; S.saved = [];
    S.photoData = S.photos.map((c) => { try { return c ? c.toDataURL('image/jpeg', 0.85) : null; } catch (e) { return null; } });
    persist();
    const items = $$('.progress li');
    let i = 0;
    const tick = () => {
      if (!document.body.contains(items[0])) return;
      items.forEach((el, n) => { el.classList.toggle('done', n < i); el.classList.toggle('now', n === i); });
      if (i++ < items.length) setTimeout(tick, 650); else go('#/home');
    };
    tick();
  };

  views.results = () => {
    const a = S.analysis, t = tone(), conf = confidence();
    const top = PRODUCTS.filter((p) => p.category === 'foundation').sort((x, y) => productScore(x) - productScore(y)).slice(0, 3);
    const dots = { warm: '#C98A3C', neutral: '#A9805F', cool: '#A0605A', olive: '#8C8448' };
    app.innerHTML = `<section class="screen has-nav">
      <header class="bar m-only"><span class="brand" style="margin-left:8px"><i></i>Ewà</span><a class="btn btn-soft btn-sm" href="#/capture">Retake</a></header>
      <div class="res-grid"><div>
      <div class="hero-tone" style="margin-top:8px"><div class="avatar" id="avatar"></div><p class="eyebrow">Your match profile</p></div>
      <h1 class="h1" style="margin-top:14px">Your skin is <em>${EWA.DEPTH_NAMES[a.depth].toLowerCase()}</em> with a <em>${t}</em> undertone.</h1>
      <div class="tone-swatch" style="background:${a.hex};margin-top:18px"><span>Estimated skin colour</span><span>${a.hex}</span></div>
      <div class="scale" role="img" aria-label="Depth ${a.depth} of 10"><i style="left:${4 + (a.depth - 1) / 9 * 92}%;background:${a.hex}"></i></div>
      <div class="scale-labels"><span>1 · Fair</span><span>Depth ${a.depth} of 10</span><span>10 · Deepest</span></div>

      <div class="card" style="margin-top:22px">
        <div class="row between"><h2 class="h3">Undertone</h2><span class="pill ${S.toneOverride ? 'pill-soft' : 'pill-green'}">${S.toneOverride ? 'Set by you' : 'Detected'}</span></div>
        <div class="seg" style="margin-top:12px" id="tones">${EWA.UNDERTONES.map((u) => `<button aria-pressed="${u === t}" data-v="${u}"><span class="dot" style="background:${dots[u]}"></span>${u}</button>`).join('')}</div>
        <p class="small" style="margin-top:12px">${EWA.UNDERTONE_COPY[t]}</p>
        <p class="tiny" style="margin-top:6px">Doesn’t sound like you? Tap another — your matches update instantly.</p>
      </div>

      <div class="note ${conf.level === 'Low' ? 'note-warn' : 'note-info'}" style="margin-top:12px">${ic(conf.level === 'Low' ? 'alert' : 'info')}<span><b>${conf.level} confidence</b> · This is an estimate, give or take about ${conf.range} ΔE (a small colour step).${conf.deep ? ' Very deep tones are harder for cameras to read, so we show your two closest shades wherever we can.' : ''}${conf.level === 'Low' ? ' Retaking in better light will sharpen it.' : ''}</span></div>

      <div class="vote" style="margin-top:16px"><span class="small">Does this sound like your skin?</span><span class="row" style="gap:8px">
        <button class="icon-btn" data-vote="up" aria-pressed="${S.toneVote === 'up'}" aria-label="Yes">${ic('up')}</button>
        <button class="icon-btn" data-vote="down" aria-pressed="${S.toneVote === 'down'}" aria-label="No">${ic('down')}</button></span></div>

      <div class="row" style="margin-top:16px;flex-wrap:wrap"><a class="btn btn-soft btn-sm" href="#/profile">Edit skin details</a><a class="btn btn-soft btn-sm" href="#/capture">Retake photos</a></div>
      </div><div>
      <div class="row between res-side-head"><h2 class="h2">Top matches for you</h2><a class="small" href="#/home" style="color:var(--ink);font-weight:600">See all</a></div>
      <div class="hscroll" style="margin-top:12px">${top.map((p, i) => pin(p, i)).join('')}</div>
      <div class="actions"><a class="btn btn-red" href="#/tryon/${top[0].id}">Try on my best match</a></div>
      <p class="tiny" style="text-align:center;margin-top:12px">Estimates only. Real-life results vary with light, skin prep and formula.</p>
      </div></div>
    </section>`;
    mount('#avatar', S.photos[0]);
    $$('#tones button').forEach((b) => b.addEventListener('click', () => { S.toneOverride = b.dataset.v === S.analysis.undertone.tone ? null : b.dataset.v; persist(); views.results(); }));
    $$('[data-vote]').forEach((b) => b.addEventListener('click', () => {
      S.toneVote = b.dataset.vote; views.results();
      toast(S.toneVote === 'up' ? 'Thanks — glad it fits' : 'Thanks — adjust the undertone above, or retake in better light');
    }));
    bindPins();
  };

  /* Product visual. If a product has `image` (a packshot URL or img/… path) in data.js it is shown as a photo;
     otherwise a glass bottle is drawn and filled with the matched shade. */
  const bottle = (p, hex) => {
    if (p.image) return `<img class="pack" src="${p.image}" alt="${p.brand} ${p.name}" loading="lazy">`;
    const id = 'g' + p.id.replace(/\W/g, ''), dark = /MAC|Zaron/.test(p.brand), cap = dark ? '#151515' : (p.brand === 'House of Tara' ? '#B08D57' : '#EDEBE7');
    const label = `<text x="80" y="140" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-weight="700" font-size="${p.brand.length > 10 ? 8.5 : p.brand.length > 6 ? 10.5 : 14}" letter-spacing=".6" fill="#fff" opacity=".95">${p.brand.toUpperCase()}</text>`;
    const defs = `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".22" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient></defs>`;
    if (p.category === 'concealer') return `<svg class="bottle" viewBox="0 0 160 240" role="img" aria-label="${p.brand} ${p.name} tube">${defs}
      <ellipse cx="80" cy="228" rx="34" ry="5" fill="#000" opacity=".12"/>
      <rect x="60" y="10" width="40" height="78" rx="6" fill="${cap}"/><rect x="60" y="10" width="40" height="78" rx="6" fill="url(#${id})"/>
      <rect x="56" y="88" width="48" height="136" rx="8" fill="${hex}"/><rect x="56" y="88" width="48" height="136" rx="8" fill="url(#${id})"/>
      <rect x="56" y="88" width="48" height="136" rx="8" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
      <text x="80" y="160" text-anchor="middle" transform="rotate(-90 80 160)" font-family="Cormorant Garamond, Georgia, serif" font-weight="700" font-size="${p.brand.length > 10 ? 9 : 12}" letter-spacing="1" fill="#fff" opacity=".95">${p.brand.toUpperCase()}</text>
    </svg>`;
    if (p.category === 'powder') return `<svg class="bottle compact" viewBox="0 0 200 200" role="img" aria-label="${p.brand} ${p.name} compact">${defs}
      <ellipse cx="100" cy="182" rx="74" ry="8" fill="#000" opacity=".12"/>
      <circle cx="100" cy="100" r="78" fill="${cap === '#EDEBE7' ? '#1B1B1B' : cap}"/>
      <circle cx="100" cy="100" r="64" fill="${hex}"/><circle cx="100" cy="100" r="64" fill="url(#${id})" opacity=".7"/>
      <circle cx="100" cy="100" r="64" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
      <text x="100" y="104" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-weight="700" font-size="${p.brand.length > 10 ? 10 : 14}" letter-spacing="1" fill="#fff" opacity=".9">${p.brand.toUpperCase()}</text>
    </svg>`;
    const pump = /Ordinary|Fenty/.test(p.brand);
    return `<svg class="bottle" viewBox="0 0 160 240" role="img" aria-label="${p.brand} ${p.name} bottle">
      <defs>
        <linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".22" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
      </defs>
      <ellipse cx="80" cy="226" rx="52" ry="7" fill="#000" opacity=".12"/>
      ${pump ? `<rect x="72" y="8" width="16" height="22" rx="3" fill="${cap}"/><rect x="72" y="8" width="16" height="22" rx="3" fill="url(#${id})"/><rect x="58" y="6" width="30" height="9" rx="4" fill="${cap}"/>` : ''}
      <rect x="${pump ? 60 : 52}" y="${pump ? 28 : 14}" width="${pump ? 40 : 56}" height="${pump ? 30 : 46}" rx="5" fill="${cap}"/>
      <rect x="${pump ? 60 : 52}" y="${pump ? 28 : 14}" width="${pump ? 40 : 56}" height="${pump ? 30 : 46}" rx="5" fill="url(#${id})"/>
      <rect x="66" y="58" width="28" height="12" fill="#D9D5CF"/>
      <rect x="38" y="68" width="84" height="154" rx="${p.local ? 10 : 18}" fill="${hex}"/>
      <rect x="38" y="68" width="84" height="154" rx="${p.local ? 10 : 18}" fill="url(#${id})"/>
      <rect x="38" y="68" width="84" height="154" rx="${p.local ? 10 : 18}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
      <rect x="46" y="78" width="7" height="118" rx="3.5" fill="#fff" opacity=".28"/>
      <text x="80" y="140" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-weight="700" font-size="${p.brand.length > 10 ? 8.5 : p.brand.length > 6 ? 10.5 : 14}" letter-spacing=".6" fill="#fff" opacity=".95">${p.brand.toUpperCase()}</text>
      <rect x="62" y="150" width="36" height="1" fill="#fff" opacity=".6"/>
      <text x="80" y="165" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="7" letter-spacing="1.2" fill="#fff" opacity=".8">FOUNDATION</text>
    </svg>`;
  };
  const isSaved = (pid) => S.saved.some((s) => s.pid === pid);
  const pin = (p, i) => {
    const r = ranked(p), best = r[0], why = reasons(p)[0];
    return `<a class="pin" href="#/tryon/${p.id}">
      <div class="pin-art">
        ${bottle(p, best.hex)}
        <span class="pill pill-red">${pct(best.score)}% ${catOf(p).fit || 'match'}</span>
        <button class="save ${isSaved(p.id) ? 'on' : ''}" data-save="${p.id}" aria-label="Save ${p.name}">${ic('heart')}</button>
      </div>
      <div class="pin-body"><div class="brand-name">${p.brand}${p.local ? ' · Nigerian brand' : ''}</div><div class="name">${p.name}</div>
        <div class="meta">Shade ${best.name} · ${p.finish} · ${naira(p.price)}</div>${why ? `<div class="why">${why}</div>` : ''}</div>
    </a>`;
  };
  const saveLook = (p, shade, coverage) => {
    const thumb = render(S.photos[0], p, shade, coverage || 0.55);
    S.saved = S.saved.filter((s) => s.pid !== p.id);
    S.saved.unshift({ pid: p.id, shade: shade.name, idx: shade.idx, hex: shade.hex, pct: pct(shade.score), thumb });
  };
  const bindPins = () => $$('[data-save]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    const p = PRODUCTS.find((x) => x.id === b.dataset.save);
    if (isSaved(p.id)) { S.saved = S.saved.filter((s) => s.pid !== p.id); b.classList.remove('on'); toast('Removed from saved'); }
    else { saveLook(p, ranked(p)[0]); b.classList.add('on'); toast('Saved your best shade'); } persist();
  }));

  const FILTERS = {
    Matte: (p) => /matte/i.test(p.finish), Natural: (p) => /natural/i.test(p.finish), Dewy: (p) => /dewy/i.test(p.finish),
    'Nigerian brands': (p) => p.local, 'Under ₦20k': (p) => p.price < 20000, 'Sweat-resistant': (p) => p.sweatProof, SPF: (p) => p.spf
  };
  views.home = () => {
    const cl = climate();
    const a = S.analysis, pr = S.profile;
    const facts = [pr.type && pr.type !== 'Not sure' ? pr.type + ' skin' : null, ...pr.concerns, city() ? city().name : null].filter(Boolean);
    app.innerHTML = `<section class="screen has-nav">
      <p class="eyebrow" style="margin-top:8px">Your recommendations</p>
      <h1 class="h1" style="margin-top:6px"><span id="cat-title">Foundations</span> <em>picked for you</em>.</h1>
      <div class="tabs" id="cats" role="tablist" aria-label="Product category">${EWA.CATEGORIES.map((c) => `<button class="tab" role="tab" data-cat="${c.id}" aria-selected="${c.id === S.category}" ${c.soon ? 'disabled' : ''}>${c.label}${c.soon ? '<span class="soon">Soon</span>' : ''}</button>`).join('')}</div>
      <div class="home-top">
      <a class="me-card" href="#/results">
        <span class="avatar" id="me"></span>
        <span class="me-body"><b>${EWA.DEPTH_NAMES[a.depth]} skin · ${cap1(tone())} undertone</b>
          <span class="small">${facts.length ? facts.join(' · ') : 'Add your skin type and city for sharper picks'}</span></span>
        <span class="me-swatch" style="background:${a.hex}"></span>
        <span class="me-go">My skin ${ic('back').replace('<svg', '<svg style="transform:rotate(180deg);width:16px;height:16px"')}</span>
      </a>
      <label class="search" style="margin-top:16px">${ic('search')}<input id="q" type="search" placeholder="Search brand or product" value="${S.query.replace(/"/g, '&quot;')}" aria-label="Search"></label>
      </div>
      <div class="chips scroll" style="margin-top:12px" id="filters">${Object.keys(FILTERS).map((f) => `<button class="chip" aria-pressed="${S.filters.has(f)}" data-f="${f}">${f}</button>`).join('')}</div>
      ${cl ? `<div class="weather" style="margin-top:14px"><span class="big">${city().temp}°</span><div class="small" style="color:var(--ink)">${cl.text}</div></div>` : ''}
      <p class="small" style="margin:16px 0 12px" id="count"></p>
      <div class="grid" id="grid"></div>
      <p class="tiny" style="margin-top:8px">Sample catalogue: swatch colours and prices are placeholders, not manufacturer data.</p>
    </section>`;
    mount('#me', S.photos[0]);
    const draw = () => {
      const q = S.query.trim().toLowerCase();
      const cat = EWA.CATEGORIES.find((c) => c.id === S.category);
      $('#cat-title').textContent = cat.plural;
      const list = PRODUCTS.filter((p) => p.category === S.category && (!q || (p.brand + ' ' + p.name).toLowerCase().includes(q)) && [...S.filters].every((f) => FILTERS[f](p)))
        .sort((x, y) => productScore(x) - productScore(y));
      $('#count').textContent = `${list.length} ${(list.length === 1 ? (cat.one || cat.label) : cat.plural).toLowerCase()} · best ${cat.flatter ? 'suited' : 'match'} first · ${cap1(tone())} undertone, depth ${S.analysis.depth}`;
      $('#grid').innerHTML = list.length ? list.map(pin).join('')
        : '<div class="empty" style="column-span:all"><b>No ' + cat.plural.toLowerCase() + ' match that filter.</b><br>Tap it again to clear it.</div>';
      bindPins();
    };
    $('#q').addEventListener('input', (e) => { S.query = e.target.value; draw(); });
    $$('#filters .chip').forEach((b) => b.addEventListener('click', () => {
      const f = b.dataset.f, wasOn = S.filters.has(f);
      S.filters.clear(); if (!wasOn) S.filters.add(f); // one filter at a time; click the active one to clear it
      $$('#filters .chip').forEach((x) => x.setAttribute('aria-pressed', S.filters.has(x.dataset.f))); draw();
    }));
    $$('#cats .tab').forEach((b) => b.addEventListener('click', () => { S.category = b.dataset.cat; if (S.category === 'lips') E.landmarks(S.photos[0]); $$('#cats .tab').forEach((x) => x.setAttribute('aria-selected', x === b)); draw(); }));
    draw();
  };

  views.tryon = (pid) => {
    const p = PRODUCTS.find((x) => x.id === pid);
    if (!p) return go('#/home');
    const all = shadesFor(p), order = ranked(p);
    if (!T || T.pid !== pid) {
      const saved = S.saved.find((s) => s.pid === pid);
      T = { pid, idx: saved ? saved.idx : order[0].idx, coverage: 0.55, photo: 0, pos: 50, vote: null };
    }
    T.pos = 50; // always open with the divider centred
    const bestIdx = order[0].idx;
    app.innerHTML = `<section class="screen">
      ${bar('#/home', 0, `<button class="icon-btn" id="save" aria-label="Save look">${ic('heart')}</button>`)}
      <p class="eyebrow">${p.brand}</p>
      <h1 class="h2" style="margin-top:2px">${p.name}</h1>
      <p class="small">${p.finish} · ${p.coverage} coverage · ${naira(p.price)}</p>
      <div class="try-grid"><div class="t-media">
      <div class="compare" id="compare" style="margin-top:14px;--pos:${T.pos}%">
        <canvas class="before" width="${E.W}" height="${E.H}"></canvas>
        <canvas class="after" width="${E.W}" height="${E.H}"></canvas>
        <div class="divider"></div><div class="handle">${ic('lr')}</div>
        <span class="pill pill-glass est">${ic('sparkle').replace('<svg', '<svg style="width:14px;height:14px"')} Simulated estimate</span>
        <span class="pill pill-glass tag l">Bare skin</span><span class="pill pill-glass tag r" id="tag-r"></span>
        <input type="range" min="0" max="100" value="${T.pos}" aria-label="Before and after slider">
      </div>
      ${S.photos[1] && !S.demo[1] ? `<div class="chips" style="margin-top:12px;justify-content:center" id="angles"><button class="chip" data-p="0" aria-pressed="${T.photo === 0}">Front</button><button class="chip" data-p="1" aria-pressed="${T.photo === 1}">45° angle</button></div>` : ''}
      </div><div class="t-side">
      <div class="row between" style="margin-top:18px"><h2 class="h3">Shade</h2><span class="small">${all.length} in your range</span></div>
      <div class="rail" id="rail">${all.map((s) => `<button class="shade" data-i="${s.idx}" aria-pressed="${s.idx === T.idx}"><i style="background:${s.hex}">${s.idx === bestIdx ? '<em class="best">For you</em>' : ''}</i>${s.name}</button>`).join('')}</div>
      <h2 class="h3" style="margin-top:14px">Coverage</h2>
      <div class="chips" style="margin-top:8px" id="cov">${[['Sheer', 0.32], ['Medium', 0.55], ['Full', 0.8]].map(([n, v]) => `<button class="chip" data-c="${v}" aria-pressed="${T.coverage === v}">${n}</button>`).join('')}</div>
      <div id="match" style="margin-top:18px"></div>
      <div class="card" style="margin-top:12px" id="fb"></div>
      <div class="actions pair"><button class="btn btn-red" id="buy">Find where to buy</button><a class="btn btn-soft" href="#/home">Try another ${catOf(p).one || catOf(p).label.toLowerCase()}</a></div>
      <p class="tiny" style="text-align:center;margin-top:12px">A simulation, not a guarantee. Swatch on your jawline in daylight before committing.</p>
      </div></div>
    </section>`;

    const cmp = $('#compare'), after = $('.after', cmp), before = $('.before', cmp);
    const paint = () => {
      const s = all[T.idx], src = S.photos[T.photo];
      before.getContext('2d').drawImage(src, 0, 0);
      after.getContext('2d').drawImage(render(src, p, s, T.coverage), 0, 0);
      $('#tag-r').textContent = `Shade ${s.name}`;
      if (catOf(p).zone === 'lips') {
        const found = E.cachedLandmarks(src);
        if (found === undefined) { $('#tag-r').textContent = 'Finding your lips…'; E.landmarks(src).then(() => { if (document.body.contains(after)) paint(); }); }
        else if (found === null) $('#tag-r').textContent = 'Lips not found in this photo';
      }
      $$('#rail .shade').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === T.idx));
      $$('#cov .chip').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.c === T.coverage));
      $('#save').style.color = S.saved.some((x) => x.pid === pid && x.idx === T.idx) ? 'var(--red)' : '';
      const worn = C.wear(S.analysis.rgb, s.rgb, T.coverage);
      const shift = C.deltaE(S.analysis.lab, C.rgb2lab(worn)), conf = confidence();
      const second = order.find((o) => o.idx !== order[0].idx);
      const close = Math.abs(order[0].score - second.score) < 1.6;
      const toneNote = s.tone === tone() ? `${cap1(s.tone)} undertone — same as yours` : `${cap1(s.tone)} undertone — you read ${tone()}`;
      $('#match').innerHTML = `<div class="card-wash">
        <div class="row between" style="align-items:flex-end"><div><span class="match-num">${pct(s.score)}<span style="font-size:24px">%</span></span><div class="small match-label">${catOf(p).flatter ? 'suits your undertone and depth' : 'match to your skin'}</div></div>
          <span class="pill ${conf.level === 'High' ? 'pill-green' : conf.level === 'Low' ? 'pill-amber' : 'pill-soft'}">${conf.level} confidence</span></div>
        <dl class="kv" style="margin-top:16px">
          <dt>Colour shift on your skin</dt><dd>ΔE ${shift.toFixed(1)} ± ${conf.range}</dd>
          <dt>What that means</dt><dd>${shiftWords(shift)}</dd>
          <dt>Undertone</dt><dd>${toneNote}</dd>
          <dt>Normalised depth</dt><dd>${s.depth} of 10 · you are ${S.analysis.depth}</dd>
        </dl>
        ${catOf(p).note ? `<p class="tiny" style="margin-top:10px">${catOf(p).note}</p>` : ''}
      </div>
      ${close ? `<div class="card" style="margin-top:12px"><h3 class="h3">You sit between two shades</h3><p class="small" style="margin:4px 0 12px">Both are within our margin of error. Try each — many people mix them.</p>
        <div class="duo">${[order[0], second].map((o) => `<div style="background:${o.hex}" role="button" tabindex="0" data-pick="${o.idx}">${o.name} · ${pct(o.score)}%</div>`).join('')}</div></div>` : ''}`;
      $$('[data-pick]').forEach((el) => el.addEventListener('click', () => { T.idx = +el.dataset.pick; paint(); }));
    };
    const feedback = () => {
      $('#fb').innerHTML = T.vote === 'up' ? `<div class="row">${ic('shield')}<span class="small" style="color:var(--ink)"><b>Thank you.</b> Your feedback helps us tune matches for deep skin.</span></div>`
        : `<div class="vote"><span><b>Does this look right on you?</b><br><span class="small">Your answer improves future matches.</span></span>
          <span class="row" style="gap:8px"><button class="icon-btn" id="yes" aria-label="Looks right">${ic('up')}</button><button class="icon-btn" id="no" aria-label="Not quite">${ic('down')}</button></span></div>`;
      if (T.vote === 'up') return;
      $('#yes').addEventListener('click', () => { T.vote = 'up'; feedback(); });
      $('#no').addEventListener('click', () => openSheet(`<h2 class="h2">What looks off?</h2><p class="small" style="margin:6px 0 16px">We’ll switch you to a closer shade.</p>
        <div class="chips">${['Too light', 'Too dark', 'Too orange', 'Too ashy', 'Too red'].map((r) => `<button class="chip" data-r="${r}">${r}</button>`).join('')}</div>`,
      (sheet) => $$('[data-r]', sheet).forEach((b) => b.addEventListener('click', () => {
        const cur = all[T.idx], r = b.dataset.r;
        const ok = { 'Too light': (s) => s.lab[0] < cur.lab[0] - 1, 'Too dark': (s) => s.lab[0] > cur.lab[0] + 1, 'Too orange': (s) => s.tone === 'cool' || s.tone === 'neutral' || s.tone === 'olive', 'Too ashy': (s) => s.tone === 'warm', 'Too red': (s) => s.tone !== 'cool' }[r];
        const next = all.filter((s) => s.idx !== cur.idx && ok(s)).sort((a, b2) => C.deltaE(cur.lab, a.lab) - C.deltaE(cur.lab, b2.lab))[0];
        closeSheet();
        if (next) { T.idx = next.idx; paint(); toast(`Noted — switched you to ${next.name}`); }
        else toast('Noted — no closer shade in this line. Try another brand.');
      }))));
    };
    paint(); feedback();
    const range = $('input[type=range]', cmp);
    range.addEventListener('input', () => { T.pos = +range.value; cmp.style.setProperty('--pos', T.pos + '%'); });
    $$('#rail .shade').forEach((b) => b.addEventListener('click', () => { T.idx = +b.dataset.i; T.vote = null; paint(); feedback(); }));
    $$('#cov .chip').forEach((b) => b.addEventListener('click', () => { T.coverage = +b.dataset.c; paint(); }));
    $$('#angles .chip').forEach((b) => b.addEventListener('click', () => { T.photo = +b.dataset.p; $$('#angles .chip').forEach((x) => x.setAttribute('aria-pressed', x === b)); paint(); }));
    $('#save').addEventListener('click', () => {
      if (S.saved.some((x) => x.pid === pid && x.idx === T.idx)) { S.saved = S.saved.filter((x) => x.pid !== pid); toast('Removed from saved'); }
      else { saveLook(p, all[T.idx], T.coverage); toast(`Saved shade ${all[T.idx].name}`); }
      persist();
      paint();
    });
    $('#buy').addEventListener('click', () => openSheet(`<h2 class="h2">Where to buy</h2>
      <p class="small" style="margin:6px 0 8px">${p.brand} ${p.name} · shade ${all[T.idx].name} · ${naira(p.price)}</p>
      <ul class="list">
        <li><span class="ico">${ic('bag')}</span><div><b>${p.brand} official store</b><span>Online · delivery across Nigeria</span></div></li>
        <li><span class="ico">${ic('bag')}</span><div><b>Authorised beauty retailers</b><span>${city() ? 'Stores near ' + city().name : 'Add your city to see nearby stores'}</span></div></li>
      </ul>
      <p class="tiny" style="margin:8px 0 16px">Retailer links are placeholders in this prototype.</p>
      <button class="btn btn-dark" id="done">Done</button>`, (sheet) => $('#done', sheet).addEventListener('click', closeSheet)));
  };

  views.saved = () => {
    app.innerHTML = `<section class="screen narrow has-nav">
      <h1 class="h1" style="margin-top:8px">Saved <em>looks</em>.</h1>
      <p class="lede" style="margin-top:8px">Kept on this device only.</p>
      <div id="list" style="margin-top:12px">${S.saved.length ? S.saved.map((s, i) => {
        const p = PRODUCTS.find((x) => x.id === s.pid);
        return `<a class="saved-item" href="#/tryon/${p.id}" style="text-decoration:none;color:inherit"><span data-thumb="${i}"></span><div style="flex:1"><div class="tiny">${p.brand}</div><b>${p.name}</b><div class="small">Shade ${s.shade} · ${naira(p.price)}</div></div><span class="pill pill-red">${s.pct}%</span></a>`;
      }).join('') : `<div class="empty"><div class="h2" style="color:var(--ink)">Nothing saved yet</div><p style="margin:8px 0 20px">Tap the heart on any foundation to keep your best shade here.</p><a class="btn btn-red btn-sm" href="${S.analysis ? '#/home' : '#/'}">${S.analysis ? 'Browse foundations' : 'Find my match'}</a></div>`}</div>
    </section>`;
    S.saved.forEach((s, i) => { const host = $(`[data-thumb="${i}"]`); if (host) host.appendChild(copyCanvas(s.thumb)); });
  };

  views.help = () => {
    const faq = [
      ['How accurate is the match?', 'It is an estimate. Phone cameras, screens and lighting all shift colour, and that shift is larger on deep skin. We show a confidence level and a ± range instead of promising a perfect match. Always swatch on your jawline in daylight before buying.'],
      ['What is ΔE?', 'Delta-E is a standard measure of how different two colours look. Under 2 is nearly invisible; 2–5 is a small difference; above 10 is obvious. We use it to show how much a shade changes your skin colour.'],
      ['How does the try-on work?', 'We find the skin on your face, separate the lighting from your skin colour, then mix the foundation pigment with your skin using a paint-mixing model (Kubelka–Munk) rather than laying a flat colour on top. Shadows and highlights are kept.'],
      ['What happens to my photos?', 'They are processed in your browser and never uploaded. Your skin profile and photos are saved only in this browser, on this device, so you can come back without redoing setup. Erase everything any time with the button below.'],
      ['The undertone looks wrong', 'Open your match profile and tap the undertone that fits you. Every recommendation updates. Retaking photos by a window, without makeup, also helps.'],
      ['Can Ewà tell me about a skin condition?', 'No. Ewà is a cosmetic tool. It does not assess, diagnose or treat any skin condition. Please see a dermatologist for skin health concerns.']
    ];
    app.innerHTML = `<section class="screen narrow ${S.analysis ? 'has-nav' : ''}">
      ${S.analysis ? '' : bar('#/', 0)}
      <h1 class="h1" style="margin-top:8px">Help & <em>honesty</em>.</h1>
      <p class="lede" style="margin-top:8px">What this tool can and can’t do.</p>
      <div style="margin-top:12px">${faq.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
      <div class="card-wash" style="margin-top:24px"><h2 class="h3">Your data</h2><p class="small" style="margin:4px 0 14px">Erase your photos, skin profile and saved looks from this device.</p>
        <button class="btn btn-dark" id="wipe">${ic('trash')} Delete my data</button></div>
    </section>`;
    $('#wipe').addEventListener('click', () => { stopCam(); S = fresh(); try { localStorage.removeItem(KEY); } catch (e) {} T = null; cap = { step: 0, pending: null, pendingDemo: false, q: null }; go('#/'); toast('Photos and data erased'); });
  };

  /* ---------- router ---------- */
  const NAV = [['#/home', 'Home', 'home'], ['#/results', 'My skin', 'face'], ['#/saved', 'Saved', 'heart'], ['#/help', 'Help', 'help']];
  const route = () => {
    closeSheet();
    const [name = '', arg] = location.hash.replace(/^#\/?/, '').split('/');
    const key = name === 'catalog' ? 'home' : (name || 'welcome');
    if (key === 'welcome' && S.analysis) return go('#/home');
    persist();
    if (key !== 'capture') stopCam();
    const needsAnalysis = ['results', 'home', 'tryon'].includes(key);
    if (needsAnalysis && !S.analysis) return go('#/');
    if (['profile', 'tips', 'capture'].includes(key) && !S.consent) return go('#/consent');
    if (key === 'capture') cap = { step: 0, pending: null, pendingDemo: false, q: null };
    const showNav = !!S.analysis && ['results', 'home', 'saved', 'help', 'tryon'].includes(key);
    nav.classList.toggle('desk-only', key === 'tryon');
    nav.hidden = !showNav;
    if (showNav) nav.innerHTML = `<a class="brand nav-brand" href="#/home"><i></i>Ewà</a><div class="nav-links">${NAV.map(([h, l, i]) => `<a href="${h}" ${h === "#/" + key ? 'aria-current="page"' : ""}>${ic(i)}${l}</a>`).join("")}</div>`;
    (views[key] || views.welcome)(arg);
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', route);
  restore().then(() => { if (S.analysis && location.hash.length < 3) go("#/home"); else route(); });
})();
