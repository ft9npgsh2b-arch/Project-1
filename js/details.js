// ============================================================
// ПОДРОБНОСТИ РЕЦЕПТА
// 1) Определяем для любого рецепта: сложность, приём пищи
//    (завтрак/обед/ужин) и способ (кастрюля/сковорода/духовка).
// 2) Достраиваем подробную инструкцию: подготовка, посуда,
//    шаги, советы, подача.
// ============================================================

const DIFFICULTY_NAMES = { easy: "Лёгкий", medium: "Средний", hard: "Сложный" };
const MEAL_NAMES = { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин", snack: "Перекус", festive: "К празднику" };
const METHOD_NAMES = {
  pot: "Кастрюля", pan: "Сковорода", oven: "Духовка", multicooker: "Мультиварка",
  grill: "Гриль", steam: "На пару", microwave: "Микроволновка", nocook: "Без плиты"
};
const TIME_NAMES = { fast: "До 30 минут", hour: "До часа", long: "Больше часа" };

// Название продукта без количества: "мука — 2 стакана" → "мука"
const ingredientName = text => String(text).split(" — ")[0].trim();

// ---------- 1. Классификация ----------
// Способ приготовления ищем по словам в шагах рецепта
const METHOD_RULES = {
  oven:        /духовк|запек|запеч|выпек|выпеч|испеч|противн|180 ?°|200 ?°/,
  pan:         /сковород|обжар|поджар|жарит|жарь|жарим|пассеров|сотейник|вок(?![а-я])|оладь|блин|сырник|котлет|омлет|яичниц/,
  pot:         /кастрюл|свари|отвари|варит|вари |варим|кипят|кипени|ковш|бульон|суп|борщ|каша|пельмен|варени/,
  multicooker: /мультивар/,
  grill:       /гриль|мангал|шашлык|барбекю|решетк|углях|шампур/,
  steam:       /на пару|пароварк|паров(ой|ую) /,
  microwave:   /микроволн|свч/
};

const BREAKFAST = /завтрак|каш[аи]|омлет|яичниц|сырник|блин|олад|панкейк|гренк|тост|творог|творож|мюсли|гранол|смузи|вафл|кекс|маффин|круассан|фриттат|сэндвич|бутерброд/;
const DINNER = /мяс|говяд|свин|куриц|курин|индей|рыб|лосос|семг|форел|кревет|запеканк|рагу|овощ|котлет|стейк|отбивн|тушен|гарнир|плов|паста|спагетти|пицц|жульен|рулет/;
const SNACK = /закуск|бутерброд|тост|канапе|тарталет|чипс|крекер|печень|кекс|маффин|батончик|смузи|орех|рулетик|брускет|хумус|паштет/;
const FESTIVE = /праздн|новогод|рождеств|пасх|юбил|торт|заливн|холодец|канапе|тарталет|фарширов|целиком|рулет|икр|оливье|шуба|мимоз|утк|гус|запеченн(ый|ая) окорок|буженин|наполеон|медовик|красн(ая|ой) рыб/;

function classifyRecipe(r) {
  if (r.meta) return r.meta;
  const title = normalize(r.title || "");
  const text = normalize([r.title, ...(r.steps || [])].join(" "));
  const cat = r.category || "";
  const steps = (r.steps || []).length;

  // Сложность: из источника, иначе — по времени и количеству шагов
  let difficulty = r.d;
  if (!difficulty) difficulty = (r.time > 90 || steps > 8) ? "hard" : (r.time > 40 || steps > 5) ? "medium" : "easy";

  // Способы: все, что нашлись в тексте. Мультиварка — отдельно от кастрюли.
  let methods = Object.keys(METHOD_RULES).filter(m => METHOD_RULES[m].test(text));
  if (methods.includes("multicooker")) methods = methods.filter(m => m !== "pot");
  if (methods.length === 0) methods = ["nocook"]; // ни варить, ни жарить, ни печь не нужно

  // Приём пищи
  const meals = [];
  if (BREAKFAST.test(title) || ["pancakes", "eggs", "muffin"].includes(r.pic)) meals.push("breakfast");
  if (cat === "Супы" || r.pic === "soup" || cat === "Вторые блюда" || cat === "Салаты" ||
      ["grain", "pasta", "dumplings", "cutlets", "chicken", "meat", "fish", "potato"].includes(r.pic)) meals.push("lunch");
  if ((cat === "Вторые блюда" || cat === "Салаты" || DINNER.test(title)) && r.pic !== "soup" && cat !== "Супы") meals.push("dinner");
  if (cat === "Закуски" || cat === "Напитки" || SNACK.test(title) || ["sandwich", "cookies", "muffin", "drink"].includes(r.pic)) meals.push("snack");
  if (FESTIVE.test(title) || r.pic === "cake") meals.push("festive");
  if (meals.length === 0) meals.push(cat === "Десерты" || cat === "Выпечка" ? "snack" : "lunch");

  // Время
  const time = !r.time ? null : r.time <= 30 ? "fast" : r.time <= 60 ? "hour" : "long";

  return (r.meta = { difficulty, methods, meals: [...new Set(meals)], time });
}

// ---------- 2. Подробная инструкция ----------
const VEG_RE = /картоф|морков|лук|свекл|капуст|помидор|томат|огур|перец болг|кабач|баклажан|чеснок|зелен|укроп|петруш|яблок|груш|лимон|салат|шпинат|гриб|шампин/;
const MEAT_RE = /мяс|говяд|свин|куриц|курин|филе|бедр|голен|индей|утк|баран|фарш|печен|рыб|лосос|семг|форел|треск|минта|кревет|кальмар/;

function detailedRecipe(r) {
  const meta = classifyRecipe(r);
  const names = (r.names || (r.ingredients || []).map(ingredientName)).map(n => n.toLowerCase());
  const text = normalize((r.steps || []).join(" "));

  // Подготовка
  const prep = ["Прочитай рецепт до конца. Достань и отмерь все продукты по списку — так ничего не придётся искать во время готовки."];
  const veg = names.filter(n => VEG_RE.test(normalize(n)) && !/приправ|сушен|молот|консерв|маринов|соус|сок/.test(normalize(n)));
  if (veg.length) prep.push(`Вымой, обсуши и при необходимости очисти: ${veg.join(", ")}.`);
  // Приправы, соусы и консервы мыть не нужно
  const notRaw = /приправ|специ|соус|бульон|кубик|консерв|копчен|колбас|сосис|ветчин|фарш/;
  const meat = names.filter(n => MEAT_RE.test(normalize(n)) && !notRaw.test(normalize(n)));
  if (meat.length) prep.push(`Промой холодной водой и обсуши бумажным полотенцем: ${meat.join(", ")}. Для мяса и рыбы используй отдельную доску.`);
  if (names.some(n => /масло сливоч|яйц/.test(n)) && meta.methods.includes("oven")) {
    prep.push("Для выпечки достань яйца и сливочное масло из холодильника за 30 минут — продукты комнатной температуры лучше соединяются.");
  }
  if (meta.methods.includes("oven")) {
    const temp = (text.match(/(\d{3})\s*(?:°|градус)/) || [])[1] || "180";
    prep.push(`Включи духовку на ${temp} °C заранее, минут за 15: в непрогретой духовке блюдо пропечётся неравномерно.`);
  }

  // Посуда
  const tools = ["разделочная доска", "нож"];
  if (meta.methods.includes("pot")) tools.push("кастрюля");
  if (meta.methods.includes("multicooker")) tools.push("мультиварка");
  if (meta.methods.includes("grill")) tools.push("гриль или сковорода-гриль");
  if (meta.methods.includes("steam")) tools.push("пароварка или кастрюля с паровой вставкой");
  if (meta.methods.includes("microwave")) tools.push("посуда для микроволновки");
  if (meta.methods.includes("nocook")) tools.push("миска для смешивания");
  if (meta.methods.includes("pan")) tools.push("сковорода, лопатка");
  if (meta.methods.includes("oven")) tools.push(/форм/.test(text) ? "форма для запекания" : "противень или форма");
  if (/взбе|миксер|венчик/.test(text)) tools.push("миска и венчик или миксер");
  if (/тёрк|терк|натер|натр/.test(text)) tools.push("тёрка");
  if (/блендер|пюрир/.test(text)) tools.push("блендер");

  // Советы
  const tips = [];
  if (r.tip) tips.push(r.tip);
  if (meta.methods.includes("pan")) tips.push("Перед жаркой дай сковороде с маслом прогреться 1–2 минуты: продукты сразу схватятся корочкой и не прилипнут. Не перегружай сковороду — лучше жарь в два захода.");
  if (meta.methods.includes("pot")) tips.push("Соль добавляй ближе к концу варки и пробуй на вкус. Когда вода закипит, убавь огонь — при бурном кипении бульон мутнеет, а продукты разваливаются.");
  if (meta.methods.includes("oven")) tips.push(["pie", "cake", "muffin", "bread", "cookies"].includes(r.pic)
    ? "Не открывай духовку первые две трети времени выпечки, иначе тесто опадёт. Готовность проверяй деревянной шпажкой: она должна выходить сухой."
    : "Готовность мяса проверяй ножом в самом толстом месте: сок должен быть прозрачным. Если верх подгорает, а внутри сыро — накрой форму фольгой.");
  if (meta.methods.includes("multicooker")) tips.push("В мультиварке не открывай крышку во время программы без необходимости: уходит пар и время приготовления увеличивается. Чашу смазывай маслом, чтобы ничего не пригорело.");
  if (meta.methods.includes("grill")) tips.push("Решётку гриля прогрей и смажь маслом. Переворачивай продукты один раз — так получатся красивые полоски и сочная серединка.");
  if (meta.methods.includes("steam")) tips.push("Следи, чтобы вода в пароварке не касалась продуктов и не выкипела. Готовность проверяй ножом или зубочисткой.");
  if (meta.methods.includes("microwave")) tips.push("Используй посуду для микроволновки и накрывай её крышкой с отверстием. Готовь короткими интервалами и перемешивай между ними.");
  if (meta.methods.includes("nocook")) tips.push("Плита не понадобится. Нарезай продукты одинаковыми кусочками и держи готовое блюдо в холодильнике до подачи.");

  // Подача
  const SERVE = {
    soup: "Разлей по тарелкам, добавь ложку сметаны и свежую зелень. Хорошо подать с чёрным хлебом.",
    salad: "Заправь салат перед самой подачей, чтобы овощи не пустили сок. Подавай в широком блюде.",
    drink: "Подавай охлаждённым в высоких стаканах, можно со льдом и долькой лимона.",
    cake: "Нарезай тёплым ножом (подержи его в горячей воде и вытри) — срез получится ровным.",
    pie: "Дай выпечке остыть 10–15 минут, чтобы начинка схватилась, затем нарезай.",
    pancakes: "Подавай горячими со сметаной, вареньем, мёдом или ягодами.",
    parfait: "Подавай охлаждённым, украсив ягодами и листиком мяты."
  };
  const serve = SERVE[r.pic] || "Разложи по тёплым тарелкам и укрась свежей зеленью. Хорошо дополнит блюдо свежий овощной салат.";

  return { meta, prep, tools: [...new Set(tools)], tips, serve };
}

// ---------- 3. Любимые рецепты ----------
const FAV_KEY = "kruzhevnaya-kuhnya-favorites";

function loadFavorites() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch (e) { return []; }
}
function isFavorite(recipe) {
  return loadFavorites().some(f => f.id === recipe.id);
}
function toggleFavorite(recipe) {
  let list = loadFavorites();
  if (list.some(f => f.id === recipe.id)) {
    list = list.filter(f => f.id !== recipe.id);
  } else {
    // Сохраняем копию рецепта целиком (без служебных полей),
    // чтобы он открывался даже после пересборки базы
    const { match, meta, rank, ...copy } = recipe;
    list.unshift(copy);
  }
  try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) { /* нет памяти */ }
  return isFavorite(recipe);
}

// ---------- 4. Список покупок ----------
const SHOP_KEY = "kruzhevnaya-kuhnya-shopping";

function loadShopping() {
  try { return JSON.parse(localStorage.getItem(SHOP_KEY)) || []; } catch (e) { return []; }
}
function saveShopping(list) {
  try { localStorage.setItem(SHOP_KEY, JSON.stringify(list)); } catch (e) { /* нет памяти */ }
}

// Добавляет продукты рецепта в список. Если был поиск по продуктам —
// только то, чего не хватает (то, что уже есть дома, покупать не нужно).
function addRecipeToShopping(recipe) {
  const list = loadShopping();
  const missing = recipe.match ? recipe.match.missing.map(ingredientName) : null;
  let added = 0;
  (recipe.ingredients || []).forEach(line => {
    const name = ingredientName(line);
    const amount = String(line).split(" — ")[1] || "";
    if (missing && !missing.includes(name)) return;
    if (list.some(i => i.recipeId === recipe.id && i.name === name)) return; // уже в списке
    list.push({ id: "s" + Date.now() + "_" + added, name, amount, recipeId: recipe.id, recipe: recipe.title, done: false });
    added++;
  });
  saveShopping(list);
  return added;
}
