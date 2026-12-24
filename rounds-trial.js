// The rehearsal game (`npm run trial`): every round, two questions each, and none of the
// songs from the real one. Round names and rules come from rounds.js.
const main = require('./rounds');
const songs = {
  moonlight: ['Dancing in the Moonlight', 'Toploader', 2000],
  buttercup: ['Build Me Up Buttercup', 'The Foundations', 1968],
  tubthumping: ['Tubthumping', 'Chumbawamba', 1997],
  pokerface: ['Poker Face', 'Lady Gaga', 2008],
  toosexy: ["I'm Too Sexy", 'Right Said Fred', 1991],
  agadoo: ['Agadoo', 'Black Lace', 1984],
  tiger: ['Eye of the Tiger', 'Survivor', 1982],
  vivalavida: ['Viva la Vida', 'Coldplay', 2008],
  luftballons: ['99 Luftballons', 'Nena', 1983],
  aisepego: ['Ai Se Eu Te Pego', 'Michel Teló', 2011],
  iceice: ['Ice Ice Baby', 'Vanilla Ice', 1990],
  barbiegirl: ['Barbie Girl', 'Aqua', 1997],
  johnny: ['Johnny B. Goode', 'Chuck Berry', 1958],
  oddity: ['Space Oddity', 'David Bowie', 1969],
  vogue: ['Vogue', 'Madonna', 1990],
  royals: ['Royals', 'Lorde', 2013],
  ringoffire: ['Ring of Fire', 'Johnny Cash', 1963],
  amarillo: ['(Is This the Way To) Amarillo', 'Tony Christie', 1971],
  sevennation: ['Seven Nation Army', 'The White Stripes', 2003],
  sweetdreams: ['Sweet Dreams (Are Made of This)', 'Eurythmics', 1983],
  summernights: ['Summer Nights', 'John Travolta and Olivia Newton-John', 1978, { apple: 1440844694 }],
  mommy: ['I Saw Mommy Kissing Santa Claus', 'Jackson 5', 1970],
  walking: ['Walking in the Air', 'Aled Jones', 1985],
};
const c = (song, play, ask, options, extra = {}) => ({ type: 'choice', song, play, ask, options, ...extra });
const y = song => ({ type: 'year', song, play: 'clip', ask: 'What year did this come out?' });
const questions = {
  tune: [
    c('buttercup', 'clip', 'What is this song called?', ['Build Me Up Buttercup', 'Baby, Now That I’ve Found You', 'Sugar, Sugar', 'Bend Me, Shape Me']),
    c('moonlight', 'clip', 'What is this song called?', ['Dancing in the Moonlight', 'Moondance', 'Achy Breaky Heart', 'Bad Moon Rising'])],
  year: [y('tubthumping'), y('pokerface')],
  deadpan: [
    c('agadoo', 'speak', 'Which song is being read out?', ['Agadoo', 'The Lion Sleeps Tonight', 'Coconut', 'Club Tropicana'], { say: 'Agadoo, doo, doo. Push pineapple. Shake the tree.' }),
    c('toosexy', 'speak', 'Which song is being read out?', ['I’m Too Sexy', 'Sexy Back', 'Do Ya Think I’m Sexy?', 'You Sexy Thing'], { say: "I'm too sexy for my shirt. Too sexy for my shirt." })],
  backwards: [
    c('tiger', 'reverse', 'Which song is this, backwards?', ['Eye of the Tiger', 'The Final Countdown', 'Jump', 'Born to Run']),
    c('vivalavida', 'reverse', 'Which song is this, backwards?', ['Viva la Vida', 'Yellow', 'Fix You', 'Chasing Cars'])],
  earth: [
    c('luftballons', 'clip', 'Where is this song from?', ['Germany', 'Austria', 'Netherlands', 'Denmark', 'Czechia', 'Belgium'], { near: 'Austria', place: { id: '276', at: [10.4, 51], zoom: 5 }, note: 'Sung in German. The English version, 99 Red Balloons, was a UK number one in 1984.' }),
    c('aisepego', 'clip', 'Where is this song from?', ['Brazil', 'Portugal', 'Spain', 'Mexico', 'Angola', 'Italy'], { near: 'Portugal', place: { id: '076', at: [-52, -11], zoom: 2 }, note: 'Sung in Portuguese. The title means roughly “oh, if I catch you”.' })],
  memo: [
    c('iceice', 'speak', 'Which song is this memo about?', ['Ice Ice Baby', 'U Can’t Touch This', 'Cold as Ice', 'Stop! In the Name of Love'], { say: 'All parties are asked to cease activity, work jointly, and pay attention. I have returned, with a newly developed product.' }),
    c('barbiegirl', 'speak', 'Which song is this memo about?', ['Barbie Girl', 'Living Doll', 'Plastic Love', 'Girls Just Want to Have Fun'], { say: 'I am a doll, resident in a world of the same brand. It is constructed from plastic. My assessment of this is: fantastic.' })],
  order: [{ type: 'order', songs: ['johnny', 'oddity', 'vogue', 'royals'], play: 'four', ask: 'Put these in order, oldest first.' }],
  finish: [
    c('ringoffire', 'none', 'What comes next?', ['ring of fire', 'pan of chips', 'pile of tyres', 'shed in Hove'], { quote: 'I fell into a burning…' }),
    c('amarillo', 'none', 'What comes next?', ['pillow', 'armadillo', 'cat, though it objects', 'hot water bottle'], { quote: 'Every night I’ve been hugging my…' })],
  blink: [
    c('sweetdreams', 'blink', 'Who is this?', ['Eurythmics', 'Yazoo', 'The Human League', 'Depeche Mode']),
    c('sevennation', 'blink', 'Who is this?', ['The White Stripes', 'The Strokes', 'Arctic Monkeys', 'Franz Ferdinand'])],
  stage: [
    c('summernights', 'clip', 'Which musical is this from?', ['Grease', 'Hairspray', 'West Side Story', 'Footloose'])],
  finale: [
    c('mommy', 'speak', 'Which song is this memo about?', ['I Saw Mommy Kissing Santa Claus', 'Santa Claus Is Comin’ to Town', 'Mistletoe and Wine', 'Blue Christmas'], { say: 'I wish to report an incident beneath the mistletoe last night. It involved my mother, and a bearded visitor in red.' }),
    y('walking')],
};
module.exports = { songs, rounds: main.rounds.filter(r => questions[r.id]).map(r => ({ ...r, how: r.id === 'stage' ? 'A song from a musical. Name the show or the film.' : r.how, questions: questions[r.id] })) };
