'use strict';
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Fusion: a lens that follows the pointer, a finger or the arrow keys */
  const lens = $('.lens');
  if (lens) {
    let x = 71, y = 55, drift = 0;
    const put = (nx, ny) => {
      x = clamp(nx, 0, 100); y = clamp(ny, 0, 100);
      lens.style.setProperty('--x', x + '%');
      lens.style.setProperty('--y', y + '%');
    };
    const stop = () => { cancelAnimationFrame(drift); drift = 0; };
    const follow = e => {
      stop();
      const b = lens.getBoundingClientRect();
      put((e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100);
    };
    lens.addEventListener('pointermove', follow);
    lens.addEventListener('pointerdown', follow);
    lens.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
      if (!step) return;
      e.preventDefault(); stop(); put(x + step[0], y + step[1]);
    });
    const tag = $('[data-lens-tag]');
    for (const r of $$('input[name=lens]')) r.addEventListener('change', () => {
      lens.dataset.view = r.value;
      tag.textContent = 'In the lens: ' + (r.value === 'fused' ? 'fused' : 'infrared');
    });

    /* One slow pass across the steps, once the photos are in and the figure is on screen, to show that it moves */
    if (!calm && 'IntersectionObserver' in window) {
      const seen = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        const t0 = performance.now(), T = 2400;
        const go = now => {
          const t = clamp((now - t0) / T, 0, 1), k = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
          put(27 + 44 * k, 57 - 2 * k);
          drift = t < 1 ? requestAnimationFrame(go) : 0;
        };
        put(27, 57);
        drift = requestAnimationFrame(go);
      }, { threshold: .55 });
      Promise.all($$('img', lens).map(i => i.decode())).then(() => seen.observe(lens), () => {});
    }
  }

  /* Deblurring: cross-fade through the frames of the paper's figure */
  const focus = $('#focus');
  if (focus) {
    const frames = $$('.sharpen img'), marks = $$('.focus li');
    const names = ['Blurry input', 'N = 4', 'N = 3', 'N = 2', 'N = 1', 'Ground truth'];
    const show = () => {
      const v = +focus.value, near = Math.round(v);
      frames.forEach((f, i) => { if (i) f.style.setProperty('--o', clamp(v - i + 1, 0, 1)); });
      marks.forEach((m, i) => i === near ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current'));
      focus.setAttribute('aria-valuetext', names[near]);
    };
    focus.addEventListener('input', show);
    show();
  }

  /* Denoising: wipe between input and output */
  const wipe = $('#wipe');
  if (wipe) {
    const show = () => wipe.closest('.wipe').style.setProperty('--p', wipe.value + '%');
    wipe.addEventListener('input', show);
    show();
  }

  /* Paper figures open at full size; without script the link opens the image */
  const viewer = $('.viewer');
  if (viewer && viewer.showModal) {
    const img = $('img', viewer), title = $('h2', viewer);
    for (const a of $$('.thumb')) a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      title.textContent = a.dataset.title;
      img.src = a.getAttribute('href');
      img.alt = 'Figure from the ' + a.dataset.title + ' paper';
      viewer.showModal();
    });
    $('button', viewer).addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('close', () => img.removeAttribute('src'));
  }

  /* Copy email addresses */
  if (navigator.clipboard) {
    for (const copy of $$('.copy')) {
      let timer = 0;
      copy.hidden = false;
      copy.addEventListener('click', async () => {
        clearTimeout(timer);
        try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; }
        catch { copy.textContent = 'Select it'; }
        timer = setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
      });
    }
  }
}
