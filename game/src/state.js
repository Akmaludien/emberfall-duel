// Emberfall Duel — duel state and the rules that change it.
//
// Everything here is deterministic given a seed: the same seed shuffles the
// same decks, which is what makes the screenshot poses in shots.js stable.
// Rendering and timing live elsewhere; this file only moves numbers.

import { buildDeck, cardById } from "./cards.js";

export const MAX_ENERGY = 5;
export const HAND_LIMIT = 7;
export const SHIELD_CAP = 16;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeDuelist(name, title, hp) {
  return {
    name, title,
    hp, maxHp: hp,
    shield: 0, burn: 0, chill: 0,
    energy: 0, maxEnergy: 3,
    deck: [], hand: [], discard: [],
    field: [],            // cards played this turn, face up on the table
    lastSuit: null,       // suit of the previous card this turn (Resonance)
    chain: 0,             // Resonance chain length this turn
  };
}

export function newDuel({ seed = 1, difficulty, relicId }) {
  const rng = makeRng(seed);
  const you = makeDuelist("You", "Sky Duelist", 30);
  const warden = makeDuelist("Storm Warden", "Keeper of the Ninth Gale", difficulty.wardenHp);
  you.deck = shuffle(buildDeck(), rng);
  warden.deck = shuffle(buildDeck(), rng);
  if (relicId === "ironbark") you.shield = 8;
  const state = {
    rng, you, warden,
    difficulty, relicId,
    turn: 1,
    phase: "title",       // title | your-turn | warden-turn | won | lost
    log: [],
    intent: null,         // the Warden's telegraphed plan for his next turn
    stats: { dealt: 0, taken: 0, bestChain: 0, cardsPlayed: 0, perfectSpends: 0 },
    banner: "",
  };
  drawCards(state, you, 5);
  drawCards(state, warden, 5);
  return state;
}

export function drawCards(state, who, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (who.hand.length >= HAND_LIMIT) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffle(who.discard, state.rng);
      who.discard = [];
      logLine(state, `${who.name} reshuffles the discard pile.`);
    }
    who.hand.push(who.deck.pop());
    drawn++;
  }
  return drawn;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}

// Damage lands on shield first unless the card pierces. Returns what the
// shield soaked and what reached health, for the floating numbers.
export function dealDamage(state, target, amount, pierce = false) {
  let soaked = 0;
  if (!pierce && target.shield > 0) {
    soaked = Math.min(target.shield, amount);
    target.shield -= soaked;
    amount -= soaked;
  }
  target.hp = Math.max(0, target.hp - amount);
  return { soaked, through: amount };
}

export function heal(who, amount) {
  const before = who.hp;
  who.hp = Math.min(who.maxHp, who.hp + amount);
  return who.hp - before;
}

// The Resonance bonus a card would get if played right now: chaining the
// same suit as the previous card this turn adds +3 to its attack or guard.
export function resonanceBonus(who, card) {
  return who.lastSuit === card.suit && who.chain > 0 ? 3 : 0;
}

export function canAfford(who, card) {
  return card.cost <= who.energy;
}

// Play hand[index] for `who` against `foe`. Mutates state and returns an
// event summary the presentation layer turns into animation and sound.
export function playCard(state, who, foe, index) {
  const id = who.hand[index];
  const card = cardById(id);
  if (!card || !canAfford(who, card)) return null;
  who.hand.splice(index, 1);
  who.energy -= card.cost;
  who.field.push(id);

  const resonance = resonanceBonus(who, card);
  if (who.lastSuit === card.suit) who.chain += 1;
  else who.chain = 1;
  who.lastSuit = card.suit;
  if (who === state.you) {
    state.stats.bestChain = Math.max(state.stats.bestChain, who.chain);
    state.stats.cardsPlayed += 1;
  }

  const event = { card, resonance, chain: who.chain, damage: null, healed: 0, guarded: 0, drew: 0 };

  if (card.atk) {
    let atk = card.atk + (card.guard ? 0 : resonance);
    if (who === state.you && state.relicId === "kindled-core" && card.suit === "ember") atk += 2;
    if (who === state.warden) atk = Math.max(1, atk + state.difficulty.wardenDamage);
    event.damage = dealDamage(state, foe, atk, Boolean(card.pierce));
    event.atkTotal = atk;
    if (who === state.you) state.stats.dealt += event.damage.through + event.damage.soaked;
    else state.stats.taken += event.damage.through;
  }
  if (card.guard) {
    event.guarded = card.guard + (card.atk ? 0 : resonance);
    who.shield = Math.min(SHIELD_CAP, who.shield + event.guarded);
  }
  if (card.heal) event.healed = heal(who, card.heal);
  if (card.burn) foe.burn = Math.min(6, foe.burn + card.burn);
  if (card.chill) foe.chill = Math.min(2, foe.chill + card.chill);
  if (card.draw) event.drew = drawCards(state, who, card.draw);

  const bits = [];
  if (event.atkTotal) bits.push(`${event.atkTotal} damage`);
  if (event.guarded) bits.push(`+${event.guarded} shield`);
  if (event.healed) bits.push(`heals ${event.healed}`);
  if (card.burn) bits.push(`Burn ${card.burn}`);
  if (card.chill) bits.push(`Chill ${card.chill}`);
  if (resonance) bits.push(`Resonance +${resonance}`);
  logLine(state, `${who.name} plays ${card.name} — ${bits.join(", ") || "a quiet move"}.`);
  return event;
}

// Start-of-turn upkeep: burn ticks, energy refills (chill bites), the field
// sweeps to discard, and a fresh card is drawn.
export function beginTurn(state, who) {
  const events = { burnDamage: null, chilled: 0 };
  who.discard.push(...who.field);
  who.field = [];
  who.lastSuit = null;
  who.chain = 0;
  if (who.burn > 0) {
    events.burnDamage = dealDamage(state, who, who.burn, true);
    logLine(state, `${who.name} burns for ${who.burn}.`);
    who.burn = Math.max(0, who.burn - 1);
  }
  who.maxEnergy = Math.min(MAX_ENERGY, 3 + Math.floor((state.turn - 1) / 2));
  events.chilled = who.chill;
  who.energy = Math.max(1, who.maxEnergy - who.chill);
  who.chill = 0;
  if (who === state.you && state.relicId !== "ironbark") {
    // Shield halves at dawn unless the Ironbark Charm holds it together.
    who.shield = Math.floor(who.shield / 2);
  }
  if (who === state.warden) who.shield = Math.floor(who.shield / 2);
  let draws = 1;
  if (who === state.you && state.relicId === "deep-well" && state.turn % 2 === 0) draws += 1;
  drawCards(state, who, draws);
  return events;
}

export function duelOutcome(state) {
  if (state.warden.hp <= 0) return "won";
  if (state.you.hp <= 0) return "lost";
  return null;
}

export function victoryRank(state) {
  const hpLeft = state.you.hp;
  if (hpLeft >= 22 && state.turn <= 8) return "S";
  if (hpLeft >= 15) return "A";
  if (hpLeft >= 8) return "B";
  return "C";
}
