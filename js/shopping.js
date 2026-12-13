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

// Скопировать список текстом — удобно отправить в мессенджер
document.getElementById("copy-list").onclick = async () => {
  const text = loadShopping().filter(i => !i.done)
    .map(i => `- ${i.name}${i.amount ? " — " + i.amount : ""}`).join("\n");
  try {
    await navigator.clipboard.writeText(text || "Список пуст");
    shopMsg.textContent = "Список скопирован — можно вставить в сообщение.";
  } catch (err) {
    shopMsg.textContent = "Не получилось скопировать: браузер не разрешил доступ к буферу обмена.";
  }
};

renderShopping();
