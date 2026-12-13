// ============================================================
// ОБЩИЕ ФУНКЦИИ — используются на обеих страницах сайта
// ============================================================

// ---------- 1. Хранилище «Моих рецептов» ----------
// localStorage — это маленькая «память» браузера. Данные там
// сохраняются даже после закрытия вкладки (но только на этом устройстве).
const STORAGE_KEY = "kruzhevnaya-kuhnya-my-recipes";

function loadMyRecipes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return []; // если в памяти что-то сломалось — начинаем с пустого списка
  }
}

function saveMyRecipes(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// ---------- 2. Сравнение продуктов ----------
// В русском языке слова меняют окончания: «помидор», «помидоры», «помидоров».
// Поэтому сравниваем не целые слова, а их «основу» (корень без окончания).
function normalize(text) {
  return text.toLowerCase().replace(/ё/g, "е").trim();
}

function stem(word) {
  word = normalize(word);
  if (word.length > 5) return word.slice(0, -2); // "помидоры" → "помидо"
  if (word.length > 3) return word.slice(0, -1); // "яйца" → "яйц"
  return word;                                    // "сыр", "лук" — оставляем
}

// Есть ли продукт пользователя (userItem) в строке ингредиента рецепта?
function ingredientMatches(recipeIngredient, userItem) {
  const r = normalize(recipeIngredient);
  // Делим на отдельные слова: "куриное филе" → ["куриное", "филе"]
  return normalize(userItem).split(/\s+/).some(w => r.includes(stem(w)));
}

// Считаем, насколько рецепт подходит под продукты пользователя.
// Возвращаем: сколько совпало, чего не хватает и процент совпадения.
function scoreRecipe(recipe, userItems) {
  const have = [];
  const missing = [];
  (recipe.names || recipe.ingredients.map(ingredientName)).forEach(ing => {
    const isStaple = PANTRY_STAPLES.some(s => ingredientMatches(ing, s));
    if (userItems.some(u => ingredientMatches(ing, u))) have.push(ing);
    else if (!isStaple) missing.push(ing);
  });
  const important = have.length + missing.length || 1;
  return { have, missing, percent: Math.round((have.length / important) * 100) };
}

// ---------- 3. Словарь «русский → английский» ----------
// Внешняя база TheMealDB понимает только английские названия продуктов.
const RU_EN = {
  "куриц": "chicken", "курин": "chicken", "филе": "chicken breast",
  "говядин": "beef", "свинин": "pork", "баранин": "lamb", "фарш": "minced beef",
  "лосос": "salmon", "семг": "salmon", "рыб": "salmon", "тунец": "tuna", "треск": "cod",
  "кревет": "prawns", "бекон": "bacon", "колбас": "sausages", "сосис": "sausages",
  "яйц": "eggs", "яйк": "eggs", "сыр": "cheese", "молок": "milk", "сливк": "double cream",
  "сметан": "sour cream", "творог": "cottage cheese", "масл": "butter", "йогурт": "yogurt",
  "картоф": "potatoes", "картошк": "potatoes", "помидор": "tomatoes", "томат": "tomatoes",
  "лук": "onion", "чеснок": "garlic", "морков": "carrots", "капуст": "cabbage",
  "огур": "cucumber", "перец": "red pepper", "баклажан": "aubergine", "кабач": "courgettes",
  "гриб": "mushrooms", "шампин": "mushrooms", "шпинат": "spinach", "брокколи": "broccoli",
  "горох": "peas", "фасол": "kidney beans", "кукуруз": "sweetcorn", "авокадо": "avocado",
  "рис": "rice", "макарон": "pasta", "спагетти": "spaghetti", "паста": "pasta",
  "мук": "flour", "хлеб": "bread", "лапш": "noodles", "гречк": "buckwheat",
  "лимон": "lemon", "яблок": "apples", "банан": "banana", "клубник": "strawberries",
  "шоколад": "chocolate", "сахар": "sugar", "мед": "honey", "орех": "walnuts", "имбир": "ginger"
};

function translateToEnglish(ruWord) {
  const w = normalize(ruWord);
  for (const key in RU_EN) {
    if (w.includes(key)) return RU_EN[key];
  }
  return null; // не нашли перевод — этот продукт во внешней базе не ищем
}

// ---------- 4. Безопасный вывод текста ----------
// Защита: если в тексте окажутся символы < > — они не превратятся в HTML-код.
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

// ---------- 5. Карточка рецепта (маленькая плитка в ленте) ----------
const SOURCE_LABELS = {
  base: "Книга рецептов",
  mine: "Мой рецепт",
  web: "Из интернета",
  gen: "Подобрано из продуктов"
};

// Картинка рецепта: своё фото, если есть, иначе — нарисованная иллюстрация
function recipeImage(recipe) {
  return recipe.image || dishPicture(recipe);
}

// Пар над горячими блюдами — три размытые струйки, анимация в CSS
function steamHtml(recipe) {
  if (recipe.image || !HOT_DISHES.includes(dishKind(recipe))) return "";
  return `<span class="steam" aria-hidden="true"><i></i><i></i><i></i></span>`;
}

function createRecipeCard(recipe, onClick) {
  const card = document.createElement("article");
  card.className = "recipe-card";

  // Блок «есть / не хватает» показываем, только если был поиск по продуктам
  let matchHtml = "";
  if (recipe.match) {
    matchHtml = `
      <div class="match-bar"><span style="width:${recipe.match.percent}%"></span></div>
      <p class="match-text">Совпадение: ${recipe.match.percent}%</p>
      ${recipe.match.missing.length
        ? `<p class="missing">Докупить: ${escapeHtml(recipe.match.missing.join(", "))}</p>`
        : `<p class="all-good">Все продукты есть</p>`}`;
  }

  card.innerHTML = `
    <div class="card-picture">${steamHtml(recipe)}<img src="${escapeHtml(recipeImage(recipe))}" alt="" loading="lazy"></div>
    <div class="card-body">
      <span class="source-tag source-${recipe.source}">${SOURCE_LABELS[recipe.source] || ""}</span>
      <h3>${escapeHtml(recipe.title)}</h3>
      ${recipe.time ? `<p class="time">${escapeHtml(recipe.time)} мин</p>` : ""}
      ${recipe.subtitle ? `<p class="subtitle">${escapeHtml(recipe.subtitle)}</p>` : ""}
      ${matchHtml}
    </div>`;

  // Если фото не загрузилось — подставляем рисунок
  card.querySelector("img").onerror = e => { e.target.onerror = null; e.target.src = dishPicture(recipe); };
  card.addEventListener("click", () => onClick(recipe));
  return card;
}

// ---------- 6. Всплывающее окно с полным рецептом ----------
// Значки: сложность, приём пищи, способ приготовления
function recipeBadges(recipe, limit = 99) {
  const m = classifyRecipe(recipe);
  const items = [
    [m.difficulty, DIFFICULTY_NAMES[m.difficulty]],
    ...m.meals.map(x => [x, MEAL_NAMES[x]]),
    ...m.methods.map(x => [x, METHOD_NAMES[x]])
  ].slice(0, limit);
  return items.map(([key, text]) => `<span class="badge">${icon(key, 18)}${text}</span>`).join("");
}

const listHtml = (items, tag = "ul", cls = "") =>
  `<${tag} class="${cls}">${items.map(i => `<li>${escapeHtml(i)}</li>`).join("")}</${tag}>`;

function openRecipeModal(recipe) {
  const modal = document.getElementById("recipe-modal");
  const content = modal.querySelector(".modal-content");
  const d = detailedRecipe(recipe);

  // Порции: базовое число из рецепта (если неизвестно — считаем, что на 4)
  const baseServings = recipe.servings || 4;
  let servings = baseServings;
  const currentIngredients = () => scaleIngredients(recipe.ingredients, servings / baseServings);

  // Ингредиент вида "мука — 2 стакана": название обычным текстом, количество — серым
  // У продуктов, которые можно заменить, — кнопка «замена» с подсказкой
  const ingredientsHtml = () => currentIngredients().map(i => {
    const [name, amount] = String(i).split(" — ");
    const swap = typeof findSubstitute === "function" ? findSubstitute(name) : null;
    return `<li>${escapeHtml(name)}${amount ? ` <span>— ${escapeHtml(amount)}</span>` : ""}` +
      (swap ? ` <button class="swap-btn" type="button" aria-expanded="false">замена</button><small class="swap-tip" hidden>Нет под рукой? Можно: ${escapeHtml(swap)}</small>` : "") + `</li>`;
  }).join("");

  content.innerHTML = `
    <div class="modal-pic-wrap">${steamHtml(recipe)}<img class="modal-pic" src="${escapeHtml(recipeImage(recipe))}" alt=""></div>
    <span class="source-tag source-${recipe.source}">${SOURCE_LABELS[recipe.source] || ""}</span>
    <h2>${escapeHtml(recipe.title)}</h2>
    <div class="badges">${recipeBadges(recipe)}</div>
    ${recipe.time ? `<p class="time">Время приготовления: ${escapeHtml(recipe.time)} мин</p>` : ""}
    ${recipe.subtitle ? `<p class="subtitle">${escapeHtml(recipe.subtitle)}</p>` : ""}
    ${recipe.description ? `<p class="description">${escapeHtml(recipe.description)}</p>` : ""}
    <button class="btn btn-cook-big" id="cook-btn">${icon("pot", 34)}Приготовить</button>
    <div class="modal-actions">
      <button class="btn btn-ghost" id="fav-btn"></button>
      <button class="btn btn-ghost" id="shop-btn">Создать список покупок</button>
      <button class="btn btn-ghost" id="share-btn">Поделиться рецептом</button>
    </div>
    <p class="action-msg" id="action-msg"></p>
    <div class="lace-divider"></div>
    <div class="ingr-head">
      <h3>Ингредиенты</h3>
      <div class="servings" aria-label="Количество порций">
        <button class="srv-minus" aria-label="Меньше порций">−</button>
        <span><b class="srv-n">${servings}</b> <span class="srv-word"></span></span>
        <button class="srv-plus" aria-label="Больше порций">+</button>
      </div>
    </div>
    ${recipe.servings ? "" : `<p class="srv-hint">В рецепте не указано число порций — считаем, что на ${baseServings}.</p>`}
    <ul class="ingredients-list">${ingredientsHtml()}</ul>
    <h3>Посуда</h3>
    <p>${escapeHtml(d.tools.join(", "))}.</p>
    <h3>Подготовка</h3>
    ${listHtml(d.prep, "ul", "prep-list")}
    <h3>Приготовление по шагам</h3>
    ${listHtml(recipe.steps || [], "ol", "steps-list")}
    <h3>Советы</h3>
    ${listHtml(d.tips, "ul", "tips-list")}
    <h3>Подача</h3>
    <p>${escapeHtml(d.serve)}</p>
    ${recipe.note ? `<p class="note">${escapeHtml(recipe.note)}</p>` : ""}
    ${recipe.link ? `<p><a class="btn-link" href="${escapeHtml(recipe.link)}" target="_blank" rel="noopener">Открыть рецепт на сайте-источнике</a></p>` : ""}`;

  // Своё фото могло не сохраниться — тогда показываем рисунок
  content.querySelector(".modal-pic").onerror = e => { e.target.onerror = null; e.target.src = dishPicture(recipe); };

  // Кнопка «Любимые»
  const favBtn = content.querySelector("#fav-btn");
  const msg = content.querySelector("#action-msg");
  const paintFav = on => { favBtn.textContent = on ? "В любимых ♥" : "Добавить в любимые ♡"; favBtn.classList.toggle("on", on); };
  paintFav(isFavorite(recipe));
  favBtn.onclick = () => {
    const on = toggleFavorite(recipe);
    paintFav(on);
    favBtn.classList.remove("pop"); void favBtn.offsetWidth; if (on) favBtn.classList.add("pop");
    msg.innerHTML = on ? 'Сохранено во вкладке <a href="favorites.html">Любимые</a>' : "Убрано из любимых";
  };

  // Порции: − и + пересчитывают граммы
  const word = n => n % 10 === 1 && n % 100 !== 11 ? "порция" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "порции" : "порций";
  const paintServings = () => {
    content.querySelector(".srv-n").textContent = servings;
    content.querySelector(".srv-word").textContent = word(servings);
    const list = content.querySelector(".ingredients-list");
    list.innerHTML = ingredientsHtml();
    list.classList.remove("pulse"); void list.offsetWidth; list.classList.add("pulse");
  };
  content.querySelector(".srv-minus").onclick = () => { if (servings > 1) { servings--; paintServings(); } };
  content.querySelector(".srv-plus").onclick = () => { if (servings < 40) { servings++; paintServings(); } };
  paintServings();

  // Кнопка «замена» открывает подсказку под продуктом
  content.querySelector(".ingredients-list").addEventListener("click", e => {
    const b = e.target.closest(".swap-btn");
    if (!b) return;
    const tip = b.nextElementSibling;
    tip.hidden = !tip.hidden;
    b.setAttribute("aria-expanded", !tip.hidden);
  });

  // Поделиться: открытка с рецептом + ссылка
  content.querySelector("#share-btn").onclick = () => shareRecipe(recipe, currentIngredients(), msg);

  // Режим «Готовлю»
  content.querySelector("#cook-btn").onclick = () => openCookMode(recipe, currentIngredients());

  // Кнопка «Создать список покупок» (с учётом выбранного числа порций)
  content.querySelector("#shop-btn").onclick = () => {
    const n = addRecipeToShopping({ ...recipe, ingredients: currentIngredients() });
    msg.innerHTML = n
      ? `Добавлено продуктов: ${n}. Открой вкладку <a href="shopping.html">Список продуктов</a>`
      : 'Эти продукты уже есть в <a href="shopping.html">списке</a>';
  };

  // Кнопка внизу рецепта — вернуться к списку
  const back = document.createElement("button");
  back.className = "btn btn-ghost modal-back";
  back.textContent = "← Вернуться к рецептам";
  back.onclick = closeRecipeModal;
  content.appendChild(back);

  // Запоминаем «шаг» в истории браузера: жест «назад» на телефоне закроет рецепт,
  // а не уведёт с сайта
  if (!modal.classList.contains("open")) history.pushState({ layer: "recipe" }, "");
  modal.classList.add("open");
  modal.scrollTop = 0;
  document.body.style.overflow = "hidden"; // запрещаем прокрутку фона
}

// Убрать окно рецепта с экрана (без работы с историей)
function hideRecipeModal() {
  document.getElementById("recipe-modal").classList.remove("open");
  document.body.style.overflow = "";
}

// Закрыть рецепт: если мы добавляли «шаг» в историю — возвращаемся назад,
// тогда сработает обработчик popstate ниже и спрячет окно
function closeRecipeModal() {
  if (history.state && history.state.layer === "recipe") history.back();
  else hideRecipeModal();
}

// Кнопка или жест «назад»: закрываем верхний слой (режим «Приготовить» или рецепт)
window.addEventListener("popstate", () => {
  const cookBox = document.getElementById("cook-mode");
  if (cookBox && cookBox.classList.contains("open") && !(history.state && history.state.layer === "cook")) {
    hideCookMode();
    return;
  }
  const modal = document.getElementById("recipe-modal");
  if (modal && modal.classList.contains("open") && !(history.state && history.state.layer === "recipe")) hideRecipeModal();
});

// ---------- 7. Анимация фона: кружевные розетки, специи и искорки муки ----------
// Кружевные салфетки-розетки медленно кружатся и падают, вместе с ними —
// звёздочки бадьяна, палочки корицы, вишенки, венчики и деревянные ложки.
// Мерцающие искорки — как мука в луче света.

function laceRosette(size) {
  const petals = Array.from({ length: 12 }, (_, i) =>
    `<ellipse cx="20" cy="7" rx="3.4" ry="6.5" transform="rotate(${i * 30} 20 20)"/>`).join("");
  const holes = Array.from({ length: 12 }, (_, i) =>
    `<circle cx="${20 + Math.cos(i * Math.PI / 6) * 13}" cy="${20 + Math.sin(i * Math.PI / 6) * 13}" r="1.3"/>`).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40"><g fill="#fbf6ee" stroke="#c4a383" stroke-width=".8">${petals}</g>` +
    `<circle cx="20" cy="20" r="11" fill="#fbf6ee" stroke="#c4a383" stroke-width=".8"/><g fill="#d8c2a6">${holes}</g>` +
    `<circle cx="20" cy="20" r="6" fill="none" stroke="#c4a383" stroke-width=".8" stroke-dasharray="1.2 1.5"/><circle cx="20" cy="20" r="2.4" fill="#c4a383"/></svg>`;
}

const FLOATER_SHAPES = [
  () => laceRosette(30 + Math.random() * 26),
  () => laceRosette(22 + Math.random() * 14),
  // бадьян
  () => '<svg width="30" height="30" viewBox="0 0 30 30"><g fill="#9a5e34">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="15" cy="7" rx="3" ry="7" transform="rotate(${a} 15 15)"/>`).join("") + '</g><circle cx="15" cy="15" r="3" fill="#5e341a"/></svg>',
  // палочка корицы
  () => '<svg width="40" height="14" viewBox="0 0 40 14"><rect x="1" y="2" width="38" height="10" rx="5" fill="#a0612f"/><path d="M3 5H37M3 9H37" stroke="#7a431c" stroke-width="1"/><ellipse cx="37" cy="7" rx="2.5" ry="5" fill="#c27f45"/></svg>',
  // две вишенки
  () => '<svg width="30" height="34" viewBox="0 0 30 34"><path d="M10 22C12 12 16 6 22 2M20 24C20 14 21 8 22 2" stroke="#5f7a2f" fill="none" stroke-width="1.6"/><path d="M22 2c4 0 7 2 6 5-4 0-6-2-6-5Z" fill="#6f9a3a"/><circle cx="9" cy="25" r="7" fill="#a5202f"/><circle cx="21" cy="26" r="7" fill="#bb2a37"/><circle cx="6.5" cy="22.5" r="2" fill="#fff" opacity=".6"/><circle cx="18.5" cy="23.5" r="2" fill="#fff" opacity=".6"/></svg>',
  // венчик
  () => '<svg width="18" height="44" viewBox="0 0 18 44"><path d="M9 26V43" stroke="#8a6a4e" stroke-width="3" stroke-linecap="round"/><g fill="none" stroke="#b9b4ad" stroke-width="1.2"><path d="M9 26C1 20 1 4 9 1C17 4 17 20 9 26Z"/><path d="M9 26C5 18 5 6 9 1C13 6 13 18 9 26Z"/><path d="M9 1V26"/></g></svg>',
  // деревянная ложка
  () => '<svg width="16" height="50" viewBox="0 0 16 50"><ellipse cx="8" cy="9" rx="7" ry="9" fill="#c99560"/><ellipse cx="8" cy="9" rx="4.5" ry="6.5" fill="#b07e48"/><rect x="6.5" y="17" width="3" height="32" rx="1.5" fill="#c99560"/></svg>',
  // кружевное сердечко
  () => '<svg width="26" height="24" viewBox="0 0 26 24"><path d="M13 22C3 15 1 10 1 7a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 3-2 8-12 15Z" fill="#f6e3e0" stroke="#c48a8a" stroke-width="1" stroke-dasharray="1.5 1.5"/><circle cx="8" cy="8" r="1.3" fill="#d9a5a5"/><circle cx="18" cy="8" r="1.3" fill="#d9a5a5"/><circle cx="13" cy="14" r="1.3" fill="#d9a5a5"/></svg>'
];

function startFloaters() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "floaters";
  layer.setAttribute("aria-hidden", "true");
  const small = window.innerWidth < 600;
  // Падающие предметы
  for (let i = 0; i < (small ? 14 : 24); i++) {
    const span = document.createElement("span");
    span.innerHTML = FLOATER_SHAPES[i % FLOATER_SHAPES.length]();
    const duration = 11 + Math.random() * 13;
    span.style.left = Math.random() * 100 + "%";
    span.style.animationDuration = duration + "s";
    span.style.animationDelay = -Math.random() * duration + "s";   // чтобы сразу были на экране
    const inner = span.firstChild;
    inner.style.animationDuration = 2.5 + Math.random() * 3 + "s";
    if (i % FLOATER_SHAPES.length < 2) inner.classList.add("spin");  // розетки кружатся
    layer.appendChild(span);
  }
  // Искорки «муки в луче света»
  for (let i = 0; i < (small ? 16 : 30); i++) {
    const dot = document.createElement("i");
    dot.style.left = Math.random() * 100 + "%";
    dot.style.top = Math.random() * 100 + "%";
    dot.style.animationDelay = -Math.random() * 4 + "s";
    dot.style.animationDuration = 2 + Math.random() * 3 + "s";
    layer.appendChild(dot);
  }
  document.body.prepend(layer);
}

// ---------- 8. Переход между вкладками: перелистывание страницы книги (1,5 с) ----------
// 1) Посреди экрана раскрывается книга: слева — название текущей вкладки.
// 2) Правый лист поднимается и переворачивается через корешок; на его обороте —
//    название новой вкладки (0,8 с).
// 3) Открывается новая страница, а книга приближается и растворяется (0,45 с).
const PAGE_TITLES = {
  "index.html": "Поиск рецептов", "": "Поиск рецептов", "favorites.html": "Любимые рецепты",
  "shopping.html": "Список покупок", "my-recipes.html": "Мои рецепты"
};
const pageName = href => (href.split("#")[0].split("/").pop() || "index.html");

function setupPageTurn() {
  const html = document.documentElement;
  if (html.classList.contains("page-enter")) setTimeout(() => html.classList.remove("page-enter"), 700);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.addEventListener("click", e => {
    const a = e.target.closest("a[href$='.html']");
    if (!a || a.target === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const from = pageName(location.pathname), to = pageName(a.getAttribute("href"));
    if (from === to || document.querySelector(".book-flip")) return;
    const oldTitle = PAGE_TITLES[from] || "Кружевная кухня", newTitle = PAGE_TITLES[to] || "Кружевная кухня";

    const flip = document.createElement("div");
    flip.className = "book-flip";
    flip.innerHTML = `
      <div class="book">
        <div class="book-page left title-page"><span>${oldTitle}</span></div>
        <div class="book-page right text-page"></div>
        <div class="leaf">
          <div class="leaf-face front text-page alt"></div>
          <div class="leaf-face back title-page"><span>${newTitle}</span></div>
        </div>
        <div class="spine"></div>
      </div>`;
    document.body.appendChild(flip);
    try { sessionStorage.setItem("pageTurn", newTitle); } catch (err) { /* без памяти — без анимации прихода */ }
    flip.querySelector(".leaf").addEventListener("animationend", () => (location.href = a.href), { once: true });
  });
  // Возврат кнопкой «Назад»: браузер может показать страницу из памяти — убираем книгу
  window.addEventListener("pageshow", () => document.querySelectorAll(".book-flip").forEach(x => x.remove()));
}

// ---------- 9. Переключатель темы: солнце ↔ луна ----------
// Выбор запоминается; в <head> каждой страницы тема ставится ещё до отрисовки.
function setupThemeToggle() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const btn = document.createElement("button");
  btn.className = "theme-toggle";
  btn.innerHTML = `<span class="knob">
      <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      <svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="currentColor"/></svg>
    </span>`;
  const paint = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    btn.setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
    btn.setAttribute("aria-pressed", dark);
  };
  btn.onclick = () => {
    const html = document.documentElement;
    html.classList.add("theme-anim");                         // плавная смена цветов
    html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("kruzhevnaya-kuhnya-theme", html.dataset.theme); } catch (e) { /* без памяти */ }
    paint();
    setTimeout(() => html.classList.remove("theme-anim"), 600);
  };
  paint();
  (header.querySelector(".header-inner") || header).appendChild(btn);
}

// Когда страница загрузилась — подключаем закрытие окна
document.addEventListener("DOMContentLoaded", () => {
  startFloaters();
  setupPageTurn();
  setupThemeToggle();
  // Сайт как приложение: регистрируем сервис-воркер (работает только по https)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js").catch(() => { /* не получилось — сайт работает и так */ });
  }
  const modal = document.getElementById("recipe-modal");
  if (!modal) return;
  modal.addEventListener("click", e => {
    // закрываем, если кликнули по тёмному фону или по крестику
    if (e.target === modal || e.target.classList.contains("modal-close")) closeRecipeModal();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeRecipeModal(); });
});
