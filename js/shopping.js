// ============================================================
// ВКЛАДКА «СПИСОК ПРОДУКТОВ»: покупки для выбранных рецептов
// ============================================================

const shopBox = document.getElementById("shop-list");
const shopMsg = document.getElementById("shop-msg");

function renderShopping() {
  const list = loadShopping();
  if (list.length === 0) {
    shopBox.innerHTML = `<p class="status">Список пуст. Открой рецепт и нажми «Создать список покупок».</p>`;
    return;
  }

  // Группируем продукты по рецептам: { "Борщ": [...], "Свои продукты": [...] }
  const groups = {};
  list.forEach(item => (groups[item.recipe || "Свои продукты"] ||= []).push(item));

  shopBox.innerHTML = Object.entries(groups).map(([recipe, items]) => `
    <div class="shop-group">
      <h3>${escapeHtml(recipe)} <small>${items.filter(i => i.done).length} из ${items.length}</small></h3>
      <ul>${items.map(i => `
        <li class="${i.done ? "done" : ""}">
          <label><input type="checkbox" data-id="${i.id}" ${i.done ? "checked" : ""}>
            <span class="item-name">${escapeHtml(i.name)}</span>
            ${i.amount ? `<span class="item-amount">${escapeHtml(i.amount)}</span>` : ""}</label>
          <button class="item-del" data-del="${i.id}" aria-label="Удалить">×</button>
        </li>`).join("")}
      </ul>
    </div>`).join("");
}

// Галочка «куплено» и удаление одного продукта
shopBox.addEventListener("change", e => {
  const id = e.target.dataset.id;
  if (!id) return;
  saveShopping(loadShopping().map(i => i.id === id ? { ...i, done: e.target.checked } : i));
  renderShopping();
});
shopBox.addEventListener("click", e => {
  const id = e.target.dataset.del;
  if (!id) return;
  saveShopping(loadShopping().filter(i => i.id !== id));
  renderShopping();
});

// Добавить свой продукт
document.getElementById("add-item").addEventListener("submit", e => {
  e.preventDefault();
  const input = document.getElementById("item-name");
  const name = input.value.trim();
  if (!name) return;
  saveShopping([...loadShopping(), { id: "s" + Date.now(), name, amount: "", recipe: "", done: false }]);
  input.value = "";
  renderShopping();
});

document.getElementById("clear-done").onclick = () => {
  saveShopping(loadShopping().filter(i => !i.done));
  renderShopping();
};

// Очистка всего списка — в два нажатия, чтобы не стереть случайно
const clearAll = document.getElementById("clear-all");
clearAll.onclick = () => {
  if (!clearAll.dataset.sure) {
    clearAll.dataset.sure = "1";
    clearAll.textContent = "Точно очистить?";
    setTimeout(() => { delete clearAll.dataset.sure; clearAll.textContent = "Очистить всё"; }, 3000);
    return;
  }
  saveShopping([]);
  renderShopping();
};

// Поделиться списком: открывается меню телефона «Поделиться» (мессенджеры, заметки, почта).
// Если браузер так не умеет — копируем список в буфер обмена.
document.getElementById("copy-list").onclick = async () => {
  const groups = {};
  loadShopping().filter(i => !i.done).forEach(i => (groups[i.recipe || "Свои продукты"] ||= []).push(i));
  const text = Object.entries(groups).map(([recipe, items]) =>
    `${recipe}:\n` + items.map(i => `  • ${i.name}${i.amount ? " — " + i.amount : ""}`).join("\n")).join("\n\n");
  if (!text) { shopMsg.textContent = "Список пуст — нечем делиться."; return; }
  const full = "Список покупок\n\n" + text;
  if (navigator.share) {
    try { await navigator.share({ title: "Список покупок", text: full }); shopMsg.textContent = ""; return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try {
    await navigator.clipboard.writeText(full);
    shopMsg.textContent = "Список скопирован — вставь его в сообщение.";
  } catch (err) {
    shopMsg.textContent = "Не получилось: браузер не разрешил доступ к буферу обмена.";
  }
};

renderShopping();
