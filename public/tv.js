const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const main = $('#main'), bar = $('#bar'), panel = $('#panel');
let S = null, key = '', timers = [], world = null, frame = 0, lastLocked = '', lastSec = 0, blinked = -1, wasPaused = false, turning = false;
const later = (f, ms) => timers.push(setTimeout(f, ms));
const host = (action, body = {}) => fetch('api/host/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(poll);
fetch('vendor/world.json').then(r => r.json()).then(w => { world = w; });
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const letter = i => 'ABCDEF'[i];
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const rank = t => 1 + S.teams.filter(x => x.score > t.score).length;

let polling = false;
async function poll() {
  if (polling) return; polling = true;
  try {
    const r = await fetch('api/tv', { cache: 'no-store' });
    if (r.ok) { S = await r.json(); render(); }
  } catch { /* the server will be back */ }
  polling = false;
}
setInterval(poll, 400); poll();
let step = null; // what space does during the ending

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function render() {
  if (turning) return;
  if (S.key === key) return refresh();
  const first = !key;
  key = S.key; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(frame);
  lastLocked = ''; blinked = -1; wasPaused = false;
  const go = () => { ({ lobby, intro, question, reveal, race, final }[S.phase])(); refresh(); fit(); };
  if (first || calm || !document.startViewTransition) return go();
  turning = true;
  const vt = document.startViewTransition(go);
  vt.updateCallbackDone.catch(e => console.error(e)).finally(() => { turning = false; });
  vt.ready.catch(() => {}); vt.finished.catch(() => {});
}
// Long titles and quotes: ease the text down until it fits above the strip along the bottom.
function fit() {
  for (const [sel, room] of [['.question .right', 0], ['.intro .left', 0], ['.reveal .words', 70], ['.winner .words', 40]]) {
    const el = $(sel); if (!el) continue;
    const u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 20;
    const over = () => room ? el.getBoundingClientRect().height > el.parentElement.clientHeight - room * u : el.scrollHeight > el.clientHeight + 1;
    for (let z = 1; over() && z > .62; z -= .03) el.style.zoom = z;
  }
}
function refresh() {
  if (S.phase === 'lobby') lobbyUpdate();
  if (S.phase === 'intro') { const j = S.teams.filter(t => t.joker).map(t => t.name); $('#jokers').textContent = j.length ? `Joker played by ${and(j)}. Double points for them.` : S.round.double ? '' : 'Got a joker left? Play it now on your phone.'; }
  if (S.phase === 'question') questionUpdate();
  if (open === 'join' && panel.dataset.url !== S.joinUrl) { open = ''; showPanel('join'); }
  $('#sound').hidden = Sound.ctx.state === 'running' || S.phase === 'lobby' || triedSound;
}

function deck(cls, inner, opts = {}) {
  const r = opts.label || 118, t = r - 19, words = opts.text ? esc(opts.text) + ' \u2022 ' : '';
  const around = words ? words.repeat(Math.max(1, Math.round(2 * Math.PI * t / (words.length * 8.6)))) : '';
  return `<div class="deck ${cls}" id="${opts.id || 'deck'}"><div class="vinyl"></div><svg class="turn" viewBox="0 0 600 600" aria-hidden="true">
    <circle id="labeldisc" cx="300" cy="300" r="${r}" fill="${opts.fill || '#dcb35c'}"/>${opts.globe ? '' : `<circle cx="300" cy="300" r="${r - 6}" fill="none" stroke="#24162355" stroke-width="1.5"/>`}
    ${around ? `<path id="ring" d="M300 ${300 - t}a${t} ${t} 0 1 1 -.1 0" fill="none"/><text class="ringtext"><textPath href="#ring" textLength="${(2 * Math.PI * t - 4).toFixed(0)}" lengthAdjust="spacing">${around}</textPath></text>` : ''}
    ${inner ? '' : '<circle cx="300" cy="300" r="9" fill="#08271f"/>'}</svg>
    ${opts.arm ? '<svg class="armbox" viewBox="0 0 600 600" aria-hidden="true"><g id="arm" transform="translate(640 90) rotate(104.7)"><path d="M-40 7H350" stroke="#0005" stroke-width="13" stroke-linecap="round"/><rect x="-74" y="-17" width="44" height="34" rx="5" fill="#c79b43"/><path d="M-40 0H338" stroke="#f2ead6" stroke-width="8" stroke-linecap="round"/><path d="M322-13h44l6 7v12l-6 7h-44Z" fill="#f2ead6"/><path d="M330-13h7v26h-7Z" fill="#dcb35c"/><circle r="33" fill="#c79b43"/><circle r="25" fill="#e6c67d"/><circle r="8" fill="#241623"/></g></svg>' : ''}
  ${opts.globe ? '<canvas class="globe"></canvas>' : ''}<div class="label">${inner}</div></div>`;
}

// ---------- lobby ----------
let known = new Set();
function lobby() {
  lobbyMusic();
  main.innerHTML = `<div class="lobby"><div class="left"><h1>Needle<br>Drop</h1><p class="say">Point your phone’s camera at the code. One phone between two works well.</p><p class="url" id="url"></p><div class="joined"><p id="count"></p><div class="crowd" id="crowd"></div></div></div>${deck('slow', '<div class="qr" id="qr"></div>', { label: 178, fill: '#ffffff' })}<button id="full">Full screen <kbd>F</kbd></button></div>`;
  $('#full').onclick = e => { e.currentTarget.blur(); fullScreen(); };
  known = new Set();
}
let tune = 0;
async function lobbyMusic() {
  const list = ['music-lobby1', 'music-lobby2', 'music-lobby3'];
  Sound.stop();
  while (S.phase === 'lobby') {
    if (Sound.ctx.state !== 'running') { await new Promise(r => setTimeout(r, 500)); continue; }
    if (!await Sound.play(list[tune++ % 3], { seconds: 28.5, vol: .4, fadeIn: 1.2 })) return;
  }
}
function fullScreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
document.addEventListener('fullscreenchange', () => document.body.classList.toggle('full', !!document.fullscreenElement));
function lobbyUpdate() {
  const qr = $('#qr'), u = S.joinReady ? S.joinUrl : 'wait';
  if (qr.dataset.u !== u) { qr.dataset.u = u; qr.innerHTML = S.joinReady ? S.qr : '<p style="color:#241623;padding-top:6rem;font-weight:700">Setting up the join code…</p>'; $('#url').textContent = S.joinReady ? S.joinUrl.replace('https://', '') : ''; }
  $('#count').textContent = S.teams.length ? `${S.teams.length} ${S.teams.length === 1 ? 'team' : 'teams'} in. Press space to start.` : '';
  const c = $('#crowd'), ids = S.teams.map(t => t.id).join();
  if (c.dataset.ids !== ids) { c.dataset.ids = ids; c.innerHTML = S.teams.map(t => `<div class="${known.has(t.id) ? '' : 'new'}">${recordArt(t.look)}${esc(t.name)}</div>`).join(''); known = new Set(S.teams.map(t => t.id)); }
}

function intro() {
  Sound.stop(); later(() => Sound.effect('round'), 250);
  main.innerHTML = `<div class="intro"><div class="left"><p>Round ${S.round.number} of ${S.round.of}</p><h1>${esc(S.round.name)}</h1><p class="how">${esc(S.round.how)}</p><p class="jokers" id="jokers"></p></div>${deck('slow', '', { label: 150, text: S.round.name, fill: ['#dcb35c', '#a9d8ee', '#f2a7b5', '#a8d1a0', '#f7f1e0'][S.round.number % 5] })}</div>`;
}

// ---------- question ----------
function question() {
  const q = S.q;
  Sound.stop();
  const hear = { speak: 'Listen to the reading', reverse: 'Playing backwards', blink: 'Listen closely', four: 'Four clips, A to D' }[q.play];
  const top = q.quote ? `<p class="quote">“${esc(q.quote)}”</p><h2>${esc(q.ask)}</h2>` : q.type === 'year' ? `<h2>${esc(q.ask)}</h2><p class="bigsong">${esc(q.song.title)}</p><p class="song">${esc(q.song.artist)}</p><p>Set the year on your phone.</p>` : `<h2>${esc(q.ask)}</h2>`;
  main.innerHTML = `<div class="question">${deck(q.play === 'reverse' ? 'back' : '', '<div class="secs num" id="secs"></div>', { arm: true, globe: q.globe, text: S.round.name })}
    <div class="right"><div class="where"><span>${esc(S.round.name)}${S.round.double ? '. Double points' : ''}</span><span>${hear ? hear + '. ' : ''}Question ${S.round.question} of ${S.round.questions}</span></div>${top}${q.play === 'blink' ? '<p class="worth" id="worth"></p>' : ''}
    ${q.globe ? '<p class="song num" id="secs2"></p>' : ''}
    ${q.options ? `<div class="opts ${q.options.length > 4 || q.quote ? 'two' : ''}">${q.options.map((o, i) => `<div class="strip k${i}"><span class="key">${letter(i)}</span><span class="txt">${esc(o)}</span></div>`).join('')}</div>` : ''}</div>
    <div class="votes"><div class="status"><b id="st">Vote now</b><span id="who"></span></div><div class="row" id="row"></div></div></div>`;
  if (q.globe) { $('#secs').hidden = true; spinGlobe(); }
  for (const id of q.play === 'speak' ? ['say-' + q.media, q.media] : q.clipMedia || [q.media]) Sound.load(id).catch(() => {});
  if (q.play !== 'blink') later(playQuestion, 700);
}
function playQuestion() {
  const q = S.q; if (!q || S.phase !== 'question' || q.paused) return;
  if (q.play === 'clip') Sound.play(q.media, { ...q.cut, loop: true });
  if (q.play === 'reverse') Sound.play(q.media, { ...q.cut, reverse: true, loop: true });
  if (q.play === 'speak') Sound.speak(q.media);
  if (q.play === 'four') Sound.sequence([0, 1].flatMap(() => q.clipMedia.map((id, i) => ({ id, cut: q.clipCuts[i] }))), 7, i => $$('.opts .strip').forEach((s, n) => s.classList.toggle('playing', i >= 0 && n === i % 4)));
  if (q.play === 'blink') Sound.play(q.media, { ...q.cut, seconds: [1, 3, 8][Math.max(0, blinked)] });
}
function questionUpdate() {
  const q = S.q, d = $('#deck'), sec = Math.ceil(q.remaining / 1000);
  const t = 1 - q.remaining / q.duration, rho = 280 - 160 * t; // the needle works its way in to the label
  const ang = 147.1 - Math.acos((164025 + 129600 - rho * rho) / 291600) * 180 / Math.PI;
  $('#arm').setAttribute('transform', `translate(640 90) rotate(${ang.toFixed(2)})`);
  $('#secs').textContent = q.paused ? 'Paused' : sec; $('#secs').classList.toggle('paused', q.paused);
  if ($('#secs2')) { $('#secs2').textContent = q.paused ? 'Paused' : `${sec} seconds`; $('#secs2').classList.toggle('hurry', sec <= 10); }
  d.classList.toggle('late', sec <= 10); d.classList.toggle('still', q.paused);
  if (sec <= 5 && sec > 0 && sec !== lastSec && !q.paused) Sound.effect('tick', .5);
  lastSec = sec;
  if (q.paused && !wasPaused) Sound.stop();
  if (!q.paused && wasPaused) playQuestion();
  wasPaused = q.paused;
  if (q.play === 'blink') {
    const next = q.blink.find(b => q.elapsed < b * 1000);
    $('#worth').textContent = `Lock in now for ${q.worth}` + (next ? `, dropping in ${Math.ceil(next - q.elapsed / 1000)}` : '');
    const at = q.blink.filter(b => q.elapsed >= b * 1000).length - 1;
    if (at > blinked && !q.paused) { blinked = at; playQuestion(); }
  }
  const locked = S.teams.map(x => x.locked).join() + S.teams.length;
  if (locked !== lastLocked) {
    if (lastLocked && locked.split('true').length > lastLocked.split('true').length) Sound.effect('lock', .6);
    lastLocked = locked;
    const old = new Set($$('#row .in').map(e => e.dataset.id));
    $('#row').innerHTML = S.teams.map(x => `<div data-id="${x.id}" class="${x.locked ? 'in' : 'wait'}">${recordArt(x.look)}<div class="name">${esc(x.name)}</div></div>`).join('');
    $$('#row .in').forEach(e => { if (old.has(e.dataset.id)) e.querySelector('.team-art').style.animation = 'none'; });
    const w = S.teams.filter(x => !x.locked).map(x => x.name);
    $('#st').textContent = w.length ? 'Vote now' : 'Everyone’s in';
    $('#who').textContent = !w.length ? '' : w.length > 3 ? `Waiting for ${w.length} teams` : `Waiting for ${and(w)}`;
  }
}

// ---------- globe ----------
function drawGlobe(cv, rot, scale, detail, answer, place, label) {
  const w = cv.width = cv.clientWidth * devicePixelRatio, h = cv.height = cv.clientHeight * devicePixelRatio, c = cv.getContext('2d');
  const base = Math.min(w, h) / 2 - 4;
  const pr = d3.geoOrthographic().translate([w / 2, h / 2]).scale(base * scale).rotate(rot).precision(0.4), path = d3.geoPath(pr, c), g = detail ? world.near : world.far;
  c.lineJoin = 'round';
  c.beginPath(); path({ type: 'Sphere' }); c.fillStyle = '#a9d8ee'; c.fill();
  c.beginPath(); path(g.land); c.fillStyle = '#f7f9f5'; c.fill();
  c.beginPath(); path(g.borders); c.strokeStyle = '#8fa39b'; c.lineWidth = w / 600; c.stroke();
  if (answer) { c.beginPath(); path(answer); c.fillStyle = '#cf2350'; c.fill(); }
  c.beginPath(); path({ type: 'Sphere' }); c.strokeStyle = '#241623'; c.lineWidth = w / 130; c.stroke();
  if (label) {
    const [x, y] = pr(place.at), s = h / 15;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * .55, y - s * 1.3); c.arc(x, y - s * 1.55, s * .62, Math.PI * .86, Math.PI * .14); c.closePath(); c.fillStyle = '#f4b92f'; c.fill(); c.strokeStyle = '#241623'; c.lineWidth = s / 9; c.stroke();
  }
}
function spinGlobe() {
  const cv = $('canvas.globe'), t0 = performance.now();
  const go = t => { if (world && cv.isConnected) drawGlobe(cv, [(t - t0) / 60, -18], 1); if (cv.isConnected) frame = requestAnimationFrame(go); };
  frame = requestAnimationFrame(go);
}
function zoomGlobe(cv, place) {
  const t0 = performance.now(), from = [((t0 / 60) % 360) - 180, -18], to = [-place.at[0], -place.at[1]];
  const dl = ((to[0] - from[0] + 540) % 360) - 180 - 360; // always take one good extra spin
  const feature = () => world.answers.find(a => a.id === place.id);
  const go = t => {
    if (!cv.isConnected) return;
    const p = Math.min(1, (t - t0) / 2600), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2, z = Math.max(0, (p - .45) / .55), ze = z * z * (3 - 2 * z);
    if (world) drawGlobe(cv, [from[0] + dl * e, from[1] + (to[1] - from[1]) * e], .97 * place.zoom ** ze, p > .8, p > .75 && feature(), place, p === 1);
    if (p < 1 || !world) frame = requestAnimationFrame(go);
  };
  frame = requestAnimationFrame(go);
}

// ---------- reveal ----------
const PUDDING = '<svg class="pudding" viewBox="0 0 100 92"><path d="M4 50a46 42 0 0 0 92 0C96 22 76 8 50 8S4 22 4 50Z" fill="#6b3a24" stroke="#241623" stroke-width="3"/><g fill="#241623"><circle cx="24" cy="66" r="4"/><circle cx="48" cy="76" r="4"/><circle cx="72" cy="64" r="4"/><circle cx="58" cy="60" r="3"/></g><path d="M6 42C8 18 28 6 50 6s42 12 44 36c-4 10-10 8-13 1-4 14-13 13-16 2-4 9-12 9-15 0-4 16-14 13-16 0-3 10-12 9-14-1-4 9-12 8-14-2Z" fill="#fff" stroke="#241623" stroke-width="3"/><circle cx="45" cy="5" r="5" fill="#cf2350" stroke="#241623" stroke-width="2"/><circle cx="55" cy="5" r="5" fill="#cf2350" stroke="#241623" stroke-width="2"/><path d="M42 1C30-10 24-2 22-6 30-14 42-12 46-1ZM58 1C70-10 76-2 78-6 70-14 58-12 54-1Z" fill="#1c7a4f" stroke="#241623" stroke-width="2"/></svg>';
const MISHAPS = ['flop', 'melt', 'crack', 'away', 'pud', 'puff'];
let mishapBag = [];
const mishap = () => { if (!mishapBag.length) mishapBag = [...MISHAPS].sort(() => Math.random() - .5); return mishapBag.pop(); };

function reveal() {
  const q = S.q, R = S.results || {}, whole = !q.cut || (!q.cut.from && !q.cut.to), keep = q.play === 'clip' && whole && Sound.playing() === q.media;
  if (!keep) Sound.stop();
  const pic = id => `<div class="sleevebox">${deck('slow', '', { text: q.song.artist })}<img class="sleeve" src="media/${id}.jpg" alt=""></div>`;
  let top;
  if (q.type === 'order') {
    top = `<div class="ordered">${q.answer.map(i => { const c = q.clips[i]; return `<div class="on"><img src="media/${c.id}.jpg" alt=""><b class="num">${c.year}</b><span>${esc(c.title)}, ${esc(c.artist)}</span></div>`; }).join('')}</div>`;
  } else if (q.type === 'year') {
    const ys = Object.values(R).map(r => r.a).filter(Number.isFinite).concat(q.answer), lo = Math.min(...ys) - 2, hi = Math.max(...ys) + 2, x = y => (y - lo) / (hi - lo) * 100;
    const stack = {};
    const pts = S.teams.filter(t => R[t.id] && Number.isFinite(R[t.id].a)).map((t, i) => { const y = R[t.id].a, n = stack[y] = (stack[y] ?? -1) + 1; return `<div class="pt" style="left:${x(y)}%;margin-bottom:${n % 3 * 2.4}rem;transform:translateX(${Math.floor(n / 3) * 1.8}rem);animation-delay:${.4 + i * .12}s">${recordArt(t.look)}</div>`; }).join('');
    let last = -99;
    const labels = Object.keys(stack).map(Number).filter(y => y !== q.answer && Math.abs(x(y) - x(q.answer)) > 5).sort((a, b) => a - b).filter(y => x(y) - last > 5 && (last = x(y), true)).map(y => `<span class="yr" style="left:${x(y)}%">${y}</span>`).join('');
    top = `<div class="yearline"><div class="top"><img src="media/${q.song.id}.jpg" alt=""><div class="y num">${q.answer}</div><div><p class="song">${esc(q.song.title)}</p><p>${esc(q.song.artist)}</p>${q.note ? `<p class="quiet">${esc(q.note)}</p>` : ''}</div></div><div class="line"><div class="flag" style="left:${x(q.answer)}%"></div>${pts}${labels}<span class="yr right" style="left:${x(q.answer)}%">${q.answer}</span></div></div>`;
  } else {
    const s = q.song, isTitle = q.options[q.answer].slice(0, 8) === s.title.slice(0, 8), isArtist = q.options[q.answer] === s.artist;
    const head = isTitle || isArtist ? q.options[q.answer] : q.quote ? `“…${q.options[q.answer]}”` : q.options[q.answer];
    const by = isTitle ? `${s.artist}, ${s.year}` : isArtist ? `${s.title}, ${s.year}` : `${s.title}, ${s.artist}, ${s.year}`;
    const note = q.note || (q.play === 'speak' ? `“${q.say}”` : '');
    top = `${q.place ? '<canvas class="map"></canvas>' : pic(s.id)}<div class="words"><h1>${esc(head)}</h1><p class="by">${esc(by)}</p>${note ? `<p class="note">${esc(note)}</p>` : ''}</div>`;
  }
  const acts = S.teams.filter(t => R[t.id]).map((t, i) => {
    const r = R[t.id], d = `--d:${(.7 + i * .15).toFixed(2)}s`;
    const said = r.none ? 'no answer' : q.type === 'choice' ? (r.good && !r.near ? '' : esc(q.options[r.a])) : q.type === 'year' ? r.a : `${r.right} of 4`;
    const how = r.points ? (r.points >= 150 ? 'spin' : 'yes') : mishap(), art = recordArt(t.look, r.points ? '' : 'sad');
    const body = how === 'crack' ? `<div class="half l">${art}</div><div class="half r">${art}</div>` : art + (how === 'pud' ? PUDDING : '');
    return `<div class="act ${how}" style="${d}">${r.points ? `<div class="pts num" style="animation-delay:${.9 + i * .15}s">+${r.points}${r.joker || S.round.double ? '<small>doubled</small>' : ''}</div>` : ''}<div class="body">${body}</div><div class="name">${esc(t.name)}</div><div class="said">${said}</div></div>`;
  });
  main.innerHTML = `<div class="reveal"><div class="answer">${top}</div><div class="stage ${acts.length > 8 ? 'crowded' : ''}">${acts.join('')}</div></div>`;
  if (q.place) zoomGlobe($('canvas.map'), q.place);
  const anyGood = Object.values(R).some(r => r.points);
  later(() => Sound.effect(anyGood ? 'right' : 'wrong', .9), 500);
  if (!keep) later(() => {
    if (q.type !== 'order') return Sound.play(q.song.id, { from: q.cut && q.cut.hook || 0, fadeIn: .3 });
    Sound.sequence(q.answer.map(i => ({ id: q.clips[i].id, cut: q.clipCuts[i] })), 5, n => $$('.ordered > div').forEach((e, i) => e.classList.toggle('on', n < 0 || i === n)));
  }, anyGood ? 1900 : 2900);
}

// ---------- race ----------
function count(el, from, to, ms) {
  const t0 = performance.now();
  const go = t => { const p = Math.min(1, (t - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - (1 - p) ** 2)); if (p < 1 && el.isConnected) requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
function race() {
  Sound.play('music-race', { vol: .85 }); later(() => Sound.stop(.6), 9000);
  const top = Math.max(1, ...S.teams.map(t => t.score));
  main.innerHTML = `<div class="race"><h1>${S.round.number === S.round.of ? 'Across the line' : S.round.number === S.round.of - 1 ? 'One round to go' : 'The running order'}</h1><div class="lanes">${S.teams.map(t => `<div class="lane"><div class="runner">${recordArt(t.look)}<b>${esc(t.name)}</b><span class="pt num">${t.before}</span></div><span class="pos"></span></div>`).join('')}</div></div>`;
  const width = $('.lanes').clientWidth;
  const longest = Math.max(0, ...$$('.runner').map((r, i) => { const p = r.querySelector('.pt'); p.textContent = S.teams[i].score; const w = r.offsetWidth; p.textContent = S.teams[i].before; return w; }));
  $$('.lane').forEach((el, i) => {
    const t = S.teams[i], run = el.querySelector('.runner'), art = el.querySelector('.team-art');
    const room = Math.max(0, width - longest - width * .1), x = s => room * s / top;
    const a = x(t.before), b = x(t.score), ms = 2800, opt = { duration: ms, delay: 700, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' };
    const turns = (b - a) / (Math.PI * art.getBoundingClientRect().width) * 360;
    run.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], opt);
    art.animate([{ transform: `rotate(${-turns}deg)` }, { transform: 'rotate(0)' }], opt);
    later(() => count(el.querySelector('.pt'), t.before, t.score, ms), 700);
    later(() => { el.querySelector('.pos').textContent = ord(rank(t)); }, 3700);
  });
  later(() => Sound.effect('award', .8), 3650);
}

// ---------- the end ----------
// The host steps through this with the space bar, so nobody is rushed.
function final() {
  const s = [...S.teams].sort((a, b) => b.score - a.score), won = s.filter(t => rank(t) === 1);
  step = null;
  if (!won.length) { main.innerHTML = '<div class="places"><h1>That’s the game</h1></div>'; return; }
  const scene = html => { const go = () => { main.innerHTML = html; }; if (calm || !document.startViewTransition) go(); else { const v = document.startViewTransition(go); v.ready.catch(() => {}); v.finished.catch(() => {}); } };
  const joint = t => (s.filter(x => x.score === t.score).length > 1 ? 'Joint ' : '') + ord(rank(t));
  Sound.play('music-lobby2', { vol: .45, loop: true, fadeIn: 1 });
  main.innerHTML = `<div class="awards"><h1>Before the result</h1><div class="grid" id="aw"></div></div>`;
  S.awards.forEach((a, i) => {
    const t = S.teams.find(x => x.id === a.team); if (!t) return;
    later(() => { if (!$('#aw')) return; $('#aw').insertAdjacentHTML('beforeend', `<div class="award">${recordArt(t.look)}<div><p class="t">${esc(a.title)}</p><b>${esc(t.name)}</b><p>${esc(a.why)}</p></div></div>`); Sound.effect('award', .8); }, 1000 + i * 2600);
  });
  // third place, then second (sharing a screen where teams are level), then the gold disc
  const queue = [3, 2].map(r => s.filter(t => rank(t) === r)).filter(g => g.length).map(g => () => {
    scene(`<div class="places"><div><div class="faces ${g.length > 1 ? 'many' : ''}">${g.map(t => recordArt(t.look)).join('')}</div><p>${joint(g[0])} place</p><h1${g.length > 1 ? ' style="font-size:4.6rem"' : ''}>${esc(and(g.map(t => t.name)))}</h1><p class="num">${g[0].score} points</p></div></div>`);
    Sound.effect('right', .8);
  });
  queue.push(() => {
    Sound.stop(.4); scene('<div class="places hush"><h1>And the gold disc goes to…</h1></div>');
    later(() => Sound.effect('drumroll'), 1100);
    later(() => winner(s, won), 4600); // the crash lands three and a half seconds into the roll
  });
  let ready = Date.now() + 1000 + S.awards.length * 2600;
  step = () => { if (Date.now() < ready || !queue.length) return; ready = Date.now() + 1500; queue.shift()(); };
}
function winner(s, won) {
  const size = won.length > 1 ? (won.length > 4 ? 14 : 22) : 34, rest = s.slice(won.length);
  main.innerHTML = `<div class="winner"><canvas id="confetti"></canvas><div class="beam"></div><div class="beam b"></div><div style="display:flex;flex-wrap:wrap;place-content:center;gap:1rem">${won.map(t => `<div class="gold" style="width:${size}rem;height:${size}rem;margin:${won.length > 1 ? 0 : 'auto'}"><div class="plate"></div><div class="shine"></div><div class="face">${recordArt(t.look)}</div></div>`).join('')}</div>
    <div class="words"><p>${won.length > 1 ? 'A tie for the gold disc' : 'This year’s gold disc'}</p><h1${won.length > 1 ? ' style="font-size:5rem"' : ''}>${esc(and(won.map(t => t.name)))}</h1><p class="num">${won[0].score} points</p>
    <div class="table num"${rest.length < 7 ? ' style="columns:1"' : ''}>${rest.map(t => `<div><span>${ord(rank(t))} ${esc(t.name)}</span><span>${t.score}</span></div>`).join('')}</div></div></div>`;
  fit(); confetti();
  later(() => Sound.play('music-winner', { fadeIn: 1.4, loop: true }), 1300);
}
function confetti() {
  const cv = $('#confetti'), c = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#dcb35c', '#edc97a', '#fbf7ec', '#b3203f', '#c79b43'], u = innerHeight / 1080;
  const bits = Array.from({ length: 420 }, (_, i) => ({ x: Math.random() * cv.width, y: -Math.random() * cv.height * 3.5, v: (3 + Math.random() * 4) * u, a: Math.random() * 6, s: .04 + Math.random() * .1, r: i % 6 === 0, c: cols[i % 5] }));
  const go = () => {
    c.clearRect(0, 0, cv.width, cv.height); let live = false;
    for (const b of bits) {
      b.y += b.v; b.x += Math.sin(b.a) * 1.5 * u; b.a += b.s; if (b.y < cv.height + 40) live = true;
      c.save(); c.translate(b.x, b.y); c.rotate(b.a);
      if (b.r) { c.fillStyle = '#241623'; c.beginPath(); c.arc(0, 0, 15 * u, 0, 7); c.fill(); c.fillStyle = b.c; c.beginPath(); c.arc(0, 0, 6 * u, 0, 7); c.fill(); } else { c.fillStyle = b.c; c.fillRect(-9 * u, -5 * u, 18 * u, 10 * u * Math.abs(Math.cos(b.a * 2)) + 1); }
      c.restore();
    }
    if (live && S.phase === 'final') requestAnimationFrame(go); else c.clearRect(0, 0, cv.width, cv.height);
  };
  go();
}

// ---------- controls ----------
let open = '';
function showPanel(which) {
  open = open === which ? '' : which; panel.hidden = !open;
  panel.dataset.url = S.joinUrl;
  if (open === 'join') panel.innerHTML = `<h2>Join the game</h2><div class="qr">${S.qr}</div><p class="url">${esc(S.joinUrl)}</p>`;
  if (open === 'setup') setup();
}
function setup() {
  const n = S.rounds.filter(r => S.enabled.includes(r.id)).reduce((a, r) => a + r.n, 0), lob = S.phase === 'lobby';
  panel.innerHTML = `<h2>Settings</h2>${lob ? `<h3>Rounds</h3><div class="cols">${S.rounds.map(r => `<label><input type="checkbox" value="${r.id}" ${S.enabled.includes(r.id) ? 'checked' : ''}>${esc(r.name)} (${r.n})</label>`).join('')}</div><p style="margin-top:.8rem">${n} questions, about ${Math.round(n * 1.3 / 5) * 5} minutes</p>` : ''}
    <h3>Time to answer</h3><div class="btns">${[[.75, 'Brisk'], [1, 'Normal'], [1.4, 'Relaxed']].map(([v, l]) => `<button data-pace="${v}" class="${S.pace === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${S.teams.length ? `<h3>Remove a team</h3><div class="btns">${S.teams.map(t => `<button data-rm="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : ''}
    <h3>Game</h3><div class="btns">${lob ? '<button data-act="practice">Add three practice teams</button>' : '<button data-act="again">Start again, same teams</button><button data-act="clear">Start again, new teams</button>'}<button data-act="close">Close</button></div>
    <p style="margin-top:1.4rem">Keys: space for next, P pause, T more time, R play again, J join code, F full screen.</p>`;
  const redo = p => p.then(() => { if (open === 'setup') setup(); });
  panel.querySelectorAll('input').forEach(b => b.onchange = () => redo(host('rounds', { enabled: [...panel.querySelectorAll('input:checked')].map(x => x.value) })));
  panel.querySelectorAll('[data-pace]').forEach(b => b.onclick = () => redo(host('pace', { pace: +b.dataset.pace })));
  panel.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => redo(host('remove', { id: b.dataset.rm })));
  panel.querySelectorAll('[data-act]').forEach(b => b.onclick = () => ({ practice: () => redo(host('practice')), again: () => { showPanel('setup'); host('restart', { keepTeams: true }); }, clear: () => { showPanel('setup'); host('restart'); }, close: () => showPanel('setup') }[b.dataset.act])());
}
// After the TV page is reopened part-way: pick the music back up.
function resound() {
  if (S.phase === 'question') playQuestion();
  if (S.phase === 'reveal') acts.replay();
  if (S.phase === 'final') Sound.play($('.winner') ? 'music-winner' : 'music-lobby2', { vol: $('.winner') ? 1 : .45, loop: true });
}
let triedSound = false;
const acts = {
  next() {
    if (Sound.ctx.state !== 'running') {
      const mid = S.phase !== 'lobby' && !triedSound; triedSound = true; // one press at most: never let a sound fault hold up the game
      Sound.ctx.resume().then(() => { render(); if (mid) resound(); }).catch(() => {});
      if (mid) return;
    } if (open) return showPanel(open);
    if (S.phase === 'final') return step && step();
    host('next');
  },
  pause: () => host('pause'), more: () => host('more'),
  replay() { if (S.phase === 'question') playQuestion(); if (S.phase === 'reveal' && S.q.song) Sound.play(S.q.song.id, { from: S.q.cut && S.q.cut.hook || 0 }); },
  full: fullScreen, join: () => showPanel('join'), setup: () => showPanel('setup'),
};
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !S) return;
  if (e.key === 'Escape' && open) return showPanel(open);
  if (e.target.closest('#panel') && (e.key === ' ' || e.key === 'Enter')) return;
  const a = { ' ': 'next', Enter: 'next', PageDown: 'next', ArrowRight: 'next', p: 'pause', t: 'more', r: 'replay', j: 'join', s: 'setup', f: 'full' }[e.key.length > 1 ? e.key : e.key.toLowerCase()];
  if (a) { e.preventDefault(); acts[a](); }
});
bar.querySelectorAll('button').forEach(b => b.onclick = () => { b.blur(); acts[b.dataset.do](); });
let hide; addEventListener('mousemove', () => { bar.classList.add('show'); document.body.style.cursor = ''; clearTimeout(hide); hide = setTimeout(() => { bar.classList.remove('show'); document.body.style.cursor = 'none'; }, 2500); });

// a little snow behind the lobby and the round titles
if (!calm) (() => {
  const cv = $('#air'), c = cv.getContext('2d'), flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, v: .0004 + Math.random() * .0007, p: Math.random() * 7 }));
  let clear = true;
  const go = t => {
    const on = S && (S.phase === 'lobby' || S.phase === 'intro');
    if (on) {
      if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
      c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#fbf7ec66'; clear = false;
      for (const f of flakes) { f.y += f.v; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } c.beginPath(); c.arc((f.x + Math.sin(t / 2600 + f.p) * .012) * cv.width, f.y * cv.height, f.r * cv.height / 1080, 0, 7); c.fill(); }
    } else if (!clear) { c.clearRect(0, 0, cv.width, cv.height); clear = true; }
    requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
})();
