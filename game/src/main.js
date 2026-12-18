// Emberfall Duel — boot, screens and turn flow.
//
// Title (pick a relic and a difficulty) -> duel (your turn, then the
// Warden plays his telegraphed plan card by card) -> victory or defeat
// with stats and a rank. Rules live in state.js, the Warden in ai.js,
// drawing in render.js; this file conducts.

import { DIFFICULTIES, RELICS, SUITS, cardById } from "./cards.js";
import { planWardenTurn, telegraphIntent } from "./ai.js";
import { beginTurn, duelOutcome, logLine, newDuel, playCard, victoryRank } from "./state.js";
import { cardFace, renderTable, suitGlyph } from "./render.js";
import { burstAt, floatText, pulsePanel, shakeTable, startEmberField } from "./fx.js";
import { isMuted, sfx, toggleMute, unlockAudio } from "./audio.js";
import { bindInput } from "./input.js";
import { buildShotState, shotFromQuery } from "./shots.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let state = null;
let pickedRelic = "kindled-core";
let pickedDifficulty = "storm";
let busy = false;
let duelSeed = 20261218;

function showScreen(name) {
  $("title-screen").classList.toggle("visible", name === "title");
  $("end-screen").classList.toggle("visible", name === "won" || name === "lost");
}

function refresh(options) {
  renderTable(state, options);
}

function banner(text, className = "") {
  const el = $("banner");
  el.textContent = text;
  el.className = `banner show ${className}`;
  clearTimeout(banner.timer);
  banner.timer = setTimeout(() => el.classList.remove("show"), 1400);
}

function panelFor(who) {
  return who === state.you ? $("you-panel") : $("warden-panel");
}

function panelCenter(who) {
  const rect = panelFor(who).getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

// Turn one resolved card event into sound, numbers and particles.
function presentEvent(who, foe, event) {
  const suitColor = SUITS[event.card.suit].color;
  if (event.damage) {
    const { soaked, through } = event.damage;
    if (through > 0) {
      floatText(panelFor(foe), `-${through}`, "damage");
      pulsePanel(panelFor(foe));
      shakeTable(through >= 9);
      sfx.hit(through >= 9);
    }
    if (soaked > 0) {
      floatText(panelFor(foe), `BLOCKED ${soaked}`, "blocked");
      if (through === 0) sfx.blocked();
    }
    const c = panelCenter(foe);
    burstAt(c.x, c.y, suitColor, through >= 9 ? 42 : 24);
  }
  if (event.guarded) {
    floatText(panelFor(who), `+${event.guarded} SHIELD`, "guard");
    sfx.guard();
  }
  if (event.healed) {
    floatText(panelFor(who), `+${event.healed} HP`, "heal");
    sfx.heal();
  }
  if (event.card.burn) sfx.burn();
  if (event.card.chill) {
    floatText(panelFor(foe), "CHILLED", "chill");
    sfx.chill();
  }
  if (event.resonance) {
    banner(`RESONANCE +${event.resonance} · CHAIN ×${event.chain}`, "resonance");
    sfx.resonance();
  }
  if (event.drew) sfx.draw();
}

function checkEnd() {
  const outcome = duelOutcome(state);
  if (!outcome) return false;
  state.phase = outcome;
  state.intent = null;
  refresh();
  showEndScreen(outcome);
  if (outcome === "won") {
    sfx.win();
    const c = panelCenter(state.warden);
    burstAt(c.x, c.y, "#ffd166", 70);
    burstAt(window.innerWidth / 2, window.innerHeight / 3, "#ff7a2f", 60);
  } else {
    sfx.lose();
    shakeTable(true);
  }
  return true;
}

async function humanPlay(index) {
  if (!state || state.phase !== "your-turn" || busy) return;
  const id = state.you.hand[index];
  if (!id) return;
  const card = cardById(id);
  if (card.cost > state.you.energy) {
    sfx.denied();
    banner(`Need ${card.cost} energy — you have ${state.you.energy}`, "denied");
    return;
  }
  busy = true;
  sfx.playCard();
  const event = playCard(state, state.you, state.warden, index);
  refresh();
  if (event) presentEvent(state.you, state.warden, event);
  await wait(420);
  busy = false;
  if (!checkEnd()) refresh();
}

async function endYourTurn() {
  if (!state || state.phase !== "your-turn" || busy) return;
  busy = true;
  if (state.you.energy === 0) {
    state.stats.perfectSpends += 1;
    logLine(state, "Perfect spend — every drop of energy used.");
    banner("PERFECT SPEND", "resonance");
  }
  state.phase = "warden-turn";
  refresh();
  banner("WARDEN'S TURN", "warden");
  sfx.turn();
  await wait(650);

  const upkeep = beginTurn(state, state.warden);
  refresh();
  if (upkeep.burnDamage && upkeep.burnDamage.through > 0) {
    floatText($("warden-panel"), `BURN -${upkeep.burnDamage.through}`, "burn");
    sfx.burn();
    await wait(500);
  }
  if (checkEnd()) { busy = false; return; }

  // He plays the plan he telegraphed, re-planned only if burn or chill
  // changed what he can afford.
  let guard = 0;
  while (guard++ < 8) {
    const plan = planWardenTurn(state);
    if (!plan.picks.length) break;
    const pick = plan.picks[0];
    const index = state.warden.hand.indexOf(pick.id);
    if (index < 0) break;
    sfx.playCard();
    const event = playCard(state, state.warden, state.you, index);
    refresh();
    if (event) presentEvent(state.warden, state.you, event);
    await wait(780);
    if (checkEnd()) { busy = false; return; }
  }

  state.turn += 1;
  state.phase = "your-turn";
  const yourUpkeep = beginTurn(state, state.you);
  state.intent = telegraphIntent(state);
  refresh();
  banner(`YOUR TURN · TURN ${state.turn}`, "you");
  sfx.turn();
  if (yourUpkeep.burnDamage && yourUpkeep.burnDamage.through > 0) {
    floatText($("you-panel"), `BURN -${yourUpkeep.burnDamage.through}`, "burn");
    sfx.burn();
  }
  if (yourUpkeep.chilled) banner(`CHILLED — ${yourUpkeep.chilled} less energy`, "denied");
  busy = false;
  checkEnd();
}

function startDuel() {
  const difficulty = DIFFICULTIES.find((d) => d.id === pickedDifficulty);
  duelSeed = (duelSeed * 31 + 7) % 1000000007;
  state = newDuel({ seed: duelSeed, difficulty, relicId: pickedRelic });
  state.phase = "your-turn";
  state.you.energy = 3;
  state.you.maxEnergy = 3;
  state.intent = telegraphIntent(state);
  logLine(state, `The duel begins. Relic: ${RELICS.find((r) => r.id === pickedRelic).name}.`);
  logLine(state, "Chain two cards of one suit for Resonance +3.");
  showScreen("duel");
  refresh();
  banner("YOUR TURN", "you");
  sfx.turn();
}

function showEndScreen(outcome) {
  const won = outcome === "won";
  $("end-title").textContent = won ? "VICTORY" : "DEFEAT";
  $("end-title").className = `end-title ${outcome}`;
  $("end-subtitle").textContent = won
    ? "The Ninth Gale bows. The ember sky is yours."
    : "The storm keeps the table — this time. Shuffle up and return.";
  const rank = won ? victoryRank(state) : "—";
  $("end-rank").innerHTML = won
    ? `<span class="rank-letter">${rank}</span><span class="rank-label">DUEL RANK</span>`
    : `<span class="rank-letter lost">✕</span><span class="rank-label">THE WARDEN STANDS</span>`;
  const s = state.stats;
  $("end-stats").innerHTML = `
    <div class="stat"><b>${state.turn}</b><span>turns</span></div>
    <div class="stat"><b>${s.dealt}</b><span>damage dealt</span></div>
    <div class="stat"><b>${s.taken}</b><span>damage taken</span></div>
    <div class="stat"><b>×${s.bestChain}</b><span>best chain</span></div>
    <div class="stat"><b>${s.cardsPlayed}</b><span>cards played</span></div>
    <div class="stat"><b>${state.you.hp}</b><span>HP remaining</span></div>`;
  showScreen(outcome);
}

function buildTitleShowcase() {
  const showcase = $("showcase-cards");
  showcase.innerHTML = "";
  for (const id of ["pyre-nova", "monsoon", "skyfall", "quake"]) {
    showcase.appendChild(cardFace(cardById(id)));
  }
  const relics = $("relic-row");
  relics.innerHTML = "";
  for (const relic of RELICS) {
    const el = document.createElement("button");
    el.className = `relic${relic.id === pickedRelic ? " picked" : ""}`;
    el.dataset.relic = relic.id;
    el.innerHTML = `${suitGlyph(relic.suit, "relic-glyph")}<b>${relic.name}</b><span>${relic.text}</span>`;
    relics.appendChild(el);
  }
  const diffs = $("difficulty-row");
  diffs.innerHTML = "";
  for (const diff of DIFFICULTIES) {
    const el = document.createElement("button");
    el.className = `difficulty${diff.id === pickedDifficulty ? " picked" : ""}`;
    el.dataset.difficulty = diff.id;
    el.innerHTML = `<b>${diff.name}</b><span>Warden ${diff.wardenHp} HP · ${diff.blurb}</span>`;
    diffs.appendChild(el);
  }
}

function boot() {
  startEmberField($("ember-canvas"));
  buildTitleShowcase();

  const shot = shotFromQuery();
  if (shot) {
    state = buildShotState(shot);
    document.body.classList.add("shot-mode");
    if (shot.shot === "title") showScreen("title");
    else if (shot.shot === "win") { refresh(); showEndScreen("won"); return bindAll(); }
    else if (shot.shot === "loss") { refresh(); showEndScreen("lost"); return bindAll(); }
    refresh();
    return bindAll();
  }

  // A live table sits behind the title so the first thing seen is the game.
  const difficulty = DIFFICULTIES[1];
  state = newDuel({ seed: duelSeed, difficulty, relicId: pickedRelic });
  state.phase = "title";
  state.you.energy = 3;
  state.intent = telegraphIntent(state);
  refresh();
  showScreen("title");
  bindAll();
}

function bindAll() {
  bindInput({
    playCard: (index) => humanPlay(index),
    hoverCard: () => {},
    endTurn: () => endYourTurn(),
    startDuel: () => { unlockAudio(); startDuel(); },
    playAgain: () => { unlockAudio(); startDuel(); },
    backToTitle: () => { buildTitleShowcase(); showScreen("title"); state.phase = "title"; refresh(); },
    pickRelic: (id) => { pickedRelic = id; buildTitleShowcase(); bindPickers(); sfx.draw(); },
    pickDifficulty: (id) => { pickedDifficulty = id; buildTitleShowcase(); bindPickers(); sfx.draw(); },
    toggleHelp: (force) => {
      const help = $("help-overlay");
      const show = force !== undefined ? force : !help.classList.contains("visible");
      help.classList.toggle("visible", show);
    },
    toggleMute: () => {
      unlockAudio();
      $("mute-button").textContent = toggleMute() ? "SOUND OFF (M)" : "SOUND ON (M)";
    },
    confirm: () => {
      if ($("title-screen").classList.contains("visible")) startDuel();
      else if ($("end-screen").classList.contains("visible")) startDuel();
      else endYourTurn();
    },
    restart: () => {
      if ($("end-screen").classList.contains("visible")) startDuel();
    },
    unlockAudio,
  });
  bindPickers();
}

// Relic and difficulty buttons are rebuilt on every pick, so their click
// handlers are (re)attached here rather than once in input.js.
function bindPickers() {
  document.querySelectorAll("[data-relic]").forEach((el) => {
    el.onclick = () => { pickedRelic = el.dataset.relic; buildTitleShowcase(); bindPickers(); };
  });
  document.querySelectorAll("[data-difficulty]").forEach((el) => {
    el.onclick = () => { pickedDifficulty = el.dataset.difficulty; buildTitleShowcase(); bindPickers(); };
  });
}

boot();
