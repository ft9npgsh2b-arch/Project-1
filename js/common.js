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
    <div class="card-picture"><img src="${escapeHtml(recipeImage(recipe))}" alt="" loading="lazy"></div>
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

  // Ингредиент вида "мука — 2 стакана": название обычным текстом, количество — серым
  const ingredientsHtml = (recipe.ingredients || []).map(i => {
    const [name, amount] = String(i).split(" — ");
    return `<li>${escapeHtml(name)}${amount ? ` <span>— ${escapeHtml(amount)}</span>` : ""}</li>`;
  }).join("");

  content.innerHTML = `
    <img class="modal-pic" src="${escapeHtml(recipe.poster || recipeImage(recipe))}" alt="">
    <span class="source-tag source-${recipe.source}">${SOURCE_LABELS[recipe.source] || ""}</span>
    <h2>${escapeHtml(recipe.title)}</h2>
    <div class="badges">${recipeBadges(recipe)}</div>
    ${recipe.time ? `<p class="time">Время приготовления: ${escapeHtml(recipe.time)} мин</p>` : ""}
    ${recipe.subtitle ? `<p class="subtitle">${escapeHtml(recipe.subtitle)}</p>` : ""}
    ${recipe.description ? `<p class="description">${escapeHtml(recipe.description)}</p>` : ""}
    <div class="modal-actions">
      <button class="btn btn-ghost" id="fav-btn"></button>
      <button class="btn" id="shop-btn">Создать список покупок</button>
    </div>
    <p class="action-msg" id="action-msg"></p>
    <div class="lace-divider"></div>
    <h3>Ингредиенты</h3>
    <ul class="ingredients-list">${ingredientsHtml}</ul>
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

  // Настоящее фото с сайта может не загрузиться — тогда показываем рисунок
  content.querySelector(".modal-pic").onerror = e => { e.target.onerror = null; e.target.src = recipeImage(recipe); };

  // Кнопка «Любимые»
  const favBtn = content.querySelector("#fav-btn");
  const msg = content.querySelector("#action-msg");
  const paintFav = on => { favBtn.textContent = on ? "В любимых ♥" : "Добавить в любимые ♡"; favBtn.classList.toggle("on", on); };
  paintFav(isFavorite(recipe));
  favBtn.onclick = () => {
    const on = toggleFavorite(recipe);
    paintFav(on);
    msg.innerHTML = on ? 'Сохранено во вкладке <a href="favorites.html">Любимые</a>' : "Убрано из любимых";
  };

  // Кнопка «Создать список покупок»
  content.querySelector("#shop-btn").onclick = () => {
    const n = addRecipeToShopping(recipe);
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

// Когда страница загрузилась — подключаем закрытие окна
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("recipe-modal");
  if (!modal) return;
  modal.addEventListener("click", e => {
    // закрываем, если кликнули по тёмному фону или по крестику
    if (e.target === modal || e.target.classList.contains("modal-close")) closeRecipeModal();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeRecipeModal(); });
});
