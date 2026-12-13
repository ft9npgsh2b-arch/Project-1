// ============================================================
// ЗАМЕНА ПРОДУКТОВ и «ПОДЕЛИТЬСЯ РЕЦЕПТОМ» (открытка + ссылка)
// ============================================================

// ---------- 1. Чем заменить продукт ----------
// Ключ — начало слова (как в поиске), значение — подсказка.
const SUBSTITUTES = [
  [/сметан/, "греческий йогурт, густые сливки 20% или кефир + ложка майонеза"],
  [/сливк/, "молоко + сливочное масло (на 200 мл молока 40 г масла) или сметана, разбавленная молоком"],
  [/майонез/, "сметана с горчицей и каплей лимонного сока или греческий йогурт"],
  [/кефир/, "йогурт без добавок, ряженка или молоко + 1 ст.л. лимонного сока (постоять 10 минут)"],
  [/йогурт/, "кефир, сметана или ряженка"],
  [/молок/, "сливки, разбавленные водой 1:1, растительное молоко или вода (для теста)"],
  [/масло сливоч|сливочное масло/, "растительное масло (на 100 г сливочного — 80 мл), маргарин или кокосовое масло"],
  [/масло растит|подсолнечн|оливков/, "любое другое растительное масло; для жарки — топлёное масло"],
  [/творог/, "рикотта, мягкий сыр (адыгейский) или густой греческий йогурт"],
  [/рикотт/, "мягкий творог, протёртый через сито"],
  [/маскарпоне/, "сливочный сыр (Филадельфия, Альметте) или творог, взбитый со сливками"],
  [/моцарел/, "сулугуни, адыгейский или любой мягкий плавящийся сыр"],
  [/пармезан/, "любой твёрдый выдержанный сыр (грана падано, российский)"],
  [/сыр твёрд|сыр тверд|твердый сыр|твёрдый сыр/, "любой твёрдый или полутвёрдый сыр, который хорошо плавится"],
  [/фет[аы]|брынз/, "брынза, адыгейский сыр или солёный творог"],
  [/яйц|яйк/, "для выпечки: 1 яйцо = 1 ст.л. молотого льна + 3 ст.л. воды, или ½ банана, или 50 г йогурта"],
  [/мук[аи] пшен|^мук/, "для загущения — крахмал (в 2 раза меньше); для выпечки — смесь цельнозерновой и рисовой муки"],
  [/крахмал/, "мука (в 2 раза больше) или манка"],
  [/разрыхлител/, "½ ч.л. соды + ½ ч.л. лимонного сока на 1 ч.л. разрыхлителя"],
  [/сод[аы]/, "разрыхлитель (в 3 раза больше соды)"],
  [/сахар/, "мёд (на 100 г сахара — 80 г мёда, жидкости в тесте чуть меньше), кленовый сироп или подсластитель"],
  [/мёд|мед(?![а-я])/, "кленовый сироп, сахарный сироп или джем"],
  [/ванил/, "ванильный сахар, ванильный экстракт или цедра лимона"],
  [/дрожж/, "сухие вместо свежих: 1 г сухих = 3 г свежих"],
  [/желатин/, "агар-агар (в 4–5 раз меньше) — он застывает даже при комнатной температуре"],
  [/лимонн|лимон/, "лайм, яблочный или винный уксус (для кислинки — в 2 раза меньше)"],
  [/уксус/, "лимонный сок"],
  [/вин[оа] бел|белое вино/, "куриный бульон с ложкой лимонного сока или яблочный сок"],
  [/вин[оа] красн|красное вино/, "гранатовый или виноградный сок с ложкой бальзамического уксуса"],
  [/соевый соус/, "солёный грибной бульон с щепоткой сахара или вустерский соус"],
  [/томатн.*паст|паст.*томат/, "кетчуп (в 1,5 раза больше), протёртые томаты, уваренные до густоты"],
  [/помидор|томат/, "консервированные томаты в собственном соку или томатная паста, разведённая водой"],
  [/лук репч|^лук/, "лук-шалот, лук-порей или 1 ч.л. сушёного лука"],
  [/чеснок/, "чесночный порошок (¼ ч.л. на зубчик) или чесночные стрелки"],
  [/зелен|петрушк|укроп|кинз/, "любая другая свежая зелень или ½ ч.л. сушёной"],
  [/рис/, "булгур, киноа или перловка (меняется время варки)"],
  [/гречк/, "булгур или пшено"],
  [/макарон|паст[аы]|спагетти/, "любые другие макароны, лапша или рисовая лапша"],
  [/картоф/, "батат, топинамбур или корень сельдерея"],
  [/курин|куриц|филе/, "индейка; для постного блюда — нут или тофу"],
  [/говяд|телят/, "свинина или индейка (время тушения меньше)"],
  [/свинин/, "говядина (тушить дольше) или курица"],
  [/фарш/, "любой другой фарш или мелко рубленые грибы с чечевицей для постного блюда"],
  [/лосос|семг|форел/, "горбуша, кета, любая жирная красная рыба"],
  [/кревет/, "мидии, кальмары или морской коктейль"],
  [/шампин|гриб/, "вешенки, белые грибы, сушёные грибы (замочить на 30 минут)"],
  [/орех/, "семечки подсолнечника или тыквы, кокосовая стружка"],
  [/шоколад/, "какао-порошок: 3 ст.л. какао + 1 ст.л. масла = 30 г шоколада"],
  [/какао/, "растопленный тёмный шоколад (уменьшить сахар)"],
  [/панировочн|сухар/, "молотые сухари из хлеба, манка, овсяные хлопья или кукурузные хлопья"],
  [/бульон/, "вода + бульонный кубик или вода с ложкой соевого соуса"]
];

function findSubstitute(name) {
  const n = normalize(name);
  if (/соль|^вода|перец черн|перец молот|специ/.test(n)) return null;   // это есть всегда
  for (const [re, tip] of SUBSTITUTES) if (re.test(n)) return tip;
  return null;
}

// ---------- 2. Поделиться рецептом ----------
// Ссылка вида …/index.html#recipe-w123 открывает этот рецепт.
function recipeLink(recipe) {
  if (!recipe.id || /^(gen|my)/.test(recipe.id)) return null;      // придуманные и свои — только открыткой
  const base = location.href.split("#")[0].replace(/[^/]*$/, "") + "index.html";
  return `${base}#recipe-${recipe.id}`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Перенос текста по словам внутри заданной ширины
function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y); y += lineHeight; line = w;
      if (++lines >= maxLines - 1) { line = words.slice(words.indexOf(w)).join(" "); break; }
    } else line = test;
  }
  while (ctx.measureText(line).width > maxWidth && line.length > 3) line = line.slice(0, -2) + "…";
  ctx.fillText(line, x, y);
  return y + lineHeight;
}

// Рисуем открытку 1080×1350: кружево, блюдо, название, ингредиенты
async function makePostcard(recipe, ingredients) {
  const W = 1080, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  await document.fonts.ready;

  // фон — кремовая бумага с мягким светом
  const g = ctx.createRadialGradient(W * .4, H * .25, 100, W / 2, H / 2, H);
  g.addColorStop(0, "#fffaf2"); g.addColorStop(1, "#efe2cf");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // кружевные ленты по бокам
  try {
    const lace = await loadImage("css/lace.svg");
    for (let y = 0; y < H; y += 260) {
      ctx.drawImage(lace, 0, y, 130, 260);
      ctx.save(); ctx.translate(W, y); ctx.scale(-1, 1); ctx.drawImage(lace, 0, 0, 130, 260); ctx.restore();
    }
  } catch (e) { /* без кружева */ }

  // картинка блюда в рамке
  const dish = await loadImage(recipeImage(recipe)).catch(() => null);
  const px = 170, py = 70, pw = W - 340, ph = pw * 525 / 800;
  ctx.save();
  ctx.shadowColor = "rgba(60,40,20,.35)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#fff"; ctx.fillRect(px - 12, py - 12, pw + 24, ph + 24);
  ctx.restore();
  if (dish) ctx.drawImage(dish, px, py, pw, ph);

  // медальон с названием
  let y = py + ph + 70;
  try {
    const logo = await loadImage("css/lace-logo.svg");
    ctx.drawImage(logo, W / 2 - 330, y - 60, 660, 180);
  } catch (e) { /* без медальона */ }
  ctx.fillStyle = "#6e4c34"; ctx.textAlign = "center";
  ctx.font = "italic 700 46px 'Cormorant Garamond', Georgia, serif";
  wrapText(ctx, recipe.title, W / 2, y + 40, 520, 50, 2);
  y += 160;

  // ингредиенты в две колонки
  ctx.textAlign = "left";
  ctx.font = "700 34px 'Cormorant Garamond', Georgia, serif";
  ctx.fillStyle = "#8a6246";
  ctx.fillText("Ингредиенты", 180, y + 30);
  ctx.font = "26px Nunito, Arial, sans-serif";
  ctx.fillStyle = "#5b4637";
  const list = ingredients.slice(0, 14);
  list.forEach((line, i) => {
    const col = i < Math.ceil(list.length / 2) ? 0 : 1;
    const row = col ? i - Math.ceil(list.length / 2) : i;
    let text = "• " + line;
    while (ctx.measureText(text).width > 350 && text.length > 4) text = text.slice(0, -2) + "…";
    ctx.fillText(text, 180 + col * 370, y + 80 + row * 40);
  });

  // подпись
  ctx.textAlign = "center";
  ctx.font = "italic 600 30px 'Cormorant Garamond', Georgia, serif";
  ctx.fillStyle = "#a57a5a";
  ctx.fillText(`${recipe.time ? recipe.time + " мин · " : ""}Кружевная кухня`, W / 2, H - 50);

  return new Promise(resolve => c.toBlob(resolve, "image/jpeg", .9));
}

async function shareRecipe(recipe, ingredients, msg) {
  const link = recipeLink(recipe);
  msg.textContent = "Готовлю открытку…";
  let blob = null;
  try { blob = await makePostcard(recipe, ingredients); } catch (e) { /* без открытки */ }
  const text = `${recipe.title} — рецепт с сайта «Кружевная кухня»`;

  // Системное меню «Поделиться» телефона (мессенджеры, почта, «Сохранить изображение»)
  if (navigator.share) {
    try {
      const file = blob ? new File([blob], "recipe.jpg", { type: "image/jpeg" }) : null;
      const data = file && navigator.canShare && navigator.canShare({ files: [file] })
        ? { files: [file], title: recipe.title, text: link ? `${text}\n${link}` : text }
        : { title: recipe.title, text, url: link || undefined };
      await navigator.share(data);
      msg.textContent = "";
      return;
    } catch (e) {
      if (e.name === "AbortError") { msg.textContent = ""; return; }   // передумала — ничего страшного
    }
  }
  // Запасной вариант: показать открытку (долгое нажатие → «Сохранить») и кнопку «Скопировать ссылку»
  showPostcard(blob, link);
  msg.textContent = "";
}

function showPostcard(blob, link) {
  const box = document.createElement("div");
  box.className = "postcard-view";
  const url = blob ? URL.createObjectURL(blob) : "";
  box.innerHTML = `<div class="postcard-card">
      ${url ? `<img src="${url}" alt="Открытка с рецептом">` : ""}
      <p>Нажми и удерживай открытку, чтобы сохранить её или отправить.</p>
      <div class="postcard-actions">
        ${link ? `<button class="btn" data-copy>Скопировать ссылку</button>` : ""}
        <button class="btn btn-ghost" data-close>Закрыть</button>
      </div>
      <p class="action-msg" data-msg></p>
    </div>`;
  document.body.appendChild(box);
  box.addEventListener("click", async e => {
    if (e.target === box || e.target.hasAttribute("data-close")) { box.remove(); if (url) URL.revokeObjectURL(url); }
    if (e.target.hasAttribute("data-copy")) {
      try { await navigator.clipboard.writeText(link); box.querySelector("[data-msg]").textContent = "Ссылка скопирована"; }
      catch (err) { box.querySelector("[data-msg]").textContent = link; }
    }
  });
}
