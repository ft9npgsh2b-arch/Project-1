// ============================================================
// Иконки приложения: круглый бежевый поднос с кружевной каймой,
// на нём тарелка супа, над ней поднимается пар.
// Рисуется в «студии» (scripts/dish-art.js) и сохраняется в PNG разных размеров.
// Запуск: node scripts/make_icons.js
// ============================================================
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "..", "img", "icons");

function iconSvg(scale) {   // scale < 1 — запас по краям для «круглых» иконок Android
  return `
  const rnd = makeRandom("icon");
  const lace = Array.from({ length: 40 }, (_, i) => {
    const a = i / 40 * Math.PI * 2;
    return '<circle cx="' + (256 + Math.cos(a) * 222) + '" cy="' + (300 + Math.sin(a) * 158) + '" r="13"/>';
  }).join("");
  const holes = Array.from({ length: 40 }, (_, i) => {
    const a = (i + .5) / 40 * Math.PI * 2;
    return '<circle cx="' + (256 + Math.cos(a) * 214) + '" cy="' + (300 + Math.sin(a) * 151) + '" r="3"/>';
  }).join("");
  const steamPath = x => '<path d="M' + x + ' 210c-22-26 22-36 0-66c-16-22 16-34 4-58" fill="none" stroke-linecap="round"/>';
  const wisps = [206, 256, 306].map(steamPath).join("");
  document.getElementById("s").innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>' + DEFS +
    '<radialGradient id="ibg" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fbf3e7"/><stop offset="1" stop-color="#e6d2b8"/></radialGradient>' +
    '<radialGradient id="tray" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#fffaf2"/><stop offset=".7" stop-color="#f1e3cf"/><stop offset="1" stop-color="#dcc5a6"/></radialGradient>' +
    '</defs><rect width="512" height="512" fill="url(#ibg)"/>' +
    '<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">' +
    '<g filter="url(#blur9)" opacity=".45"><ellipse cx="262" cy="318" rx="228" ry="160" fill="#5a3b22"/></g>' +
    '<g fill="#fbf6ee" stroke="#c9a88a" stroke-width="1.5">' + lace + '</g>' +
    '<ellipse cx="256" cy="300" rx="222" ry="158" fill="#fbf6ee"/>' +
    '<g fill="#d4bc9c">' + holes + '</g>' +
    '<ellipse cx="256" cy="300" rx="200" ry="141" fill="url(#tray)" stroke="url(#gold)" stroke-width="9"/>' +
    '<ellipse cx="256" cy="300" rx="180" ry="126" fill="none" stroke="#c9a88a" stroke-width="2" stroke-dasharray="3 7"/>' +
    '<g transform="translate(256 300) scale(1.55) translate(-160 -118)">' + bowl(160, 112, 100, 34, 50, "#b8303c", rnd) +
      '<g filter="url(#gloss)"><path d="M146 112C146 104 178 102 182 110C186 118 150 122 146 112Z" fill="#fbf6ec"/></g>' +
      herbs(rnd, 6, 160, 112, 60, 16) + '</g>' +
    '<g stroke="#b9977a" stroke-width="16" opacity=".35" filter="url(#blur5)" transform="translate(4 6)">' + wisps + '</g>' +
    '<g stroke="#fff" stroke-width="13" opacity=".95" filter="url(#blur2)">' + wisps + '</g>' +
    '</g></svg>';`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.setContent(`<html><body style="margin:0"><div id="s"></div><script>${fs.readFileSync(path.join(__dirname, "dish-art.js"), "utf8")}</script></body></html>`);
  for (const [name, scale, size] of [["icon-512.png", 1, 512], ["icon-192.png", 1, 192], ["apple-touch-icon.png", 1, 180],
                                     ["icon-64.png", 1, 64], ["icon-maskable-512.png", .8, 512]]) {
    await page.setViewportSize({ width: 512, height: 512 });
    await page.evaluate(iconSvg(scale));
    await page.evaluate(sz => { const s = document.querySelector("svg"); s.setAttribute("width", sz); s.setAttribute("height", sz); }, size);
    await page.setViewportSize({ width: size, height: size });
    await page.screenshot({ path: path.join(OUT, name), clip: { x: 0, y: 0, width: size, height: size } });
  }
  await browser.close();
  console.log("Иконки готовы:", fs.readdirSync(OUT).join(", "));
})();
