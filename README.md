# Needle Drop

A music quiz for a living room full of people of all ages. The questions play on the TV, and everyone
votes on their phones. There is no app to install and nobody needs an account.

![The lobby on the TV, with a code for phones to scan](docs/tv-lobby.jpg)

> **Spoiler warning:** `rounds.js` contains every question and answer in the main game. If you want to
> play, don't open it. The two trial games use different songs, so you can test everything safely.

## How a game works

1. A laptop runs the game and shows it on the TV.
2. Players scan the code on the TV with their phone camera and choose a team name. Sharing a phone
   between two works well. Up to 12 teams can play.
3. A song plays, everyone votes, and the TV reveals the answer when all the votes are in or time runs out.
4. After 12 rounds, the winners get the gold disc.

| A question on the TV | The ending |
| --- | --- |
| ![A question with four answers and a record as the timer](docs/tv-question.jpg) | ![The winning team on a gold disc](docs/tv-winner.jpg) |

<img src="docs/phones.png" alt="The phone page: joining, and answering a question" width="480">

The main game has 55 questions and takes roughly 70 to 85 minutes. You can drop rounds to shorten it.

## Set it up

You need:

- a Linux computer, or Windows with [WSL](https://learn.microsoft.com/windows/wsl/install)
  (Mac should work too, but hasn't been tested)
- [Node.js](https://nodejs.org) 20 or newer (tested on 24)
- [ffmpeg](https://ffmpeg.org/download.html)
- an internet connection

**1. Get the game**

```sh
git clone https://github.com/davidmonisweston/music-game.git
cd music-game
npm install
```

**2. Download the songs.** This saves a 30-second Apple preview of each one, and takes a few minutes.
It shows only a count, so it won't spoil anything.

```sh
npm run fetch
```

**3. Add cloudflared**, which lets phones reach the game. Download the file for your computer from the
[cloudflared releases page](https://github.com/cloudflare/cloudflared/releases/latest). On most PCs
that's `cloudflared-linux-amd64`; on ARM it's `cloudflared-linux-arm64`. Save it as `bin/cloudflared`,
then make it runnable:

```sh
chmod +x bin/cloudflared
```

You don't need a Cloudflare account or admin rights.

## Play

| Command | What it starts |
| --- | --- |
| `npm start` | the main game |
| `npm run trial` | a short rehearsal, with different songs |
| `npm run trial2` | a second rehearsal, different again |

1. Connect the laptop to the TV, and send its sound there too.
2. Run one of the commands. On WSL, the TV page opens in Chrome by itself. Otherwise, open the TV link
   printed in the terminal. Keep that link to yourself, because it controls the game.
3. Press **F** for full screen.
4. When everyone has joined, press **Space**.

To stop, press Ctrl+C in the terminal.

### Keys for the host

| Key | What it does |
| --- | --- |
| Space | next, or reveal the answer now |
| P | pause |
| T | add 15 seconds |
| R | play the song again |
| F | full screen on or off |
| J | show the join code, for latecomers |
| S | settings: choose rounds, change the pace, remove a team, add practice teams, start again |

## Scoring

| Question | Points |
| --- | --- |
| Most questions | 100 |
| What year was that? | 150 spot on, 100 within 1 year, 75 within 3, 50 within 5, 25 within 10 |
| Put them in order | 25 for each in the right place, plus 50 for all four |
| Where on earth? | 100, or 40 for a close cousin of the language |
| Blink and you'll miss it | 150, 100 or 50: the sooner you lock in, the more it's worth |

Each team has one **joker**, which doubles its points for a whole round. The last round counts double
for everyone, so jokers can't be played there.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| The TV page was closed | Open the TV link again. The game carries on. |
| The terminal was closed | Run the same command again. Scores are kept for six hours, but the phones get a new address: scan the new code, then tap your team under "Already playing?". |
| It resumes an old game | Add `-- --new`, for example `npm start -- --new`. This wipes the scores. |
| It says songs are missing | Run `npm run fetch` again. |
| No sound | Click the TV page once, then check the computer is sending sound to the TV. |
| It won't start because the port is in use | Another copy is running. Stop it with Ctrl+C. |

## Make your own quiz

Edit `rounds.js`. The notes at the top and above the rounds explain the format. Then:

- **New songs:** run `npm run fetch`.
- **New lines for the voice to read:** run `tools/say.py`, which needs
  [Piper](https://github.com/OHF-Voice/piper1-gpl). Instructions are at the top of the file.
- **New countries for the globe:** run `node build-world.js`.

To try it on one computer without phones joining over the internet, run `npm run start:local` and add
practice teams in settings.

## What's in here

| File | What it is |
| --- | --- |
| `server.js` | runs the game: questions, timing, votes and scores |
| `rounds.js` | the main game's questions and answers |
| `rounds-trial.js`, `rounds-trial2.js` | the two rehearsals |
| `public/tv.*`, `public/tv-sound.js` | the TV page |
| `public/play.html` | the phone page |
| `fetch-audio.js` | downloads the song previews |
| `tools/` | makes the voice recordings and sound effects |

Phones never receive the answers before the reveal.

## Credits

Song previews and sleeves come from Apple's iTunes service and belong to their owners, so they are
downloaded to your computer and not stored here. Fonts: Gloock, Atkinson Hyperlegible and Bowlby One.
Maps: Natural Earth, through world-atlas and D3. Voice: Piper. Instruments: GeneralUser GS.
