// Downloads a 30-second preview and the sleeve for every song in rounds.js and the two trials.
// Uses Apple's public service, which needs no login. Once fetched, the game plays from disk.
// Run again after editing; --force redoes everything, --verbose prints titles (spoilers).
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const execFile = promisify(require('child_process').execFile);
const main = require('./rounds');
const songs = { ...require('./rounds-trial').songs, ...require('./rounds-trial2').songs, ...main.songs };
for (const [id, apple] of Object.entries(main.music)) songs['music-' + id] = ['', '', 0, { apple }];

const dir = path.join(__dirname, 'media');
const verbose = process.argv.includes('--verbose');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => s.replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^a-z0-9]/g, '');
const unwanted = /karaoke|remix|\blive\b|tribute|made famous|instrumental|sped up|slowed|acoustic|re-?record|demo|\bmix\b|cover|session|a cappella|rehearsal|outtake|take \d|commentary|english|promo/i;

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (res.ok) return res;
      if (attempt === 4) throw new Error(`Apple replied ${res.status}`);
      await sleep(res.status === 403 || res.status === 429 ? 15000 : 1500); // about 20 searches a minute are allowed
    } catch (e) { if (attempt === 4) throw e; await sleep(1500); }
  }
}
async function search(title, artist) {
  const { results } = await (await get('https://itunes.apple.com/search?' + new URLSearchParams({ term: `${title} ${artist}`, country: 'GB', entity: 'song', limit: '50' }))).json();
  const ok = results.filter(r => r.previewUrl && norm(r.artistName).includes(norm(artist).replace(/^the/, '')) && norm(r.trackName).startsWith(norm(title)));
  return ok.find(r => !unwanted.test(r.trackName + ' ' + r.collectionName) && r.trackExplicitness !== 'explicit') || ok.find(r => !unwanted.test(r.trackName));
}
async function save(id, hit) {
  const file = ext => path.join(dir, `${id}.${ext}`);
  fs.writeFileSync(file('m4a'), Buffer.from(await (await get(hit.previewUrl)).arrayBuffer()));
  fs.writeFileSync(file('jpg'), Buffer.from(await (await get(hit.artworkUrl100.replace('100x100', '600x600'))).arrayBuffer()));
  // Even out the volume, so 1939 and 2024 are equally loud.
  await execFile('ffmpeg', ['-y', '-loglevel', 'error', '-i', file('m4a'), '-vn', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '44100', '-b:a', '192k', file('mp3')]);
  fs.unlinkSync(file('m4a'));
}

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const todo = Object.entries(songs).filter(([id]) => process.argv.includes('--force') || !fs.existsSync(path.join(dir, id + '.mp3')));
  const missing = [];
  let done = 0;
  const one = async (id, find) => {
    const [title, artist] = songs[id];
    try {
      const hit = await find();
      if (!hit || !hit.previewUrl) throw new Error('no preview found');
      await save(id, hit);
      console.log(`${++done} of ${todo.length}${verbose ? `  ${id}: ${hit.trackName} | ${hit.artistName} | ${hit.collectionName}` : ''}`);
    } catch (e) { missing.push(verbose ? `${title || id}, ${artist}` : id.startsWith('music-') ? id : 'one song'); console.log('Problem: ' + e.message); }
  };
  const pinned = todo.filter(([, s]) => s[3] && s[3].apple), rest = todo.filter(([, s]) => !(s[3] && s[3].apple));
  if (pinned.length) {
    const { results } = await (await get('https://itunes.apple.com/lookup?country=GB&id=' + pinned.map(([, s]) => s[3].apple).join())).json();
    const queue = [...pinned];
    await Promise.all([1, 2, 3, 4].map(async () => { for (let e; (e = queue.shift());) await one(e[0], () => results.find(r => r.trackId === e[1][3].apple)); }));
  }
  for (const [id, s] of rest) { await one(id, () => search(s[0], s[1])); await sleep(3200); }
  console.log(missing.length ? `\nNot fetched: ${missing.join('; ')}` : '\nAll songs ready.');
})();
