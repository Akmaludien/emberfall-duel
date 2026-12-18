// Emberfall Duel — drawing the table: card faces, duelist panels, hands,
// the battlefield, intent, log and energy. Pure presentation: it reads
// state and builds DOM; input.js and main.js decide what happens next.

import { SUITS, cardById } from "./cards.js";
import { canAfford, resonanceBonus } from "./state.js";

const GLYPHS = {
  flame: '<path d="M50 4 C58 22 78 30 78 56 C78 76 65 92 50 92 C35 92 22 76 22 56 C22 42 30 34 36 24 C38 34 42 38 46 40 C44 28 46 14 50 4 Z"/>',
  drop: '<path d="M50 4 C50 4 20 42 20 62 C20 80 33 94 50 94 C67 94 80 80 80 62 C80 42 50 4 50 4 Z"/>',
  swirl: '<path d="M50 50 m-6 0 a6 6 0 1 1 12 0 a14 14 0 1 1 -28 0 a24 24 0 1 1 48 0 a34 34 0 1 1 -68 0" fill="none" stroke-width="9" stroke-linecap="round"/>',
  peak: '<path d="M50 8 L92 90 L8 90 Z M50 8 L68 44 L54 36 L42 50 L30 38 Z" fill-rule="evenodd"/>',
};

export function suitGlyph(suit, className = "glyph") {
  const s = SUITS[suit];
  return `<svg class="${className}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${s.color}" stroke="${s.color}">${GLYPHS[s.glyph]}</g></svg>`;
}

function statPills(card, bonus) {
  const pills = [];
  if (card.atk) pills.push(`<span class="pill atk">ATK ${card.atk + (card.guard ? 0 : bonus)}</span>`);
  if (card.guard) pills.push(`<span class="pill grd">GRD ${card.guard + (card.atk ? 0 : bonus)}</span>`);
  if (card.heal) pills.push(`<span class="pill heal">HEAL ${card.heal}</span>`);
  if (card.burn) pills.push(`<span class="pill burn">BURN ${card.burn}</span>`);
  if (card.chill) pills.push(`<span class="pill chill">CHILL ${card.chill}</span>`);
  if (card.draw) pills.push(`<span class="pill draw">DRAW ${card.draw}</span>`);
  return pills.join("");
}

// One card face. `bonus` is the live Resonance bonus, already folded into
// the printed numbers so the player never does arithmetic mid-duel.
export function cardFace(card, { bonus = 0, small = false } = {}) {
  const s = SUITS[card.suit];
  const el = document.createElement("div");
  el.className = `card suit-${card.suit}${card.rare ? " rare" : ""}${small ? " small" : ""}`;
  el.style.setProperty("--suit", s.color);
  el.style.setProperty("--suit-deep", s.deep);
  el.style.setProperty("--suit-soft", s.soft);
  el.innerHTML = `
    <div class="card-cost" title="Energy cost">${card.cost}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-art">${suitGlyph(card.suit)}<span class="card-suit">${s.name.toUpperCase()}</span></div>
    ${bonus ? `<div class="card-resonance">RESONANCE +${bonus}</div>` : ""}
    <div class="card-text">${card.text}</div>
    <div class="card-stats">${statPills(card, bonus)}</div>`;
  return el;
}

export function cardBack() {
  const el = document.createElement("div");
  el.className = "card card-back";
  el.innerHTML = `<div class="back-spiral">${suitGlyph("gale")}</div>`;
  return el;
}

function statusBadges(who) {
  const bits = [];
  if (who.shield > 0) bits.push(`<span class="badge shield-badge">SHIELD ${who.shield}</span>`);
  if (who.burn > 0) bits.push(`<span class="badge burn-badge">BURN ${who.burn}</span>`);
  if (who.chill > 0) bits.push(`<span class="badge chill-badge">CHILL ${who.chill}</span>`);
  return bits.join("");
}

function portrait(kind) {
  if (kind === "warden") {
    return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill="#1b2440"/>
      <path d="M50 8 C70 8 84 26 84 48 C84 66 74 80 62 88 L38 88 C26 80 16 66 16 48 C16 26 30 8 50 8 Z" fill="#3b2d63"/>
      <path d="M50 20 C63 20 73 32 73 47 C73 62 63 74 50 74 C37 74 27 62 27 47 C27 32 37 20 50 20 Z" fill="#141a30"/>
      <circle cx="40" cy="47" r="4.5" fill="#ffd166"/><circle cx="60" cy="47" r="4.5" fill="#ffd166"/>
      <path d="M38 64 Q50 58 62 64" stroke="#8b7fd4" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M50 8 L56 26 L44 26 Z" fill="#ffd166"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill="#0d2b26"/>
    <path d="M22 88 C26 66 38 56 50 56 C62 56 74 66 78 88 Z" fill="#0f766e"/>
    <circle cx="50" cy="38" r="19" fill="#f2c79b"/>
    <path d="M31 36 C32 20 42 14 50 14 C60 14 69 22 69 36 C62 27 56 25 50 25 C42 25 36 28 31 36 Z" fill="#5b3a1e"/>
    <circle cx="43" cy="39" r="2.6" fill="#263238"/><circle cx="57" cy="39" r="2.6" fill="#263238"/>
    <path d="M43 48 Q50 53 57 48" stroke="#8a5a33" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M50 56 L58 72 L50 84 L42 72 Z" fill="#ffb454"/>
  </svg>`;
}

export function renderPanel(element, who, kind) {
  const pct = Math.max(0, Math.round((who.hp / who.maxHp) * 100));
  const low = pct <= 30 ? " low" : "";
  element.innerHTML = `
    <div class="portrait">${portrait(kind)}</div>
    <div class="panel-main">
      <div class="panel-name">${who.name}</div>
      <div class="panel-title">${who.title}</div>
      <div class="hp-bar${low}"><div class="hp-fill" style="width:${pct}%"></div>
        <span class="hp-text">${who.hp} / ${who.maxHp} HP</span></div>
      <div class="badges">${statusBadges(who)}</div>
    </div>`;
}

export function renderWardenHand(element, state) {
  element.innerHTML = "";
  const n = state.warden.hand.length;
  state.warden.hand.forEach((_, i) => {
    const back = cardBack();
    const spread = n > 1 ? (i - (n - 1) / 2) : 0;
    back.style.transform = `rotate(${spread * 5}deg) translateY(${Math.abs(spread) * 5}px)`;
    element.appendChild(back);
  });
  const label = document.createElement("div");
  label.className = "hand-count";
  label.textContent = `Warden's hand · ${n}`;
  element.appendChild(label);
}

export function renderYourHand(element, state, { selected = -1, interactive = true } = {}) {
  element.innerHTML = "";
  const n = state.you.hand.length;
  state.you.hand.forEach((id, i) => {
    const card = cardById(id);
    const bonus = resonanceBonus(state.you, card);
    const el = cardFace(card, { bonus });
    const spread = n > 1 ? i - (n - 1) / 2 : 0;
    el.style.setProperty("--tilt", `${spread * 3.2}deg`);
    el.style.setProperty("--dip", `${Math.abs(spread) * 4}px`);
    el.dataset.index = String(i);
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", `${card.name}, cost ${card.cost}. ${card.text}`);
    if (interactive && state.phase === "your-turn") {
      el.classList.add(canAfford(state.you, card) ? "playable" : "unaffordable");
    }
    if (i === selected) el.classList.add("selected");
    const key = document.createElement("div");
    key.className = "card-key";
    key.textContent = String(i + 1);
    el.appendChild(key);
    element.appendChild(el);
  });
  if (n === 0) {
    element.innerHTML = `<div class="empty-hand">Hand empty — end the turn to draw.</div>`;
  }
}

function renderFieldRow(element, ids, owner) {
  element.innerHTML = "";
  if (!ids.length) {
    element.innerHTML = `<div class="field-empty">${owner === "you" ? "Your played cards land here" : "The Warden's played cards land here"}</div>`;
    return;
  }
  for (const id of ids) {
    element.appendChild(cardFace(cardById(id), { small: true }));
  }
}

export function renderField(state) {
  renderFieldRow(document.getElementById("warden-field"), state.warden.field, "warden");
  renderFieldRow(document.getElementById("your-field"), state.you.field, "you");
}

export function renderIntent(element, state) {
  if (state.phase === "warden-turn") {
    element.innerHTML = `<div class="intent-title">THE WARDEN ACTS</div>
      <div class="intent-parts"><span class="intent-part attack">Watch his cards…</span></div>`;
    return;
  }
  const intent = state.intent;
  if (!intent) {
    element.innerHTML = `<div class="intent-title">WARDEN'S INTENT</div>
      <div class="intent-parts"><span class="intent-part wait">Unknown</span></div>`;
    return;
  }
  const parts = intent.parts
    .map((p) => `<span class="intent-part ${p.kind}">${p.label}</span>`)
    .join("");
  const warn = intent.damage >= state.you.hp + state.you.shield && intent.damage > 0
    ? `<div class="intent-warn">LETHAL — guard or heal!</div>` : "";
  element.innerHTML = `<div class="intent-title">WARDEN'S INTENT · ${intent.cards} CARD${intent.cards === 1 ? "" : "S"}</div>
    <div class="intent-parts">${parts}</div>${warn}`;
}

export function renderEnergy(element, state) {
  const { energy, maxEnergy } = state.you;
  let pips = "";
  for (let i = 0; i < maxEnergy; i++) {
    pips += `<span class="pip${i < energy ? " full" : ""}"></span>`;
  }
  element.innerHTML = `<div class="energy-label">ENERGY ${energy}/${maxEnergy}</div><div class="pips">${pips}</div>`;
}

export function renderLog(element, state) {
  const lines = state.log.slice(-5);
  element.innerHTML = `<div class="log-title">DUEL LOG</div>` +
    lines.map((line, i) => `<div class="log-line${i === lines.length - 1 ? " fresh" : ""}">${line}</div>`).join("");
}

export function renderTurnBanner(element, state) {
  const chain = state.you.chain > 1 && state.phase === "your-turn"
    ? ` · Resonance chain ×${state.you.chain}` : "";
  const text = state.phase === "your-turn"
    ? `YOUR TURN — Turn ${state.turn}${chain}`
    : state.phase === "warden-turn"
      ? `WARDEN'S TURN — Turn ${state.turn}`
      : `Turn ${state.turn}`;
  element.textContent = text;
  element.className = `turn-banner ${state.phase}`;
}

export function renderPiles(element, state) {
  element.innerHTML = `
    <div class="pile"><div class="pile-card deck-pile">${suitGlyph("ember")}</div><span>Deck ${state.you.deck.length}</span></div>
    <div class="pile"><div class="pile-card discard-pile">${suitGlyph("stone")}</div><span>Discard ${state.you.discard.length}</span></div>`;
}

export function renderTable(state, options = {}) {
  renderPanel(document.getElementById("warden-panel"), state.warden, "warden");
  renderPanel(document.getElementById("you-panel"), state.you, "you");
  renderWardenHand(document.getElementById("warden-hand"), state);
  renderYourHand(document.getElementById("your-hand"), state, options);
  renderField(state);
  renderIntent(document.getElementById("intent-box"), state);
  renderEnergy(document.getElementById("energy-box"), state);
  renderLog(document.getElementById("log-box"), state);
  renderTurnBanner(document.getElementById("turn-banner"), state);
  renderPiles(document.getElementById("piles-box"), state);
  const endBtn = document.getElementById("end-turn");
  endBtn.disabled = state.phase !== "your-turn";
  endBtn.textContent = state.phase === "your-turn" ? "END TURN ▸" : "WARDEN…";
}
