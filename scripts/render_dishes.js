// ============================================================
// Превращает рисунки из scripts/dish-art.js в готовые картинки img/dishes/*.jpg
// Запуск:  node scripts/render_dishes.js            — все картинки
//          node scripts/render_dishes.js preview    — лист-образец (по одной на блюдо)
// Нужен Playwright (браузер Chromium рисует SVG со всеми фильтрами).
// ============================================================
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "img", "dishes");
const VARIANTS_TINTED = 2;   // вариантов раскладки для блюд, где цвет важен (× 10 цветов)
const VARIANTS_PLAIN = 4;    // вариантов для остальных

(async () => {
  const preview = process.argv[2] === "preview";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 525 } });
  await page.setContent(`<html><body style="margin:0"><div id="s"></div><script>${fs.readFileSync(path.join(__dirname, "dish-art.js"), "utf8")}</script></body></html>`);
  const { kinds, families, tinted } = await page.evaluate(() => ({ kinds: Object.keys(DISHES), families: Object.keys(FAMILIES), tinted: TINTED }));

  if (preview) {
    // Лист-образец: все блюда, вариант 0, цвет по умолчанию
    await page.setViewportSize({ width: 1600, height: 1400 });
    await page.evaluate(kinds => {
      document.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(4,400px)">${kinds.map(k =>
        `<div style="width:400px;height:262px">${dishScene(k, "default", 0).replace('width="800" height="525"', 'width="400" height="262"')}</div>`).join("")}</div>`;
    }, kinds);
    await page.waitForTimeout(500);
    await page.screenshot({ path: process.argv[3] || "preview.png", fullPage: true });
    await browser.close();
    return;
  }

  fs.mkdirSync(OUT, { recursive: true });
  let n = 0;
  for (const kind of kinds) {
    const fams = tinted.includes(kind) ? families : ["default"];
    const variants = tinted.includes(kind) ? VARIANTS_TINTED : VARIANTS_PLAIN;
    for (const fam of fams) for (let v = 0; v < variants; v++) {
      await page.evaluate(([k, f, v]) => { document.getElementById("s").innerHTML = dishScene(k, f, v); }, [kind, fam, v]);
      await page.screenshot({ path: path.join(OUT, `${kind}-${fam}-${v}.jpg`), type: "jpeg", quality: 82, clip: { x: 0, y: 0, width: 800, height: 525 } });
      n++;
    }
  }
  // Сведения для сайта: какие блюда цветные и сколько вариантов
  fs.writeFileSync(path.join(ROOT, "js", "dish-index.js"),
    "// Создано scripts/render_dishes.js — список готовых картинок блюд\n" +
    `const DISH_TINTED = ${JSON.stringify(tinted)};\nconst DISH_VARIANTS = { tinted: ${VARIANTS_TINTED}, plain: ${VARIANTS_PLAIN} };\n`);
  console.log("Готово картинок:", n);
  await browser.close();
})();
