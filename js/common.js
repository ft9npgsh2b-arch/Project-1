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
function recipeBadges(recipe) {
  const m = classifyRecipe(recipe);
  const items = [
    [m.difficulty, DIFFICULTY_NAMES[m.difficulty]],
    ...m.meals.map(x => [x, MEAL_NAMES[x]]),
    ...m.methods.map(x => [x, METHOD_NAMES[x]])
  ];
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
  const ingredientsHtml = () => currentIngredients().map(i => {
    const [name, amount] = String(i).split(" — ");
    return `<li>${escapeHtml(name)}${amount ? ` <span>— ${escapeHtml(amount)}</span>` : ""}</li>`;
  }).join("");

  content.innerHTML = `
    <div class="modal-pic-wrap">${steamHtml(recipe)}<img class="modal-pic" src="${escapeHtml(recipeImage(recipe))}" alt=""></div>
    <span class="source-tag source-${recipe.source}">${SOURCE_LABELS[recipe.source] || ""}</span>
    <h2>${escapeHtml(recipe.title)}</h2>
    <div class="badges">${recipeBadges(recipe)}</div>
    ${recipe.time ? `<p class="time">Время приготовления: ${escapeHtml(recipe.time)} мин</p>` : ""}
    ${recipe.subtitle ? `<p class="subtitle">${escapeHtml(recipe.subtitle)}</p>` : ""}
    ${recipe.description ? `<p class="description">${escapeHtml(recipe.description)}</p>` : ""}
    <div class="modal-actions">
      <button class="btn btn-cook" id="cook-btn">Готовлю! Шаги и таймеры</button>
      <button class="btn btn-ghost" id="fav-btn"></button>
      <button class="btn btn-ghost" id="shop-btn">Создать список покупок</button>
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

  // Режим «Готовлю»
  content.querySelector("#cook-btn").onclick = () => openCookMode(recipe, currentIngredients());

  // Кнопка «Создать список покупок» (с учётом выбранного числа порций)
  content.querySelector("#shop-btn").onclick = () => {
    const n = addRecipeToShopping({ ...recipe, ingredients: currentIngredients() });
    msg.innerHTML = n
      ? `Добавлено продуктов: ${n}. Открой вкладку <a href="shopping.html">Список продуктов</a>`
      : 'Эти продукты уже есть в <a href="shopping.html">списке</a>';
  };

  modal.classList.add("open");
  modal.scrollTop = 0;
  document.body.style.overflow = "hidden"; // запрещаем прокрутку фона
}

function closeRecipeModal() {
  document.getElementById("recipe-modal").classList.remove("open");
  document.body.style.overflow = "";
}

// ---------- 7. Плавающие продукты на фоне (анимация) ----------
// Листик, ягода, горошина перца, бадьян и цветок медленно падают и покачиваются.
const FLOATER_SHAPES = [
  '<svg width="26" height="18" viewBox="0 0 26 18"><path d="M1 9C6 0 20 0 25 9 20 18 6 18 1 9Z" fill="#8aa35a"/><path d="M2 9H23" stroke="#5f7a3a"/></svg>',
  '<svg width="22" height="26" viewBox="0 0 22 26"><path d="M11 10C12 4 15 2 19 1" stroke="#6b7d3a" fill="none" stroke-width="1.5"/><circle cx="9" cy="17" r="7" fill="#b03a44"/><circle cx="7" cy="15" r="2" fill="#fff" opacity=".5"/></svg>',
  '<svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="#5a4030"/><circle cx="4.5" cy="4.5" r="1.5" fill="#a08068"/></svg>',
  '<svg width="30" height="30" viewBox="0 0 30 30"><g fill="#a0663a">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="15" cy="7" rx="3" ry="7" transform="rotate(${a} 15 15)"/>`).join("") + '</g><circle cx="15" cy="15" r="3" fill="#6b3f22"/></svg>',
  '<svg width="24" height="24" viewBox="0 0 24 24"><g fill="#efd9c3" stroke="#c9a88a">' + [0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="6" rx="4" ry="6" transform="rotate(${a} 12 12)"/>`).join("") + '</g><circle cx="12" cy="12" r="2.5" fill="#d9a441"/></svg>'
];

function startFloaters() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "floaters";
  layer.setAttribute("aria-hidden", "true");
  const count = window.innerWidth < 600 ? 7 : 14;
  for (let i = 0; i < count; i++) {
    const span = document.createElement("span");
    span.innerHTML = FLOATER_SHAPES[i % FLOATER_SHAPES.length];
    const duration = 22 + Math.random() * 20;
    span.style.left = Math.random() * 100 + "%";
    span.style.animationDuration = duration + "s";
    span.style.animationDelay = -Math.random() * duration + "s";   // чтобы сразу были на экране
    span.firstChild.style.animationDuration = 3 + Math.random() * 4 + "s";
    layer.appendChild(span);
  }
  document.body.prepend(layer);
}

// Когда страница загрузилась — подключаем закрытие окна
document.addEventListener("DOMContentLoaded", () => {
  startFloaters();
  const modal = document.getElementById("recipe-modal");
  if (!modal) return;
  modal.addEventListener("click", e => {
    // закрываем, если кликнули по тёмному фону или по крестику
    if (e.target === modal || e.target.classList.contains("modal-close")) closeRecipeModal();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeRecipeModal(); });
});
