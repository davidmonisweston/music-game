// Needle Drop: the game server. Holds the one true game state; the TV and phones poll it.
//   node server.js            this computer only (http://localhost:3000)
//   node server.js --tunnel   phones join over the internet through a temporary Cloudflare address
//   --trial  the rehearsal game, with different songs (--trial2 for a second one)
//   --open  opens the TV page in Chrome     --new  forgets the previous game
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const QRCode = require('qrcode');

const args = new Set(process.argv.slice(2));
const TRIAL = args.has('--trial2') ? 'trial2' : args.has('--trial') ? 'trial' : '';
const { songs, rounds } = require(TRIAL ? './rounds-' + TRIAL : './rounds');
const PORT = Number(process.env.PORT) || 3000;
const STATE_FILE = process.env.STATE_FILE || path.join(__dirname, TRIAL ? `state-${TRIAL}.json` : 'state.json');
const PUBLIC = path.join(__dirname, 'public');
const MEDIA = path.join(__dirname, 'media');
const MAX_TEAMS = 12;
const BLINK = [0, 10, 22]; // seconds at which the 1s, 3s and 8s clips play
const SECONDS = { clip: 45, reverse: 50, speak: 65, none: 35, blink: 42, year: 55, order: 80 };

const fresh = () => ({
  hostKey: crypto.randomBytes(6).toString('hex'),
  phase: 'lobby', // lobby, intro, question, reveal, race, final
  teams: [], // {id, name, look, score, before, joker, bot, stats}
  enabled: rounds.map(r => r.id),
  pace: 1,
  roundPos: -1, qPos: -1, q: null, results: null, phaseAt: Date.now(),
});
let S = fresh();
if (!args.has('--new')) {
  try {
    const old = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    // Carry on with a game that was interrupted, but not one from yesterday.
    if (Date.now() - old.savedAt < 6 * 3600e3) S = { ...S, ...old };
    if (S.phase === 'question' && !S.q.pausedAt) S.q.pausedAt = Math.max(S.q.startsAt, old.savedAt);
  } catch { /* first run */ }
}
let joinUrl = `http://localhost:${PORT}`;
let joinReady = !args.has('--tunnel');
let qr = '';
const AWAY = 45000; // a phone quiet this long can be replaced by another
const seen = {}; // team id -> last poll time

const setJoin = async url => { joinUrl = url; qr = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#241623', light: '#ffffff' } }); joinReady = true; console.log(`\n  Phones join at  ${url}\n`); };
let saveTimer;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { S.savedAt = Date.now(); fs.writeFile(STATE_FILE + '.tmp', JSON.stringify(S), e => { if (!e) fs.rename(STATE_FILE + '.tmp', STATE_FILE, () => {}); }); }, 100); };
const playlist = () => rounds.filter(r => S.enabled.includes(r.id));
const round = () => playlist()[S.roundPos];
const setPhase = p => { S.phase = p; S.phaseAt = Date.now(); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const songInfo = id => ({ id, title: songs[id][0], artist: songs[id][1], year: songs[id][2] });

// ---------- questions ----------
const elapsed = () => (S.q.pausedAt || Date.now()) - S.q.startsAt - S.q.pausedFor;
const remaining = () => Math.max(0, S.q.duration - Math.max(0, elapsed()));

function startQuestion() {
  const src = round().questions[S.qPos];
  const seconds = src.type === 'choice' ? SECONDS[src.play] : SECONDS[src.type];
  const q = { type: src.type, play: src.play, ask: src.ask, say: src.say, quote: src.quote, note: src.note, place: src.place,
    startsAt: Date.now() + 1200, pausedFor: 0, pausedAt: 0,
    // The blink round has fixed clip times, so the pace setting leaves it alone.
    duration: seconds * 1000 * (src.play === 'blink' ? 1 : S.pace), locks: {}, drafts: {}, bots: {}, allInAt: 0 };
  if (src.type === 'choice') {
    q.options = shuffle(src.options);
    q.answer = q.options.indexOf(src.options[0]);
    q.near = src.near ? q.options.indexOf(src.near) : -1;
    q.song = songInfo(src.song);
  } else if (src.type === 'year') {
    q.song = songInfo(src.song);
    q.answer = q.song.year;
  } else {
    const ids = shuffle(src.songs);
    q.clips = ids.map(songInfo);
    q.options = q.clips.map(s => `${s.title}, ${s.artist}`);
    q.answer = [0, 1, 2, 3].sort((a, b) => q.clips[a].year - q.clips[b].year);
  }
  for (const t of S.teams) if (t.bot) q.bots[t.id] = 3000 + Math.random() * 9000;
  S.q = q; S.results = null;
  setPhase('question');
}

function validAnswer(a) {
  const q = S.q;
  if (q.type === 'choice') return Number.isInteger(a) && a >= 0 && a < q.options.length;
  if (q.type === 'year') return Number.isInteger(a) && a >= 1935 && a <= 2026;
  return Array.isArray(a) && a.length === 4 && [0, 1, 2, 3].every(i => a.includes(i));
}

function mark(a, atMs) {
  const q = S.q;
  if (a === undefined) return { points: 0, good: false, none: true };
  if (q.type === 'choice') {
    if (a === q.near) return { points: 40, good: true, near: true };
    const good = a === q.answer;
    const worth = q.play !== 'blink' ? 100 : atMs < BLINK[1] * 1000 ? 150 : atMs < BLINK[2] * 1000 ? 100 : 50;
    return { points: good ? worth : 0, good };
  }
  if (q.type === 'year') {
    const off = Math.abs(a - q.answer);
    const points = off === 0 ? 150 : off <= 1 ? 100 : off <= 3 ? 75 : off <= 5 ? 50 : off <= 10 ? 25 : 0;
    return { points, good: points > 0, off };
  }
  const right = a.filter((v, i) => v === q.answer[i]).length;
  return { points: right * 25 + (right === 4 ? 50 : 0), good: right > 0, right };
}

function reveal() {
  const q = S.q;
  S.results = {};
  for (const t of S.teams) {
    const lock = q.locks[t.id] || (q.drafts[t.id] !== undefined ? { a: q.drafts[t.id], at: q.duration } : undefined);
    const r = mark(lock && lock.a, lock && lock.at);
    if (t.joker === round().id) { r.points *= 2; r.joker = true; }
    if (round().double) r.points *= 2;
    r.a = lock && lock.a;
    S.results[t.id] = r;
    t.score += r.points;
    const s = t.stats;
    if (lock) { s.answered++; s.time += Math.min(lock.at, q.duration); }
    if (r.good) s.good++;
    if (r.off !== undefined) { s.years++; s.off += r.off; if (r.off > s.worst) { s.worst = r.off; s.worstSong = q.song.title; } }
  }
  setPhase('reveal');
}

function advance() {
  const list = playlist();
  if (S.phase === 'lobby') {
    if (!S.teams.length || !list.length) return;
    S.roundPos = 0; S.qPos = -1; setPhase('intro');
  } else if (S.phase === 'intro') {
    if (Date.now() - S.phaseAt < 1500) return; // so a double press can't skip the rules and the jokers
    S.teams.forEach(t => { t.before = t.score; });
    S.qPos = 0; startQuestion();
  } else if (S.phase === 'question') {
    if (elapsed() < 2500) return; // swallow an accidental double press
    reveal();
  } else if (S.phase === 'reveal') {
    if (Date.now() - S.phaseAt < 1500) return;
    if (S.qPos + 1 < round().questions.length) { S.qPos++; startQuestion(); } else setPhase('race');
  } else if (S.phase === 'race') {
    if (Date.now() - S.phaseAt < 1500) return;
    if (S.roundPos + 1 < list.length) { S.roundPos++; S.qPos = -1; setPhase('intro'); } else setPhase('final');
  }
}

setInterval(() => {
  if (S.phase !== 'question' || S.q.pausedAt) return;
  const q = S.q, now = elapsed();
  for (const [id, at] of Object.entries(q.bots)) {
    if (now < at || q.locks[id]) continue;
    const lucky = Math.random() < 0.55;
    const a = q.type === 'choice' ? (lucky ? q.answer : crypto.randomInt(q.options.length))
      : q.type === 'year' ? Math.min(2026, q.answer + crypto.randomInt(25) - 12) : lucky ? q.answer : shuffle([0, 1, 2, 3]);
    q.locks[id] = { a, at: now }; save();
  }
  const allIn = S.teams.length > 0 && S.teams.every(t => q.locks[t.id]);
  if (!allIn) q.allInAt = 0; else if (!q.allInAt) q.allInAt = Date.now();
  if (remaining() <= 0 || (q.allInAt && Date.now() - q.allInAt > 1800)) { reveal(); save(); }
}, 200);

// ---------- awards ----------
function awards() {
  const out = [], played = S.teams.filter(t => t.stats.answered > 0);
  const add = (title, t, why) => { if (t) out.push({ title, team: t.id, why }); };
  const by = (list, f) => [...list].sort((a, b) => f(a) - f(b))[0];
  const timed = played.filter(t => t.stats.years > 0);
  const secs = t => t.stats.time / t.stats.answered / 1000;
  if (timed.length > 1) {
    const t = by(timed, x => x.stats.off / x.stats.years);
    add('Best time traveller', t, `${(t.stats.off / t.stats.years).toFixed(1)} years out on average`);
    const w = by(timed, x => -x.stats.worst);
    if (w.stats.worst > 5) add('Furthest from the truth', w, `${w.stats.worst} years out on ${w.stats.worstSong}`);
  }
  if (played.length > 1) {
    const f = by(played, secs), s = by(played, x => -secs(x));
    add('Quickest to lock in', f, `${secs(f).toFixed(1)} seconds on average`);
    if (s !== f) add('Most thorough discussion', s, `${secs(s).toFixed(1)} seconds on average`);
  }
  return out;
}

// ---------- what each screen is told ----------
function view(isHost, me) {
  const r = round(), q = S.q, live = S.phase === 'question', shown = S.phase === 'reveal';
  const out = {
    phase: S.phase,
    key: [S.phase, S.roundPos, S.qPos, S.phaseAt].join(':'),
    teams: S.teams.map(t => ({ id: t.id, name: t.name, look: t.look, score: t.score, before: t.before, joker: !!r && t.joker === r.id, locked: !!(live && q.locks[t.id]), away: !t.bot && Date.now() - (seen[t.id] || 0) > AWAY })),
  };
  if (r) out.round = { name: r.name, how: r.how, double: !!r.double, lastJoker: !r.double && !playlist().slice(S.roundPos + 1).some(x => !x.double), number: S.roundPos + 1, of: playlist().length, question: S.qPos + 1, questions: r.questions.length };
  if (live || shown) {
    out.q = { type: q.type, play: q.play, ask: q.ask, quote: q.quote, options: q.options, duration: q.duration, remaining: remaining(), elapsed: elapsed(), paused: !!q.pausedAt };
    if (q.place) out.q.globe = true;
    if (q.play === 'blink') out.q.worth = elapsed() < BLINK[1] * 1000 ? 150 : elapsed() < BLINK[2] * 1000 ? 100 : 50;
    if (q.type === 'year') out.q.song = { title: q.song.title, artist: q.song.artist };
    if (shown) Object.assign(out.q, { answer: q.answer, song: q.song, clips: q.clips, note: q.note, say: q.say, near: q.near, place: q.place });
  }
  if (shown) out.results = S.results;
  if (S.phase === 'final') out.awards = awards();
  if (isHost) {
    Object.assign(out, { trial: !!TRIAL, joinUrl, joinReady, qr, enabled: S.enabled, pace: S.pace, rounds: rounds.map(x => ({ id: x.id, name: x.name, n: x.questions.length })) });
    if (out.q) Object.assign(out.q, { cut: q.song && songs[q.song.id][3], clipCuts: q.clips && q.clips.map(c => songs[c.id][3]), media: q.song && q.song.id, clipMedia: q.clips && q.clips.map(c => c.id), blink: BLINK });
  }
  if (me) {
    out.me = { id: me.id, name: me.name, look: me.look, score: me.score, jokerUsed: me.joker };
    if (r) out.me.canJoker = !r.double && !me.joker;
    if (live) { out.me.lock = q.locks[me.id] && q.locks[me.id].a; out.me.draft = q.drafts[me.id]; }
  }
  return out;
}

// ---------- actions ----------
const newTeam = (name, look, bot) => ({ id: crypto.randomBytes(8).toString('hex'), name, look, score: 0, before: 0, joker: null, bot: !!bot, stats: { answered: 0, good: 0, time: 0, years: 0, off: 0, worst: 0, worstSong: '' } });

const hostActions = {
  next: advance,
  pause() { const q = S.q; if (S.phase !== 'question') return; if (q.pausedAt) { q.pausedFor += Date.now() - q.pausedAt; q.pausedAt = 0; } else q.pausedAt = Date.now(); },
  more() { if (S.phase === 'question') S.q.duration += 15000; },
  rounds(b) { if (S.phase === 'lobby' && Array.isArray(b.enabled)) S.enabled = rounds.map(r => r.id).filter(id => b.enabled.includes(id)); },
  pace(b) { if ([0.75, 1, 1.4].includes(b.pace)) S.pace = b.pace; },
  remove(b) { S.teams = S.teams.filter(t => t.id !== b.id); },
  practice() {
    const names = ['Practice: Ivy & Ted', 'Practice: Mo', 'Practice: Jean & Sam'];
    for (const n of names) { const look = freeLook(); if (S.teams.length < MAX_TEAMS && look >= 0 && !S.teams.some(t => t.name === n)) S.teams.push(newTeam(n, look, true)); }
  },
  restart(b) { const { hostKey, teams, enabled, pace } = S; S = { ...fresh(), hostKey, enabled, pace, teams: b.keepTeams ? teams.map(t => ({ ...newTeam(t.name, t.look, t.bot), id: t.id })) : [] }; },
};
const freeLook = () => [...Array(MAX_TEAMS).keys()].find(i => !S.teams.some(t => t.look === i)) ?? -1;

const phoneActions = {
  join(b) {
    const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 22);
    if (!name) return { error: 'Type a team name first.' };
    if (S.phase === 'final') return { error: 'This game has just finished. Join the next one.' };
    if (S.teams.some(t => t.name.toLowerCase() === name.toLowerCase())) return { error: 'Another team has that name. Try a different one.' };
    if (S.teams.length >= MAX_TEAMS) return { error: `The game is full (${MAX_TEAMS} teams). Share a phone with somebody.` };
    const look = Number.isInteger(b.look) && b.look >= 0 && b.look < MAX_TEAMS && !S.teams.some(t => t.look === b.look) ? b.look : freeLook();
    const t = newTeam(name, look); S.teams.push(t); seen[t.id] = Date.now(); return { id: t.id };
  },
  draft(b, t) { // a: null means they've un-picked something
    if (t && S.phase === 'question') { if (validAnswer(b.a)) S.q.drafts[t.id] = b.a; else if (b.a === null) delete S.q.drafts[t.id]; }
    return {};
  },
  lock(b, t) {
    if (t && S.phase === 'question' && remaining() > 0 && validAnswer(b.a)) { S.q.locks[t.id] = { a: b.a, at: Math.max(0, elapsed()) }; S.q.drafts[t.id] = b.a; }
    return {};
  },
  unlock(b, t) { if (t && S.phase === 'question') delete S.q.locks[t.id]; return {}; },
  joker(b, t) { // says which way it wants, so a double tap does no harm
    if (t && S.phase === 'intro' && !round().double) { if (!b.on && t.joker === round().id) t.joker = null; else if (b.on && !t.joker) t.joker = round().id; }
    return {};
  },
};

// ---------- web server ----------
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
function sendFile(res, base, name) {
  const file = path.join(base, path.normalize('/' + name));
  if (!file.startsWith(base + path.sep)) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(data);
  });
}
const readBody = req => new Promise((resolve, reject) => {
  let s = ''; req.on('data', d => { s += d; if (s.length > 5000) { reject(new Error('too big')); req.destroy(); } });
  req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); } }); req.on('error', reject);
});

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const json = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  // Only the TV holds the host key, so curious phones can't skip questions or fetch the songs.
  const isHost = (req.headers.cookie || '').split(/;\s*/).includes(`host=${S.hostKey}`);
  try {
    if (p === '/ping') return json({ ok: true });
    if (p === '/tv') {
      if (url.searchParams.get('key') === S.hostKey) { res.writeHead(302, { 'Set-Cookie': `host=${S.hostKey}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800`, Location: '/tv' }); return res.end(); }
      if (!isHost) { res.writeHead(403, { 'Content-Type': 'text/plain' }); return res.end('This is the TV page. Open it with the link printed when the game starts.'); }
      return sendFile(res, PUBLIC, 'tv.html');
    }
    if (p === '/api/tv') return isHost ? json(view(true)) : json({}, 403);
    if (p.startsWith('/media/')) return isHost ? sendFile(res, MEDIA, p.slice(7)) : json({}, 403);
    if (p === '/api/state') {
      const me = S.teams.find(t => t.id === url.searchParams.get('id'));
      if (me) seen[me.id] = Date.now();
      const v = view(false, me);
      // Team ids are what a phone proves itself with, so other teams' ids stay private.
      v.teams = v.teams.map(({ id, ...t }) => t);
      if (v.results) v.results = me ? { mine: S.results[me.id] } : {};
      if (v.awards) delete v.awards;
      return json(v);
    }
    if (req.method === 'POST' && p.startsWith('/api/')) {
      const body = await readBody(req);
      const [, , who, action] = p.split('/');
      if (who === 'host') {
        if (!isHost) return json({}, 403);
        if (!Object.hasOwn(hostActions, action)) return json({}, 404);
        hostActions[action](body); save(); return json({ ok: true });
      }
      if (who === 'phone' && Object.hasOwn(phoneActions, action)) {
        const out = phoneActions[action](body, S.teams.find(t => t.id === body.id)); save(); return json(out);
      }
      if (who === 'phone' && action === 'rejoin') {
        // For a phone that lost its place. Only teams whose phone has gone quiet can be picked up.
        const t = S.teams.find(x => x.name === body.name && !x.bot);
        if (!t || Date.now() - (seen[t.id] || 0) < AWAY) return json({ error: 'That team’s phone is still connected.' });
        seen[t.id] = Date.now();
        return json({ id: t.id });
      }
      return json({}, 404);
    }
    if (p === '/vendor/world.json' && !isHost) return json({}, 403); // it holds the answers to a round
    if (p === '/') return sendFile(res, PUBLIC, 'play.html');
    return sendFile(res, PUBLIC, p);
  } catch (e) { if (!res.headersSent) json({ error: 'Bad request' }, 400); }
}).listen(PORT, async () => {
  save();
  const tv = `http://localhost:${PORT}/tv?key=${S.hostKey}`;
  console.log(`\n  TV page         ${tv}`);
  await setJoin(joinUrl).then(() => { joinReady = !args.has('--tunnel'); });
  const missing = Object.keys(songs).filter(id => !fs.existsSync(path.join(MEDIA, id + '.mp3')))
    .concat(rounds.flatMap(r => r.questions).filter(q => q.say && !fs.existsSync(path.join(MEDIA, `say-${q.song}.mp3`))).map(q => q.song));
  if (missing.length) console.log(`  ${missing.length} songs or readings missing. Run: npm run fetch`);
  if (args.has('--tunnel')) tunnel();
  if (args.has('--open')) openChrome(tv);
});

function openChrome(url) {
  const chrome = '/mnt/c/Program Files/Google/Chrome/Application/chrome.exe';
  if (!fs.existsSync(chrome)) return;
  spawn(chrome, [`--app=${url}`, '--start-maximized'], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
}

let tunnelChild;
function tunnel() {
  console.log('  Getting an address for the phones…');
  const child = tunnelChild = spawn(path.join(__dirname, 'bin', 'cloudflared'), ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', `http://localhost:${PORT}`]);
  let found = false, log = '';
  child.stderr.on('data', async d => {
    if (found) return;
    log += d;
    const m = log.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/);
    if (!m || found) return;
    found = true;
    // A brand new address takes a few seconds to work, so don't show it until it does.
    for (let i = 0; i < 12; i++) {
      await new Promise(r => setTimeout(r, 4000));
      try { if ((await fetch(m[0] + '/ping', { signal: AbortSignal.timeout(4000) })).ok) break; } catch { /* not yet */ }
    }
    if (child === tunnelChild && child.exitCode === null) setJoin(m[0]);
  });
  child.on('error', () => console.log('  bin/cloudflared is missing. See the README'));
  child.on('exit', code => { if (code !== null) { joinReady = false; console.log('  The phone address dropped. Trying again…'); setTimeout(tunnel, 5000); } });
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { if (tunnelChild) tunnelChild.kill(); S.savedAt = Date.now(); fs.writeFileSync(STATE_FILE, JSON.stringify(S)); process.exit(0); });
