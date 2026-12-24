// The twelve players' records. Each is a 7-inch single with a face on the label.
const LOOKS = [
  { name: 'Party hat', label: '#f4b92f', face: 'smile', extra: 'hat' },
  { name: 'Moustache', label: '#a9d8ee', face: 'flat', extra: 'tache' },
  { name: 'Glasses', label: '#f5a3b5', face: 'smile', extra: 'specs' },
  { name: 'Antlers', label: '#d99a63', face: 'smile', extra: 'antlers' },
  { name: 'Headphones', label: '#a8d9a0', face: 'smile', extra: 'cans' },
  { name: 'Crown', label: '#d3c1ef', face: 'smirk', extra: 'crown' },
  { name: 'Bow tie', label: '#f7f9f5', face: 'smile', extra: 'bow' },
  { name: 'Bobble hat', label: '#ff8a65', face: 'smile', extra: 'bobble' },
  { name: 'Sunglasses', label: '#e6e04e', face: 'smirk', extra: 'shades' },
  { name: 'Earrings', label: '#6fc7bd', face: 'lips', extra: 'rings' },
  { name: 'Monocle', label: '#c9d0d6', face: 'flat', extra: 'monocle' },
  { name: 'Quiff', label: '#ee6f8e', face: 'smirk', extra: 'quiff' },
];
const INK = '#241623';
const EXTRAS = {
  hat: '<path d="M36 12 52-18 66 10Z" fill="#cf2350" stroke="#241623" stroke-width="2.5"/><path d="M41 3 61 0M46-7 57-9" stroke="#fff" stroke-width="3"/><circle cx="52" cy="-18" r="5" fill="#fff" stroke="#241623" stroke-width="2"/>',
  tache: '<path d="M50 57c-4-5-13-4-17 2 6 4 13 3 17-1 4 4 11 5 17 1-4-6-13-7-17-2Z" fill="#241623"/>',
  specs: '<g fill="#ffffff99" stroke="#241623" stroke-width="2.6"><circle cx="40" cy="45" r="8"/><circle cx="60" cy="45" r="8"/><path d="M48 45h4" /></g>',
  antlers: '<g fill="none" stroke="#d9a066" stroke-width="5" stroke-linecap="round"><path d="M34 8C26-2 24-10 26-20M28-4 15-9M66 8c8-10 10-18 8-28M72-4l13-5"/></g>',
  cans: '<path d="M4 50C2-14 98-14 96 50" fill="none" stroke="#f7f9f5" stroke-width="6"/><rect x="-4" y="38" width="14" height="28" rx="6" fill="#cf2350" stroke="#241623" stroke-width="2.5"/><rect x="90" y="38" width="14" height="28" rx="6" fill="#cf2350" stroke="#241623" stroke-width="2.5"/>',
  crown: '<path d="M28 10 24-14 38-3 50-20 62-3 76-14 72 10Z" fill="#f4b92f" stroke="#241623" stroke-width="2.5" stroke-linejoin="round"/>',
  bow: '<path d="M50 88 30 78v20ZM50 88l20-10v20Z" fill="#cf2350" stroke="#241623" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="88" r="5" fill="#cf2350" stroke="#241623" stroke-width="2.5"/>',
  bobble: '<path d="M22 12C24-14 76-14 78 12Z" fill="#3b7dbb" stroke="#241623" stroke-width="2.5"/><rect x="18" y="7" width="64" height="11" rx="5" fill="#fff" stroke="#241623" stroke-width="2.5"/><circle cx="50" cy="-13" r="8" fill="#fff" stroke="#241623" stroke-width="2.5"/>',
  shades: '<path d="M29 39h42l-3 11q-8 5-15-1l-3-6-3 6q-7 6-15 1Z" fill="#241623"/>',
  rings: '<g fill="none" stroke="#f4b92f" stroke-width="4"><circle cx="6" cy="72" r="7"/><circle cx="94" cy="72" r="7"/></g>',
  monocle: '<circle cx="60" cy="45" r="8.5" fill="#ffffff99" stroke="#f4b92f" stroke-width="3"/><path d="M67 50q8 14 2 26" fill="none" stroke="#f4b92f" stroke-width="2"/>',
  quiff: '<path d="M24 14C14-8 40-22 66-14c14 4 14 16 4 18 6 2 4 8 0 10C54 4 38 6 24 14Z" fill="#7a4a24" stroke="#241623" stroke-width="2.5"/>',
};
const MOUTHS = {
  smile: '<path d="M41 57q9 9 18 0" fill="none" stroke="#241623" stroke-width="3" stroke-linecap="round"/>',
  flat: '<path d="M44 63h12" stroke="#241623" stroke-width="3" stroke-linecap="round"/>',
  smirk: '<path d="M43 59q9 4 15-3" fill="none" stroke="#241623" stroke-width="3" stroke-linecap="round"/>',
  lips: '<path d="M42 58q4-4 8-1 4-3 8 1-8 8-16 0Z" fill="#cf2350" stroke="#241623" stroke-width="1.5"/>',
  oh: '<ellipse cx="50" cy="60" rx="5" ry="6" fill="#241623"/>',
};
function recordArt(look, mood) {
  const L = LOOKS[look] || LOOKS[0];
  const dizzy = '<path d="M36 41l8 8m0-8-8 8M56 41l8 8m0-8-8 8" stroke="#241623" stroke-width="3" stroke-linecap="round"/>';
  const eyes = mood === 'sad' ? dizzy : '<circle cx="40" cy="45" r="3.6" fill="#241623"/><circle cx="60" cy="45" r="3.6" fill="#241623"/>';
  return `<svg class="team-art" viewBox="0 0 100 100" aria-hidden="true"><g class="disc"><circle cx="50" cy="50" r="48" fill="${INK}" stroke="#f7f9f5" stroke-width="2.5"/><g fill="none" stroke="#6a5768" stroke-width="1.2"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="37"/><circle cx="50" cy="50" r="32"/></g><circle cx="50" cy="50" r="27" fill="${L.label}"/></g>${eyes}${mood === 'sad' ? MOUTHS.oh : MOUTHS[L.face]}${EXTRAS[L.extra]}</svg>`;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
