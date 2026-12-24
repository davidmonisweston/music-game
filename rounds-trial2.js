// A second rehearsal (`npm run trial2`): different songs from both the first one and the real game.
const main = require('./rounds');
const songs = {
  entertainer: ['The Entertainer', 'Marvin Hamlisch', 1973],
  apache: ['Apache', 'The Shadows', 1960],
  believer: ["I'm a Believer", 'The Monkees', 1966],
  uptown: ['Uptown Funk', 'Mark Ronson', 2014],
  goodmorning: ['Good Morning', 'Gene Kelly', 1952],
  memory: ['Memory', 'Elaine Paige', 1981],
  wannabe: ['Wannabe', 'Spice Girls', 1996],
  common: ['Common People', 'Pulp', 1995],
  takeonme: ['Take On Me', 'a-ha', 1985],
  prayer: ["Livin' on a Prayer", 'Bon Jovi', 1986],
  ievan: ['Ievan Polkka', 'Loituma', 1995],
  trollabundin: ['Trøllabundin', 'Eivør', 2004],
  stayin: ["Stayin' Alive", 'Bee Gees', 1977],
  rocketman: ['Rocket Man', 'Elton John', 1972],
  suede: ['Blue Suede Shoes', 'Elvis Presley', 1956],
  vibrations: ['Good Vibrations', 'The Beach Boys', 1966],
  eileen: ['Come On Eileen', 'Dexys Midnight Runners', 1982],
  crazyinlove: ['Crazy in Love', 'Beyoncé', 2003],
  libertybell: ['The Liberty Bell', 'Sousa', 1893],
  soullimbo: ['Soul Limbo', "Booker T. & the M.G.'s", 1968],
  gambler: ['The Gambler', 'Kenny Rogers', 1978],
  brightside: ['Mr. Brightside', 'The Killers', 2003],
  thebest: ['The Best', 'Tina Turner', 1989],
  patsy: ['Crazy', 'Patsy Cline', 1961],
  rudolph: ['Rudolph the Red-Nosed Reindeer', 'Gene Autry', 1949],
  slade: ['Merry Xmas Everybody', 'Slade', 1973],
};
const c = (song, play, ask, options, extra = {}) => ({ type: 'choice', song, play, ask, options, ...extra });
const y = song => ({ type: 'year', song, play: 'clip', ask: 'What year did this come out?' });
const questions = {
  tune: [
    c('entertainer', 'clip', 'What is this called?', ['The Entertainer', 'Maple Leaf Rag', 'Tiger Rag', 'Kitten on the Keys'], { note: 'A Scott Joplin rag from 1902, revived for the film The Sting.' }),
    c('apache', 'clip', 'What is this called?', ['Apache', 'Telstar', 'Wonderful Land', 'Walk, Don’t Run'])],
  year: [y('believer'), y('uptown')],
  stage: [
    c('memory', 'clip', 'Which musical is this from?', ['Cats', 'Evita', 'Chess', 'Sunset Boulevard']),
    c('goodmorning', 'clip', 'Which film is this from?', ['Singin’ in the Rain', 'An American in Paris', 'On the Town', 'High Society'])],
  deadpan: [
    c('wannabe', 'speak', 'Which song is being read out?', ['Wannabe', 'Never Ever', 'I Want It That Way', 'Say You’ll Be There'], { say: "If you want my future, forget my past. If you want to get with me, better make it fast." }),
    c('common', 'speak', 'Which song is being read out?', ['Common People', 'Parklife', 'Up the Junction', 'Girls & Boys'], { say: 'She came from Greece. She had a thirst for knowledge.' })],
  backwards: [
    c('takeonme', 'reverse', 'Which song is this, backwards?', ['Take On Me', 'Enola Gay', 'Just Can’t Get Enough', 'Tainted Love']),
    c('prayer', 'reverse', 'Which song is this, backwards?', ['Livin’ on a Prayer', 'Don’t Stop Believin’', 'The Final Countdown', 'Summer of ’69'])],
  earth: [
    c('ievan', 'clip', 'Where is this song from?', ['Finland', 'Estonia', 'Hungary', 'Latvia', 'Sweden', 'Slovakia'], { near: 'Estonia', place: { id: '246', at: [26, 64.5], zoom: 4 }, note: 'Sung in a dialect of Finnish. It’s about a young man determined to dance with Ieva.' }),
    c('trollabundin', 'clip', 'Where is this song from?', ['Faroe Islands', 'Iceland', 'Scotland', 'Norway', 'Ireland', 'Greenland'], { near: 'Iceland', place: { id: '234', at: [-6.9, 62], zoom: 14 }, note: 'Sung in Faroese, spoken by about 70,000 people. The title means “spellbound”.' })],
  memo: [
    c('stayin', 'speak', 'Which song is this memo about?', ['Stayin’ Alive', 'I Will Survive', 'Help!', 'I’m Still Standing'], { say: 'This is a routine status update. Whether you are a brother, or a mother, I can confirm that I remain operational. My manner of walking should make my position clear.' }),
    c('rocketman', 'speak', 'Which song is this memo about?', ['Rocket Man', 'Leaving on a Jet Plane', 'Starman', 'Fly Me to the Moon'], { say: 'Please note that I will be out of the office from nine a.m. My wife has completed the packing. I expect the assignment to last a very long time, and the location is unsuitable for children.' })],
  order: [{ type: 'order', songs: ['suede', 'vibrations', 'eileen', 'crazyinlove'], play: 'four', ask: 'Put these in order, oldest first.' }],
  heard: [
    c('libertybell', 'clip', 'Which TV programme used this?', ['Monty Python’s Flying Circus', 'Dad’s Army', 'The Goodies', 'Trumpton'], { note: 'The Liberty Bell, a march by Sousa from 1893.' }),
    c('soullimbo', 'clip', 'Which sport did the BBC use this for?', ['Cricket', 'Snooker', 'Skiing', 'Tennis'])],
  finish: [
    c('gambler', 'none', 'What comes next?', ['fold ’em', 'scold ’em', 'mould ’em', 'refund ’em'], { quote: 'You’ve got to know when to hold ’em, know when to…' }),
    c('brightside', 'none', 'What comes next?', ['just fine', 'all right', 'my time', 'OK'], { quote: 'Coming out of my cage, and I’ve been doing…' })],
  blink: [
    c('thebest', 'blink', 'Who is this?', ['Tina Turner', 'Cher', 'Whitney Houston', 'Chaka Khan']),
    c('patsy', 'blink', 'Who is this?', ['Patsy Cline', 'Connie Francis', 'Loretta Lynn', 'Dusty Springfield'])],
  finale: [
    c('rudolph', 'speak', 'Which song is this memo about?', ['Rudolph the Red-Nosed Reindeer', 'Frosty the Snowman', 'Little Donkey', 'Jingle Bells'], { say: 'It has been reported that a colleague was excluded from group games, owing to the appearance of his nose. Following heavy fog, he has been promoted.' }),
    y('slade')],
};
const how = { stage: 'Songs from musicals. Name the show or the film.' };
module.exports = { songs, rounds: main.rounds.filter(r => questions[r.id]).map(r => ({ ...r, how: how[r.id] || r.how, questions: questions[r.id] })) };
