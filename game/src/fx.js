// Emberfall Duel — atmosphere and impact: drifting embers behind the table,
// floating damage numbers, screen shake, and bursts where a card lands.

let canvas = null;
let ctx = null;
let embers = [];
let bursts = [];
let running = false;

export function startEmberField(element) {
  canvas = element;
  ctx = canvas.getContext("2d");
  resize();
  window.addEventListener("resize", resize);
  embers = Array.from({ length: 70 }, () => spawnEmber(true));
  if (!running) {
    running = true;
    requestAnimationFrame(tick);
  }
}

function resize() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function spawnEmber(anywhere = false) {
  const w = canvas ? canvas.width : 1280;
  const h = canvas ? canvas.height : 720;
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : h + 8,
    r: 0.8 + Math.random() * 2.2,
    vy: 0.25 + Math.random() * 0.7,
    sway: Math.random() * Math.PI * 2,
    hue: 18 + Math.random() * 34,
    alpha: 0.25 + Math.random() * 0.55,
  };
}

export function burstAt(x, y, color, count = 26) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 3.2;
    bursts.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      life: 1,
      decay: 0.016 + Math.random() * 0.02,
      r: 1 + Math.random() * 2.6,
      color,
    });
  }
}

function tick() {
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const ember of embers) {
    ember.y -= ember.vy;
    ember.sway += 0.012;
    ember.x += Math.sin(ember.sway) * 0.35;
    if (ember.y < -10) Object.assign(ember, spawnEmber());
    ctx.beginPath();
    ctx.fillStyle = `hsla(${ember.hue}, 95%, 62%, ${ember.alpha})`;
    ctx.shadowColor = `hsla(${ember.hue}, 95%, 55%, 0.9)`;
    ctx.shadowBlur = 8;
    ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  bursts = bursts.filter((p) => p.life > 0);
  for (const p of bursts) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.045;
    p.life -= p.decay;
    ctx.beginPath();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(tick);
}

// A number that rises off a duelist panel and fades: -7, +8, BLOCKED.
export function floatText(anchor, text, className) {
  if (!anchor) return;
  const rect = anchor.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `floater ${className}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 40 - 20)}px`;
  el.style.top = `${rect.top + rect.height * 0.35}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

export function shakeTable(big = false) {
  const table = document.getElementById("table");
  if (!table) return;
  table.classList.remove("shake", "shake-big");
  void table.offsetWidth; // restart the animation
  table.classList.add(big ? "shake-big" : "shake");
  setTimeout(() => table.classList.remove("shake", "shake-big"), 480);
}

export function pulsePanel(element) {
  if (!element) return;
  element.classList.remove("hurt");
  void element.offsetWidth;
  element.classList.add("hurt");
  setTimeout(() => element.classList.remove("hurt"), 520);
}
