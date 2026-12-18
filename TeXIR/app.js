'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const press = (buttons, selected) => buttons.forEach(b => b.setAttribute('aria-pressed', String(b === selected)));

/* Top bar: docked border, current section, mobile menu */
const bar = $('#topbar');
const navLinks = $$('#menu a');
const navTargets = navLinks.map(a => $(a.hash));
function followScroll() {
  bar.classList.toggle('docked', scrollY > 24);
  let i = navTargets.findLastIndex(el => el.getBoundingClientRect().top <= innerHeight * .35);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = navLinks.length - 1;
  navLinks.forEach((a, n) => n === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
}
followScroll();
addEventListener('scroll', followScroll, {passive: true});
addEventListener('resize', followScroll);
const menu = open => { bar.classList.toggle('open', open); $('#menu-toggle').setAttribute('aria-expanded', String(open)); };
$('#menu-toggle').onclick = e => { e.stopPropagation(); menu(!bar.classList.contains('open')); };
document.addEventListener('click', e => { if (!e.target.closest('#menu-toggle')) menu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

/* Concept artwork view */
const art = $('#art');
for (const b of $$('[data-mode]')) b.onclick = () => { press($$('[data-mode]'), b); art.dataset.show = b.dataset.mode; };

/* Dialogs */
const film = $('#film'), video = $('video', film);
for (const b of $$('[data-film]')) b.onclick = () => { film.showModal(); video.currentTime = 0; video.play().catch(() => video.focus()); };
film.onclose = () => video.pause();
for (const d of $$('dialog')) {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  const x = $('.dismiss', d); if (x) x.onclick = () => d.close();
}
const figbox = $('#figbox');
for (const b of $$('[data-fig]')) b.onclick = () => {
  const img = $('img', figbox);
  img.src = b.dataset.fig; img.alt = $('img', b)?.alt || b.dataset.cap;
  figbox.setAttribute('aria-label', b.dataset.cap);
  figbox.showModal();
};

/* Readout explorer */
const scenes = [
  ['558', 'MSRS', 'Two pedestrians and a parked car'],
  ['584', 'MSRS', 'People crossing a dark street'],
  ['688', 'RoadScene', 'Pickup truck and a cyclist'],
  ['0060', 'FMB', 'People on the steps'],
  ['0176', 'FMB', 'Traffic below an overpass'],
  ['0120', 'FMB', 'High-rise buildings along an avenue']
];
const modes = {
  tex: ['TeX', 'Region hue', 'det', 'Hue separates regions, saturation encodes relative thermal response, and brightness carries structure. The colors are symbolic.'],
  xcv: ['XC<sub>v</sub>', 'Visible color', 'det', 'The fused structure carries the original visible colors. This view needs neither a region model nor an image generator.'],
  xcf: ['XC<sub>f</sub>', 'Completed color', 'det', 'The same structure with colors completed from reliable regions. Compare the clothing and the road surface with the visible-color view.'],
  obs: ['Obs', 'Observed light', 'gen', 'A frozen image editor uses the visible illumination and a blend of the two color views to render the scene under the observed lighting.'],
  day: ['Day', 'Daylight', 'gen', 'A frozen image editor takes the two color views and a daylight instruction. The result imagines the scene in daylight and may change details.']
};
const names = {vis: 'Visible', ir: 'Infrared', tex: 'TeX', xcv: 'XCv', xcf: 'XCf', obs: 'Obs', day: 'Day'};
let scene = 0, ref = 'vis', mode = 'day';
const full = (id, k) => 'media/' + id + '-' + k + '.png';
const thumb = (id, k) => 'media/thumbs/' + id + '-' + k + '.webp';
const compare = $('#compare'), slider = $('#position');
const zoom = $('#zoom'), zScene = $('#zoom-scene'), zLeft = $('#zoom-left'), zRight = $('#zoom-right');

for (const k of ['vis', 'ir', 'obs']) zLeft.add(new Option(names[k], k));
for (const k of Object.keys(modes)) zRight.add(new Option(names[k], k));
zScene.onchange = () => { scene = +zScene.value; rebuild(); };
zLeft.onchange = () => { ref = zLeft.value; rebuild(); };
zRight.onchange = () => { mode = zRight.value; rebuild(); };

function split() {
  const v = +slider.value;
  compare.style.setProperty('--split', v + '%');
  $('.tag-left', compare).style.opacity = v < 16 ? 0 : 1;
  $('.tag-right', compare).style.opacity = v > 84 ? 0 : 1;
  slider.setAttribute('aria-valuetext', v + '% ' + names[ref] + ', ' + (100 - v) + '% ' + names[mode]);
}
slider.oninput = split;

function rebuild() {
  const [id, set, title] = scenes[scene];
  if (mode === ref) ref = 'vis';
  if (slider.value === '100' || slider.value === '0') slider.value = 50;
  for (const [sel, key] of [['#before', ref], ['#after', mode]]) {
    const img = $(sel);
    img.src = full(id, key);
    img.alt = title + ', ' + set + ' ' + id + ', ' + names[key];
  }
  zScene.value = String(scene); zLeft.value = ref; zRight.value = mode;
  zLeft.querySelector('option[value="obs"]').disabled = mode === 'obs';
  $('.tag-left', compare).textContent = names[ref];
  $('.tag-right', compare).innerHTML = modes[mode][0];
  $('#original').href = full(id, mode);
  $('#readout-text').innerHTML = '<strong>' + modes[mode][0] + '.</strong> ' + modes[mode][3];
  press($$('[data-ref]'), $('[data-ref="' + ref + '"]'));
  $('[data-ref="obs"]').disabled = mode === 'obs';
  press($$('[data-view]'), $('[data-view="' + mode + '"]'));
  press($$('[data-scene]'), $('[data-scene="' + scene + '"]'));
  for (const b of $$('[data-view]')) $('img', b).src = thumb(id, b.dataset.view);
  split();
}
for (const b of $$('[data-ref]')) b.onclick = () => { ref = b.dataset.ref; rebuild(); };
for (const [key, [label, sub, group]] of Object.entries(modes)) {
  const b = document.createElement('button');
  b.dataset.view = key;
  b.innerHTML = '<img alt="" loading="lazy"><b>' + label + '</b><small>' + sub + '</small>';
  b.setAttribute('aria-label', names[key] + ', ' + sub);
  b.onclick = () => { mode = key; rebuild(); };
  $('.modes[data-group="' + group + '"]').append(b);
}
scenes.forEach(([id, set, desc], n) => {
  zScene.add(new Option(set + ' ' + id, n));
  const b = document.createElement('button');
  b.dataset.scene = n;
  b.innerHTML = '<img alt="" loading="lazy" src="' + thumb(id, 'vis') + '"><b>' + set + ' ' + id + '</b>' + desc;
  b.onclick = () => { scene = n; rebuild(); };
  $('.scenes').append(b);
});
rebuild();
for (const b of $$('[data-show-view]')) {
  b.addEventListener('click', () => {
    scene = scenes.findIndex(([id]) => id === (b.dataset.scene || '558'));
    ref = 'vis';
    mode = b.dataset.showView;
    slider.value = 46;
    rebuild();
    $('#readouts').scrollIntoView({block:'start'});
    slider.focus({preventScroll:true});
  });
}

const enlarge = $('#enlarge');
zoom.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (/^[1-5]$/.test(e.key)) { e.preventDefault(); mode = Object.keys(modes)[+e.key - 1]; rebuild(); slider.focus(); }
});
enlarge.onclick = () => {
  if (zoom.open) return zoom.close();
  zoom.prepend(compare);
  $('use', enlarge).setAttribute('href', '#i-close');
  enlarge.setAttribute('aria-label', 'Close enlarged comparison');
  zoom.showModal();
  slider.focus();
};
zoom.onclose = () => {
  $('#stage').prepend(compare);
  $('use', enlarge).setAttribute('href', '#i-expand');
  enlarge.setAttribute('aria-label', 'Enlarge comparison');
  enlarge.focus({preventScroll: true});
};

/* Two paths through the same pixels. These numbers are illustrative. */
const toggle = $('#route-toggle');
function paths(aligned) {
  toggle.setAttribute('aria-pressed', String(aligned));
  toggle.textContent = aligned ? 'Show conflict' : 'Align paths';
  $('#route-v').textContent = aligned ? '+2' : '+3';
  $('#route-i').textContent = aligned ? '+3' : '+2';
  $('#sum-v').textContent = aligned ? '2 + 2 = 4' : '2 + 3 = 5';
  $('#sum-i').textContent = aligned ? '1 + 3 = 4' : '1 + 2 = 3';
  $('#route-note').textContent = aligned ? 'Both paths now give the same change in brightness.' : 'The two routes disagree by 2 brightness units.';
}
toggle.onclick = () => paths(toggle.getAttribute('aria-pressed') !== 'true');
/* Method maps */
const maps = [
  [['rx', 'Visible structure'], ['rc', 'Visible color'], 'rs', 'Warm colors indicate higher confidence. Both maps use the same linear scale.'],
  [['w0', 'Initial preference'], ['ws', 'Refined preference'], 'wc', 'Both maps use one nonlinear scale to reveal small changes in the infrared share.'],
  [['0060-obs', 'Observed light'], ['0060-day', 'Daylight'], null, 'Two generative readouts from the same FMB scene state. Watch the group on the stairs as the illumination changes.']
];
for (const b of $$('[data-step]')) b.onclick = () => {
  const d = maps[b.dataset.step];
  $('.route-demo').hidden = b.dataset.step !== '1';
  paths(false);
  press($$('[data-step]'), b);
  [0, 1].forEach(i => {
    const img = $('#map' + (i + 1));
    img.src = 'media/' + d[i][0] + '.png';
    img.alt = d[i][1];
    img.nextElementSibling.textContent = d[i][1];
  });
  const scale = $('#scale');
  scale.hidden = !d[2];
  if (d[2]) { scale.src = 'media/' + d[2] + '.png'; scale.alt = d[2] === 'rs' ? 'Shared linear scale from 0.594 to 0.793' : 'Shared nonlinear scale from 0 to 1'; }
  $('#map-caption').textContent = d[3];
  const relDemo = $('#rel-demo'), first = b.dataset.step === '0';
  if (relDemo) {
    relDemo.hidden = !first;
    $('.map-pair').hidden = first;
    if (first) { $('#scale').hidden = true; if (window.texirShowReliability) window.texirShowReliability(); }
  }
};
$('[data-step="0"]').click();

/* Same editor, different inputs */
function priorView() {
  const id = $('[data-prior][aria-pressed="true"]').dataset.prior;
  const inputs = $('#inputs').checked;
  for (const [slot, method] of [['#base-images', $('#competitor').value], ['#our-images', 'TeXIR']]) {
    const ours = method === 'TeXIR';
    const flow = $(ours ? '#our-flow' : '#base-flow');
    flow.hidden = inputs;
    flow.innerHTML = '<div class="input-strip">' + ['input_1',ours ? 'input_2' : 'input_1'].map(f =>
      '<img loading="lazy" alt="" src="media/prior-' + id + '-' + method + '-' + f + '.png">').join('') +
      '</div><span>' + (ours ? 'Two distinct views' : 'Same image twice') + '</span><span class="arrow">→</span><b>Qwen</b>';
    const files = inputs ? ['input_1', method === 'TeXIR' ? 'input_2' : 'input_1'] : ['output'];
    $(slot).replaceChildren(...files.map((file, i) => {
      const a = document.createElement('a'), img = new Image();
      a.href = 'media/prior-' + id + '-' + method + '-' + file + '.png';
      a.target = '_blank'; a.rel = 'noopener';
      img.alt = method + (inputs ? ' editor input ' + (i + 1) : ' result with a daylight prompt') + ', scene ' + id;
      img.loading = 'lazy'; img.src = a.href;
      a.append(img); return a;
    }));
  }
  $('#prior-note').textContent = (inputs ? 'TeXIR supplies a structure view and a color view. ' : id === '584' ? 'The earlier daylight prompt leaves much of the street dark. Compare the pedestrians on the left. ' : 'Compare the truck’s license plate and the right roadside. ') +
    'Qwen-Image-Edit-2511 · 30 steps · seed 2026 · two examples from the five-scene study.';
}
for (const b of $$('[data-prior]')) b.onclick = () => { press($$('[data-prior]'), b); priorView(); };
$('#competitor').onchange = $('#inputs').onchange = priorView;
priorView();

/* Results */
const notes = {
 FMB:'FMB · 280 image pairs',
 MSRS:'MSRS · 361 image pairs',
 RoadScene:'RoadScene · 221 image pairs',
 Segmentation:'FMB · 280 image pairs · CLIPer segmentation'
};
const measure = $('#measure');
let plotted = [];
function renderPlot() {
  const index = +measure.value, lower = dataset !== 'Segmentation' && index === 0;
  const points = plotted.map(([method,...values],i)=>({method,i,text:values[index],value:+values[index]}));
  const best = (lower ? Math.min : Math.max)(...points.map(d=>d.value));
  const seg = dataset === 'Segmentation';
  const baseVals = metrics[dataset].slice(5).map(r => +(seg ? r.filter((_, k) => k < 3 || k % 2 === 1) : r)[index + 1]);
  const bestBase = (lower ? Math.min : Math.max)(...baseVals);
  const max = seg ? 1 : Math.max(...points.map(d=>d.value), ...baseVals);
  $('#plot-bars').innerHTML = points.map(d => {
    const classes = (d.i < 5 ? 'our ' : '') + (d.value === best ? 'winner' : '');
    const label = d.method.replace('XCv','XC<sub>v</sub>').replace('XCf','XC<sub>f</sub>');
    const mark = d.i < 5 ? '<s style="left:' + (100*bestBase/max) + '%" title="Best baseline: ' + bestBase + '"></s>' : '';
    return '<div class="' + classes + '"><span>' + label + '</span><i><em style="width:' + (100*d.value/max) + '%"></em>' + mark + '</i><b>' + d.text + '</b></div>';
  }).join('');
  const leaders = points.filter(d=>d.value===best).map(d=>d.method).join(' and ');
  $('#plot-note').textContent = (lower?'Lower':'Higher') + ' is better. ' + leaders + (leaders.includes(' and ') ? ' tie for the best displayed score' : ' leads the displayed methods') +
    ' ('+points.find(d=>d.value===best).text+'). ' + 'The dark tick on each TeXIR bar marks the best of the 14 baselines (' + bestBase + '). ' + (seg?'The scale runs from 0 to 1.':'Bars start at zero. TeX (V) uses the brightness channel.');
}
measure.onchange=renderPlot;
let dataset = 'FMB';
const headRow = $('.tablewrap thead').innerHTML;
const classes = ['Road', 'Building', 'Sky', 'Car', 'Truck', 'Bus', 'Vegetation', 'Pole'];
function scores() {
  const seg = dataset === 'Segmentation', all = $('#all').checked;
  const rows = metrics[dataset].slice(0, all ? undefined : 5).map(r => seg ? r.filter((_, i) => i < 3 || i % 2 === 1) : r);
  $('.tablewrap thead').innerHTML = seg
    ? '<tr><th scope="col">Method</th>' + ['mIoU', 'mAcc', ...classes].map(n => '<th scope="col"' + (n.startsWith('m') ? '' : ' title="' + n + ' IoU"') + '>' + n + ' ↑</th>').join('') + '</tr>'
    : headRow;
  $('.tablewrap').scrollLeft = 0;
  $('#metric-note').textContent = seg ? 'Scores are fractions. The eight class columns show IoU.' : 'Lower CE is better. TeX is scored on its value channel, which equals the fused structure.';
  $('#benchmark').textContent = notes[dataset];
  const selector = seg ? 'seg' : 'image';
  if (measure.dataset.group !== selector) {
    const options = seg ? ['Mean IoU','Mean accuracy',...classes.map(name=>name+' IoU')] :
      ['Cross entropy','Visual information fidelity','Entropy','Standard deviation','Spatial frequency','Average gradient'];
    measure.replaceChildren(...options.map((name,i)=>new Option(name,i)));
    measure.value = seg ? '0' : '1';
    measure.dataset.group = selector;
  }
  plotted=rows;
  renderPlot();
  const best = rows[0].slice(1).map((_, j) => (seg || j ? Math.max : Math.min)(...rows.map(r => +r[j + 1])));
  const cols = rows[0].length;
  const html = [];
  rows.forEach(([label, ...v], r) => {
    if (r === 0) html.push('<tr class="group"><th scope="rowgroup" colspan="' + cols + '">TeXIR readouts</th></tr>');
    if (r === 5) html.push('<tr class="group"><th scope="rowgroup" colspan="' + cols + '">Baselines</th></tr>');
    const name = label === 'XCv' ? 'XC<sub>v</sub>' : label === 'XCf' ? 'XC<sub>f</sub>' : label;
    html.push('<tr class="' + (r < 5 ? 'ours' : 'other') + '"><th scope="row">' + name + '</th>' + v.map((s, j) => '<td' + (+s === best[j] ? ' class="best"' : '') + '>' + s + '</td>').join('') + '</tr>');
  });
  $('#scores').innerHTML = html.join('');
}
$('#all').onchange = scores;
for (const b of $$('[data-set]')) b.onclick = () => { dataset = b.dataset.set; press($$('[data-set]'), b); scores(); };
scores();

/* Citation */
$('#copy-citation').onclick = async () => {
  const label = $('#copy-citation span'), bib = $('#bib');
  let done = false;
  try { await navigator.clipboard.writeText(bib.textContent); done = true; }
  catch {
    const sel = getSelection(); sel.selectAllChildren(bib);
    try { done = document.execCommand('copy'); } catch {}
    if (done) sel.removeAllRanges();
  }
  label.textContent = done ? 'Copied' : 'Press Ctrl+C to copy';
  setTimeout(() => label.textContent = 'Copy', 2200);
};
