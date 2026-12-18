// Emberfall Duel — the Storm Warden's brain.
//
// The Warden telegraphs his intent before your turn, so his choices can be
// read and countered: if he means to strike for 13, a Bulwark now is worth
// more than a Skyfall. He plans a whole turn at once (the plan is the
// intent), then plays it card by card so you watch it land.

import { cardById } from "./cards.js";
import { canAfford, resonanceBonus } from "./state.js";

function scoreCard(state, card) {
  const warden = state.warden;
  const you = state.you;
  let score = 0;
  const resonance = resonanceBonus(warden, card);
  if (card.atk) {
    let atk = card.atk + (card.guard ? 0 : resonance);
    atk = Math.max(1, atk + state.difficulty.wardenDamage);
    score += atk * 2;
    if (atk >= you.hp + (card.pierce ? 0 : you.shield)) score += 60; // lethal
    if (card.pierce && you.shield >= 5) score += 6;
  }
  if (card.guard) score += (card.guard + (card.atk ? 0 : resonance)) * (warden.hp <= 12 ? 1.5 : 0.8);
  if (card.heal) score += card.heal * (warden.hp <= warden.maxHp - 8 ? 2.2 : 0.3);
  if (card.burn) score += card.burn * 3;
  if (card.chill) score += card.chill * 4;
  if (card.draw) score += 3;
  if (resonance) score += 4;
  // Prefer spending energy fully: a leftover point is a wasted card.
  score -= card.cost * 0.4;
  return score;
}

// Greedy plan: repeatedly take the best affordable card until energy or
// hand runs out. Returns hand indexes in play order plus the intent totals
// the table shows the player.
export function planWardenTurn(state) {
  const warden = state.warden;
  const hand = warden.hand.map((id, index) => ({ id, index, card: cardById(id) }));
  let energy = warden.energy;
  let lastSuit = null;
  const picks = [];
  for (;;) {
    let best = null;
    for (const entry of hand) {
      if (picks.some((p) => p.index === entry.index)) continue;
      if (entry.card.cost > energy) continue;
      const ghost = { ...warden, lastSuit, chain: lastSuit ? 1 : 0 };
      const score = scoreCard({ ...state, warden: ghost }, entry.card);
      if (!best || score > best.score) best = { ...entry, score };
    }
    if (!best || best.score <= 0) break;
    picks.push(best);
    energy -= best.card.cost;
    lastSuit = best.card.suit;
  }
  return { picks, intent: describeIntent(state, picks) };
}

function describeIntent(state, picks) {
  let damage = 0;
  let shield = 0;
  let heal = 0;
  let lastSuit = null;
  for (const { card } of picks) {
    const resonance = lastSuit === card.suit ? 3 : 0;
    if (card.atk) {
      damage += Math.max(1, card.atk + (card.guard ? 0 : resonance) + state.difficulty.wardenDamage);
    }
    if (card.guard) shield += card.guard + (card.atk ? 0 : resonance);
    if (card.heal) heal += card.heal;
    lastSuit = card.suit;
  }
  const parts = [];
  if (damage) parts.push({ kind: "attack", label: `Strike ${damage}` });
  if (shield) parts.push({ kind: "guard", label: `Guard ${shield}` });
  if (heal) parts.push({ kind: "heal", label: `Mend ${heal}` });
  if (!parts.length) parts.push({ kind: "wait", label: "Gathering storm…" });
  return { damage, shield, heal, parts, cards: picks.length };
}

// The intent shown during the player's turn is planned from the hand the
// Warden will hold, with the energy he will have. It is honest: he plays
// exactly this plan unless burn or chill changes his energy first.
export function telegraphIntent(state) {
  const warden = state.warden;
  const savedEnergy = warden.energy;
  warden.energy = Math.max(1, Math.min(5, 3 + Math.floor(state.turn / 2)) - warden.chill);
  const plan = planWardenTurn(state);
  warden.energy = savedEnergy;
  return plan.intent;
}

export function wardenCanPlay(state) {
  return state.warden.hand.some((id) => canAfford(state.warden, cardById(id)));
}
