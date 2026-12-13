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
    if (seconds >= 10 && seconds <= 12 * 3600) found.push(seconds);
  }
  // Время словами: «полчаса», «пару минут», «минуту», «час»
  // (?<!…) — «перед словом не должно быть числа», чтобы «2 часа» не дало ещё и «час»
  const words = [[/полчаса/i, 1800], [/пару минут|пару-тройку минут/i, 120], [/(?<![\d.,]\s?|[а-я])(одну )?минуту/i, 60],
                 [/(?<![\d.,]\s?|[а-я]|пол)(одного )?часа?(?![а-я])/i, 3600]];
  words.forEach(([w, sec]) => { if (w.test(step)) found.push(sec); });
  return [...new Set(found)].slice(0, 3).map(seconds => ({ seconds, label: formatDuration(seconds) }));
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

// ---------- 3. Звук ----------
// iPhone разрешает звук только после нажатия. Поэтому «звуковой движок»
// создаём в момент нажатия «Включить таймер» и потом используем его же.
let audioCtx = null;
function unlockAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    // короткий беззвучный звук — «разблокировка» на iPhone
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    g.gain.value = 0.0001; o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + .05);
  } catch (e) { audioCtx = null; }
}

function beep(freq = 880, length = .25, volume = .35, delay = 0) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime + delay;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + .02);
  g.gain.exponentialRampToValueAtTime(.0001, t + length);
  o.connect(g).connect(audioCtx.destination);
  o.start(t); o.stop(t + length + .02);
}

// Звонок будильника: три серии по три сигнала + вибрация (на Android)
function ring() {
  for (let k = 0; k < 3; k++) [0, .18, .36].forEach(d => beep(988, .16, .45, k * .9 + d));
  if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
}

// ---------- 4. Таймеры ----------
// Панель таймеров приклеена к верху экрана и видна всегда — и в режиме
// «Приготовить», и на обычной странице, пока таймер идёт.
const timers = [];
let timerLoop = null;
const RING = 2 * Math.PI * 42;   // длина окружности кольца на циферблате

function clockSvg() {
  const ticks = Array.from({ length: 12 }, (_, i) =>
    `<line x1="50" y1="${i % 3 ? 13 : 11}" x2="50" y2="17" transform="rotate(${i * 30} 50 52)"/>`).join("");
  return `<svg class="clock" viewBox="0 0 100 100" aria-hidden="true">
    <g class="bells"><path d="M14 22a14 14 0 0 1 20-14Z"/><path d="M86 22a14 14 0 0 0-20-14Z"/><path d="M50 10V4M44 4H56"/></g>
    <circle class="face" cx="50" cy="52" r="42"/>
    <circle class="ring" cx="50" cy="52" r="42" stroke-dasharray="${RING}" stroke-dashoffset="0" transform="rotate(-90 50 52)"/>
    <g class="ticks">${ticks}</g>
    <line class="hand-min" x1="50" y1="52" x2="50" y2="26"/>
    <line class="hand-sec" x1="50" y1="60" x2="50" y2="18"/>
    <circle class="pin" cx="50" cy="52" r="3.5"/>
    <g class="legs"><path d="M24 88l-8 9M76 88l8 9"/></g>
  </svg>`;
}

function timerDock() {
  let dock = document.getElementById("timer-dock");
  if (!dock) {
    dock = document.createElement("div");
    dock.id = "timer-dock";
    dock.className = "timer-dock";
    document.body.appendChild(dock);
  }
  return dock;
}

// Таймеры запоминаются в браузере: перешла на другую вкладку — таймер продолжает идти
const TIMERS_KEY = "kruzhevnaya-kuhnya-timers";
function saveTimers() {
  try {
    localStorage.setItem(TIMERS_KEY, JSON.stringify(timers.filter(t => !t.done)
      .map(({ total, end, left, paused, title }) => ({ total, end, left, paused, title }))));
  } catch (e) { /* нет памяти */ }
}
function restoreTimers() {
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(TIMERS_KEY)) || []; } catch (e) { /* пусто */ }
  saved.forEach(t => startTimer(t.total, t.title, t));
}

function startTimer(seconds, title, restored = null) {
  if (!restored) unlockAudio();
  const t = { id: Date.now() + Math.random(), total: seconds, end: Date.now() + seconds * 1000, left: seconds, paused: false, done: false, lastTick: null, title };
  if (restored) Object.assign(t, { end: restored.end, left: restored.left, paused: restored.paused });
  const el = document.createElement("div");
  el.className = "timer running start";
  el.innerHTML = `${clockSvg()}
    <div class="timer-info">
      <span class="timer-title">${escapeHtml(title)}</span>
      <b class="timer-left">${formatClock(seconds)}</b>
      <div class="timer-bar"><span></span></div>
    </div>
    <div class="timer-buttons"><button class="timer-pause">Пауза</button><button class="timer-stop" aria-label="Убрать таймер">×</button></div>`;
  t.el = el;
  el.querySelector(".timer-pause").onclick = () => {
    if (t.done) { removeTimer(t); return; }
    t.paused = !t.paused;
    if (t.paused) t.left = (t.end - Date.now()) / 1000; else t.end = Date.now() + t.left * 1000;
    el.classList.toggle("running", !t.paused);
    el.classList.toggle("paused", t.paused);
    el.querySelector(".timer-pause").textContent = t.paused ? "Дальше" : "Пауза";
    saveTimers();
  };
  el.querySelector(".timer-stop").onclick = () => removeTimer(t);
  timerDock().prepend(el);
  setTimeout(() => el.classList.remove("start"), 700);
  timers.push(t);
  if (t.paused) { el.classList.remove("running"); el.classList.add("paused"); el.querySelector(".timer-pause").textContent = "Дальше"; }
  if (!timerLoop) timerLoop = setInterval(tickTimers, 200);
  tickTimers();
  saveTimers();
  if (!restored) beep(660, .12, .25);
}

function removeTimer(t) {
  timers.splice(timers.indexOf(t), 1);
  saveTimers();
  t.el.classList.add("leaving");
  setTimeout(() => { t.el.remove(); tickTimers(); }, 300);
  document.body.classList.toggle("timer-alarm", timers.some(x => x.done || x.urgent));
}

function tickTimers() {
  timers.forEach(t => {
    if (t.done) return;
    const left = Math.max(0, t.paused ? t.left : (t.end - Date.now()) / 1000);
    const part = 1 - left / t.total;                         // сколько времени прошло (0…1)
    t.el.querySelector(".timer-left").textContent = formatClock(left);
    t.el.querySelector(".ring").style.strokeDashoffset = RING * part;
    t.el.querySelector(".hand-min").style.transform = `rotate(${360 * part}deg)`;
    t.el.querySelector(".timer-bar span").style.width = (part * 100) + "%";

    // Последние 10 секунд: часы трясутся, цифры краснеют, каждую секунду «тик»
    t.urgent = !t.paused && left <= 10 && left > 0;
    t.el.classList.toggle("urgent", t.urgent);
    if (t.urgent) {
      const sec = Math.ceil(left);
      t.el.style.setProperty("--shake", (11 - sec) / 10);      // чем ближе к нулю — тем сильнее
      if (t.lastTick !== sec) { t.lastTick = sec; beep(sec <= 3 ? 1320 : 1040, .07, sec <= 3 ? .4 : .25); }
    }

    if (left <= 0 && !t.paused) {
      t.done = true;
      t.urgent = false;
      t.el.classList.remove("running", "urgent");
      t.el.classList.add("ringing");
      t.el.querySelector(".timer-left").textContent = "Готово!";
      t.el.querySelector(".timer-pause").textContent = "Ок";
      saveTimers();
      ring();
      showAlarm(t.title);
      t.ringLoop = setInterval(() => (t.done && timers.includes(t) ? ring() : clearInterval(t.ringLoop)), 4000);
    }
  });
  document.body.classList.toggle("timer-alarm", timers.some(x => x.done || x.urgent));
  // Сообщаем странице высоту панели таймеров, чтобы она не закрывала кнопки
  const dock = document.getElementById("timer-dock");
  document.documentElement.style.setProperty("--dock-h", dock && timers.length ? dock.offsetHeight + 10 + "px" : "0px");
  if (timers.length === 0) { clearInterval(timerLoop); timerLoop = null; }
}

// Большой звенящий будильник на весь экран (≈3 секунды)
function showAlarm(title) {
  document.querySelector(".alarm-overlay")?.remove();
  const box = document.createElement("div");
  box.className = "alarm-overlay";
  box.innerHTML = `
    <div class="alarm-waves"><i></i><i></i><i></i></div>
    <div class="alarm-clock">${clockSvg()}<span class="hammer"></span></div>
    <p class="alarm-text">Время вышло!</p>
    <p class="alarm-sub">${escapeHtml(title)}</p>`;
  document.body.appendChild(box);
  const close = () => { box.classList.add("hide"); setTimeout(() => box.remove(), 400); };
  box.onclick = close;
  setTimeout(close, 3200);
}

// ---------- 5. Режим «Приготовить»: шаги по одному крупно ----------
let cook = null;            // { recipe, ingredients, step }
let wakeLock = null;

function openCookMode(recipe, ingredients) {
  unlockAudio();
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
      </div>
      <div class="cook-progress"><span class="cook-progress-fill"></span><b class="cook-percent"></b></div>
      <details class="cook-ingr"><summary>Ингредиенты</summary><ul></ul></details>
      <div class="cook-stage">
        <div class="cook-card lace-frame">
          <p class="cook-num"></p>
          <p class="cook-text"></p>
          <div class="cook-timer-buttons"></div>
        </div>
      </div>
      <div class="cook-nav">
        <button class="btn btn-ghost cook-prev">Назад</button>
        <button class="btn cook-next">Дальше</button>
      </div>
      <div class="cook-finish" hidden>
        <div class="finish-plate"></div>
        <h2>Приятного аппетита!</h2>
        <p>Блюдо готово. Можно сохранить рецепт в любимые, чтобы приготовить снова.</p>
        <button class="btn cook-done">Закрыть</button>
      </div>`;
    document.body.appendChild(box);
    box.querySelector(".cook-close").onclick = closeCookMode;
    box.querySelector(".cook-done").onclick = closeCookMode;
    box.querySelector(".cook-prev").onclick = () => goStep(-1);
    box.querySelector(".cook-next").onclick = () => goStep(1);
    // Листание пальцем влево-вправо
    let x0 = null;
    const stage = box.querySelector(".cook-stage");
    stage.addEventListener("touchstart", e => (x0 = e.touches[0].clientX), { passive: true });
    stage.addEventListener("touchend", e => {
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
  box.querySelector(".cook-finish").hidden = true;
  box.classList.remove("finished");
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
  if (next < 0) return;
  if (next >= total) { finishCooking(); return; }
  cook.step = next;
  renderStep(delta);
}

function finishCooking() {
  const box = document.getElementById("cook-mode");
  box.querySelector(".cook-progress-fill").style.width = "100%";
  box.querySelector(".cook-percent").textContent = "100%";
  box.classList.add("finished");
  box.querySelector(".cook-finish").hidden = false;
  beep(784, .15, .25); beep(988, .15, .25, .15); beep(1318, .3, .25, .3);
}

function renderStep(delta = 0) {
  const box = document.getElementById("cook-mode");
  const steps = cook.recipe.steps;
  const text = steps[cook.step];
  const percent = Math.round(cook.step / steps.length * 100);
  box.querySelector(".cook-progress-fill").style.width = percent + "%";
  box.querySelector(".cook-percent").textContent = `Шаг ${cook.step + 1} из ${steps.length}`;
  box.querySelector(".cook-num").textContent = `Шаг ${cook.step + 1}`;

  // Перелистывание карточки шага
  const card = box.querySelector(".cook-card");
  card.classList.remove("turn-next", "turn-prev", "appear");
  void card.offsetWidth;                                       // перезапуск анимации
  card.classList.add(delta > 0 ? "turn-next" : delta < 0 ? "turn-prev" : "appear");

  // Текст шага появляется по словам
  box.querySelector(".cook-text").innerHTML = text.split(" ")
    .map((w, i) => `<span style="animation-delay:${Math.min(i * 25, 700)}ms">${escapeHtml(w)}</span>`).join(" ");

  box.querySelector(".cook-timer-buttons").innerHTML = findTimers(text).map(t =>
    `<button class="timer-start" data-sec="${t.seconds}">${clockSvg()}<span>Включить таймер<b>${escapeHtml(t.label)}</b></span></button>`).join("");
  box.querySelectorAll(".timer-start").forEach(b => (b.onclick = () => {
    startTimer(+b.dataset.sec, `Шаг ${cook.step + 1} · ${cook.recipe.title}`);
    b.classList.add("launched");
    b.querySelector("span").innerHTML = "Таймер идёт<b>смотри внизу экрана</b>";
  }));
  box.querySelector(".cook-prev").disabled = cook.step === 0;
  box.querySelector(".cook-next").textContent = cook.step === steps.length - 1 ? "Готово!" : "Дальше";
}

// Восстановить запущенные таймеры, когда страница открылась
document.addEventListener("DOMContentLoaded", restoreTimers);
// iPhone разрешает звук только после касания — разблокируем при первом касании страницы
document.addEventListener("pointerdown", () => { if (timers.length) unlockAudio(); }, { once: true });
