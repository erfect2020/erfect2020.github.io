'use strict';
/* Comparison with fusion baselines (panels from Figures 4, 10 and 11)
   and the reliability examples from Figure 9. No inference runs here. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', String(b === on)));

  /* ---------- Against existing fusion ---------- */
  const methods = [
    ['vis', 'Visible', 'input'], ['ir', 'Infrared', 'input'],
    ['cddfuse', 'CDDFuse'], ['dcevo', 'DCEvo'], ['lutfuse', 'LUT-Fuse'], ['controlfusion', 'ControlFusion'],
    ['denoif', 'Deno-IF'], ['dpofusion', 'DPOFusion'], ['isfuse', 'ISFuse']
  ];
  const outputs = {xcv: 'TeXIR · XC<sub>v</sub>', obs: 'TeXIR · Obs', day: 'TeXIR · Day'};
  const outNotes = {
    xcv: 'XC<sub>v</sub> pairs the fused structure with the visible colors. It is deterministic, so it is the most direct comparison with a fused image.',
    obs: 'Obs asks a frozen image editor to keep the content of the fused state under the observed lighting. Generated details can differ from the inputs.',
    day: 'Day renders the same fused state in daylight. It changes appearance on purpose and can change fine details.'
  };
  const ext = {vis: 'png', ir: 'png'};
  const scenes = [
    {id: 'rs0766', set: 'RoadScene', n: '0766', title: 'Mission at night', aspect: [562, 248], fig: 'Figure 4', page: 8,
     note: 'Infrared sees the sky, palms and agaves as bright. Most baselines carry that brightness into the result and the night scene turns pale. TeXIR keeps infrared shapes in the structure but leaves the lighting to the readout.'},
    {id: 'ms0564', set: 'MSRS', n: '0564', title: 'Pedestrian on a dark street', aspect: [640, 480], fig: 'Figure 4', page: 8,
     note: 'The visible camera barely records the pedestrian; infrared shows them clearly. Some baselines brighten the whole street with infrared texture, as DPOFusion does here. TeXIR keeps the pedestrian in every readout.'},
    {id: 'rs0688', set: 'RoadScene', n: '0688', title: 'Pickup truck in daylight', aspect: [486, 319], fig: 'Figure 11', page: 23,
     note: 'The visible image is already well exposed. Baselines whiten the truck and streak the sky with infrared texture. Compare the license plate and the roadside.'},
    {id: 'ms0568', set: 'MSRS', n: '0568', title: 'Two pedestrians at night', aspect: [640, 480], fig: 'Figure 10', page: 22,
     note: 'Infrared outlines both people. Baselines keep them but add a thermal glow to skin and clothing. Compare the jackets and the cone on the left.'}
  ];
  const root = $('#comparison');
  if (root) {
    const cmp = $('#cmp'), slider = $('#cmp-position'), left = $('#cmp-left'), right = $('#cmp-right');
    let scene = 0, side = 'cddfuse', out = 'obs';
    const file = (sc, key) => {
      if (sc.id === 'rs0688') {
        if (key === 'xcv' || key === 'obs' || key === 'day') return 'media/688-' + key + '.png';
        if (key === 'vis' || key === 'ir') return 'media/cmp/rs0688/' + key + '.jpg';
      }
      return 'media/cmp/' + sc.id + '/' + key + '.png';
    };
    const thumb = (sc, key) => 'media/cmp/' + sc.id + '/t-' + key + '.webp';
    const nameOf = key => (methods.find(m => m[0] === key) || [key, key])[1];

    const sceneBox = $('.cmp-scenes', root), strip = $('.cmp-strip', root);
    scenes.forEach((sc, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.cmpScene = i;
      b.innerHTML = '<img alt="" loading="lazy" src="' + thumb(sc, 'vis') + '"><b>' + sc.set + ' ' + sc.n + '</b>' + sc.title;
      b.onclick = () => { scene = i; build(); };
      sceneBox.append(b);
    });
    methods.forEach(([key, name, kind]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.cmpSide = key;
      if (kind) b.classList.add('is-input');
      b.innerHTML = '<img alt="" loading="lazy"><span>' + name + '</span>';
      b.onclick = () => { side = key; build(); };
      strip.append(b);
    });
    function split() {
      const v = +slider.value;
      cmp.style.setProperty('--split', v + '%');
      $('#cmp-tag-left').style.opacity = v < 18 ? 0 : 1;
      $('#cmp-tag-right').style.opacity = v > 82 ? 0 : 1;
      slider.setAttribute('aria-valuetext', v + '% ' + nameOf(side) + ', ' + (100 - v) + '% TeXIR ' + out);
    }
    function build() {
      const sc = scenes[scene];
      cmp.style.aspectRatio = sc.aspect[0] + ' / ' + sc.aspect[1];
      left.src = file(sc, side); left.alt = sc.set + ' ' + sc.n + ', ' + nameOf(side);
      right.src = file(sc, out); right.alt = sc.set + ' ' + sc.n + ', TeXIR ' + out;
      $('#cmp-tag-left').textContent = nameOf(side);
      $('#cmp-tag-right').innerHTML = outputs[out];
      $('#cmp-where').textContent = sc.set + ' ' + sc.n;
      $('#cmp-title-scene').textContent = sc.title;
      $('#cmp-note').textContent = sc.note;
      $('#cmp-out').innerHTML = outNotes[out];
      const src = $('#cmp-source');
      src.textContent = 'Paper, ' + sc.fig;
      press($$('[data-cmp-scene]', root), $('[data-cmp-scene="' + scene + '"]', root));
      press($$('[data-cmp-side]', root), $('[data-cmp-side="' + side + '"]', root));
      press($$('[data-cmp-out]', root), $('[data-cmp-out="' + out + '"]', root));
      $$('[data-cmp-side]', root).forEach(b => { $('img', b).src = thumb(sc, b.dataset.cmpSide); });
      split();
    }
    slider.oninput = split;
    $$('[data-cmp-out]', root).forEach(b => b.onclick = () => { out = b.dataset.cmpOut; build(); });
    build();
  }

  /* ---------- Local reliability examples (Figure 9) ---------- */
  const rel = {
    bloom: ['Synthetic light bloom, pretraining scene. Where the bloom washes out visible edges the preference turns toward infrared; elsewhere visible structure is preferred.',
      'Street with a bright light bloom'],
    tower: ['FMB 0155, not used in fine-tuning. Visible structure is preferred around the illuminated tower and the lit street; infrared takes over in the dark sky.',
      'Night avenue with an illuminated tower'],
    pedestrian: ['FMB 0009, used in fine-tuning. In this dark scene infrared is preferred almost everywhere, including around the pedestrian at the lower right.',
      'Dark crossing with a pedestrian']
  };
  const demo = $('#rel-demo');
  if (demo) {
    const show = key => {
      for (const k of ['vis', 'ir', 'pref']) {
        const img = $('#rel-' + k);
        img.src = 'figures/rel-' + key + '-' + (k === 'pref' ? 'preference' : k) + '.png';
      }
      $('#rel-vis').alt = rel[key][1] + ', visible';
      $('#rel-ir').alt = rel[key][1] + ', infrared';
      $('#rel-pref').alt = 'Structure preference map: blue favors visible, orange favors infrared';
      press($$('[data-rel]', demo), $('[data-rel="' + key + '"]', demo));
      if (!demo.hidden) {
        const cap = $('#map-caption');
        cap.textContent = rel[key][0] + ' Preference is the infrared share of the two structure reliabilities; colors saturate outside 0.4\u20130.6. ';
        const a = document.createElement('a');
        a.href = $('#paper-link').href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Paper, Figure 9';
        cap.append(a);
      }
      demo.dataset.current = key;
    };
    $$('[data-rel]', demo).forEach(b => b.onclick = () => show(b.dataset.rel));
    window.texirShowReliability = () => show(demo.dataset.current || 'bloom');
    show('bloom');
  }
})();
