// All the game content. Edit freely, then run `npm run fetch` to get any new songs.
//
// songs:  id -> [title, artist, year, cut]. The year is what the game marks against and shows
//         (Apple's dates are often those of a later compilation).
//         cut.apple  the exact Apple track to use (otherwise it searches)
//         cut.from, cut.to  the seconds to play while people are voting, chosen so that
//                    the clip doesn't sing the answer. The reveal plays from cut.hook, or the start.
// rounds: played in this order, each getting harder as it goes. In 'choice' questions the
//         FIRST option is the right answer; the server shuffles them.

const songs = {
  // Name that tune
  inthemood: ['In the Mood', 'Glenn Miller', 1939, { apple: 259203745 }],
  swan: ['Swan Lake', 'Tchaikovsky', 1877, { apple: 83361662, from: 11, hook: 11 }],
  baker: ['Baker Street', 'Gerry Rafferty', 1978, { apple: 693696670, to: 16 }],
  bittersweet: ['Bitter Sweet Symphony', 'The Verve', 1997, { apple: 1443258189 }],
  takefive: ['Take Five', 'Dave Brubeck', 1959, { apple: 193085790 }],
  // What year?
  downtown: ['Downtown', 'Petula Clark', 1964, { apple: 1620863759 }],
  asitwas: ['As It Was', 'Harry Styles', 2022, { apple: 1615585008 }],
  clock: ['Rock Around the Clock', 'Bill Haley and His Comets', 1954, { apple: 924296901 }],
  redwine: ['Red Red Wine', 'UB40', 1983, { apple: 724633552 }],
  getlucky: ['Get Lucky', 'Daft Punk', 2013, { apple: 636968288 }],
  // Stage and screen
  consider: ['Consider Yourself', 'Keith Hamshere and Martin Horsey', 1960, { apple: 444788512 }],
  howfar: ['How Far I’ll Go', 'Auli’i Cravalho', 2016, { apple: 1440635266 }],
  church: ['Get Me to the Church on Time', 'Stanley Holloway', 1964, { apple: 158521294 }],
  youllbeback: ['You’ll Be Back', 'Jonathan Groff', 2015, { apple: 1025212453 }],
  cheek: ['Cheek to Cheek', 'Fred Astaire', 1935, { apple: 217293802 }],
  // Backwards
  dancingqueen: ['Dancing Queen', 'ABBA', 1976],
  hakuna: ['Hakuna Matata', 'Nathan Lane and Ernie Sabella', 1994, { apple: 1445732931 }],
  rolling: ['Rolling in the Deep', 'Adele', 2010],
  kleine: ['Eine kleine Nachtmusik', 'Mozart', 1787, { apple: 41503696 }],
  // Where on earth?
  piraeus: ['Ta Pedia Tou Pirea', 'Melina Mercouri', 1960],
  pokarekare: ['Pōkarekare Ana', 'Hayley Westenra', 2003, { apple: 1452533995 }],
  kakhuri: ['Kakhuri', 'Trio Mandili', 2022, { apple: 1789519754 }],
  nanook: ['Seqinitta Qinngorpaatit', 'Nanook', 2009, { apple: 1565956566 }],
  jerusalema: ['Jerusalema', 'Master KG', 2019],
  yuve: ['Yuve Yuve Yu', 'The HU', 2018],
  // As heard on television
  knights: ['Dance of the Knights', 'Prokofiev', 1935, { apple: 726048198 }],
  nessun: ['Nessun Dorma', 'Puccini, sung by Pavarotti', 1926, { apple: 1440492092 }],
  newworld: ['New World Symphony', 'Dvořák', 1893, { apple: 339006496, from: 13, hook: 13 }],
  barwick: ['Barwick Green', 'Arthur Wood', 1924, { apple: 477046406 }],
  spartacus: ['Adagio from Spartacus', 'Khachaturian', 1954, { apple: 1452796632 }],
  // Office memo
  letitgo: ['Let It Go', 'Idina Menzel', 2013, { apple: 1440618281 }],
  jolene: ['Jolene', 'Dolly Parton', 1973, { apple: 216345135 }],
  hitroad: ['Hit the Road Jack', 'Ray Charles', 1961, { apple: 903334778 }],
  myway: ['My Way', 'Frank Sinatra', 1969, { apple: 1440848291 }],
  // Read without feeling
  underthesea: ['Under the Sea', 'Samuel E. Wright', 1989, { apple: 1437515996 }],
  silence: ['The Sound of Silence', 'Simon & Garfunkel', 1965, { apple: 192480260 }],
  dilly: ['Don’t Dilly Dally on the Way', 'made famous by Marie Lloyd', 1919, { apple: 1861999843 }],
  wuthering: ['Wuthering Heights', 'Kate Bush', 1978],
  // Put them in order
  meetagain: ["We'll Meet Again", 'Vera Lynn', 1939],
  dreamlover: ['Dream Lover', 'Bobby Darin', 1959],
  karma: ['Karma Chameleon', 'Culture Club', 1983],
  angels: ['Angels', 'Robbie Williams', 1997],
  wishstar: ['When You Wish Upon a Star', 'Pinocchio', 1940, { apple: 1437516318 }],
  bare: ['The Bare Necessities', 'The Jungle Book', 1967, { apple: 1437515999 }],
  circle: ['Circle of Life', 'The Lion King', 1994, { apple: 1437516340 }],
  bruno: ['We Don’t Talk About Bruno', 'Encanto', 2021, { apple: 1594677760 }],
  respect: ['Respect', 'Aretha Franklin', 1967, { apple: 933582121 }],
  maggie: ['Maggie May', 'Rod Stewart', 1971, { apple: 1426968402 }],
  feellove: ['I Feel Love', 'Donna Summer', 1977, { apple: 1442959426 }],
  whisper: ['Careless Whisper', 'George Michael', 1984, { apple: 429945616 }],
  // Finish the line
  favourite: ['My Favorite Things', 'Julie Andrews', 1965, { apple: 1550188248 }],
  amore: ["That's Amore", 'Dean Martin', 1953],
  antihero: ['Anti-Hero', 'Taylor Swift', 2022, { apple: 1649435022 }],
  rigby: ['Eleanor Rigby', 'The Beatles', 1966, { apple: 1440833905 }],
  mars: ['Life on Mars?', 'David Bowie', 1971, { apple: 1039798013 }],
  // Blink and you'll miss it
  wonderful: ['What a Wonderful World', 'Louis Armstrong', 1967, { apple: 1440787254 }],
  rehab: ['Rehab', 'Amy Winehouse', 2006, { apple: 1440856220 }],
  piaf: ['La Vie en rose', 'Édith Piaf', 1947, { apple: 833537266 }],
  madefor: ['What Was I Made For?', 'Billie Eilish', 2023, { apple: 1689239800 }],
  // Christmas finale
  mariah: ['All I Want for Christmas Is You', 'Mariah Carey', 1994],
  sugarplum: ['Dance of the Sugar Plum Fairy', 'Tchaikovsky', 1892, { apple: 1485259445 }],
  whitechristmas: ['White Christmas', 'Bing Crosby', 1942],
  rockinaround: ["Rockin' Around the Christmas Tree", 'Brenda Lee', 1958],
  bandaid: ["Do They Know It's Christmas?", 'Band Aid', 1984],
  eastseventeen: ['Stay Another Day', 'East 17', 1994],
  snowman: ['Snowman', 'Sia', 2017, { apple: 1440098017 }],
  lastchristmas: ['Last Christmas', 'Wham!', 1984],
};

// play:  'clip'    the song, straight
//        'reverse' the song backwards
//        'blink'   1 second, then 3, then 8; worth less each time
//        'speak'   a recorded voice reads `say` (see tools/say.py)
//        'none'    silence until the reveal
// earth(): `near` is the option worth 40; `place` is what the globe zooms to.
const choice = (song, play, ask, options, extra = {}) => ({ type: 'choice', song, play, ask, options, ...extra });
const earth = (song, options, near, place, note) => choice(song, 'clip', 'Where is this song from?', options, { near, place, note });
const year = song => ({ type: 'year', song, play: 'clip', ask: 'What year did this come out?' });
const order = (...ids) => ({ type: 'order', songs: ids, play: 'four', ask: 'Put these in order, oldest first.' });

const rounds = [
  {
    id: 'tune', name: 'Name that tune',
    how: 'Listen, talk it over, pick the title. Nobody is going to sing it for you.',
    questions: [
      choice('inthemood', 'clip', 'What is this tune called?', ['In the Mood', 'Moonlight Serenade', 'Chattanooga Choo Choo', 'Pennsylvania 6-5000']),
      choice('swan', 'clip', 'Which ballet is this from?', ['Swan Lake', 'The Nutcracker', 'The Sleeping Beauty', 'Giselle']),
      choice('bittersweet', 'clip', 'What is this called?', ['Bitter Sweet Symphony', 'The Drugs Don’t Work', 'Don’t Look Back in Anger', 'A Design for Life']),
      choice('baker', 'clip', 'What is this called?', ['Baker Street', 'Year of the Cat', 'Waterloo Sunset', 'Sultans of Swing']),
      choice('takefive', 'clip', 'What is this called?', ['Take Five', 'So What', 'Blue Rondo à la Turk', 'Take the “A” Train']),
    ],
  },
  {
    id: 'year', name: 'What year was that?',
    how: 'Set the year the song came out. Spot on scores 150, and close guesses score too.',
    questions: ['downtown', 'asitwas', 'clock', 'redwine', 'getlucky'].map(id => id === 'clock' ? { ...year(id), note: 'It took another year, and a film, to reach number one.' } : year(id)),
  },
  {
    id: 'stage', name: 'Stage and screen',
    how: 'One song each from five musicals, old Hollywood to Disney. Name the show or the film.',
    questions: [
      choice('consider', 'clip', 'Which musical is this from?', ['Oliver!', 'Mary Poppins', 'Fiddler on the Roof', 'Chitty Chitty Bang Bang']),
      choice('howfar', 'clip', 'Which Disney film is this from?', ['Moana', 'Frozen', 'Tangled', 'Brave'], { note: 'Auli’i Cravalho was fourteen when she was cast.' }),
      choice('church', 'clip', 'Which musical is this from?', ['My Fair Lady', 'Me and My Girl', 'Half a Sixpence', 'Guys and Dolls']),
      choice('youllbeback', 'clip', 'Which musical is this from?', ['Hamilton', 'Six', 'Les Misérables', 'The Book of Mormon'], { note: 'King George III, writing to America as if it had just left him.' }),
      choice('cheek', 'clip', 'Which Fred Astaire film is this from?', ['Top Hat', 'Swing Time', 'Easter Parade', 'Funny Face'], { note: 'He sang it to Ginger Rogers, whose dress shed feathers all over the set.' }),
    ],
  },
  {
    id: 'deadpan', name: 'Read without feeling',
    how: 'Real lyrics, read out like the terms and conditions. You’ll hear each one more than once.',
    questions: [
      choice('underthesea', 'speak', 'Which song is being read out?', ['Under the Sea', 'Octopus’s Garden', 'Part of Your World', 'Beyond the Sea'], { say: "The seaweed is always greener. In somebody else's lake." }),
      choice('silence', 'speak', 'Which song is being read out?', ['The Sound of Silence', 'Mad World', 'Bridge over Troubled Water', 'Streets of London'], { say: 'People talking without speaking. People hearing without listening.' }),
      choice('dilly', 'speak', 'Which music hall song is being read out?', ['Don’t Dilly Dally on the Way', 'Any Old Iron', 'Knees Up Mother Brown', 'Daisy Bell'], { say: 'Off went the van, with my home packed in it. I walked behind, with my old cock linnet.' }),
      choice('wuthering', 'speak', 'Which song is being read out?', ['Wuthering Heights', 'Running Up That Hill', 'Sweet Dreams', 'Total Eclipse of the Heart'], { say: 'Bad dreams in the night. They told me I was going to lose the fight.' }),
    ],
  },
  {
    id: 'backwards', name: 'Wrong way round',
    how: 'The music is playing backwards. The reveal plays it forwards.',
    questions: [
      choice('dancingqueen', 'reverse', 'Which ABBA song is this, backwards?', ['Dancing Queen', 'Mamma Mia', 'Fernando', 'Super Trouper']),
      choice('hakuna', 'reverse', 'Which Disney song is this, backwards?', ['Hakuna Matata', 'Be Our Guest', 'You’ve Got a Friend in Me', 'Prince Ali']),
      choice('kleine', 'reverse', 'Which classical piece is this, backwards?', ['Eine kleine Nachtmusik', 'Spring, from The Four Seasons', 'Beethoven’s Fifth', 'The Marriage of Figaro overture'], { note: 'Mozart, going the wrong way.' }),
      choice('rolling', 'reverse', 'Which song is this, backwards?', ['Rolling in the Deep', 'Set Fire to the Rain', 'Mercy', 'You’ve Got the Love']),
    ],
  },
  {
    id: 'earth', name: 'Where on earth?',
    how: 'Songs in other languages. Pick where it’s from for 100. A close cousin of the language scores 40.',
    questions: [
      earth('piraeus', ['Greece', 'Cyprus', 'Italy', 'Turkey', 'Croatia', 'Portugal'], 'Cyprus', { id: '300', at: [22.5, 39], zoom: 7 }, 'Sung in Greek. From the 1960 film Never on Sunday, and it won the Oscar for best song.'),
      earth('jerusalema', ['South Africa', 'Zimbabwe', 'Kenya', 'Nigeria', 'Jamaica', 'Ghana'], 'Zimbabwe', { id: '710', at: [25, -29], zoom: 3.4 }, 'Sung in Zulu. Its dance routine went round the world in 2020.'),
      earth('pokarekare', ['New Zealand', 'Cook Islands', 'Hawaii', 'Samoa', 'Fiji', 'Tonga'], 'Cook Islands', { id: '554', at: [173, -41], zoom: 4 }, 'Sung in Māori. A love song from around the time of the First World War.'),
      earth('yuve', ['Mongolia', 'Kazakhstan', 'Finland', 'Tibet', 'Kyrgyzstan', 'North Korea'], null, { id: '496', at: [104, 47], zoom: 3.6 }, 'Sung in Mongolian, with throat singing and horsehead fiddles.'),
      earth('kakhuri', ['Georgia', 'Armenia', 'Bulgaria', 'Albania', 'Azerbaijan', 'Corsica'], null, { id: '268', at: [43.5, 42.2], zoom: 7 }, 'Sung in Georgian, which is not related to any of its neighbours’ national languages.'),
      earth('nanook', ['Greenland', 'Northern Canada', 'Iceland', 'Faroe Islands', 'Estonia', 'Lapland'], 'Northern Canada', { id: '304', at: [-42, 70], zoom: 2.2 }, 'Sung in Greenlandic, a cousin of the Inuktitut spoken in Canada.'),
    ],
  },
  {
    id: 'memo', name: 'As per my last email',
    how: 'The compliance department has rewritten a famous song, and will now read it out. Which one is it?',
    questions: [
      choice('letitgo', 'speak', 'Which song is this memo about?', ['Let It Go', 'Baby, It’s Cold Outside', 'Shake It Off', 'Into the Unknown'], { say: 'I no longer intend to suppress this. I shall be turning away, and closing the door with some force. For the record, the temperature has at no point been a concern.' }),
      choice('jolene', 'speak', 'Which song is this memo about?', ['Jolene', 'Stand by Your Man', 'The Boy Is Mine', 'Ruby, Don’t Take Your Love to Town'], { say: 'I am writing to request that you do not take my husband. I accept that you could do so with minimal effort. I have now raised this with you by name on four occasions.' }),
      choice('hitroad', 'speak', 'Which song is this memo about?', ['Hit the Road Jack', '50 Ways to Leave Your Lover', 'Go Your Own Way', 'These Boots Are Made for Walkin’'], { say: 'You are required to vacate the premises, by public highway, and should not return at any future date. This instruction is issued four times, for the avoidance of doubt.' }),
      choice('myway', 'speak', 'Which song is this memo about?', ['My Way', 'I Will Survive', 'Non, je ne regrette rien', 'Always Look on the Bright Side of Life'], { say: 'As my tenure draws to a close, I am confident in my record. Minor exceptions were noted, though none met the threshold for reporting. At no stage was standard procedure followed.' }),
    ],
  },
  {
    id: 'order', name: 'Put them in order',
    how: 'Four short clips. Tap them in order, oldest first. 25 for each one in the right place, and 50 more for all four.',
    questions: [
      order('wishstar', 'bare', 'circle', 'bruno'),
      order('meetagain', 'dreamlover', 'karma', 'angels'),
      order('respect', 'maggie', 'feellove', 'whisper'),
    ],
  },
  {
    id: 'heard', name: 'As heard on',
    how: 'Grand music that found a second career on television or radio. Where do you know it from?',
    questions: [
      choice('knights', 'clip', 'Which TV programme uses this?', ['The Apprentice', 'Dragons’ Den', 'Mastermind', 'The Weakest Link'], { note: 'Dance of the Knights, from the ballet Romeo and Juliet.' }),
      choice('nessun', 'clip', 'Which event did the BBC use this for?', ['The 1990 World Cup', 'The 1992 Olympics', 'Wimbledon', 'The Last Night of the Proms'], { note: 'Nessun Dorma, from the opera Turandot. It took Pavarotti to number two.' }),
      choice('newworld', 'clip', 'Which advert made this famous?', ['Hovis', 'Hamlet cigars', 'Old Spice', 'British Airways'], { note: 'The boy pushing his bike up the hill, filmed in 1973 in Shaftesbury, Dorset.' }),
      choice('barwick', 'clip', 'Which radio programme does this belong to?', ['The Archers', 'Desert Island Discs', 'Gardeners’ Question Time', 'The Shipping Forecast'], { note: 'Barwick Green, a maypole dance. The Archers has used it since 1950.' }),
      choice('spartacus', 'clip', 'Which TV drama was this the theme for?', ['The Onedin Line', 'Poldark', 'Upstairs, Downstairs', 'The Forsyte Saga'], { note: 'From the ballet Spartacus. The ships came later.' }),
    ],
  },
  {
    id: 'finish', name: 'Finish the line',
    how: 'We give you the start of a lyric. Singing the answer is encouraged, but only the phone counts.',
    questions: [
      choice('favourite', 'none', 'What comes next?', ['kittens', 'rabbits', 'puppies', 'tabbies'], { quote: 'Raindrops on roses and whiskers on…' }),
      choice('amore', 'none', 'What comes next?', ['pizza pie', 'apple pie', 'custard pie', 'cherry pie'], { quote: 'When the moon hits your eye like a big…' }),
      choice('antihero', 'none', 'What comes next?', ['problem, it’s me', 'villain, it’s me', 'drama, it’s me', 'reason, it’s me'], { quote: 'It’s me. Hi. I’m the…' }),
      choice('rigby', 'none', 'What comes next?', ['wedding has been', 'couple were wed', 'choir had been', 'sermon was read'], { quote: 'Picks up the rice in the church where a…' }),
      choice('mars', 'none', 'What comes next?', ['affair', 'town', 'world', 'room'], { quote: 'It’s a God-awful small…' }),
    ],
  },
  {
    id: 'blink', name: 'Blink and you’ll miss it',
    how: 'You hear one second, then three, then eight. Lock in early for 150, later for 100 or 50.',
    questions: [
      choice('wonderful', 'blink', 'Who is this?', ['Louis Armstrong', 'Nat King Cole', 'Fats Domino', 'Ray Charles']),
      choice('rehab', 'blink', 'Who is this?', ['Amy Winehouse', 'Duffy', 'Adele', 'Paloma Faith']),
      choice('piaf', 'blink', 'Who is this?', ['Édith Piaf', 'Marlene Dietrich', 'Josephine Baker', 'Juliette Gréco']),
      choice('madefor', 'blink', 'Who is this?', ['Billie Eilish', 'Lana Del Rey', 'Lorde', 'Gracie Abrams']),
    ],
  },
  {
    id: 'finale', name: 'The Christmas single', double: true,
    how: 'A bit of everything, all of it festive. Every point counts double.',
    questions: [
      choice('mariah', 'speak', 'Which song is this memo about?', ['All I Want for Christmas Is You', 'Santa Baby', 'Merry Christmas Everyone', 'Lonely This Christmas'], { say: 'Please note that my requirements this festive season are minimal. The gifts beneath the tree are not of interest. My list contains one item. It is you.' }),
      choice('sugarplum', 'clip', 'What is this called?', ['Dance of the Sugar Plum Fairy', 'Waltz of the Flowers', 'Carol of the Bells', 'The Skaters’ Waltz'], { note: 'From The Nutcracker. That’s a celesta, brand new at the time.' }),
      choice('whitechristmas', 'none', 'What comes next?', ['sleigh bells in the snow', 'church bells ringing low', 'carols soft and low', 'reindeer in the snow'], { quote: 'Where the treetops glisten, and children listen, to hear…' }),
      choice('lastchristmas', 'reverse', 'Which song is this, backwards?', ['Last Christmas', 'Driving Home for Christmas', 'Wonderful Christmastime', 'Step into Christmas']),
      order('rockinaround', 'bandaid', 'eastseventeen', 'snowman'),
    ],
  },
];

// Not questions: what the TV plays between them.
const music = { lobby1: 394316141, lobby2: 1650319533, lobby3: 697244674, race: 1589474523, winner: 693368074 };

module.exports = { songs, rounds, music };
