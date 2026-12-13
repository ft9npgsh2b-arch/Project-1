// ============================================================
// КАРТИНКИ БЛЮД
// Сами рисунки делаются заранее «в студии» (scripts/dish-art.js)
// и сохраняются в img/dishes/ как готовые JPG — так телефону не нужно
// ничего рисовать, а качество можно сделать максимальным.
// Здесь мы только выбираем, какая картинка подходит рецепту:
//   вид блюда (суп, пирог...) + цвет (борщ красный, тыквенный суп оранжевый) + вариант раскладки.
// ============================================================

// Простой «отпечаток» строки — число, одинаковое для одинакового текста
function hashText(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Цветовое семейство блюда по названию и главным продуктам
function dishFamily(recipe) {
  const title = normalize(recipe.title || "");
  const main = normalize((recipe.names || recipe.ingredients || []).slice(0, 4).join(" "));
  const rules = [
    [/свекл|борщ|вишн|малин|клубник|клюкв|смородин|ягод/, "red"],
    [/томат|помидор|кетчуп|паприк/, "tomato"],
    [/тыкв|морков|апельсин|абрикос|манго|облепих/, "orange"],
    [/шоколад|какао|кофе/, "brown"],
    [/гриб|гречк/, "mushroom"],
    [/шпинат|щавел|зелен|огур|киви|мят|брокколи/, "green"],
    [/черник|голубик|слив(?!оч|к)/, "purple"],
    [/банан|лимон|сыр|кукуруз/, "yellow"],
    [/молок|сливк|творог|сметан|йогурт/, "white"]
  ];
  for (const [re, fam] of rules) if (re.test(title)) return fam;
  for (const [re, fam] of rules) if (re.test(main)) return fam;
  return "default";
}

function guessPicture(recipe) {
  const t = normalize(recipe.title || "");
  const rules = [
    [/блин|олад|панкейк|сырник/, "pancakes"], [/пельмен|варени|манты|хинкал/, "dumplings"],
    [/пицц/, "pizza"], [/торт(?!иль)|чизкейк|тирамису/, "cake"], [/печень|пряник/, "cookies"],
    [/кекс|маффин|капкейк/, "muffin"], [/хлеб|булоч|батон|багет|лепешк/, "bread"],
    [/пирог|пирож|шарлотк|тарт|киш/, "pie"], [/суп|борщ|щи|солянк|уха|бульон|окрошк/, "soup"],
    [/салат/, "salad"], [/соус/, "sauce"], [/бутерброд|тост|сэндвич|брускет/, "sandwich"],
    [/макарон|паст|спагетти|лапш/, "pasta"], [/плов|рис|гречк|каш|ризотто/, "grain"],
    [/омлет|яичниц|фриттат|яйц/, "eggs"], [/рыб|лосос|семг|форел|кревет|тунец|треск/, "fish"],
    [/куриц|курин|цыпл|индей/, "chicken"], [/котлет|тефтел/, "cutlets"],
    [/говяд|свин|мяс|стейк|баран|фарш/, "meat"], [/картоф|картош|драник/, "potato"],
    [/коктейл|смузи|компот|морс|лимонад|напит|чай|кофе/, "drink"], [/десерт|мусс|желе|крем/, "parfait"],
    [/варень|джем|заготов|маринов/, "jar"]
  ];
  for (const [re, pic] of rules) if (re.test(t)) return pic;
  return "veg";
}

const HOT_DISHES = ["soup", "pasta", "grain", "chicken", "cutlets", "meat", "potato", "dumplings", "pancakes", "eggs", "fish", "pie"];
const dishKind = recipe => recipe.pic && recipe.pic !== "undefined" ? recipe.pic : guessPicture(recipe);

// Главная функция: рецепт → адрес готовой картинки
function dishPicture(recipe) {
  const kind = dishKind(recipe);
  const tinted = DISH_TINTED.includes(kind);
  const family = tinted ? dishFamily(recipe) : "default";
  const variant = hashText(recipe.id + "|" + recipe.title) % (tinted ? DISH_VARIANTS.tinted : DISH_VARIANTS.plain);
  return `img/dishes/${kind}-${family}-${variant}.jpg`;
}
