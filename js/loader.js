// ============================================================
// ЗАГРУЗЧИК РЕЦЕПТОВ ИЗ ИНТЕРНЕТА
// Рецептов больше 13 000 — это ~25 МБ текста. Чтобы сайт открывался
// быстро, они разбиты на части (js/data/web-1.js ... web-N.js).
// Первая часть подключена прямо в HTML, остальные догружаются в фоне.
// Каждая часть вызывает addWebRecipes([...]) — эта функция ниже.
// ============================================================

const INTERNET_RECIPES = [];        // сюда складываются все загруженные рецепты
let onWebRecipesAdded = null;       // главный скрипт подставит сюда свою функцию

// Перевод из компактного формата (t, i, s...) в обычный
function unpackRecipe(r) {
  return {
    id: r.id,
    source: "web",
    title: r.t,
    category: r.c,
    time: r.m,
    servings: r.n || null,
    names: r.i.map(x => x[0]),                       // только названия — для поиска
    ingredients: r.i.map(([name, amount]) => amount ? `${name} — ${amount}` : name),
    steps: r.s,
    link: r.u ? "https://vkuso.ru/recipe/" + r.u : "",
    poster: r.p ? "https://st.vkuso.ru/data/cache/thumb/" + r.p : "",
    pic: r.pic,
    subtitle: [r.c, r.k].filter(Boolean).join(" · "),
    d: r.d,
    description: r.ds,
    tip: r.tip,
    note: "Источник: vkuso.ru"
  };
}

function addWebRecipes(list) {
  const fresh = list.map(unpackRecipe);
  INTERNET_RECIPES.push(...fresh);
  if (onWebRecipesAdded) onWebRecipesAdded(fresh);
}

// Догрузить части 2..N по очереди (по одной, чтобы не перегружать телефон)
function loadRemainingChunks(from = 2) {
  if (from > WEB_CHUNKS) return;
  const script = document.createElement("script");
  script.src = `js/data/web-${from}.js`;
  script.onload = () => loadRemainingChunks(from + 1);
  script.onerror = () => console.warn("Не удалось загрузить часть рецептов", from);
  document.body.appendChild(script);
}
