// ============================================================
// СТРАНИЦА «МОИ РЕЦЕПТЫ»: добавить, изменить, удалить
// ============================================================

const form      = document.getElementById("recipe-form");
const listBox   = document.getElementById("my-list");
const emptyText = document.getElementById("empty-text");
const formTitle = document.getElementById("form-title");
const cancelBtn = document.getElementById("cancel-edit");
const photoIn   = document.getElementById("f-photo");
const photoPrev = document.getElementById("photo-preview");

let editingId = null;  // если редактируем рецепт — тут его id
let photoData = "";    // фото, превращённое в текст (чтобы сохранить в браузере)

// ---------- Фото: уменьшаем и превращаем в строку ----------
// Память браузера маленькая (~5 МБ), поэтому сжимаем фото до 600 пикселей.
photoIn.addEventListener("change", () => {
  const file = photoIn.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 600 / img.width);
    const canvas = document.createElement("canvas");
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    photoData = canvas.toDataURL("image/jpeg", 0.8);
    showPhotoPreview();
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
});

function showPhotoPreview() {
  photoPrev.innerHTML = photoData ? `<img src="${photoData}" alt="Фото блюда">` : "";
}

// ---------- Сохранение формы ----------
form.addEventListener("submit", e => {
  e.preventDefault(); // не даём странице перезагрузиться

  // Текст из полей: каждая строка = один ингредиент / один шаг
  const lines = id => document.getElementById(id).value
    .split("\n").map(s => s.trim()).filter(Boolean);

  const recipe = {
    id: editingId || "my" + Date.now(), // уникальный номер по текущему времени
    title: document.getElementById("f-title").value.trim(),
    time: Number(document.getElementById("f-time").value) || "",
    pic: document.getElementById("f-pic").value,
    d: document.getElementById("f-d").value,
    ingredients: lines("f-ingredients"),
    steps: lines("f-steps"),
    note: document.getElementById("f-note").value.trim(),
    image: photoData
  };

  const list = loadMyRecipes();
  const index = list.findIndex(r => r.id === recipe.id);
  if (index >= 0) list[index] = recipe; // заменяем старую версию
  else list.unshift(recipe);            // новый рецепт — в начало списка

  try {
    saveMyRecipes(list);
  } catch (err) {
    formTitle.textContent = "Не хватает памяти — попробуй фото поменьше";
    return;
  }
  resetForm();
  renderList();
  listBox.scrollIntoView({ behavior: "smooth" });
});

function resetForm() {
  form.reset();
  editingId = null;
  photoData = "";
  showPhotoPreview();
  formTitle.textContent = "Новый рецепт";
  cancelBtn.hidden = true;
}
cancelBtn.addEventListener("click", resetForm);

// ---------- Редактирование ----------
function startEdit(recipe) {
  editingId = recipe.id;
  document.getElementById("f-title").value = recipe.title;
  document.getElementById("f-time").value = recipe.time || "";
  document.getElementById("f-pic").value = recipe.pic || guessPicture(recipe);
  document.getElementById("f-d").value = recipe.d || "easy";
  document.getElementById("f-ingredients").value = recipe.ingredients.join("\n");
  document.getElementById("f-steps").value = recipe.steps.join("\n");
  document.getElementById("f-note").value = recipe.note || "";
  photoData = recipe.image || "";
  showPhotoPreview();
  formTitle.textContent = "Редактирую: " + recipe.title;
  cancelBtn.hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
}

// Удаление в два нажатия: первое — спрашивает, второе — удаляет
function deleteRecipe(recipe, btn) {
  if (!btn.dataset.sure) {
    btn.dataset.sure = "1";
    btn.textContent = "Точно удалить?";
    setTimeout(() => { delete btn.dataset.sure; btn.textContent = "Удалить"; }, 3000);
    return;
  }
  saveMyRecipes(loadMyRecipes().filter(r => r.id !== recipe.id));
  renderList();
}

// ---------- Список рецептов ----------
function renderList() {
  const list = loadMyRecipes();
  listBox.innerHTML = "";
  emptyText.hidden = list.length > 0;

  list.forEach(r => {
    const wrap = document.createElement("div");
    wrap.className = "my-card-wrap";
    wrap.appendChild(createRecipeCard({ ...r, source: "mine" }, openRecipeModal));

    const actions = document.createElement("div");
    actions.className = "card-actions";
    actions.innerHTML = `<button class="btn-small">Изменить</button>
                         <button class="btn-small danger">Удалить</button>`;
    actions.children[0].onclick = () => startEdit(r);
    actions.children[1].onclick = e => deleteRecipe(r, e.currentTarget);
    wrap.appendChild(actions);

    listBox.appendChild(wrap);
  });
}

renderList();
