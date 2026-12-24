// Everything the TV plays. Songs are decoded in full so they can be cut up and reversed.
const Sound = (() => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 6; out.connect(ctx.destination);
  const music = ctx.createGain(); music.connect(out);
  const fx = ctx.createGain(); fx.gain.value = 0.75; fx.connect(out);
  const cache = new Map();
  let now = null, run = 0;

  async function load(url) {
    if (!cache.has(url)) {
      cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error('missing ' + url); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)));
      cache.get(url).catch(() => cache.delete(url));
      const songs = [...cache.keys()].filter(k => k.startsWith('media/'));
      if (songs.length > 12) cache.delete(songs[0]);
    }
    return cache.get(url);
  }
  const effects = ['right', 'wrong', 'lock', 'tick', 'round', 'drumroll', 'award'];
  effects.forEach(n => load(`sfx/${n}.mp3`).catch(() => {}));

  // Copy out part of a song, optionally back to front.
  function slice(buf, from, to, reverse) {
    const a = Math.floor(from * buf.sampleRate), b = Math.min(buf.length, Math.floor(to * buf.sampleRate));
    if (b <= a) return buf;
    const cut = ctx.createBuffer(buf.numberOfChannels, b - a, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c).slice(a, b); cut.getChannelData(c).set(reverse ? d.reverse() : d); }
    return cut;
  }
  function halt(fade = 0.12) {
    if (!now) return;
    const { src, gain } = now; now = null;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0, ctx.currentTime, fade); src.stop(ctx.currentTime + fade * 6);
  }
  function stop(fade) { run++; halt(fade); }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  // Resolves true once `seconds` are up, or false if something else took its place.
  async function play(id, { from = 0, to = Infinity, seconds, reverse, loop, vol = 1, fadeIn = 0.04 } = {}) {
    stop(); const mine = run;
    if (ctx.state !== 'running') return false; // otherwise it would all pile up and play at once later
    let buf; try { buf = await load(`media/${id}.mp3`); } catch (e) { console.warn(e.message); return false; }
    if (mine !== run) return false;
    const cut = slice(buf, from, Math.min(to, buf.duration), reverse);
    const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = cut; src.loop = !!loop;
    gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + fadeIn);
    src.connect(gain).connect(music); src.start(); now = { src, gain, id };
    if (!seconds) return true;
    await pause(Math.min(seconds, cut.duration) * 1000);
    if (mine !== run) return false;
    halt(); return true;
  }
  async function sequence(items, seconds, onStep) {
    for (let i = 0; i < items.length; i++) {
      onStep(i);
      const p = play(items[i].id, { ...items[i].cut, seconds }), mine = run;
      if (!await p || mine !== run) { onStep(-1); return; }
    }
    onStep(-1);
  }
  // The recorded reading, a breath, then again: three times in all.
  async function speak(id) {
    stop(); let mine = run;
    for (let i = 0; i < 3; i++) {
      const buf = await load(`media/say-${id}.mp3`).catch(() => null); if (!buf || mine !== run) return;
      const done = play('say-' + id, { seconds: buf.duration });
      mine = run;
      if (!await done) return;
      await pause(2200); if (mine !== run) return;
    }
  }
  async function effect(name, vol = 1) {
    if (ctx.state !== 'running') return;
    const buf = await load(`sfx/${name}.mp3`).catch(() => null); if (!buf) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = vol; src.buffer = buf; src.connect(g).connect(fx); src.start();
    if (vol >= 0.7 && now) { // dip the music under a big effect
      const t = ctx.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0.3, t, 0.08); music.gain.setTargetAtTime(1, t + buf.duration * 0.7, 0.5);
    }
  }
  return { ctx, load: id => load(`media/${id}.mp3`), play, stop, sequence, effect, speak, playing: () => now && now.id };
})();
