// Emberfall Duel — the four suits and every card in the game.
//
// A card is plain data: what it costs, what it does, and the words printed
// on its face. The rules that resolve a card live in state.js; the drawing
// of a card lives in render.js. Nothing here touches the DOM.

export const SUITS = {
  ember: { name: "Ember", color: "#ff7a2f", deep: "#8f2d05", soft: "#ffd9b8", glyph: "flame" },
  tide:  { name: "Tide",  color: "#2fb9ff", deep: "#075985", soft: "#c4ecff", glyph: "drop" },
  gale:  { name: "Gale",  color: "#2fe6b0", deep: "#065f46", soft: "#c2ffe9", glyph: "swirl" },
  stone: { name: "Stone", color: "#b78bff", deep: "#4c1d95", soft: "#e7dbff", glyph: "peak" },
};

// atk hits the other duelist, guard becomes shield, heal mends the player
// of the card, burn and chill are status stacks, draw pulls fresh cards,
// pierce ignores shield. `rare` cards get the gold frame.
export const CARDS = [
  { id: "spark-jab",    name: "Spark Jab",    suit: "ember", cost: 1, atk: 4,  text: "A quick tongue of fire." },
  { id: "cinder-arc",   name: "Cinder Arc",   suit: "ember", cost: 2, atk: 6,  burn: 2, text: "Burn 2: smoulders each dawn." },
  { id: "pyre-nova",    name: "Pyre Nova",    suit: "ember", cost: 3, atk: 10, burn: 2, rare: true, text: "Burn 2. The sky catches." },
  { id: "ember-aegis",  name: "Ember Aegis",  suit: "ember", cost: 2, atk: 3,  guard: 6, text: "A wall that bites back." },
  { id: "magma-heart",  name: "Magma Heart",  suit: "ember", cost: 2, atk: 5,  heal: 3, text: "Heal 3. Warmth, weaponised." },
  { id: "tide-dart",    name: "Tide Dart",    suit: "tide",  cost: 1, atk: 3,  draw: 1, text: "Draw 1. Slipstream thinking." },
  { id: "riptide",      name: "Riptide",      suit: "tide",  cost: 2, atk: 6,  chill: 1, text: "Chill 1: -1 energy next turn." },
  { id: "frostbind",    name: "Frostbind",    suit: "tide",  cost: 2, atk: 4,  chill: 2, text: "Chill 2: frozen fingers fumble." },
  { id: "healing-rain", name: "Healing Rain", suit: "tide",  cost: 2, heal: 8, text: "Heal 8. The storm relents." },
  { id: "monsoon",      name: "Monsoon",      suit: "tide",  cost: 3, atk: 8,  heal: 4, rare: true, text: "Heal 4. Drown and mend." },
  { id: "gale-cut",     name: "Gale Cut",     suit: "gale",  cost: 1, atk: 5,  text: "Edge first, questions later." },
  { id: "cyclone",      name: "Cyclone",      suit: "gale",  cost: 2, atk: 5,  draw: 1, text: "Draw 1. Ride the spin." },
  { id: "second-wind",  name: "Second Wind",  suit: "gale",  cost: 1, heal: 4, draw: 1, text: "Heal 4, draw 1. Breathe." },
  { id: "skyfall",      name: "Skyfall",      suit: "gale",  cost: 3, atk: 11, rare: true, text: "The whole sky, dropped." },
  { id: "stone-guard",  name: "Stone Guard",  suit: "stone", cost: 1, guard: 7, text: "Guard 7. Be the mountain." },
  { id: "bulwark",      name: "Bulwark",      suit: "stone", cost: 2, guard: 12, text: "Guard 12. Nothing passes." },
  { id: "bastion",      name: "Bastion",      suit: "stone", cost: 3, atk: 4,  guard: 10, text: "Guard 10. A fort with fists." },
  { id: "quake",        name: "Quake",        suit: "stone", cost: 3, atk: 9,  pierce: true, rare: true, text: "Pierce: ignores shield." },
];

const byId = new Map(CARDS.map((card) => [card.id, card]));
export function cardById(id) {
  return byId.get(id);
}

// A duelist's deck: commons twice, rares once. 28 cards, every suit present
// so Resonance chains are always a real choice, never a forced line.
const DECK_RECIPE = [
  ["spark-jab", 2], ["cinder-arc", 2], ["ember-aegis", 1], ["magma-heart", 1], ["pyre-nova", 1],
  ["tide-dart", 2], ["riptide", 2], ["frostbind", 1], ["healing-rain", 1], ["monsoon", 1],
  ["gale-cut", 2], ["cyclone", 2], ["second-wind", 1], ["skyfall", 1],
  ["stone-guard", 2], ["bulwark", 2], ["bastion", 1], ["quake", 1],
];

export function buildDeck() {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i++) deck.push(id);
  }
  return deck;
}

// Relics are picked on the title screen and bend one rule for the whole duel.
export const RELICS = [
  { id: "kindled-core", name: "Kindled Core", suit: "ember",
    text: "Your Ember cards deal +2 damage." },
  { id: "deep-well", name: "Deep Well", suit: "tide",
    text: "Draw an extra card every other turn." },
  { id: "ironbark", name: "Ironbark Charm", suit: "stone",
    text: "Start with 8 shield. Shield never fades." },
];

export const DIFFICULTIES = [
  { id: "breeze",  name: "Breeze",  wardenHp: 34, wardenDamage: -1, blurb: "A gentle first storm." },
  { id: "storm",   name: "Storm",   wardenHp: 42, wardenDamage: 0,  blurb: "The duel as intended." },
  { id: "tempest", name: "Tempest", wardenHp: 46, wardenDamage: 1,  blurb: "The Warden holds nothing back." },
];
