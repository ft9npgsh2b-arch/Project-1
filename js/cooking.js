// ============================================================
// ПОРЦИИ, РЕЖИМ «ГОТОВЛЮ» И ТАЙМЕРЫ С ЧАСАМИ
// ============================================================

// ---------- 1. Пересчёт порций ----------
// «мука — 300 г» на 4 порции → на 6 порций будет «мука — 450 г».
const FRACTIONS = { "½": .5, "¼": .25, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": .125 };
const NUMBER = /^(\d+(?:[.,]\d+)?(?:\s*[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛]|\d+\/\d+)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?/;

function parseNumber(text) {
  text = text.trim();
  if (FRACTIONS[text] !== undefined) return FRACTIONS[text];
  if (text.includes("/")) { const [a, b] = text.split("/"); return a / b; }
  const tail = text.slice(-1);
  if (FRACTIONS[tail] !== undefined) return parseFloat(text) + FRACTIONS[tail];  // «1½»
  return parseFloat(text.replace(",", "."));
}

// Красиво записываем число: 0.5 → «½», 1.25 → «1,25», 437.5 → «440»
function formatNumber(x) {
  const nice = { 0.25: "¼", 0.5: "½", 0.75: "¾" };
  if (x < 1 && nice[Math.round(x * 4) / 4] && Math.abs(x - Math.round(x * 4) / 4) < .04) return nice[Math.round(x * 4) / 4];
  if (x >= 100) return String(Math.round(x / 5) * 5);
  if (x >= 10) return String(Math.round(x));
  return String(Math.round(x * 10) / 10).replace(".", ",");
}

function scaleAmount(amount, factor) {
  if (!amount || factor === 1) return amount;
  const m = amount.match(NUMBER);
  if (!m) return amount;                    // «по вкусу», «щепотка» — не трогаем
  const from = formatNumber(parseNumber(m[1]) * factor);
  const to = m[2] ? "–" + formatNumber(parseNumber(m[2]) * factor) : "";
  return from + to + amount.slice(m[0].length);
}

function scaleIngredients(ingredients, factor) {
  return (ingredients || []).map(line => {
    const [name, amount] = String(line).split(" — ");
    return amount ? `${name} — ${scaleAmount(amount, factor)}` : name;
  });
}

// ---------- 2. Поиск времени в шаге: «варить 20 минут» → таймер на 20 минут ----------
function findTimers(step) {
  const found = [];
  const re = /(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?\s*(час|ч(?![а-я])|мин|сек)/gi;
  let m;
  while ((m = re.exec(step))) {
    const value = parseFloat((m[2] || m[1]).replace(",", "."));     // «20–25 минут» → берём 25
    const unit = m[3].toLowerCase();
    const seconds = unit.startsWith("ч") ? value * 3600 : unit.startsWith("сек") ? value : value * 60;
    if (seconds >= 10 && seconds <= 12 * 3600) found.push({ seconds, label: formatDuration(seconds) });
  }
  if (/полчаса/i.test(step)) found.push({ seconds: 1800, label: formatDuration(1800) });
  // убираем одинаковые
  return found.filter((t, i) => found.findIndex(x => x.seconds === t.seconds) === i).slice(0, 3);
}

// 5400 → «1 ч 30 мин», 1500 → «25 мин», 45 → «45 сек»
function formatDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60);
  if (sec < 60) return Math.round(sec) + " сек";
  return [h ? h + " ч" : "", m ? m + " мин" : ""].filter(Boolean).join(" ");
}

const formatClock = sec => {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0");
};

// ---------- 3. Таймеры с анимированными часами ----------
const timers = [];          // запущенные таймеры
let timerLoop = null;
const RING = 2 * Math.PI * 42;   // длина окружности кольца прогресса

function clockSvg() {
  const ticks = Array.from({ length: 12 }, (_, i) =>
    `<line x1="50" y1="${i % 3 ? 12 : 10}" x2="50" y2="16" transform="rotate(${i * 30} 50 50)"/>`).join("");
  return `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true">
    <g class="bells"><circle cx="24" cy="14" r="9"/><circle cx="76" cy="14" r="9"/></g>
    <circle class="face" cx="50" cy="52" r="42"/>
    <circle class="ring" cx="50" cy="52" r="42" stroke-dasharray="${RING}" stroke-dashoffset="0" transform="rotate(-90 50 52)"/>
    <g class="ticks" transform="translate(0 2)">${ticks}</g>
    <line class="hand-min" x1="50" y1="52" x2="50" y2="26"/>
    <line class="hand-sec" x1="50" y1="58" x2="50" y2="18"/>
    <circle class="pin" cx="50" cy="52" r="3.5"/>
  </svg>`;
}

function startTimer(seconds, title) {
  const box = document.getElementById("cook-timers");
  const t = { id: Date.now(), total: seconds, end: Date.now() + seconds * 1000, left: seconds, paused: false, done: false, title };
  const el = document.createElement("div");
  el.className = "timer running";
  el.innerHTML = `${clockSvg()}
    <div class="timer-info"><b class="timer-left">${formatClock(seconds)}</b><span>${escapeHtml(title)}</span></div>
    <div class="timer-buttons"><button class="timer-pause" aria-label="Пауза">Пауза</button><button class="timer-stop" aria-label="Убрать">×</button></div>`;
  t.el = el;
  el.querySelector(".timer-pause").onclick = () => {
    if (t.done) return;
    t.paused = !t.paused;
    if (t.paused) t.left = (t.end - Date.now()) / 1000; else t.end = Date.now() + t.left * 1000;
    el.classList.toggle("running", !t.paused);
    el.querySelector(".timer-pause").textContent = t.paused ? "Дальше" : "Пауза";
  };
  el.querySelector(".timer-stop").onclick = () => {
    timers.splice(timers.indexOf(t), 1);
    el.remove();
  };
  box.prepend(el);
  timers.push(t);
  if (!timerLoop) timerLoop = setInterval(tickTimers, 250);
  tickTimers();
}

function tickTimers() {
  timers.forEach(t => {
    if (t.done) return;
    const left = t.paused ? t.left : (t.end - Date.now()) / 1000;
    t.el.querySelector(".timer-left").textContent = formatClock(left);
    t.el.querySelector(".ring").style.strokeDashoffset = RING * (1 - Math.max(0, left) / t.total);
    // минутная стрелка делает полный оборот за всё время таймера
    t.el.querySelector(".hand-min").style.transform = `rotate(${360 * (1 - Math.max(0, left) / t.total)}deg)`;
    if (left <= 0) {
      t.done = true;
      t.el.classList.remove("running");
      t.el.classList.add("ringing");
      t.el.querySelector(".timer-left").textContent = "Готово!";
      t.el.querySelector(".timer-pause").textContent = "Ок";
      t.el.querySelector(".timer-pause").onclick = () => t.el.querySelector(".timer-stop").click();
      ring();
    }
  });
  if (timers.length === 0) { clearInterval(timerLoop); timerLoop = null; }
}

// Звонок: три коротких сигнала через Web Audio + вибрация на телефоне
function ring() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, .35, .7].forEach(delay => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(.0001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(.3, ctx.currentTime + delay + .02);
      gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + delay + .3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + .32);
    });
  } catch (e) { /* звук недоступен */ }
  if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]);
}

// ---------- 4. Режим «Готовлю»: шаги по одному крупно ----------
let cook = null;            // { recipe, ingredients, step }
let wakeLock = null;

function openCookMode(recipe, ingredients) {
  cook = { recipe, ingredients, step: 0 };
  let box = document.getElementById("cook-mode");
  if (!box) {
    box = document.createElement("div");
    box.id = "cook-mode";
    box.className = "cook-mode";
    box.innerHTML = `
      <div class="cook-top">
        <button class="cook-close" aria-label="Выйти">×</button>
        <p class="cook-title"></p>
        <details class="cook-ingr"><summary>Ингредиенты</summary><ul></ul></details>
      </div>
      <div class="cook-progress"></div>
      <div class="cook-card lace-frame">
        <p class="cook-num"></p>
        <p class="cook-text"></p>
        <div class="cook-timer-buttons"></div>
      </div>
      <div class="cook-nav">
        <button class="btn btn-ghost cook-prev">Назад</button>
        <button class="btn cook-next">Дальше</button>
      </div>
      <div id="cook-timers" class="cook-timers"></div>`;
    document.body.appendChild(box);
    box.querySelector(".cook-close").onclick = closeCookMode;
    box.querySelector(".cook-prev").onclick = () => goStep(-1);
    box.querySelector(".cook-next").onclick = () => goStep(1);
    // Листание пальцем влево-вправо
    let x0 = null;
    box.querySelector(".cook-card").addEventListener("touchstart", e => (x0 = e.touches[0].clientX), { passive: true });
    box.querySelector(".cook-card").addEventListener("touchend", e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 60) goStep(dx < 0 ? 1 : -1);
      x0 = null;
    });
    document.addEventListener("keydown", e => {
      if (!box.classList.contains("open")) return;
      if (e.key === "ArrowRight") goStep(1);
      if (e.key === "ArrowLeft") goStep(-1);
      if (e.key === "Escape") closeCookMode();
    });
  }
  box.querySelector(".cook-title").textContent = recipe.title;
  box.querySelector(".cook-ingr ul").innerHTML = ingredients.map(i => `<li>${escapeHtml(i)}</li>`).join("");
  box.classList.add("open");
  document.body.style.overflow = "hidden";
  renderStep();
  // Просим телефон не гасить экран, пока готовим
  if (navigator.wakeLock) navigator.wakeLock.request("screen").then(l => (wakeLock = l)).catch(() => {});
}

function closeCookMode() {
  document.getElementById("cook-mode").classList.remove("open");
  if (!document.getElementById("recipe-modal")?.classList.contains("open")) document.body.style.overflow = "";
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

function goStep(delta) {
  const total = cook.recipe.steps.length;
  const next = cook.step + delta;
  if (next >= total) { closeCookMode(); return; }
  if (next < 0) return;
  cook.step = next;
  renderStep(delta);
}

function renderStep(delta = 0) {
  const box = document.getElementById("cook-mode");
  const steps = cook.recipe.steps;
  const text = steps[cook.step];
  box.querySelector(".cook-progress").innerHTML = steps.map((_, i) =>
    `<span class="${i < cook.step ? "done" : i === cook.step ? "now" : ""}"></span>`).join("");
  box.querySelector(".cook-num").textContent = `Шаг ${cook.step + 1} из ${steps.length}`;
  const card = box.querySelector(".cook-card");
  card.classList.remove("slide-left", "slide-right");
  void card.offsetWidth;                                        // перезапуск анимации
  if (delta) card.classList.add(delta > 0 ? "slide-left" : "slide-right");
  box.querySelector(".cook-text").textContent = text;
  box.querySelector(".cook-timer-buttons").innerHTML = findTimers(text).map(t =>
    `<button class="btn cook-timer-btn" data-sec="${t.seconds}">Таймер: ${escapeHtml(t.label)}</button>`).join("");
  box.querySelectorAll(".cook-timer-btn").forEach(b =>
    (b.onclick = () => startTimer(+b.dataset.sec, `Шаг ${cook.step + 1}: ${b.textContent.replace("Таймер: ", "")}`)));
  box.querySelector(".cook-prev").disabled = cook.step === 0;
  box.querySelector(".cook-next").textContent = cook.step === steps.length - 1 ? "Готово!" : "Дальше";
}
