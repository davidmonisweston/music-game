// Rebuilds public/vendor/world.json. Run after adding a country to an earth() question.
const t = require('topojson-client'), fs = require('fs');
const near = require('world-atlas/countries-50m.json'), far = require('world-atlas/countries-110m.json');
const ids = new Set([...require('./rounds').rounds, ...require('./rounds-trial').rounds, ...require('./rounds-trial2').rounds].flatMap(r => r.questions).filter(q => q.place).map(q => q.place.id));
const answers = t.feature(near, near.objects.countries).features.filter(f => ids.has(f.id)).map(f => ({ type: 'Feature', id: f.id, geometry: f.geometry }));
const missing = [...ids].filter(id => !answers.some(a => a.id === id));
if (missing.length) throw new Error('No such country code: ' + missing);
const level = w => ({ land: t.feature(w, w.objects.land), borders: t.mesh(w, w.objects.countries, (a, b) => a !== b) });
fs.writeFileSync(__dirname + '/public/vendor/world.json', JSON.stringify({ far: level(far), near: level(near), answers }, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v));
console.log(answers.length + ' countries ready');
