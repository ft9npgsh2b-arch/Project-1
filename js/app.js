// ============================================================
// ГЛАВНАЯ СТРАНИЦА: поиск рецептов по продуктам + бесконечная лента
// Основной источник — более 13 000 рецептов из интернета (файлы js/data/web-N.js,
// их собирает Python-скрипт scripts/build_recipes.py, грузит js/loader.js).
// Дополнительно, если есть доступ, ищем в онлайн-базе TheMealDB.
// ============================================================

const MEALDB = "https://www.themealdb.com/api/json/v1/1/";
const PAGE_SIZE = 9; // сколько карточек показывать за один «подгруз»

// ---------- Состояние страницы ----------
let products = [];      // продукты, которые ввёл пользователь
let feed = [];          // найденные рецепты (очередь на показ)
let shown = 0;          // сколько уже показано
let category = "all";   // выбранная категория в фильтре
let collection = null;  // выбранная подборка (романтический ужин, гости...)
// Выбор в остальных фильтрах: "all" = любой
const choice = { difficulty: "all", meal: "all", method: "all", time: "all" };
let searchId = 0;       // номер поиска — чтобы старые ответы не смешались с новыми

// ---------- Элементы страницы ----------
const input      = document.getElementById("product-input");
const chipsBox   = document.getElementById("chips");
const searchBtn  = document.getElementById("search-btn");
const clearBtn   = document.getElementById("clear-btn");
const resultsBox = document.getElementById("results");
const statusText = document.getElementById("status");
const sentinel   = document.getElementById("sentinel");
const filterBox  = document.getElementById("filters");

// ---------- 1. Ввод продуктов «таблетками» ----------
function addProduct(text) {
  text.split(",").map(t => t.trim()).filter(Boolean).forEach(t => {
    if (!products.some(p => normalize(p) === normalize(t))) products.push(t);
  });
  renderChips();
}

function removeProduct(name) {
  products = products.filter(p => p !== name);
  renderChips();
}

function renderChips() {
  chipsBox.innerHTML = "";
  products.forEach(p => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.innerHTML = `${escapeHtml(p)} <button aria-label="Убрать">×</button>`;
    chip.querySelector("button").onclick = () => removeProduct(p);
    chipsBox.appendChild(chip);
  });
  clearBtn.hidden = products.length === 0;
}

input.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === ",") {
    e.preventDefault();
    if (input.value.trim()) { addProduct(input.value); input.value = ""; }
    else if (e.key === "Enter") runSearch();
  }
  if (e.key === "Backspace" && !input.value && products.length) {
    removeProduct(products[products.length - 1]);
  }
});

document.querySelectorAll(".quick-chip").forEach(btn => {
  btn.addEventListener("click", () => addProduct(btn.textContent));
});

searchBtn.addEventListener("click", () => {
  if (input.value.trim()) { addProduct(input.value); input.value = ""; }
  runSearch();
});

clearBtn.addEventListener("click", () => {
  products = [];
  renderChips();
  runSearch();
});

// ---------- 2. Панель фильтров ----------
// Категории — строка кнопок; остальные фильтры — плитки с иконками.
// Нажатие на выбранную плитку снимает выбор (значит «любой»).
const CATEGORIES = ["Вторые блюда", "Супы", "Салаты", "Закуски", "Выпечка", "Десерты", "Напитки", "Соусы", "Заготовки", "Тесто домашнее"];
filterBox.innerHTML = [["all", "Все блюда"], ...CATEGORIES.map(c => [c, c])]
  .map(([value, label]) => `<button class="filter${value === "all" ? " active" : ""}" data-value="${value}">${label}</button>`)
  .join("");
filterBox.addEventListener("click", e => {
  const btn = e.target.closest(".filter");
  if (!btn) return;
  category = btn.dataset.value;
  filterBox.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === btn));
  updateFilterCount();
  runSearch();
});

const CHOICE_GROUPS = [
  ["difficulty", "Сложность", DIFFICULTY_NAMES],
  ["meal", "Когда", MEAL_NAMES],
  ["method", "Как готовить", METHOD_NAMES],
  ["time", "Сколько времени", TIME_NAMES]
];
const choicesBox = document.getElementById("choices");
choicesBox.innerHTML = CHOICE_GROUPS.map(([key, label, names]) => `
  <div class="choice-group" data-key="${key}">
    <p class="choice-label">${label}</p>
    <div class="tiles">
      ${Object.entries(names).map(([v, t]) =>
        `<button class="tile" data-value="${v}" aria-pressed="false">${icon(v)}<span>${t}</span></button>`).join("")}
    </div>
  </div>`).join("");

choicesBox.addEventListener("click", e => {
  const btn = e.target.closest(".tile");
  if (!btn) return;
  const key = btn.closest(".choice-group").dataset.key;
  choice[key] = choice[key] === btn.dataset.value ? "all" : btn.dataset.value;
  paintChoices();
  runSearch();
});

function paintChoices() {
  choicesBox.querySelectorAll(".choice-group").forEach(group => {
    group.querySelectorAll(".tile").forEach(t => {
      const on = choice[group.dataset.key] === t.dataset.value;
      t.classList.toggle("active", on);
      t.setAttribute("aria-pressed", on);
    });
  });
  updateFilterCount();
}

// Сколько фильтров выбрано — показываем в заголовке панели
function updateFilterCount() {
  const n = Object.values(choice).filter(v => v !== "all").length + (category !== "all" ? 1 : 0) + (collection ? 1 : 0);
  document.getElementById("fp-count").textContent = n ? `выбрано: ${n}` : "";
  document.getElementById("fp-reset").hidden = n === 0;
}

document.getElementById("fp-reset").addEventListener("click", () => {
  Object.keys(choice).forEach(k => (choice[k] = "all"));
  category = "all";
  collection = null;
  collBox.querySelectorAll(".coll-card").forEach(c => c.classList.remove("active"));
  filterBox.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b.dataset.value === "all"));
  paintChoices();
  runSearch();
});

// Подборки — карточки с картинками; повторное нажатие снимает выбор
const collBox = document.getElementById("collections");
collBox.innerHTML = COLLECTIONS.map(c => `
  <button class="coll-card" data-id="${c.id}" aria-pressed="false">
    <img src="img/dishes/${c.pic}-${c.fam}-0.jpg" alt="" loading="lazy">
    <span>${c.title}</span>
  </button>`).join("");
collBox.addEventListener("click", e => {
  const card = e.target.closest(".coll-card");
  if (!card) return;
  collection = collection === card.dataset.id ? null : card.dataset.id;
  collBox.querySelectorAll(".coll-card").forEach(c => {
    c.classList.toggle("active", c.dataset.id === collection);
    c.setAttribute("aria-pressed", c.dataset.id === collection);
  });
  updateFilterCount();
  runSearch();
  if (collection) document.getElementById("status").scrollIntoView({ behavior: "smooth", block: "start" });
});

// На широком экране панель сразу открыта, на телефоне — свёрнута
document.getElementById("filter-panel").open = window.innerWidth > 700;
document.querySelector("#filter-panel summary .fp-icon").innerHTML = icon("filter", 22);
updateFilterCount();

// Подходит ли рецепт под все выбранные фильтры
// (у своих рецептов категории нет — по категории их не отсеиваем)
function inCategory(r) {
  if (category !== "all" && r.category && r.category !== category) return false;
  if (collection && !inCollection(r, collection)) return false;
  const m = classifyRecipe(r);
  if (choice.difficulty !== "all" && m.difficulty !== choice.difficulty) return false;
  if (choice.meal !== "all" && !m.meals.includes(choice.meal)) return false;
  if (choice.method !== "all" && !m.methods.includes(choice.method)) return false;
  if (choice.time !== "all" && m.time !== choice.time) return false;
  return true;
}

// ---------- 3. Лента: показываем рецепты порциями ----------
function resetFeed() {
  searchId++;
  feed = [];
  shown = 0;
  resultsBox.innerHTML = "";
}

function showNextPage() {
  const part = feed.slice(shown, shown + PAGE_SIZE);
  part.forEach(r => resultsBox.appendChild(createRecipeCard(r, openRecipe)));
  shown += part.length;
}

// IntersectionObserver «следит» за невидимым блоком внизу страницы.
// Когда до него долистали — показываем следующую порцию (бесконечная лента).
const feedObserver = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && shown < feed.length) showNextPage();
}, { rootMargin: "400px" });
feedObserver.observe(sentinel);

// ---------- 4. Поиск ----------
const localRecipes = () => [
  ...BUILT_IN_RECIPES.map(r => ({ ...r, source: "base" })),
  ...loadMyRecipes().map(r => ({ ...r, source: "mine" }))
];

// Оценка рецепта под продукты: половина — «сколько твоих продуктов использовано»,
// половина — «насколько мало придётся докупать»
function matchAll(list) {
  return list.filter(inCategory)
    .map(r => {
      const match = scoreRecipe(r, products);
      const used = products.filter(p => match.have.some(h => ingredientsOverlap(h, p))).length;
      return { ...r, match, rank: used / products.length + match.percent / 100 };
    })
    .filter(r => r.match.have.length > 0)
    .sort((a, b) => b.rank - a.rank);
}

function updateStatus() {
  const loading = INTERNET_RECIPES.length < WEB_TOTAL
    ? ` Загружено ${INTERNET_RECIPES.length} из ${WEB_TOTAL} рецептов из интернета…` : "";
  document.getElementById("loading-pot").hidden = !loading;
  if (products.length === 0) {
    statusText.textContent = `В ленте ${feed.length} рецептов. Листай или впиши продукты, которые есть дома.` + loading;
    return;
  }
  const found = feed.filter(r => r.match).length;
  const web = feed.filter(r => r.match && r.source === "web").length;
  const gen = feed.filter(r => r.source === "gen").length;
  statusText.textContent = (found + gen === 0)
    ? "Ничего не нашлось. Попробуй другие продукты или убери часть фильтров." + loading
    : `Найдено: ${found} (из интернета — ${web}), подобрано из продуктов — ${gen}.` + loading;
}

async function runSearch() {
  resetFeed();
  const myId = searchId;

  // Продукты не введены — просто перемешанная лента
  if (products.length === 0) {
    const mine = loadMyRecipes().map(r => ({ ...r, source: "mine" })).filter(inCategory);
    feed = [...mine, ...shuffle([...INTERNET_RECIPES, ...BUILT_IN_RECIPES.map(r => ({ ...r, source: "base" }))].filter(inCategory))];
    updateStatus();
    showNextPage();
    return;
  }

  // а) Рецепты из интернета, книга и свои
  const found = matchAll([...INTERNET_RECIPES, ...localRecipes()]);
  // б) Придуманные рецепты вставляем между найденными
  const generated = category === "all" ? generateRecipes(products).filter(inCategory) : [];
  feed = [...found];
  generated.forEach((g, i) => feed.splice(Math.min(feed.length, 5 + i * 7), 0, { ...g, rank: 9 }));
  updateStatus();
  showNextPage();

  // в) Дополнительно — онлайн-база TheMealDB (если сайт открыт с доступом в интернет)
  const extra = await searchMealDb(products);
  if (myId !== searchId || extra.length === 0) return;
  feed.push(...extra.map(r => ({ ...r, rank: -1 })));
  updateStatus();
  if (shown < PAGE_SIZE) showNextPage();
}

// Пришла новая часть рецептов — добавляем подходящие в ленту, не сбрасывая прокрутку
onWebRecipesAdded = fresh => {
  if (products.length === 0) {
    feed.push(...shuffle(fresh.filter(inCategory)));
  } else {
    // ещё не показанные карточки + новые совпадения, снова по порядку оценки
    const rest = feed.slice(shown).concat(matchAll(fresh));
    rest.sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0));
    feed = feed.slice(0, shown).concat(rest);
  }
  updateStatus();
  if (shown < PAGE_SIZE) showNextPage();
  openFromLink();
};

// Совпадают ли два названия продуктов (в любую сторону)
function ingredientsOverlap(a, b) {
  return ingredientMatches(a, b) || ingredientMatches(b, a);
}

async function searchMealDb(items) {
  if (category !== "all" || Object.values(choice).some(v => v !== "all")) return [];
  const english = [...new Set(items.map(translateToEnglish).filter(Boolean))];
  if (english.length === 0) return [];

  const hits = {};
  await Promise.all(english.map(async eng => {
    try {
      const res = await fetch(MEALDB + "filter.php?i=" + encodeURIComponent(eng));
      const data = await res.json();
      (data.meals || []).forEach(m => {
        if (!hits[m.idMeal]) hits[m.idMeal] = { meal: m, count: 0 };
        hits[m.idMeal].count++;
      });
    } catch (e) {
      // нет доступа — просто работаем без этого источника
    }
  }));

  return Object.values(hits)
    .sort((a, b) => b.count - a.count)
    .slice(0, 40)
    .map(h => ({
      id: "mdb" + h.meal.idMeal,
      mealId: h.meal.idMeal,
      source: "web",
      title: h.meal.strMeal,
      image: h.meal.strMealThumb + "/preview",
      subtitle: `TheMealDB · совпало продуктов: ${h.count} из ${english.length}`
    }));
}

// ---------- 5. Открытие рецепта ----------
async function openRecipe(recipe) {
  // У рецептов TheMealDB сначала есть только название — полный текст догружаем по клику
  if (recipe.mealId && !recipe.steps) {
    try {
      const res = await fetch(MEALDB + "lookup.php?i=" + recipe.mealId);
      const m = (await res.json()).meals[0];
      const ingredients = [];
      for (let i = 1; i <= 20; i++) {
        const name = (m["strIngredient" + i] || "").trim();
        const measure = (m["strMeasure" + i] || "").trim();
        if (name) ingredients.push(measure ? `${name} — ${measure}` : name);
      }
      Object.assign(recipe, {
        ingredients,
        steps: (m.strInstructions || "").split(/\r?\n/).map(s => s.trim()).filter(s => s.length > 3),
        poster: m.strMealThumb,
        note: "Рецепт из международной базы TheMealDB, на английском языке.",
        link: m.strSource || m.strYoutube || ""
      });
    } catch (e) {
      statusText.textContent = "Не удалось загрузить рецепт. Проверь интернет.";
      return;
    }
  }
  openRecipeModal(recipe);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- 6. Рецепт дня ----------
// Номер рецепта считаем из сегодняшней даты: весь день он один и тот же,
// а завтра будет другой. Кнопка «Другой» показывает случайный.
function todayKey() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function renderDaily(recipe, random = false) {
  const box = document.getElementById("daily");
  const date = new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  const m = classifyRecipe(recipe);
  box.innerHTML = `
    <div class="daily-pic">${steamHtml(recipe)}<img src="${escapeHtml(dishPicture(recipe))}" alt=""></div>
    <div class="daily-body">
      <p class="daily-label">${random ? "Случайный рецепт" : "Рецепт дня · " + date}</p>
      <h2>${escapeHtml(recipe.title)}</h2>
      <div class="badges">${recipeBadges(recipe, 4)}</div>
      <p class="daily-meta">${[recipe.time ? recipe.time + " мин" : "", recipe.category, (recipe.ingredients || []).length + " ингредиентов"].filter(Boolean).join(" · ")}</p>
      ${recipe.description ? `<p class="daily-desc">${escapeHtml(recipe.description)}</p>` : ""}
      <div class="daily-actions">
        <button class="btn" id="daily-open">Открыть рецепт</button>
        <button class="btn btn-ghost" id="daily-next">Другой рецепт</button>
      </div>
    </div>`;
  box.querySelector("#daily-open").onclick = () => openRecipe(recipe);
  box.querySelector("#daily-next").onclick = () => {
    box.classList.remove("flip"); void box.offsetWidth; box.classList.add("flip"); // анимация смены
    renderDaily(INTERNET_RECIPES[Math.floor(Math.random() * INTERNET_RECIPES.length)], true);
  };
}

// Для рецепта дня берём только «удачные» рецепты: со временем и описанием
const dailyPool = INTERNET_RECIPES.filter(r => r.time && r.description && r.category !== "Соусы");
renderDaily(dailyPool[(todayKey() * 7919) % dailyPool.length]);

// ---------- 7. Открыть рецепт по ссылке «…#recipe-w123» ----------
// Нужный рецепт может оказаться в части, которая ещё грузится, — поэтому
// проверяем и при старте, и после загрузки каждой новой части.
let linkPending = /^#recipe-[\w-]+$/.test(location.hash);
function openFromLink() {
  if (!linkPending) return;
  const id = location.hash.slice("#recipe-".length);
  const r = INTERNET_RECIPES.find(x => x.id === id) ||
    (BUILT_IN_RECIPES.find(x => x.id === id) && { ...BUILT_IN_RECIPES.find(x => x.id === id), source: "base" });
  if (r) { linkPending = false; openRecipe(r); }
}

// Ссылку могли открыть, когда сайт уже был открыт (меняется только часть после #)
window.addEventListener("hashchange", () => {
  linkPending = /^#recipe-[\w-]+$/.test(location.hash);
  openFromLink();
});

// ---------- Старт ----------
runSearch();
openFromLink();
loadRemainingChunks();
