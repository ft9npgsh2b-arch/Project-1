// ============================================================
// ГЛАВНАЯ СТРАНИЦА: поиск рецептов по продуктам + бесконечная лента
// ============================================================

const MEALDB = "https://www.themealdb.com/api/json/v1/1/"; // внешний источник рецептов
const PAGE_SIZE = 9; // сколько карточек показывать за один «подгруз»

// ---------- Состояние страницы (что сейчас происходит) ----------
let products = [];      // продукты, которые ввёл пользователь
let feed = [];          // все найденные рецепты (очередь на показ)
let shown = 0;          // сколько из них уже показано
let browseLetters = "abcdefghijklmnoprstvwy".split(""); // для ленты «просто полистать»
let loadingMore = false;
let searchId = 0;       // номер поиска — чтобы старые ответы из интернета не смешались с новыми

// ---------- Находим элементы на странице ----------
const input      = document.getElementById("product-input");
const chipsBox   = document.getElementById("chips");
const searchBtn  = document.getElementById("search-btn");
const clearBtn   = document.getElementById("clear-btn");
const resultsBox = document.getElementById("results");
const statusText = document.getElementById("status");
const sentinel   = document.getElementById("sentinel");
const loader     = document.getElementById("loader");

// ---------- 1. Ввод продуктов «таблетками» (chips) ----------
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
  // Enter или запятая — добавить продукт
  if (e.key === "Enter" || e.key === ",") {
    e.preventDefault();
    if (input.value.trim()) { addProduct(input.value); input.value = ""; }
    else if (e.key === "Enter") runSearch();
  }
  // Backspace в пустом поле — удалить последний продукт
  if (e.key === "Backspace" && !input.value && products.length) {
    removeProduct(products[products.length - 1]);
  }
});

// Быстрые кнопки популярных продуктов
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
  startBrowse();
});

// ---------- 2. Лента: показываем рецепты порциями ----------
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
// Как только он появляется на экране — значит, пользователь долистал до конца,
// и мы подгружаем следующую порцию. Это и есть «бесконечная прокрутка».
const observer = new IntersectionObserver(async entries => {
  if (!entries[0].isIntersecting || loadingMore) return;
  if (shown < feed.length) {
    showNextPage();
  } else if (products.length === 0 && browseLetters.length) {
    await loadBrowseLetter(); // в режиме «листать всё» тянем ещё рецептов из интернета
  }
}, { rootMargin: "300px" });
observer.observe(sentinel);

// ---------- 3. Поиск по продуктам ----------
async function runSearch() {
  if (products.length === 0) { startBrowse(); return; }
  resetFeed();
  const myId = searchId;

  // а) Генерируем рецепты из продуктов
  const generated = generateRecipes(products);

  // б) Ищем по своей базе и по «Моим рецептам»
  const local = [
    ...BUILT_IN_RECIPES.map(r => ({ ...r, source: "base" })),
    ...loadMyRecipes().map(r => ({ ...r, source: "mine" }))
  ]
    .map(r => ({ ...r, match: scoreRecipe(r, products) }))
    .filter(r => r.match.have.length > 0)
    .sort((a, b) => b.match.percent - a.match.percent || a.match.missing.length - b.match.missing.length);

  feed = [...local.slice(0, 3), ...generated, ...local.slice(3)];
  statusText.textContent = `Нашла ${local.length} рецептов в книге и придумала ${generated.length} новых. Ищу ещё в интернете…`;
  showNextPage();

  // в) Ищем во внешнем источнике (TheMealDB)
  const web = await searchWeb(products);
  if (myId !== searchId) return; // пока ждали — пользователь начал новый поиск

  feed.push(...web);
  statusText.textContent = `Найдено рецептов: ${feed.length} (книга: ${local.length}, придумано: ${generated.length}, интернет: ${web.length})`;
  if (feed.length === 0) statusText.textContent = "Ничего не нашлось 😔 Попробуй добавить другие продукты.";
  if (shown < PAGE_SIZE) showNextPage();
}

// Для каждого продукта делаем запрос к TheMealDB, затем считаем,
// какой рецепт встретился чаще всего — значит, в нём больше наших продуктов.
async function searchWeb(items) {
  const english = [...new Set(items.map(translateToEnglish).filter(Boolean))];
  if (english.length === 0) return [];

  const hits = {}; // id рецепта → { рецепт, сколько продуктов совпало }
  await Promise.all(english.map(async eng => {
    try {
      const res = await fetch(MEALDB + "filter.php?i=" + encodeURIComponent(eng));
      const data = await res.json();
      (data.meals || []).forEach(m => {
        if (!hits[m.idMeal]) hits[m.idMeal] = { meal: m, count: 0 };
        hits[m.idMeal].count++;
      });
    } catch (e) {
      console.warn("Не получилось загрузить из интернета:", eng, e);
    }
  }));

  return Object.values(hits)
    .sort((a, b) => b.count - a.count)
    .slice(0, 60)
    .map(h => ({
      id: "web" + h.meal.idMeal,
      webId: h.meal.idMeal,
      source: "web",
      title: h.meal.strMeal,
      image: h.meal.strMealThumb + "/preview",
      subtitle: `Совпало продуктов: ${h.count} из ${english.length}`
    }));
}

// ---------- 4. Режим «просто полистать» (когда продукты не введены) ----------
function startBrowse() {
  resetFeed();
  browseLetters = "abcdefghijklmnoprstvwy".split("");
  // Перемешиваем рецепты из книги и мои — каждый раз новая лента
  feed = [
    ...loadMyRecipes().map(r => ({ ...r, source: "mine" })),
    ...shuffle(BUILT_IN_RECIPES.map(r => ({ ...r, source: "base" })))
  ];
  statusText.textContent = "Листай ленту или впиши продукты, которые есть дома ✨";
  showNextPage();
}

// Загружаем рецепты из интернета «по букве»: сначала все на A, потом на B и т.д.
async function loadBrowseLetter() {
  loadingMore = true;
  loader.hidden = false;
  const myId = searchId;
  const letter = browseLetters.shift();
  try {
    const res = await fetch(MEALDB + "search.php?f=" + letter);
    const data = await res.json();
    if (myId === searchId) {
      feed.push(...shuffle(data.meals || []).map(mealToRecipe));
      showNextPage();
    }
  } catch (e) {
    browseLetters = []; // интернет недоступен — больше не пытаемся
    statusText.textContent = "Внешний источник сейчас недоступен — показаны рецепты из книги.";
  }
  loader.hidden = true;
  loadingMore = false;
}

// ---------- 5. Открытие рецепта ----------
async function openRecipe(recipe) {
  // У рецептов из поиска TheMealDB сначала есть только название и фото.
  // Полный рецепт догружаем по клику.
  if (recipe.source === "web" && !recipe.steps) {
    try {
      const res = await fetch(MEALDB + "lookup.php?i=" + recipe.webId);
      const data = await res.json();
      Object.assign(recipe, mealToRecipe(data.meals[0]));
    } catch (e) {
      statusText.textContent = "Не удалось загрузить рецепт. Проверь интернет.";
      return;
    }
  }
  openRecipeModal(recipe);
}

// Переводим формат TheMealDB в наш формат рецепта
function mealToRecipe(m) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m["strIngredient" + i] || "").trim();
    const measure = (m["strMeasure" + i] || "").trim();
    if (name) ingredients.push(measure ? `${name} — ${measure}` : name);
  }
  const steps = (m.strInstructions || "")
    .split(/\r?\n/)
    .map(s => s.replace(/^(step\s*)?\d+[.):]?\s*/i, "").trim())
    .filter(s => s.length > 3);

  return {
    id: "web" + m.idMeal,
    webId: m.idMeal,
    source: "web",
    title: m.strMeal,
    image: m.strMealThumb,
    subtitle: [m.strArea, m.strCategory].filter(Boolean).join(" · "),
    ingredients,
    steps,
    note: "Рецепт из международной базы TheMealDB (на английском). Можно перевести кнопкой перевода в браузере.",
    link: m.strSource || m.strYoutube || ""
  };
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
startBrowse();
