# Emberfall Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Akmaludien/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Akmaludien/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A card duel against the Storm Warden, built for the
[make.fun](https://make.fun) best card game bounty. Four suits — Ember,
Tide, Gale, Stone — one telegraphed opponent, and a Resonance rule that
rewards chaining a suit: play two Ember cards in a row and the second
hits for +3.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server, e.g. `node serve.ts`). No network, no build step.

- **Click a card or press 1–7** — play it
- **Space / Enter** — end your turn
- **H** — help · **M** — mute · **R** — duel again from an end screen

Pick a relic and a difficulty on the title screen, then bring the Warden
to 0 HP. He telegraphs his intent before your turn — if he means to
strike for 13, guard or heal now, because he really will. Burn ticks at
dawn, Chill steals energy, shield halves overnight, and Pierce ignores
shield entirely.

## Structure

- `game/index.html` — page shell: table, title, end screens, help
- `game/css/table.css` — felt, panels, battlefield, intent, log
- `game/css/cards.css` — card faces, backs and the hand fan
- `game/css/screens.css` — title, victory, defeat and help overlays
- `game/src/cards.js` — the four suits, 18 cards, relics, difficulties
- `game/src/state.js` — duel state and rules (Resonance, burn, chill)
- `game/src/ai.js` — the Warden's planner and telegraphed intent
- `game/src/render.js` — drawing cards, hands, panels and the field
- `game/src/fx.js` — ember field, bursts, floating numbers, shake
- `game/src/audio.js` — synthesized WebAudio sound, no audio files
- `game/src/input.js` — mouse and keyboard
- `game/src/shots.js` — deterministic poses for the entry screenshots
- `game/src/main.js` — boot, screens and turn flow
- `main.ts` — copies `game/` + `screenshots/` to the output, writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

## License

MIT — see `LICENSE`.
