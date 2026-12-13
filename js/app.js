// ============================================================
// ГЛАВНАЯ СТРАНИЦА: поиск рецептов по продуктам + бесконечная лента
// Основной источник — 2000 рецептов из интернета (файл js/data-web.js,
// его собирает Python-скрипт scripts/build_recipes.py).
// Дополнительно, если есть доступ, ищем в онлайн-базе TheMealDB.
// ============================================================

const MEALDB = "https://www.themealdb.com/api/json/v1/1/";
const PAGE_SIZE = 9; // сколько карточек показывать за один «подгруз»

// ---------- Переводим рецепты из компактного формата в обычный ----------
// В файле data-web.js поля сокращены (t, i, s...), чтобы файл был меньше.
const INTERNET_RECIPES = WEB_RECIPES.map(r => ({
  id: r.id,
  source: "web",
  title: r.t,
  category: r.c,
  time: r.m,
  names: r.i.map(x => x[0]),                                   // только названия — для поиска
  ingredients: r.i.map(([name, amount]) => amount ? `${name} — ${amount}` : name),
  steps: r.s,
  link: r.u,
  poster: r.p,
  pic: r.pic,
  subtitle: [r.c, r.k].filter(Boolean).join(" · "),
  d: r.d,                 // сложность из источника
  description: r.ds,      // описание автора
  tip: r.tip,             // совет автора
  note: "Источник: vkuso.ru"
}));

// ---------- Состояние страницы ----------
let products = [];      // продукты, которые ввёл пользователь
let feed = [];          // найденные рецепты (очередь на показ)
let shown = 0;          // сколько уже показано
let category = "all";   // выбранная категория в фильтре
// Выбор в остальных фильтрах: "all" = любой
const choice = { difficulty: "all", meal: "all", method: "all" };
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

// ---------- 2. Фильтр по категориям ----------
const CATEGORIES = ["Вторые блюда", "Супы", "Салаты", "Закуски", "Выпечка", "Десерты", "Напитки", "Соусы"];
filterBox.innerHTML = [["all", "Все"], ...CATEGORIES.map(c => [c, c])]
  .map(([value, label]) => `<button class="filter${value === "all" ? " active" : ""}" data-value="${value}">${label}</button>`)
  .join("");
filterBox.addEventListener("click", e => {
  const btn = e.target.closest(".filter");
  if (!btn) return;
  category = btn.dataset.value;
  filterBox.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === btn));
  runSearch();
});

// Фильтры «Сложность», «Когда», «Как готовить» — группы кнопок
const CHOICE_GROUPS = [
  ["difficulty", "Сложность", DIFFICULTY_NAMES],
  ["meal", "Когда", MEAL_NAMES],
  ["method", "Как готовить", METHOD_NAMES]
];
document.getElementById("choices").innerHTML = CHOICE_GROUPS.map(([key, label, names]) => `
  <div class="choice-group" data-key="${key}">
    <span class="choice-label">${label}:</span>
    ${[["all", "Любой"], ...Object.entries(names)].map(([v, t]) =>
      `<button class="choice${v === "all" ? " active" : ""}" data-value="${v}">${t}</button>`).join("")}
  </div>`).join("");
document.getElementById("choices").addEventListener("click", e => {
  const btn = e.target.closest(".choice");
  if (!btn) return;
  const group = btn.closest(".choice-group");
  choice[group.dataset.key] = btn.dataset.value;
  group.querySelectorAll(".choice").forEach(b => b.classList.toggle("active", b === btn));
  runSearch();
});

// Подходит ли рецепт под все выбранные фильтры
// (у своих рецептов категории нет — по категории их не отсеиваем)
function inCategory(r) {
  if (category !== "all" && r.category && r.category !== category) return false;
  const m = classifyRecipe(r);
  if (choice.difficulty !== "all" && m.difficulty !== choice.difficulty) return false;
  if (choice.meal !== "all" && !m.meals.includes(choice.meal)) return false;
  if (choice.method !== "all" && !m.methods.includes(choice.method)) return false;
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
function allLocalRecipes() {
  return [
    ...INTERNET_RECIPES,
    ...BUILT_IN_RECIPES.map(r => ({ ...r, source: "base" })),
    ...loadMyRecipes().map(r => ({ ...r, source: "mine" }))
  ].filter(inCategory);
}

async function runSearch() {
  resetFeed();
  const myId = searchId;

  // Продукты не введены — просто перемешанная лента
  if (products.length === 0) {
    feed = [...loadMyRecipes().map(r => ({ ...r, source: "mine" })), ...shuffle(allLocalRecipes().filter(r => r.source !== "mine"))];
    statusText.textContent = `В ленте ${feed.length} рецептов. Листай или впиши продукты, которые есть дома.`;
    showNextPage();
    return;
  }

  // а) Ищем по рецептам из интернета, книге и своим рецептам.
  //    Оценка = половина за «сколько твоих продуктов использовано»
  //            + половина за «насколько мало придётся докупать».
  const found = allLocalRecipes()
    .map(r => {
      const match = scoreRecipe(r, products);
      const used = products.filter(p => match.have.some(h => ingredientsOverlap(h, p))).length;
      return { ...r, match, rank: used / products.length + match.percent / 100 };
    })
    .filter(r => r.match.have.length > 0)
    .sort((a, b) => b.rank - a.rank);

  // б) Придуманные рецепты вставляем в ленту не первыми, а между найденными
  const generated = category === "all" ? generateRecipes(products).filter(inCategory) : [];
  feed = [...found];
  generated.forEach((g, i) => feed.splice(Math.min(feed.length, 5 + i * 7), 0, g));

  const fromWeb = found.filter(r => r.source === "web").length;
  statusText.textContent = `Найдено: ${found.length} (из интернета — ${fromWeb}), подобрано из продуктов — ${generated.length}.`;
  if (feed.length === 0) statusText.textContent = "Ничего не нашлось. Попробуй другие продукты или категорию «Все».";
  showNextPage();

  // в) Дополнительно — онлайн-база TheMealDB (если сайт открыт с доступом в интернет)
  const extra = await searchMealDb(products);
  if (myId !== searchId || extra.length === 0) return;
  feed.push(...extra);
  statusText.textContent += ` Ещё ${extra.length} — из международной базы TheMealDB (в конце ленты).`;
  if (shown < PAGE_SIZE) showNextPage();
}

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

// ---------- Старт ----------
runSearch();
