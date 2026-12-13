// ============================================================
// ГЕНЕРАТОР РЕЦЕПТОВ
// Идея простая: сортируем продукты по «группам» (как провода по цветам),
// а потом подставляем их в шаблоны блюд.
// ============================================================

const FOOD_GROUPS = {
  protein: ["куриц", "курин", "филе", "говядин", "свинин", "баранин", "фарш", "индейк",
            "рыб", "лосос", "семг", "тунец", "треск", "кревет", "бекон", "колбас", "сосис", "ветчин", "тофу"],
  egg:     ["яйц", "яйк"],
  carb:    ["рис", "макарон", "спагетти", "паст", "картоф", "картошк", "гречк", "лапш", "хлеб", "булгур", "киноа"],
  veg:     ["помидор", "томат", "огур", "лук", "морков", "капуст", "перец", "кабач", "баклажан",
            "гриб", "шампин", "брокколи", "шпинат", "горох", "фасол", "кукуруз", "свекл", "чеснок", "авокадо", "салат", "зелен"],
  dairy:   ["сыр", "сливк", "сметан", "молок", "творог", "йогурт", "моцарел", "маскарпоне"],
  fruit:   ["яблок", "банан", "груш", "клубник", "ягод", "апельсин", "персик", "вишн", "малин"],
  baking:  ["мук", "сахар", "разрыхл", "какао", "шоколад", "мед"]
};

function groupIngredients(items) {
  const groups = { protein: [], egg: [], carb: [], veg: [], dairy: [], fruit: [], baking: [] };
  items.forEach(item => {
    const w = normalize(item);
    for (const name in FOOD_GROUPS) {
      if (FOOD_GROUPS[name].some(key => w.includes(key))) {
        groups[name].push(item);
        return; // продукт попал в группу — дальше не проверяем
      }
    }
  });
  return groups;
}

// Красиво соединяем список: ["лук", "морковь", "перец"] → "лук, морковь и перец"
function joinNice(list) {
  if (list.length <= 1) return list.join("");
  return list.slice(0, -1).join(", ") + " и " + list[list.length - 1];
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function generateRecipes(items) {
  const g = groupIngredients(items);
  const result = [];
  let n = 0;
  const make = (title, pic, time, ingredients, steps) => result.push({
    id: "gen" + (n++), source: "gen", title, pic, time,
    ingredients: [...new Set(ingredients)], steps,
    note: "Этот рецепт придуман автоматически из твоих продуктов — пропорции на твой вкус."
  });

  const veg = g.veg.slice(0, 3);
  const cheese = g.dairy.find(d => normalize(d).includes("сыр"));
  const cream = g.dairy.find(d => /сливк|сметан|молок/.test(normalize(d)));

  // Шаблон 1: «Гарнир + мясо/овощи» — сковородка
  if (g.carb.length && (g.protein.length || veg.length)) {
    const carb = g.carb[0], main = g.protein[0];
    const parts = [main, ...veg].filter(Boolean);
    make(
      `Сковорода: ${carb}, ${joinNice(parts)}`,
      "grain", 35,
      [carb, ...parts, cream, cheese, "соль", "масло"].filter(Boolean),
      [
        `Приготовь до готовности гарнир: ${carb}.`,
        main ? `Нарежь кусочками и обжарь на масле до румяности: ${main}.` : null,
        veg.length ? `Добавь овощи (${joinNice(veg)}) и жарь 5–7 минут.` : null,
        cream ? `Влей (${cream}) и протуши 5 минут, чтобы получился соус.` : null,
        `Соедини всё с гарниром, посоли${cheese ? ` и посыпь: ${cheese}` : ""}.`
      ].filter(Boolean)
    );
  }

  // Шаблон 2: «Фриттата» — если есть яйца
  if (g.egg.length) {
    const fill = [...g.protein.slice(0, 1), ...veg].filter(Boolean);
    make(
      fill.length ? `Фриттата: ${joinNice(fill)}` : "Пышный омлет",
      "eggs", 20,
      [g.egg[0], ...fill, cheese, cream, "соль"].filter(Boolean),
      [
        `Взбей яйца${cream ? ` вместе с продуктом «${cream}»` : ""} и щепоткой соли.`,
        fill.length ? `Обжарь на сковороде: ${joinNice(fill)}.` : "Разогрей сковороду с маслом.",
        "Залей яичной смесью, накрой крышкой и готовь на слабом огне 8 минут.",
        cheese ? `В конце посыпь (${cheese}) и дай расплавиться.` : "Подавай горячим."
      ]
    );
  }

  // Шаблон 3: «Салат» — если есть хотя бы 2 овоща
  if (veg.length >= 2) {
    make(
      `Салат: ${joinNice(veg)}`,
      "salad", 10,
      [...veg, g.protein[0], cheese, "масло", "соль"].filter(Boolean),
      [
        `Нарежь удобными кусочками: ${joinNice(veg)}.`,
        g.protein[0] ? `Добавь готовый продукт «${g.protein[0]}», нарезанный полосками.` : null,
        cheese ? `Добавь кубики (${cheese}).` : null,
        "Заправь маслом или сметаной, посоли и перемешай."
      ].filter(Boolean)
    );
  }

  // Шаблон 4: «Суп» — мясо или овощи + немного гарнира
  if ((g.protein.length || veg.length >= 2) && (g.carb.length || veg.length >= 2)) {
    const base = g.protein[0];
    make(
      base ? `Домашний суп: ${base} и овощи` : "Овощной суп",
      "soup", 45,
      [base, ...g.carb.slice(0, 1), ...veg, "соль", "лавровый лист"].filter(Boolean),
      [
        base ? `Свари бульон (${base}) в 2 литрах воды, 25–30 минут.` : "Вскипяти 2 литра воды.",
        g.carb[0] ? `Добавь в кастрюлю (${g.carb[0]}) и вари 10 минут.` : null,
        veg.length ? `Обжарь овощи (${joinNice(veg)}) и переложи в суп.` : null,
        "Посоли, добавь лавровый лист и вари ещё 5 минут."
      ].filter(Boolean)
    );
  }

  // Шаблон 5: «Запеканка» — мясо/овощи + сыр
  if (cheese && (g.protein.length || veg.length)) {
    const layers = [...g.carb.slice(0, 1), ...g.protein.slice(0, 1), ...veg].filter(Boolean);
    make(
      `Запеканка: ${joinNice(layers)} под сыром`,
      "meat", 50,
      [...layers, cheese, cream || "сметана", "соль"],
      [
        "Разогрей духовку до 190 °C, смажь форму маслом.",
        `Выложи слоями: ${joinNice(layers)}. Каждый слой слегка посоли.`,
        `Залей соусом (${cream || "сметана"}).`,
        `Посыпь (${cheese}) и запекай 35–40 минут до золотистой корочки.`
      ]
    );
  }

  // Шаблон 6: «Десерт» — фрукты + мука/яйца/творог
  const sweetBase = g.baking.length || g.egg.length || g.dairy.length;
  if (g.fruit.length && sweetBase) {
    const fruit = joinNice(g.fruit.slice(0, 2));
    make(
      `Нежный пирог: ${fruit}`,
      "pie", 50,
      [...g.fruit.slice(0, 2), g.egg[0] || "яйца", "мука", "сахар", ...g.dairy.slice(0, 1)],
      [
        "Взбей 3 яйца со стаканом сахара до светлой пышной массы.",
        g.dairy[0] ? `Добавь (${g.dairy[0]}) и перемешай.` : null,
        "Аккуратно вмешай стакан муки.",
        `Выложи в форму фрукты (${fruit}) и залей тестом.`,
        "Выпекай 40 минут при 180 °C. Готовность проверь деревянной шпажкой."
      ].filter(Boolean)
    );
  }

  return result;
}
