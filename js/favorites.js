// ============================================================
// ВКЛАДКА «ЛЮБИМЫЕ»: показывает сохранённые рецепты
// ============================================================

const favList = document.getElementById("fav-list");
const favStatus = document.getElementById("fav-status");

function renderFavorites() {
  const list = loadFavorites();
  favList.innerHTML = "";
  favStatus.textContent = list.length
    ? `Сохранено рецептов: ${list.length}`
    : "Пока пусто. Найди рецепт на главной странице и добавь его в любимые.";

  list.forEach(r => {
    const wrap = document.createElement("div");
    wrap.className = "my-card-wrap";
    wrap.appendChild(createRecipeCard(r, openRecipeModal));
    const btn = document.createElement("button");
    btn.className = "btn-small danger";
    btn.textContent = "Убрать из любимых";
    btn.onclick = () => { toggleFavorite(r); renderFavorites(); };
    wrap.appendChild(btn);
    favList.appendChild(wrap);
  });
}

// Если в открытом рецепте нажали «Убрать из любимых» — обновляем список после закрытия окна
document.getElementById("recipe-modal").addEventListener("click", () => setTimeout(() => {
  if (!document.getElementById("recipe-modal").classList.contains("open")) renderFavorites();
}));
document.addEventListener("keydown", e => { if (e.key === "Escape") renderFavorites(); });

renderFavorites();

// Закрыли рецепт жестом «назад» — тоже обновляем список
window.addEventListener("popstate", () => setTimeout(renderFavorites, 50));
