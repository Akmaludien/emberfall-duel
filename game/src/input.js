// Emberfall Duel — mouse and keyboard.
//
// Click a card (or press its number) to play it. Space or Enter ends the
// turn, H opens help, M mutes, R restarts from an end screen. This file
// only translates events into the callbacks main.js hands it.

export function bindInput(handlers) {
  const hand = document.getElementById("your-hand");

  hand.addEventListener("click", (event) => {
    const cardEl = event.target.closest(".card[data-index]");
    if (!cardEl) return;
    handlers.playCard(Number(cardEl.dataset.index), cardEl);
  });

  hand.addEventListener("mouseover", (event) => {
    const cardEl = event.target.closest(".card[data-index]");
    if (cardEl) handlers.hoverCard(Number(cardEl.dataset.index));
  });

  document.getElementById("end-turn").addEventListener("click", () => handlers.endTurn());
  document.getElementById("start-duel").addEventListener("click", () => handlers.startDuel());
  document.getElementById("again-button").addEventListener("click", () => handlers.playAgain());
  document.getElementById("title-button").addEventListener("click", () => handlers.backToTitle());
  document.getElementById("help-button").addEventListener("click", () => handlers.toggleHelp());
  document.getElementById("help-close").addEventListener("click", () => handlers.toggleHelp(false));
  document.getElementById("mute-button").addEventListener("click", () => handlers.toggleMute());

  document.querySelectorAll("[data-relic]").forEach((el) => {
    el.addEventListener("click", () => handlers.pickRelic(el.dataset.relic));
  });
  document.querySelectorAll("[data-difficulty]").forEach((el) => {
    el.addEventListener("click", () => handlers.pickDifficulty(el.dataset.difficulty));
  });

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "7") {
      const index = Number(key) - 1;
      const cardEl = hand.querySelector(`.card[data-index="${index}"]`);
      handlers.playCard(index, cardEl);
    } else if (key === " " || key === "enter") {
      event.preventDefault();
      handlers.confirm();
    } else if (key === "h" || key === "escape") {
      handlers.toggleHelp(key === "escape" ? false : undefined);
    } else if (key === "m") {
      handlers.toggleMute();
    } else if (key === "r") {
      handlers.restart();
    }
  });

  window.addEventListener("pointerdown", () => handlers.unlockAudio(), { once: true });
  window.addEventListener("keydown", () => handlers.unlockAudio(), { once: true });
}
