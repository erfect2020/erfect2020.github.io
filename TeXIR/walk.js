'use strict';
/* How TeXIR works — one clock drives every frame, so the page and the MP4 render are identical.
   Scene: MSRS 558 (paper Figure 5). Other scenes: Day readouts from Figures 4 and 5. No inference runs here. */
(() => {
  const walk = document.querySelector('#walk');
  if (!walk) return;
  const $ = (s, r = walk) => r.querySelector(s);
  const $$ = (s, r = walk) => [...r.querySelectorAll(s)];
  const view = $('.film-view'), stage = $('.film-stage');
  const DUR = 38, CH = [0, 6.3, 16.5, 29.0, 35.6];
  const TITLES = ['Two cameras', 'Scene state', 'Five readouts', 'Other scenes'];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = u => (u = clamp(u), u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const seg = (t, a, b) => ease((t - a) / (b - a));
  const lin = (t, a, b) => clamp((t - a) / (b - a));
  const mix = (a, b, u) => a + (b - a) * u;
  const window_ = (t, a, b, f = .35) => Math.min(lin(t, a, a + f), 1 - lin(t, b - f, b));

  /* ---------- captions ---------- */
  const CAPS = [
    [0, 'A night street, seen by two cameras. Visible light shows the street, but the two people are hard to make out.'],
    [0.9, 'Infrared sees heat instead of light. The two people stand out clearly.'],
    [3.4, 'Each camera has something the other lacks. TeXIR uses both, but not by mixing pixels.'],
    [6.3, 'First, TeXIR builds an explicit scene state from the two inputs.'],
    [7.0, '<b>Structure.</b> Each pixel takes edges from whichever camera is more reliable there; an integrability step makes those local choices agree before reconstruction.'],
    [9.4, '<b>Regions and color.</b> Regions come from the infrared image; color comes from visible pixels that can be trusted, completed within each region.'],
    [11.8, '<b>Thermal.</b> Relative heat from the infrared camera is stored as its own channel, not painted into the colors.'],
    [14.4, 'Together they form one fused state. It is built once and is not changed by what comes next.'],
    [16.5, 'A readout then decides how the fixed state should look.'],
    [17.1, '<b>TeX</b> shows the state directly: hue marks regions, saturation shows heat, brightness carries structure.'],
    [19.5, '<b>XC<sub>v</sub></b> pairs the fused structure with the visible camera&rsquo;s own colors.'],
    [21.9, '<b>XC<sub>f</sub></b> keeps the same structure and fills in color from reliable regions.'],
    [24.3, '<b>Obs</b> asks a frozen image editor to render the state under the observed night lighting.'],
    [26.7, '<b>Day</b> renders the same state in daylight. The people, bicycle and car stay in place; generated details can still differ.'],
    [29.0, 'Other scenes, same idea: build the state once, then choose the light. These Day readouts appear in the paper&rsquo;s Figures 4 and 5.'],
    [35.6, '']
  ];
  const READ = [['tex', 17.1, 'TeX'], ['xcv', 19.5, 'XC<sub>v</sub>'], ['xcf', 21.9, 'XC<sub>f</sub>'], ['obs', 24.3, 'Obs'], ['day', 26.7, 'Day']];
  const src = k => 'media/558-' + k + '.png';

  /* ---------- elements ---------- */
  const head = $('.f-head'), brand = $('.f-brand'), num = $('.f-num'), title = $('.f-title');
  const main = $('#f-main'), mainTagL = $('.f-tag-l', main), mainTagR = $('.f-tag-r', main), bracket = $('.f-bracket', main);
  const cardV = $('#f-vis'), cardI = $('#f-ir');
  const links = $('#f-links'), stack = $('#f-stack');
  const layers = $$('.f-layer[data-l]', stack), top = $('.f-top', stack);
  const labs = $$('.f-lab'), tag = $('.f-state-tag'), note = $('.f-note');
  const chips = $('#f-chips'), chipBtns = $$('#f-chips button');
  const out = $('#f-out'), outA = $('.f-a', out), outB = $('.f-b', out), outTag = $('#f-out-tag');
  const tri = $('#f-tri'), panes = $$('.f-pane', tri), end = $('#f-end');
  const cap = $('#f-cap'), capOut = document.querySelector('#walk-copy');
  const seek = document.querySelector('#walk-seek'), play = document.querySelector('#walk-play');
  const reset = document.querySelector('#walk-reset'), timeEl = document.querySelector('#walk-time');
  const chapterBtns = [...document.querySelectorAll('[data-chapter]')];
  const compare = document.querySelector('#walk-compare');

  const place = (el, x, y, s = 1, o = 1) => { el.style.transform = `translate(${x}px,${y}px) scale(${s})`; el.style.opacity = o; el.style.visibility = o <= 0.001 ? 'hidden' : 'visible'; };
  const show = (el, o) => { el.style.opacity = o; el.style.visibility = o <= 0.001 ? 'hidden' : 'visible'; };
  const setSrc = (img, s) => { if (img.getAttribute('src') !== s) img.setAttribute('src', s); };

  /* main frame geometry (design units) */
  const M = {x: 330, y: 70, w: 940, h: 705};
  Object.assign(main.style, {left: M.x + 'px', top: M.y + 'px', width: M.w + 'px', height: M.h + 'px'});
  Object.assign(out.style, {left: '680px', top: '96px', width: '860px', height: '645px'});
  const SLOT_V = [60, 110], SLOT_I = [60, 470], CARD_W = 360;
  /* stack: layers lie flat, viewed from above */
  const STACK = {x: 600, y: 250, s: .9}, DY = [-175, 0, 175], TL = [7.0, 9.4, 11.8];
  const flat = dy => `translateY(${dy}px) scaleY(.56) rotate(-38deg)`;
  const LAB_Y = [226, 384, 542];

  /* svg links */
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (d, color) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('stroke', color); p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; links.append(p); return p; };
  const inV = mk('M424 245 C 500 245, 500 410, 566 418', '#6C9BF2');
  const inI = mk('M424 605 C 500 605, 500 450, 566 440', '#F0954F');
  let chipLinks = [];
  function layoutChips() {
    chipLinks.forEach(p => p.remove());
    const cx = parseFloat(getComputedStyle(chips).left), cy = parseFloat(getComputedStyle(chips).top);
    chipLinks = chipBtns.map(b => {
      const y = cy + b.offsetTop + b.offsetHeight / 2, x = cx + b.offsetLeft - 6;
      return mk(`M318 445 C 330 445, ${x - 30} ${y}, ${x} ${y}`, '#2BA597');
    });
  }

  /* ---------- render ---------- */
  let T = 0;
  function render(t) {
    T = t = clamp(t, 0, DUR);
    const ch = t < CH[1] ? 0 : t < CH[2] ? 1 : t < CH[3] ? 2 : t < CH[4] ? 3 : 4;

    /* header */
    show(head, ch < 4 ? 1 : 0); show(brand, ch < 4 ? 1 : 0);
    if (ch < 4) { num.textContent = ch + 1; title.textContent = TITLES[ch]; }

    /* chapter 1: reveal infrared over visible */
    const w = seg(t, 0.9, 3.1) * 100;
    main.style.setProperty('--w', w + '%');
    main.style.setProperty('--so', w > 0 && w < 100 ? 1 : 0);
    mainTagL.textContent = 'Infrared'; mainTagR.textContent = 'Visible';
    show(mainTagL, clamp((w - 14) / 6)); show(mainTagR, clamp((86 - w) / 6));
    const br = seg(t, 3.2, 3.6) * (1 - lin(t, 4.0, 4.25));
    bracket.style.opacity = br; bracket.style.transform = `scale(${mix(1.25, 1, seg(t, 3.2, 3.6))})`;
    show(main, t < 4.2 ? 1 : 0);

    /* input cards */
    const s0 = M.w / CARD_W, u = seg(t, 4.2, 5.8);
    const cardsOut = 1 - lin(t, 16.2, 16.7);
    const on = t >= 4.2 ? cardsOut : 0;
    place(cardV, mix(M.x, SLOT_V[0], u), mix(M.y, SLOT_V[1], u), mix(s0, 1, u), on);
    place(cardI, mix(M.x, SLOT_I[0], u), mix(M.y, SLOT_I[1], u), mix(s0, 1, u), on);
    $$('span', cardV).concat($$('span', cardI)).forEach(sp => sp.style.opacity = lin(t, 5.4, 5.8));

    /* links into the state */
    const draw = seg(t, 6.3, 7.1), linkO = 1 - lin(t, 14.4, 14.9);
    [inV, inI].forEach(p => { p.style.strokeDashoffset = 1 - draw; p.style.opacity = t >= 6.3 ? linkO : 0; });

    /* exploded layers, collapse, then shrink to the left */
    const collapse = seg(t, 14.4, 15.4);
    const shrink = seg(t, 16.3, 17.1);
    const sS = mix(STACK.s, .42, shrink);
    const sx = mix(STACK.x, 175 - 260 * .42, shrink), sy = mix(STACK.y, 440 - 195 * .42, shrink);
    stack.style.transform = `translate(${sx}px,${sy}px) scale(${sS})`;
    const stackO = 1 - lin(t, 28.8, 29.2);
    show(stack, t >= 6.9 ? stackO : 0);
    layers.forEach((el, k) => {
      const a = seg(t, TL[k], TL[k] + .7);
      const dy = mix(DY[k] + 70, DY[k], a) * (1 - collapse);
      el.style.transform = flat(dy);
      const focus = t < 14.4 ? (t >= TL[k] && (k === 2 || t < TL[k + 1]) ? 1 : .55) : 1;
      el.style.opacity = a * focus;
      el.style.zIndex = 3 - k;
    });
    top.style.transform = flat(0); top.style.zIndex = 5;
    show(top, seg(t, 15.0, 15.6));
    labs.forEach((el, k) => {
      const o = seg(t, TL[k] + .2, TL[k] + .8) * (1 - lin(t, 14.4, 14.9));
      el.style.top = LAB_Y[k] + 'px';
      el.style.borderLeftColor = t >= TL[k] && (k === 2 || t < TL[k + 1]) && t < 14.4 ? '#2BA597' : '#33465f';
      show(el, o);
    });
    show(note, seg(t, 7.2, 7.8) * (1 - lin(t, 14.4, 14.9)));
    const tagIn = seg(t, 15.4, 15.9);
    const tx = mix(700, 52, shrink), ty = mix(640, 548, shrink), ts = mix(1, .72, shrink);
    place(tag, tx, ty, ts, tagIn * stackO);

    /* chapter 3: readouts */
    const c3 = seg(t, 16.6, 17.2) * (1 - lin(t, 28.8, 29.2));
    show(chips, c3);
    chips.style.transform = `translateX(${mix(-20, 0, seg(t, 16.6, 17.2))}px)`;
    let idx = -1;
    READ.forEach(([, at], k) => { if (t >= at) idx = k; });
    chipBtns.forEach((b, k) => b.classList.toggle('on', k === idx));
    chipLinks.forEach((p, k) => {
      p.style.strokeDashoffset = 1 - seg(t, 16.8, 17.4);
      p.style.opacity = c3 * (k === idx ? 1 : .28);
      p.style.strokeWidth = k === idx ? 3.5 : 2;
    });
    show(out, c3);
    if (idx < 0) { setSrc(outA, 'media/558-vis.png'); setSrc(outB, src('tex')); out.style.setProperty('--w', '0%'); out.style.setProperty('--so', 0); outTag.innerHTML = 'Visible'; }
    else {
      setSrc(outA, idx ? src(READ[idx - 1][0]) : 'media/558-vis.png');
      setSrc(outB, src(READ[idx][0]));
      const ww = seg(t, READ[idx][1], READ[idx][1] + 1.0) * 100;
      out.style.setProperty('--w', ww + '%'); out.style.setProperty('--so', ww > 0 && ww < 100 ? 1 : 0);
      outTag.innerHTML = 'TeXIR &middot; ' + READ[idx][2];
    }

    /* chapter 4: other scenes */
    show(tri, seg(t, 29.2, 29.7) * (1 - lin(t, 35.4, 35.8)));
    tri.style.top = '235px';
    panes.forEach((p, k) => {
      const ww = seg(t, 29.9 + 1.4 * k, 31.1 + 1.4 * k) * 100;
      const f = $('.f-frame', p);
      f.style.setProperty('--w', ww + '%'); f.style.setProperty('--so', ww > 0 && ww < 100 ? 1 : 0);
      $('span', p).textContent = p.dataset.label + (ww >= 100 ? ' · Day' : ww > 0 ? '' : ' · Visible');
    });

    /* end card */
    show(end, seg(t, 35.6, 36.2));

    /* caption */
    let ci = 0; CAPS.forEach(([at], k) => { if (t >= at) ci = k; });
    const html = CAPS[ci][1];
    if (cap.dataset.i !== String(ci)) { cap.innerHTML = html; cap.dataset.i = ci; if (capOut) capOut.innerHTML = html; }
    cap.style.opacity = lin(t, CAPS[ci][0], CAPS[ci][0] + .3) * (ch < 4 ? 1 : 0);

    /* controls */
    if (document.activeElement !== seek) seek.value = t;
    timeEl.textContent = '0:' + String(Math.floor(t)).padStart(2, '0');
    chapterBtns.forEach((b, k) => k === Math.min(ch, 3) ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    if (compare) {
      const k = ch === 2 && idx >= 0 ? READ[idx][0] : 'day';
      compare.dataset.showView = k;
    }
  }

  panes.forEach(p => { p.dataset.label = $('span', p).textContent; });

  /* ---------- scaling ---------- */
  const fit = () => { stage.style.setProperty('--k', view.clientWidth / 1600); };
  new ResizeObserver(fit).observe(view);
  fit();

  /* ---------- playback ---------- */
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false, last = 0, raf = 0, started = false, inView = false;
  const setPlaying = v => {
    playing = v; walk.classList.toggle('playing', v);
    play.setAttribute('aria-label', v ? 'Pause animation' : T >= DUR ? 'Replay animation' : 'Play animation');
    play.title = play.getAttribute('aria-label');
    cancelAnimationFrame(raf);
    if (v) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  function tick(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    render(T + dt);
    if (T >= DUR) { setPlaying(false); return; }
    if (playing) raf = requestAnimationFrame(tick);
  }
  play.onclick = () => { if (T >= DUR) render(0); setPlaying(!playing); };
  reset.onclick = () => { render(0); setPlaying(true); };
  seek.addEventListener('input', () => { render(+seek.value); });
  seek.addEventListener('pointerdown', () => setPlaying(false));
  chapterBtns.forEach((b, k) => b.onclick = () => { render(CH[k] + .01); if (!motion.matches) setPlaying(true); });
  $$('[data-seek]').forEach(b => b.onclick = () => { setPlaying(false); render(+b.dataset.seek + 1.15); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
  new IntersectionObserver(es => es.forEach(e => {
    inView = e.isIntersecting;
    if (!inView) { if (playing) setPlaying(false); return; }
    if (!started && !motion.matches) { started = true; setPlaying(true); }
  }), {threshold: .45}).observe(view);

  /* preload every frame image so seeking never shows a blank */
  const preload = ['vis', 'ir', 'tex', 'xcv', 'xcf', 'obs', 'day'].map(k => { const i = new Image(); i.src = src(k); return i; });

  layoutChips();
  render(motion.matches ? 27.8 : 0);
  window.texirWalk = {render, duration: DUR, chapters: CH,
    ready: () => Promise.all([...stage.querySelectorAll('img'), ...preload].map(i => i.decode().catch(() => {})))};
})();
