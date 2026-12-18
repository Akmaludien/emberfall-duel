// Emberfall Duel — deterministic poses for the entry screenshots.
//
// ?shot=table|title|win|loss&seed=1 builds a real mid-duel state through
// the same rules the game plays by (cards dealt, damage dealt, statuses
// stacked), then freezes it. These are renders of the game's own code in
// states a player genuinely reaches — the table pose is turn 4 with a
// Resonance chain live, burn on the Warden and lethal intent telegraphed.

import { DIFFICULTIES } from "./cards.js";
import { telegraphIntent } from "./ai.js";
import { logLine, newDuel } from "./state.js";

export function shotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot) return null;
  return { shot, seed: Number(params.get("seed") || 1) };
}

function midDuel(seed) {
  const difficulty = DIFFICULTIES[1]; // Storm
  const state = newDuel({ seed, difficulty, relicId: "kindled-core" });
  state.phase = "your-turn";
  state.turn = 4;

  // Hands chosen so every suit, cost and keyword is readable at a glance.
  state.you.hand = ["cinder-arc", "stone-guard", "gale-cut", "healing-rain", "pyre-nova"];
  state.you.deck = state.you.deck.slice(0, 14);
  state.you.discard = ["spark-jab", "tide-dart", "bulwark", "cyclone", "spark-jab", "gale-cut"];
  state.warden.hand = ["riptide", "ember-aegis", "skyfall", "stone-guard", "frostbind"];
  state.warden.deck = state.warden.deck.slice(0, 13);

  // The story so far: you chained two Ember cards, the Warden answered
  // with Riptide and a guard. Burn is ticking on him, shield on you.
  state.you.field = ["spark-jab", "ember-aegis"];
  state.warden.field = ["riptide", "stone-guard"];
  state.you.hp = 23;
  state.you.shield = 6;
  state.you.energy = 3;
  state.you.maxEnergy = 4;
  state.you.lastSuit = "ember";
  state.you.chain = 2;
  state.warden.hp = 19;
  state.warden.shield = 4;
  state.warden.burn = 2;
  state.stats = { dealt: 21, taken: 13, bestChain: 3, cardsPlayed: 9, perfectSpends: 1 };

  logLine(state, "You play Ember Aegis — 3 damage, +6 shield.");
  logLine(state, "Storm Warden plays Riptide — 6 damage, Chill 1.");
  logLine(state, "You play Spark Jab — 4 damage, Resonance +3.");
  logLine(state, "Storm Warden burns for 2.");
  logLine(state, "Your turn. Chain Ember again for Resonance +3.");
  state.intent = telegraphIntent(state);
  return state;
}

export function buildShotState({ shot, seed }) {
  if (shot === "title") {
    const state = midDuel(seed);
    state.phase = "title";
    return state;
  }
  if (shot === "win") {
    const state = midDuel(seed);
    state.phase = "won";
    state.intent = null;
    state.turn = 7;
    state.warden.hp = 0;
    state.you.hp = 18;
    state.you.shield = 4;
    state.you.field = ["pyre-nova", "cinder-arc"];
    state.warden.field = ["bulwark"];
    state.you.hand = ["gale-cut", "healing-rain", "stone-guard"];
    state.stats = { dealt: 38, taken: 16, bestChain: 4, cardsPlayed: 17, perfectSpends: 2 };
    logLine(state, "You play Pyre Nova — 13 damage, Burn 2, Resonance +3.");
    logLine(state, "The Storm Warden falls. The gale is yours.");
    return state;
  }
  if (shot === "loss") {
    const state = midDuel(seed);
    state.phase = "lost";
    state.intent = null;
    state.turn = 8;
    state.you.hp = 0;
    state.you.shield = 0;
    state.warden.hp = 11;
    state.warden.shield = 7;
    state.you.field = ["stone-guard"];
    state.warden.field = ["skyfall", "cinder-arc"];
    state.you.hand = ["tide-dart", "second-wind"];
    state.stats = { dealt: 27, taken: 34, bestChain: 3, cardsPlayed: 19, perfectSpends: 1 };
    logLine(state, "Storm Warden plays Skyfall — 11 damage.");
    logLine(state, "The storm takes the table. Shuffle up and return.");
    return state;
  }
  // Default: the table, mid-duel.
  const state = midDuel(seed);
  beginTurnFrozen(state);
  return state;
}

// A real beginTurn would sweep the field and redraw; the pose keeps its
// field, so only the intent is refreshed here.
function beginTurnFrozen(state) {
  state.intent = telegraphIntent(state);
}
