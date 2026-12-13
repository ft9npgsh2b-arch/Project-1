// ============================================================
// СТУДИЯ РИСУНКОВ БЛЮД
// Здесь блюда рисуются векторно (SVG) с «дорогими» эффектами:
//  • объёмное освещение (feDiffuseLighting) — котлеты, булки, пельмени выглядят выпуклыми;
//  • блики (feSpecularLighting) — у супа, соуса, ягод, помидоров мокрый блеск;
//  • рельеф (feTurbulence) — пористая корочка хлеба, волокна мяса, зёрна;
//  • деревянный стол и кружевная салфетка.
// Скрипт scripts/render_dishes.js открывает эту студию в браузере и
// сохраняет каждый рисунок в готовую картинку img/dishes/*.jpg.
// На сайте эти эффекты не считаются — показываются уже готовые картинки.
// ============================================================

// ---------- Случайные числа (одинаковые для одинакового «зерна») ----------
function makeRandom(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// ---------- Цветовые «семейства» блюд ----------
const FAMILIES = {
  default: null, red: "#a82a3a", tomato: "#c8452e", orange: "#e08a2c", brown: "#5e3826",
  mushroom: "#8a6440", green: "#6d9440", purple: "#4c3d6e", yellow: "#e9c45a", white: "#f3ead8"
};
// Для каких блюд цвет важен (у остальных — один вариант цвета)
const TINTED = ["soup", "pasta", "pie", "cake", "muffin", "pancakes", "drink", "sauce", "parfait", "jar", "grain"];

// ---------- Фильтры и градиенты ----------
// Фабрика «объёмного» фильтра: размытая форма = высота, плюс шум = рельеф поверхности.
function foodFilter(id, { blur = 4, freq = 1, noise = .25, scale = 4, light = 1.18, spec = 0, shine = 20, seed = 3 }) {
  return `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="dome"/>
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}" result="n"/>
    <feComposite in="dome" in2="n" operator="arithmetic" k2="1" k3="${noise}" result="height"/>
    <feDiffuseLighting in="height" surfaceScale="${scale}" diffuseConstant="1" lighting-color="#fff" result="diff">
      <feDistantLight azimuth="235" elevation="52"/>
    </feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="diff" operator="arithmetic" k1="${light}" result="lit"/>
    ${spec ? `<feSpecularLighting in="height" surfaceScale="${scale}" specularConstant="${spec}" specularExponent="${shine}" lighting-color="#fffaf0" result="sp">
      <fePointLight x="90" y="10" z="160"/></feSpecularLighting>
      <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>
      <feComposite in="lit" in2="sp2" operator="arithmetic" k2="1" k3="1" result="lit"/>` : ""}
    <feComposite in="lit" in2="SourceAlpha" operator="in"/>
  </filter>`;
}

const DEFS = `
  <filter id="woodF" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".004 .11" numOctaves="4" seed="11"/>
    <feColorMatrix type="matrix" values=".30 0 0 0 .66  .24 0 0 0 .52  .18 0 0 0 .38  0 0 0 0 1"/>
  </filter>
  <filter id="linenF" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9 .05" numOctaves="2" seed="5"/>
    <feColorMatrix type="matrix" values=".06 0 0 0 .92  .06 0 0 0 .89  .06 0 0 0 .84  0 0 0 0 1"/>
  </filter>
  <filter id="blur1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter>
  <filter id="blur2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <filter id="blur5" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="blur9" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  ${foodFilter("dome", { blur: 3.5, freq: 1.4, noise: .12, scale: 5 })}
  ${foodFilter("domeSoft", { blur: 6, freq: .9, noise: .1, scale: 3.5, light: 1.12 })}
  ${foodFilter("gloss", { blur: 3, freq: .6, noise: .05, scale: 5, spec: 1.1, shine: 26 })}
  ${foodFilter("liquid", { blur: 8, freq: .05, noise: .3, scale: 2, light: 1.1, spec: .9, shine: 40 })}
  ${foodFilter("crust", { blur: 5, freq: 1.8, noise: .45, scale: 6, light: 1.22 })}
  ${foodFilter("crumb", { blur: 2, freq: 2.6, noise: .6, scale: 3, light: 1.15, seed: 8 })}
  ${foodFilter("meatF", { blur: 4, freq: .45, noise: .5, scale: 6, light: 1.25, spec: .35, shine: 14 })}
  ${foodFilter("leafF", { blur: 1.2, freq: 2, noise: .2, scale: 2, light: 1.12, spec: .5, shine: 18 })}
  <radialGradient id="light" cx="28%" cy="18%" r="85%"><stop offset="0" stop-color="#fff8ec" stop-opacity=".45"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3d2614" stop-opacity=".35"/></radialGradient>
  <radialGradient id="plateG" cx="42%" cy="32%" r="72%"><stop offset="0" stop-color="#fffefb"/><stop offset=".75" stop-color="#f1ebe2"/><stop offset="1" stop-color="#ddd2c2"/></radialGradient>
  <radialGradient id="wellG" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#fdfbf7"/><stop offset="1" stop-color="#ebe3d6"/></radialGradient>
  <linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f0dba0"/><stop offset=".5" stop-color="#b3873a"/><stop offset="1" stop-color="#eed59a"/></linearGradient>
  <linearGradient id="silver" x1="0" x2="1"><stop offset="0" stop-color="#7d7872"/><stop offset=".4" stop-color="#f6f4f0"/><stop offset=".6" stop-color="#cfcac3"/><stop offset="1" stop-color="#7a756e"/></linearGradient>
  <linearGradient id="bowlSide" x1="0" x2="1"><stop offset="0" stop-color="#d9cdbb"/><stop offset=".35" stop-color="#fffdf9"/><stop offset=".7" stop-color="#f3ede4"/><stop offset="1" stop-color="#cbbda8"/></linearGradient>
  <linearGradient id="glassG" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".65"/><stop offset=".18" stop-color="#fff" stop-opacity=".08"/><stop offset=".8" stop-color="#fff" stop-opacity=".04"/><stop offset=".92" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>
  <radialGradient id="bakeG" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#f0c27a"/><stop offset=".55" stop-color="#cf8a3c"/><stop offset="1" stop-color="#8c5020"/></radialGradient>
  <radialGradient id="roastG" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#cf8443"/><stop offset=".55" stop-color="#9a5226"/><stop offset="1" stop-color="#4f2410"/></radialGradient>
  <radialGradient id="salmonG" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffa070"/><stop offset=".7" stop-color="#ea7346"/><stop offset="1" stop-color="#c4512b"/></radialGradient>
  <radialGradient id="yolkG" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#ffd25a"/><stop offset=".7" stop-color="#f6a51b"/><stop offset="1" stop-color="#dd8606"/></radialGradient>
  <radialGradient id="tomatoG" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#f2614c"/><stop offset=".7" stop-color="#cf3324"/><stop offset="1" stop-color="#9c1f15"/></radialGradient>
  <radialGradient id="creamG" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#efe3cf"/></radialGradient>`;

// ---------- Окружение: стол, салфетка, кружевная подложка, приборы ----------
const table = rnd => `<rect width="320" height="210" filter="url(#woodF)"/>` +
  [42, 98, 151].map(y => `<path d="M0 ${y + rnd() * 6}H320" stroke="#7a5536" stroke-opacity=".35" stroke-width="1.2"/>`).join("") +
  `<rect width="320" height="210" fill="#f6ead8" opacity=".28"/>`;

function napkin(rnd) {
  const left = rnd() > .5, x = left ? -10 : 330, d = left ? 1 : -1;
  return `<g filter="url(#blur1)" opacity=".5"><path d="M${x} 128L${x + d * 96} 220H${x}Z" fill="#3d2614" transform="translate(4 5)"/></g>` +
    `<g opacity=".92"><path d="M${x} 128L${x + d * 96} 220H${x}Z" fill="#f2e8da"/>` +
    `<path d="M${x} 128L${x + d * 96} 220H${x}Z" filter="url(#linenF)" opacity=".7"/>` +
    `<path d="M${x} 138L${x + d * 86} 220" stroke="#c9a88a" stroke-width="1" stroke-dasharray="2 3"/>` +
    `<path d="M${x + d * 20} 150Q${x + d * 40} 170 ${x + d * 34} 210" stroke="#d8c6ad" stroke-width="2" fill="none" opacity=".7"/></g>`;
}

// Кружевная салфетка: фестоны, кольцо «лепестков» с дырочками, сеточка
function doily(cx, cy, rx, ry) {
  const n = 30;
  let edge = "", petals = "", holes = "", mesh = "";
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    edge += `<ellipse cx="${cx + Math.cos(a) * rx}" cy="${cy + Math.sin(a) * ry}" rx="${rx * .09}" ry="${ry * .11}"/>`;
    const b = a + Math.PI / n;
    petals += `<ellipse cx="${cx + Math.cos(b) * rx * .9}" cy="${cy + Math.sin(b) * ry * .9}" rx="${rx * .05}" ry="${ry * .035}" transform="rotate(${b * 180 / Math.PI} ${cx + Math.cos(b) * rx * .9} ${cy + Math.sin(b) * ry * .9})"/>`;
    holes += `<circle cx="${cx + Math.cos(a) * rx * 1.01}" cy="${cy + Math.sin(a) * ry * 1.01}" r="${rx * .025}"/>`;
  }
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2;
    mesh += `<circle cx="${cx + Math.cos(a) * rx * .8}" cy="${cy + Math.sin(a) * ry * .8}" r="${rx * .012}"/>`;
  }
  return `<g filter="url(#blur2)" opacity=".45"><ellipse cx="${cx + 3}" cy="${cy + 5}" rx="${rx * 1.08}" ry="${ry * 1.1}" fill="#3d2614"/></g>` +
    `<g fill="#fbf6ee" stroke="#e2d3bd" stroke-width=".5">${edge}</g><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fbf6ee"/>` +
    `<g fill="#cdb393" opacity=".55">${holes}${mesh}</g>` +
    `<g fill="none" stroke="#dccab0" stroke-width=".7">${petals}</g>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * .84}" ry="${ry * .84}" fill="none" stroke="#dccab0" stroke-width=".8" stroke-dasharray="2 2.5"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx * .76}" ry="${ry * .76}" fill="none" stroke="#e5d7c3" stroke-width=".6"/>`;
}

const plate = (cx = 160, cy = 126, rx = 116, ry = 60) =>
  `<g filter="url(#blur5)" opacity=".5"><ellipse cx="${cx + 5}" cy="${cy + 9}" rx="${rx}" ry="${ry}" fill="#3d2614"/></g>` +
  `<ellipse cx="${cx}" cy="${cy + 3.5}" rx="${rx}" ry="${ry}" fill="#d3c4ae"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#plateG)"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 2.5}" ry="${ry - 1.5}" fill="none" stroke="url(#gold)" stroke-width="1.8"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 6}" ry="${ry - 3.5}" fill="none" stroke="#c9a96c" stroke-width=".5" stroke-dasharray=".8 2.2"/>` +
  `<ellipse cx="${cx}" cy="${cy + 2.5}" rx="${rx * .72}" ry="${ry * .7}" fill="url(#wellG)"/>` +
  `<g filter="url(#blur1)"><path d="M${cx - rx * .72} ${cy + 2}a${rx * .72} ${ry * .7} 0 0 1 ${rx * 1.44} 0" fill="none" stroke="#c8b8a0" stroke-width="1.6" opacity=".8"/></g>` +
  `<g filter="url(#blur1)"><path d="M${cx - rx * .86} ${cy - ry * .25}Q${cx - rx * .66} ${cy - ry * .92} ${cx - rx * .05} ${cy - ry * .97}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>`;

function bowl(cx, cy, rx, ry, depth, fill, rnd) {
  return `<g filter="url(#blur5)" opacity=".55"><ellipse cx="${cx + 5}" cy="${cy + depth + 2}" rx="${rx * .88}" ry="${ry * .75}" fill="#3d2614"/></g>` +
    `<path d="M${cx - rx} ${cy}C${cx - rx} ${cy + depth * 1.25} ${cx + rx} ${cy + depth * 1.25} ${cx + rx} ${cy}Z" fill="url(#bowlSide)"/>` +
    `<path d="M${cx - rx * .8} ${cy + depth * .55}C${cx - rx * .4} ${cy + depth * .92} ${cx + rx * .4} ${cy + depth * .92} ${cx + rx * .8} ${cy + depth * .55}" stroke="url(#gold)" stroke-width="1.4" fill="none"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fbf8f2" stroke="#e0d4c2" stroke-width=".8"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 2}" ry="${ry - 1.2}" fill="none" stroke="url(#gold)" stroke-width="1.2"/>` +
    `<ellipse cx="${cx}" cy="${cy + 1.5}" rx="${rx * .9}" ry="${ry * .8}" fill="${fill}" filter="url(#liquid)"/>` +
    `<g filter="url(#blur2)"><ellipse cx="${cx}" cy="${cy - ry * .55}" rx="${rx * .86}" ry="${ry * .3}" fill="#000" opacity=".12"/></g>`;
}

const cutlery = () =>
  `<g filter="url(#blur2)" opacity=".4"><path d="M27 72V180M303 78V180" stroke="#2c1a0c" stroke-width="7" transform="translate(4 4)"/></g>` +
  `<path d="M20 66V94C20 103 32 103 32 94V66M24 66V90M28 66V90" fill="none" stroke="url(#silver)" stroke-width="2.4" stroke-linecap="round"/>` +
  `<path d="M26 98V180" stroke="url(#silver)" stroke-width="6" stroke-linecap="round"/>` +
  `<path d="M297 180V110C297 90 300 78 307 70C308 90 306 104 304 114V180Z" fill="url(#silver)"/>` +
  `<path d="M300.5 124V180" stroke="#6e6962" stroke-width="6" stroke-linecap="round"/>`;

// ---------- Мелкие детали ----------
// Листик петрушки (3 лопасти, прожилки)
const parsley = (x, y, s, a, c = "#4f8a2e") =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" filter="url(#leafF)">` +
  `<path d="M0 0C2-3 4-9 9-9C10-13 16-13 17-9C21-10 25-6 23-2C27 0 26 5 22 6C24 10 19 13 15 10C12 14 5 12 5 8C2 7 0 4 0 0Z" fill="${c}"/>` +
  `<path d="M0 0C5-1 9-3 14-6M9-2C13-1 17 1 21 2M10-1C12 3 13 6 14 9" stroke="#2c4f18" stroke-width=".6" fill="none" opacity=".7"/></g>`;

// Лист салата: волнистый край, светлая середина, прожилки
function lettuce(x, y, size, rot, rnd, shade = 0) {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2;
    const r = size * (1 + .16 * Math.sin(a * 7 + rnd() * 2) + .06 * Math.sin(a * 17));
    pts.push(`${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * .62).toFixed(1)}`);
  }
  const g = ["#9cc95e", "#7fb04b", "#6aa03c"][shade % 3];
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><g filter="url(#leafF)"><path d="M${pts.join("L")}Z" fill="${g}"/></g>` +
    `<path d="M${pts.join("L")}Z" fill="none" stroke="#c9e39a" stroke-width="1.2" opacity=".6"/>` +
    `<path d="M${-size * .9} 0Q0 ${-size * .1} ${size * .9} 0" stroke="#e6f3c8" stroke-width="2" fill="none" opacity=".8"/>` +
    [-.5, -.1, .3].map(t => `<path d="M${size * t} ${-size * .02}q${size * .2} ${-size * .25} ${size * .35} ${-size * .4}M${size * t} 0q${size * .2} ${size * .2} ${size * .35} ${size * .38}" stroke="#d4eaa8" stroke-width="1" fill="none" opacity=".7"/>`).join("") + `</g>`;
}

// Веточка укропа
const dill = (x, y, s, a) => {
  let out = `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" stroke="#4c7a2c" stroke-linecap="round" fill="none"><path d="M0 0Q10 -2 26 0" stroke-width="1.2"/>`;
  for (let i = 1; i < 6; i++) out += `<path d="M${i * 4.5} 0l3 -${5 - i * .4}M${i * 4.5} 0l3 ${5 - i * .4}M${i * 4.5 + 1} 0l5 -1" stroke-width=".7"/>`;
  return out + "</g>";
};

const herbs = (rnd, n, cx, cy, rx, ry) => {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    out += rnd() > .35 ? parsley(x, y, .32 + rnd() * .2, rnd() * 360, rnd() > .5 ? "#5b9435" : "#447a26")
                       : dill(x, y, .5 + rnd() * .3, rnd() * 360);
  }
  return out;
};

const tomatoSlice = (x, y, r) =>
  `<g filter="url(#gloss)"><circle cx="${x}" cy="${y}" r="${r}" fill="#c22c1f"/><circle cx="${x}" cy="${y}" r="${r * .82}" fill="#e2503f"/>` +
  [0, 72, 144, 216, 288].map(a => {
    const px = x + Math.cos(a * Math.PI / 180) * r * .45, py = y + Math.sin(a * Math.PI / 180) * r * .45;
    return `<ellipse cx="${px}" cy="${py}" rx="${r * .2}" ry="${r * .12}" fill="#f6c27a" transform="rotate(${a} ${px} ${py})"/><ellipse cx="${px}" cy="${py}" rx="${r * .2}" ry="${r * .12}" fill="#f9e6b0" opacity=".6" transform="rotate(${a} ${px} ${py}) scale(.6)"/>`;
  }).join("") + `<circle cx="${x}" cy="${y}" r="${r * .12}" fill="#f0a890"/></g>`;

const berry = (x, y, r, c = "#a3233a") =>
  `<g filter="url(#gloss)"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/></g>` +
  `<circle cx="${x - r * .35}" cy="${y - r * .4}" r="${r * .22}" fill="#fff" opacity=".75"/>`;

const lemonSlice = (x, y, r, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 .55)" filter="url(#gloss)"><circle r="${r}" fill="#e9c636"/><circle r="${r * .88}" fill="#fff6cf"/><circle r="${r * .8}" fill="#f7e27a"/>` +
  [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0 0L${(Math.cos(a * Math.PI / 180) * r * .8).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * r * .8).toFixed(1)}" stroke="#fff6cf" stroke-width="1.6"/>`).join("") +
  `<circle r="${r * .1}" fill="#fff6cf"/></g>`;

const steam = rnd => {
  let out = "";
  for (let i = 0; i < 3; i++) {
    const x = 128 + i * 30 + rnd() * 10;
    out += `<path d="M${x} 96c-12-14 12-20 0-36c-9-12 9-18 2-30" fill="none" stroke="#fff" stroke-width="${5 + rnd() * 4}" stroke-linecap="round" opacity="${.22 + rnd() * .14}" filter="url(#blur5)"/>`;
  }
  return out;
};

// Рассыпать n объектов внутри эллипса
const scatter = (rnd, n, cx, cy, rx, ry, fn) => {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
    out += fn(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, i);
  }
  return out;
};

// ============================================================
// БЛЮДА. Каждое получает rnd (случайность), tint (цвет семейства или null)
// и возвращает SVG-разметку. Свет падает слева сверху.
// ============================================================
const DISHES = {
  soup(rnd, tint) {
    const broth = tint || "#d9a441";
    const red = /a82a3a|c8452e/.test(broth);
    let bits = scatter(rnd, 12, 160, 113, 72, 18, (x, y, i) => {
      const s = 5 + rnd() * 4, c = ["#e8873a", "#f4e3b5", "#a8763f", "#e8873a", "#f1d8a0"][i % 5];
      return `<rect x="${x}" y="${y}" width="${s}" height="${s * .7}" rx="1.6" fill="${c}" transform="rotate(${rnd() * 50 - 25} ${x} ${y})"/>`;
    });
    // капельки масла на поверхности
    let oil = scatter(rnd, 14, 160, 112, 74, 20, (x, y) =>
      `<ellipse cx="${x}" cy="${y}" rx="${1.5 + rnd() * 3}" ry="${1 + rnd() * 1.5}" fill="#fff6d0" opacity=".45"/>`);
    const cream = red || /f3ead8|e08a2c|6d9440/.test(broth)
      ? `<g filter="url(#domeSoft)"><path d="M146 112C146 104 178 102 182 110C186 118 150 122 146 112Z" fill="#fbf6ec"/></g><path d="M152 108C160 106 170 106 176 109" stroke="#fff" stroke-width="1.5" fill="none"/>` : "";
    return doily(160, 136, 142, 64) + bowl(160, 112, 100, 34, 52, broth, rnd) +
      `<g filter="url(#gloss)">${bits}</g>` + oil + cream + herbs(rnd, 8, 160, 112, 66, 18) +
      `<g filter="url(#blur2)" opacity=".45"><path d="M246 82L284 36" stroke="#3d2614" stroke-width="9" stroke-linecap="round" transform="translate(4 6)"/></g>` +
      `<path d="M240 80L280 32" stroke="url(#silver)" stroke-width="7" stroke-linecap="round"/>`;
  },

  salad(rnd) {
    let s = "";
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      s += lettuce(160 + Math.cos(a) * 66 * r, 108 + Math.sin(a) * 18 * r, 16 + rnd() * 8, rnd() * 360, rnd, i);
    }
    s += scatter(rnd, 5, 160, 108, 64, 16, (x, y) => tomatoSlice(x, y, 9 + rnd() * 3));
    s += scatter(rnd, 5, 160, 110, 66, 16, (x, y) =>
      `<g filter="url(#gloss)"><ellipse cx="${x}" cy="${y}" rx="10.5" ry="6.5" fill="#3f6b25"/><ellipse cx="${x}" cy="${y}" rx="9" ry="5.3" fill="#d6e8a4"/></g>` +
      `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="2.4" fill="#b4cf74"/>` +
      [0, 1, 2, 3, 4, 5].map(k => `<ellipse cx="${x + Math.cos(k) * 3}" cy="${y + Math.sin(k) * 1.6}" rx=".9" ry=".5" fill="#f3f7dc"/>`).join(""));
    s += scatter(rnd, 4, 160, 108, 60, 14, (x, y) => `<g filter="url(#dome)"><rect x="${x}" y="${y}" width="10" height="9" rx="1.5" fill="#fbf4de"/></g>`);
    s += scatter(rnd, 3, 160, 110, 60, 14, (x, y) => berry(x, y, 4.5, "#2e2a26"));
    return doily(160, 136, 142, 64) + bowl(160, 112, 104, 34, 46, "#5e8f37", rnd) + s;
  },

  pasta(rnd, tint) {
    let s = "";
    for (let i = 0; i < 26; i++) {
      const r = 12 + i * 2.2, rot = rnd() * 40 - 20, cx = 160 + rnd() * 8 - 4, cy = 122 + rnd() * 4 - 2;
      s += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * .48}" fill="none" stroke="${i % 3 ? "#efcd73" : "#d9ae50"}" stroke-width="2.6" transform="rotate(${rot} 160 122)" stroke-dasharray="${40 + rnd() * 60} ${8 + rnd() * 12}"/>`;
    }
    const sauce = tint && !/f3ead8|e9c45a/.test(tint) ? tint : "#c3412b";
    let top = `<g filter="url(#gloss)"><path d="M132 118C134 100 180 96 190 112C198 126 172 136 152 132C138 130 130 126 132 118Z" fill="${sauce}"/></g>`;
    top += scatter(rnd, 6, 160, 116, 22, 8, (x, y) => `<g filter="url(#dome)"><circle cx="${x}" cy="${y}" r="${3 + rnd() * 2}" fill="${sauce}" opacity=".9"/></g>`);
    top += scatter(rnd, 30, 160, 118, 40, 14, (x, y) => `<rect x="${x}" y="${y}" width="${1 + rnd() * 2}" height="1.2" fill="#fff8e0" transform="rotate(${rnd() * 90} ${x} ${y})"/>`);
    return doily(160, 132, 148, 70) + plate() + `<g filter="url(#crumb)">${s}</g>` + top +
      parsley(170, 106, 1, -30, "#3f7d2b") + parsley(156, 110, .8, 200, "#4f8a35") + parsley(182, 118, .6, 40, "#3f7d2b");
  },

  pancakes(rnd, tint) {
    let s = "";
    for (let i = 0; i < 7; i++) {
      const y = 144 - i * 6.5;
      s += `<ellipse cx="160" cy="${y + 3}" rx="${70 - i}" ry="21" fill="#9a5a24"/><g filter="url(#crust)"><ellipse cx="160" cy="${y}" rx="${70 - i}" ry="20" fill="url(#bakeG)"/></g>`;
    }
    const syrup = tint && /a82a3a|4c3d6e/.test(tint) ? tint : "#a85a1c";
    s += `<g filter="url(#gloss)"><path d="M114 100C128 90 192 90 206 100C210 108 200 116 194 120C190 132 186 140 183 126C178 116 150 122 138 118C124 114 108 108 114 100Z" fill="${syrup}" opacity=".9"/></g>`;
    s += `<g filter="url(#dome)"><rect x="148" y="86" width="24" height="15" rx="2.5" fill="#f9e9a6"/></g><path d="M150 88H170" stroke="#fffbe6" stroke-width="2"/>`;
    const bc = tint && /a82a3a|4c3d6e|c8452e/.test(tint) ? tint : "#9e1f36";
    s += scatter(rnd, 5, 160, 100, 36, 6, (x, y) => berry(x, y, 5.5, bc));
    return doily(160, 142, 142, 60) + plate(160, 140, 112, 54) + s + parsley(182, 94, .8, -20, "#3f7d2b") + parsley(176, 98, .6, 40);
  },

  cake(rnd, tint) {
    const fill = tint || "#a82a3a";
    let roses = "";
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, x = 160 + Math.cos(a) * 60, y = 80 + Math.sin(a) * 17;
      roses += `<g filter="url(#dome)"><circle cx="${x}" cy="${y}" r="7.5" fill="#fffaf0"/></g><path d="M${x - 3.5} ${y}a3.5 3.5 0 1 1 3.5 3.5M${x - 1} ${y}a1.5 1.5 0 1 1 1.5 1.5" stroke="#e8dcc8" fill="none"/>`;
    }
    roses += scatter(rnd, 6, 160, 78, 26, 6, (x, y) => berry(x, y, 6, fill));
    return `<g filter="url(#blur5)" opacity=".5"><ellipse cx="165" cy="176" rx="108" ry="22" fill="#3d2614"/></g>` +
      `<ellipse cx="160" cy="168" rx="104" ry="25" fill="#d8cbb7"/><ellipse cx="160" cy="163" rx="104" ry="25" fill="url(#plateG)"/>` +
      `<ellipse cx="160" cy="163" rx="101" ry="23.5" fill="none" stroke="url(#gold)" stroke-width="1.5"/>` +
      `<g filter="url(#domeSoft)"><path d="M88 80V150C88 170 232 170 232 150V80Z" fill="#f7ecd8"/></g>` +
      `<path d="M88 103C88 113 232 113 232 103V110C232 120 88 120 88 110Z" fill="${fill}" opacity=".9"/>` +
      `<path d="M88 128C88 138 232 138 232 128V135C232 145 88 145 88 135Z" fill="${fill}" opacity=".9"/>` +
      `<path d="M88 80V150C88 160 108 164 118 165V82Z" fill="#000" opacity=".06"/>` +
      `<g filter="url(#domeSoft)"><ellipse cx="160" cy="80" rx="72" ry="21" fill="url(#creamG)"/></g>` +
      roses + parsley(166, 70, .7, -40, "#3f7d2b");
  },

  cookies(rnd) {
    let s = "";
    [[120, 120], [198, 112], [160, 142], [152, 100], [214, 140]].forEach(([x, y]) => {
      s += `<ellipse cx="${x}" cy="${y + 4}" rx="30" ry="15" fill="#7d4a1c"/><g filter="url(#crust)"><ellipse cx="${x}" cy="${y}" rx="30" ry="15" fill="url(#bakeG)"/></g>`;
      s += `<g filter="url(#gloss)">` + Array.from({ length: 7 }, () => `<ellipse cx="${x - 20 + rnd() * 40}" cy="${y - 8 + rnd() * 16}" rx="3.4" ry="2.4" fill="#3b2012"/>`).join("") + `</g>`;
    });
    return doily(160, 132, 148, 68) + plate() + s;
  },

  muffin(rnd, tint) {
    const top = tint === "#5e3826" ? "#6b4028" : "#c98a44";
    let pleats = "";
    for (let i = 0; i <= 12; i++) pleats += `<path d="M${114 + i * 7.6} 112L${126 + i * 5.8} 168" stroke="#c9a88a" stroke-width="1.6"/>`;
    const bc = tint && tint !== "#5e3826" ? tint : "#3c3366";
    return `<g filter="url(#blur5)" opacity=".5"><ellipse cx="166" cy="174" rx="66" ry="12" fill="#3d2614"/></g>` +
      `<g filter="url(#domeSoft)"><path d="M114 110L126 168H194L206 110Z" fill="#f1e4cd"/></g>` + pleats +
      `<g filter="url(#crust)"><path d="M104 114C98 70 140 50 160 52C188 50 224 70 216 114C190 126 130 126 104 114Z" fill="${top}"/></g>` +
      scatter(rnd, 16, 160, 84, 42, 16, (x, y) => `<circle cx="${x}" cy="${y}" r="${1 + rnd() * 1.6}" fill="#f4d9a2" opacity=".85"/>`) +
      scatter(rnd, 4, 160, 92, 34, 12, (x, y) => berry(x, y, 5, bc));
  },

  bread(rnd) {
    const wheat = `<g transform="translate(236 64) rotate(30)"><path d="M0 0V86" stroke="#c49a52" stroke-width="2"/>` +
      [0, 1, 2, 3, 4, 5].map(i => `<g filter="url(#dome)"><ellipse cx="-5" cy="${i * 9}" rx="4.2" ry="7.5" fill="#dcb46a" transform="rotate(-25 -5 ${i * 9})"/><ellipse cx="5" cy="${i * 9 + 4}" rx="4.2" ry="7.5" fill="#d1a85d" transform="rotate(25 5 ${i * 9 + 4})"/></g>`).join("") + `</g>`;
    return `<g filter="url(#blur5)" opacity=".5"><rect x="44" y="134" width="240" height="66" rx="10" fill="#3d2614"/></g>` +
      `<rect x="38" y="128" width="244" height="70" rx="10" fill="#a87a4a"/><rect x="38" y="126" width="244" height="66" rx="10" fill="#d3a571" filter="url(#crumb)"/>` +
      `<path d="M48 142H272M48 160H272M48 178H272" stroke="#b88a58" stroke-width=".8" opacity=".6"/>` +
      `<g filter="url(#blur5)" opacity=".5"><ellipse cx="164" cy="138" rx="96" ry="18" fill="#3d2614"/></g>` +
      `<g filter="url(#crust)"><path d="M72 122C68 78 110 62 160 62C210 62 252 78 248 122C242 144 78 144 72 122Z" fill="url(#bakeG)"/></g>` +
      [0, 1, 2, 3].map(i => `<g filter="url(#dome)"><path d="M${108 + i * 30} ${78 + (i % 2) * 2}q14 16 9 38" stroke="#f3d6a0" stroke-width="7" fill="none" stroke-linecap="round"/></g>`).join("") +
      scatter(rnd, 60, 160, 90, 70, 18, (x, y) => `<circle cx="${x}" cy="${y}" r="${.5 + rnd() * .9}" fill="#fff" opacity=".75"/>`) + wheat;
  },

  pie(rnd, tint) {
    const fill = tint || "#c06a24";
    let lattice = "";
    for (let i = -3; i <= 3; i++) {
      lattice += `<path d="M${160 + i * 22 - 30} 70L${160 + i * 22 + 30} 152" stroke="url(#bakeG)" stroke-width="11" stroke-linecap="round"/>`;
      lattice += `<path d="M${160 + i * 22 + 30} 70L${160 + i * 22 - 30} 152" stroke="url(#bakeG)" stroke-width="11" stroke-linecap="round"/>`;
    }
    const rim = Array.from({ length: 24 }, (_, i) => `<circle cx="${160 + Math.cos(i / 24 * 6.283) * 102}" cy="${118 + Math.sin(i / 24 * 6.283) * 46}" r="7.5" fill="#e3a95c"/>`).join("");
    return doily(160, 124, 148, 68) +
      `<g filter="url(#blur5)" opacity=".5"><ellipse cx="166" cy="130" rx="114" ry="52" fill="#3d2614"/></g>` +
      `<ellipse cx="160" cy="124" rx="114" ry="53" fill="#9c6230"/>` +
      `<clipPath id="pieClip"><ellipse cx="160" cy="116" rx="92" ry="40"/></clipPath>` +
      `<g filter="url(#gloss)"><ellipse cx="160" cy="116" rx="92" ry="40" fill="${fill}"/></g>` +
      `<g clip-path="url(#pieClip)" filter="url(#crust)">${lattice}</g>` +
      `<g filter="url(#crust)">${rim}</g>` +
      scatter(rnd, 30, 160, 112, 80, 32, (x, y) => `<circle cx="${x}" cy="${y}" r="${.6 + rnd() * .8}" fill="#fff" opacity=".8"/>`);
  },

  pizza(rnd) {
    let toppings = scatter(rnd, 10, 160, 120, 72, 32, (x, y) =>
      `<g filter="url(#dome)"><ellipse cx="${x}" cy="${y}" rx="11" ry="6.5" fill="#a22a22"/></g>` +
      `<ellipse cx="${x - 2}" cy="${y - 1}" rx="7" ry="3.5" fill="#c64236" opacity=".6"/>` +
      Array.from({ length: 4 }, () => `<circle cx="${x - 6 + rnd() * 12}" cy="${y - 3 + rnd() * 6}" r=".9" fill="#f3c8a8"/>`).join(""));
    let cheese = scatter(rnd, 16, 160, 120, 76, 34, (x, y) =>
      `<ellipse cx="${x}" cy="${y}" rx="${8 + rnd() * 10}" ry="${4 + rnd() * 4}" fill="#fbe8ae" opacity=".95"/>`);
    return `<g filter="url(#blur5)" opacity=".5"><ellipse cx="166" cy="132" rx="134" ry="62" fill="#3d2614"/></g>` +
      `<ellipse cx="160" cy="126" rx="132" ry="62" fill="#9a6a3c"/><ellipse cx="160" cy="122" rx="132" ry="62" fill="#c99560" filter="url(#crumb)"/>` +
      `<g filter="url(#crust)"><ellipse cx="160" cy="120" rx="110" ry="51" fill="url(#bakeG)"/></g>` +
      `<g filter="url(#liquid)"><ellipse cx="160" cy="120" rx="95" ry="43" fill="#c23d28"/></g>` +
      `<g filter="url(#domeSoft)">${cheese}</g>` + toppings +
      parsley(150, 110, 1.1, 20, "#2f6d22") + parsley(194, 128, 1, 160, "#3f7d2b") + parsley(124, 132, .9, 80, "#2f6d22");
  },

  sandwich(rnd) {
    const toast = (x, y, rot) =>
      `<g transform="translate(${x} ${y}) rotate(${rot})">` +
      `<g filter="url(#blur2)" opacity=".4"><path d="M-46 30L-40 -28C-38 -42 38 -42 40 -28L46 30Z" fill="#3d2614" transform="translate(3 4)"/></g>` +
      `<g filter="url(#crust)"><path d="M-46 28L-40 -30C-38 -44 38 -44 40 -30L46 28Z" fill="#a8672c"/></g>` +
      `<g filter="url(#crumb)"><path d="M-40 24L-34 -26C-32 -38 32 -38 34 -26L40 24Z" fill="#f0d39b"/></g>` +
      `<g filter="url(#leafF)"><path d="M-42 6C-30 -4 -14 12 0 0C14 -10 30 8 42 -2L44 14H-44Z" fill="#6f9e3d"/></g>` +
      tomatoSlice(-14, -4, 11) + tomatoSlice(14, -6, 11) +
      `<g filter="url(#domeSoft)"><path d="M-36 -18H36L30 -6H-30Z" fill="#f5c44a"/></g></g>`;
    return doily(160, 134, 148, 66) + plate() + toast(124, 116, -8) + toast(200, 118, 10) + herbs(rnd, 5, 160, 122, 70, 20);
  },

  grain(rnd, tint) {
    const brown = tint === "#8a6440" || tint === "#5e3826";
    const base = brown ? "#6e4a2c" : "#f4e8cf", dot = brown ? "#4e321c" : "#e2cfa4";
    let g = `<g filter="url(#domeSoft)"><path d="M82 132C86 94 120 86 160 86C200 86 234 94 238 132C222 148 98 148 82 132Z" fill="${base}"/></g>`;
    g += `<g filter="url(#dome)">` + scatter(rnd, 260, 160, 114, 72, 24, (x, y, i) =>
      `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" fill="${i % 4 ? dot : brown ? "#8a6440" : "#fffdf6"}" transform="rotate(${rnd() * 180} ${x} ${y})"/>`) + `</g>`;
    if (!brown) g += scatter(rnd, 14, 160, 112, 60, 18, (x, y) => `<rect x="${x}" y="${y}" width="14" height="3.6" rx="1.6" fill="#e8873a" transform="rotate(${rnd() * 70 - 35} ${x} ${y})"/>`);
    g += `<g filter="url(#meatF)">` + scatter(rnd, 6, 160, 112, 52, 14, (x, y) => `<rect x="${x}" y="${y}" width="12" height="10" rx="3.5" fill="url(#roastG)"/>`) + `</g>`;
    return doily(160, 134, 148, 66) + plate() + g + herbs(rnd, 7, 160, 110, 56, 14);
  },

  eggs(rnd) {
    const egg = (x, y) =>
      `<g filter="url(#domeSoft)"><path d="M${x - 32} ${y}C${x - 36} ${y - 22} ${x - 6} ${y - 26} ${x + 8} ${y - 19}C${x + 32} ${y - 24} ${x + 38} ${y} ${x + 25} ${y + 11}C${x + 10} ${y + 21} ${x - 27} ${y + 17} ${x - 32} ${y}Z" fill="#fffdf7"/></g>` +
      `<path d="M${x - 30} ${y + 4}C${x - 20} ${y + 14} ${x + 10} ${y + 16} ${x + 24} ${y + 8}" stroke="#e9c98a" stroke-width="2" fill="none" opacity=".7"/>` +
      `<g filter="url(#gloss)"><ellipse cx="${x}" cy="${y - 3}" rx="13" ry="9.5" fill="url(#yolkG)"/></g>`;
    return `<g filter="url(#blur5)" opacity=".55"><ellipse cx="166" cy="134" rx="112" ry="54" fill="#1d120a"/></g>` +
      `<path d="M256 116L312 96" stroke="#241c17" stroke-width="13" stroke-linecap="round"/><path d="M262 112L310 95" stroke="#4a3f38" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="160" cy="124" rx="110" ry="54" fill="#2a2420"/><ellipse cx="160" cy="120" rx="101" ry="48" fill="#3e3733"/>` +
      `<g filter="url(#crumb)"><ellipse cx="160" cy="122" rx="89" ry="40" fill="#4a433e"/></g>` +
      `<path d="M78 104Q120 82 190 84" stroke="#8d847d" stroke-width="2.5" fill="none" opacity=".6" filter="url(#blur1)"/>` +
      egg(128, 122) + egg(190, 128) + tomatoSlice(160, 96, 11) + herbs(rnd, 9, 160, 124, 70, 24) +
      scatter(rnd, 20, 160, 122, 70, 26, (x, y) => `<circle cx="${x}" cy="${y}" r=".8" fill="#1b1410"/>`);
  },

  fish(rnd) {
    let flakes = "";
    for (let i = 0; i < 7; i++) flakes += `<path d="M${108 + i * 17} 100q9 15 0 34" stroke="#ffd8bf" stroke-width="2.6" fill="none" opacity=".75"/>`;
    return doily(160, 134, 148, 66) + plate() +
      `<g filter="url(#blur2)" opacity=".4"><path d="M98 124C100 104 142 98 182 100C216 102 230 112 228 126C224 142 182 146 142 144C112 142 96 138 98 124Z" fill="#3d2614" transform="translate(2 4)"/></g>` +
      `<g filter="url(#meatF)"><path d="M96 120C98 100 140 94 180 96C214 98 228 108 226 122C222 138 180 142 140 140C110 138 94 134 96 120Z" fill="url(#salmonG)"/></g>` +
      `<path d="M100 114C108 102 150 98 184 100C210 102 220 110 222 116" fill="none" stroke="#b8481f" stroke-width="5" opacity=".55"/>` +
      flakes + `<g filter="url(#blur1)"><path d="M122 104C150 98 190 100 210 108" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/></g>` +
      lemonSlice(222, 140, 21, 10) + lemonSlice(100, 146, 17, -20) +
      dill(150, 98, 1, -10) + dill(176, 104, .9, 20) + herbs(rnd, 6, 160, 122, 80, 22);
  },

  chicken(rnd) {
    const leg = (x, y, rot) =>
      `<g transform="translate(${x} ${y}) rotate(${rot})">` +
      `<g filter="url(#blur2)" opacity=".4"><path d="M-34 4C-34 -18 0 -22 18 -6C26 0 30 2 30 4C30 6 26 8 18 14C0 30 -34 26 -34 4Z" fill="#3d2614"/></g>` +
      `<g filter="url(#dome)"><rect x="26" y="-4" width="26" height="8" rx="4" fill="#f4ead8"/><circle cx="54" cy="-4" r="5" fill="#f4ead8"/><circle cx="54" cy="4" r="5" fill="#f4ead8"/></g>` +
      `<g filter="url(#meatF)"><path d="M-34 0C-34 -22 0 -26 18 -10C26 -4 30 -2 30 0C30 2 26 4 18 10C0 26 -34 22 -34 0Z" fill="url(#roastG)"/></g>` +
      `<path d="M-24 -10C-14 -18 4 -16 12 -8" stroke="#f6c088" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/></g>`;
    return doily(160, 134, 148, 66) + plate() + leg(150, 100, 5) + leg(130, 118, -15) + leg(178, 132, 20) +
      tomatoSlice(216, 108, 9) + berry(224, 126, 6, "#c22c1f") + berry(214, 132, 5.5, "#d23b26") + herbs(rnd, 10, 160, 122, 82, 24);
  },

  cutlets(rnd) {
    let mash = `<g filter="url(#domeSoft)"><path d="M176 104C178 82 238 80 242 104C246 126 174 128 176 104Z" fill="#f6e4b0"/></g>`;
    for (let i = 0; i < 7; i++) mash += `<path d="M${184 + i * 8} ${96 + (i % 2) * 7}q4 -7 8 0" stroke="#e2c98d" stroke-width="1.4" fill="none"/>`;
    mash += `<g filter="url(#gloss)"><rect x="202" y="88" width="13" height="9" rx="2" fill="#fbe58a"/></g>`;
    const cut = (x, y) =>
      `<g filter="url(#blur2)" opacity=".45"><ellipse cx="${x + 3}" cy="${y + 8}" rx="31" ry="15" fill="#3d2614"/></g>` +
      `<ellipse cx="${x}" cy="${y + 5}" rx="31" ry="15" fill="#4a230f"/><g filter="url(#meatF)"><ellipse cx="${x}" cy="${y}" rx="31" ry="15" fill="url(#roastG)"/></g>` +
      Array.from({ length: 10 }, () => `<circle cx="${x - 22 + rnd() * 44}" cy="${y - 8 + rnd() * 14}" r="1.3" fill="#e0a060" opacity=".8"/>`).join("");
    return doily(160, 134, 148, 66) + plate() + mash + cut(134, 98) + cut(112, 120) + cut(152, 138) + dill(200, 120, 1, 10) + herbs(rnd, 6, 200, 116, 36, 18);
  },

  meat(rnd) {
    return doily(160, 134, 148, 66) + plate() +
      `<g filter="url(#blur2)" opacity=".45"><path d="M94 126C88 102 122 92 158 96C198 98 224 104 222 128C220 150 178 152 142 150C112 148 98 142 94 126Z" fill="#3d2614"/></g>` +
      `<path d="M92 122C86 98 120 88 156 92C196 94 222 100 220 124C218 146 176 148 140 146C110 144 96 138 92 122Z" fill="#3d1c0c"/>` +
      `<g filter="url(#meatF)"><path d="M96 117C92 98 122 90 156 94C192 96 216 102 214 119C212 139 174 141 140 139C112 137 100 131 96 117Z" fill="url(#roastG)"/></g>` +
      [0, 1, 2, 3].map(i => `<path d="M${112 + i * 26} 96L${132 + i * 26} 140" stroke="#2b1207" stroke-width="4.5" opacity=".6" stroke-linecap="round"/>`).join("") +
      `<g filter="url(#gloss)"><path d="M120 110C140 104 170 104 196 112" stroke="#d98a4a" stroke-width="3" opacity=".35" fill="none"/></g>` +
      `<g transform="translate(206 142) rotate(-20)"><path d="M0 0H54" stroke="#4f6d36" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${i * 8} 0l-4 -8M${i * 8} 0l-4 8" stroke="#5a8a36" stroke-width="2.6" stroke-linecap="round"/>`).join("")}</g>` +
      berry(234, 108, 8.5, "#c22c1f") + berry(246, 122, 7.5, "#d23b26") + berry(226, 124, 6.5, "#b52518");
  },

  potato(rnd) {
    let s = scatter(rnd, 11, 160, 116, 62, 20, (x, y) => {
      const rot = rnd() * 180;
      return `<g transform="translate(${x} ${y}) rotate(${rot})"><g filter="url(#crust)"><path d="M-19 6C-21 -7 0 -15 19 -6C23 0 17 11 0 11C-10 11 -17 11 -19 6Z" fill="#cf8a33"/></g>` +
        `<path d="M-15 3C-15 -4 0 -10 13 -4" fill="none" stroke="#f8d98a" stroke-width="3" stroke-linecap="round"/></g>`;
    });
    return doily(160, 134, 148, 66) + plate() + s + dill(140, 104, 1, 10) + dill(176, 126, .9, -30) + herbs(rnd, 10, 160, 118, 76, 22);
  },

  veg(rnd) {
    let s = scatter(rnd, 9, 160, 116, 62, 20, (x, y) =>
      `<g filter="url(#gloss)"><ellipse cx="${x}" cy="${y}" rx="13" ry="8" fill="#3b6624"/><ellipse cx="${x}" cy="${y}" rx="11" ry="6.5" fill="#e6eaad"/></g>` +
      `<ellipse cx="${x - 2}" cy="${y - 1}" rx="5" ry="2.6" fill="#c9a24a" opacity=".55"/>`);
    s += scatter(rnd, 8, 160, 116, 60, 20, (x, y, i) =>
      `<g filter="url(#gloss)"><path d="M${x} ${y}q14 -10 28 0" stroke="${["#d43f2a", "#f2b632", "#d43f2a", "#5f9a3a"][i % 4]}" stroke-width="9" fill="none" stroke-linecap="round"/></g>`);
    s += scatter(rnd, 4, 160, 112, 56, 16, (x, y) => tomatoSlice(x, y, 12));
    return doily(160, 134, 148, 66) + plate() + s + herbs(rnd, 9, 160, 118, 70, 22);
  },

  dumplings(rnd) {
    const d = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1.45)">` +
      `<g filter="url(#domeSoft)"><path d="M-20 4C-22 -14 22 -14 20 4C10 10 -10 10 -20 4Z" fill="#f8efdc"/></g>` +
      `<path d="M-18 3C-8 7 8 7 18 3" stroke="#e3d2b2" stroke-width="3" fill="none" stroke-dasharray="3 2"/></g>`;
    let s = scatter(rnd, 11, 160, 116, 60, 20, (x, y) => d(x, y, rnd() * 360));
    s += `<g filter="url(#gloss)">` + scatter(rnd, 10, 160, 112, 56, 16, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${3 + rnd() * 3}" ry="${1.5 + rnd()}" fill="#f6d36a" opacity=".7"/>`) + `</g>`;
    return doily(160, 134, 148, 66) + plate() + s +
      `<g filter="url(#blur2)" opacity=".4"><ellipse cx="240" cy="100" rx="24" ry="10" fill="#3d2614"/></g>` +
      `<ellipse cx="236" cy="96" rx="23" ry="9.5" fill="#fbf8f2" stroke="#d9cdbd"/><g filter="url(#domeSoft)"><ellipse cx="236" cy="96" rx="18" ry="6.5" fill="#fffaf0"/></g>` +
      dill(150, 106, 1, 20) + herbs(rnd, 8, 160, 118, 70, 22);
  },

  drink(rnd, tint) {
    const c = tint || "#e9a23b";
    let ice = "";
    for (let i = 0; i < 4; i++) ice += `<rect x="${130 + i * 14}" y="${66 + rnd() * 26}" width="19" height="17" rx="3.5" fill="#fff" opacity=".35" transform="rotate(${rnd() * 40} 160 90)"/>`;
    let bubbles = scatter(rnd, 18, 160, 130, 30, 40, (x, y) => `<circle cx="${x}" cy="${y}" r="${.8 + rnd() * 1.4}" fill="none" stroke="#fff" stroke-width=".6" opacity=".7"/>`);
    return `<g filter="url(#blur5)" opacity=".5"><ellipse cx="166" cy="188" rx="58" ry="11" fill="#3d2614"/></g>` +
      doily(160, 186, 76, 16) +
      `<path d="M117 50L126 180C126 188 194 188 194 180L203 50Z" fill="${c}" opacity=".88"/>` +
      `<path d="M117 50L120 66C120 72 200 72 200 66L203 50Z" fill="#fff" opacity=".25"/>` + ice + bubbles +
      `<path d="M112 40L124 184C124 194 196 194 196 184L208 40" fill="url(#glassG)" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<ellipse cx="160" cy="40" rx="48" ry="8" fill="none" stroke="#e0d3bf" stroke-width="1.5"/>` +
      `<path d="M178 18L168 142" stroke="#f3e8d6" stroke-width="7.5" stroke-linecap="round"/><path d="M178 18L168 142" stroke="#c99a7a" stroke-width="7.5" stroke-dasharray="6 6"/>` +
      lemonSlice(122, 44, 23, -30) + parsley(190, 30, 1.2, -30, "#3f7d2b") + parsley(198, 36, 1, 30, "#4f8a35");
  },

  sauce(rnd, tint) {
    const c = tint || "#ead9a6";
    return doily(160, 140, 142, 62) + plate(160, 140, 104, 48) +
      bowl(150, 110, 60, 22, 34, c, rnd) +
      herbs(rnd, 5, 150, 110, 38, 9) +
      `<g filter="url(#blur2)" opacity=".4"><path d="M186 110L254 76" stroke="#3d2614" stroke-width="9" stroke-linecap="round" transform="translate(3 5)"/></g>` +
      `<path d="M182 106L252 70" stroke="url(#silver)" stroke-width="8" stroke-linecap="round"/>` + lemonSlice(222, 146, 17, 0);
  },

  parfait(rnd, tint) {
    const c = tint || "#a82a3a";
    return `<g filter="url(#blur5)" opacity=".5"><ellipse cx="166" cy="192" rx="52" ry="10" fill="#3d2614"/></g>` +
      doily(160, 190, 70, 14) +
      `<path d="M160 138V182" stroke="#e8ddcc" stroke-width="7"/><path d="M130 188C130 180 190 180 190 188Z" fill="#efe6d8"/>` +
      `<g filter="url(#domeSoft)"><path d="M112 58C112 130 208 130 208 58Z" fill="#fbf3e4"/></g>` +
      `<path d="M114 76C114 82 206 82 206 76L204 92C200 98 120 98 116 92Z" fill="${c}" opacity=".88"/>` +
      `<g filter="url(#crumb)"><path d="M120 102C130 110 190 110 200 102L194 114C182 124 138 124 126 114Z" fill="#c98a44"/></g>` +
      `<path d="M108 54C108 138 212 138 212 54" fill="url(#glassG)" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<g filter="url(#domeSoft)"><ellipse cx="160" cy="54" rx="52" ry="9" fill="url(#creamG)"/><path d="M138 54C146 34 174 34 182 54Z" fill="#fffaf1"/></g>` +
      scatter(rnd, 5, 160, 48, 20, 5, (x, y) => berry(x, y, 6.5, c)) + parsley(166, 38, .8, -50, "#3f7d2b");
  },

  jar(rnd, tint) {
    const c = tint || "#c8452e";
    return `<g filter="url(#blur5)" opacity=".5"><ellipse cx="166" cy="188" rx="60" ry="10" fill="#3d2614"/></g>` +
      `<path d="M112 70C108 80 108 170 116 178C130 186 190 186 204 178C212 170 212 80 208 70Z" fill="${c}" opacity=".9"/>` +
      scatter(rnd, 16, 160, 128, 38, 42, (x, y) => `<circle cx="${x}" cy="${y}" r="${4 + rnd() * 5}" fill="#000" opacity=".12"/>`) +
      `<g filter="url(#blur2)"><path d="M120 80C116 110 116 150 122 172" stroke="#fff" stroke-width="5" opacity=".45" fill="none"/></g>` +
      `<path d="M112 70C108 80 108 170 116 178C130 186 190 186 204 178C212 170 212 80 208 70" fill="url(#glassG)" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<g filter="url(#domeSoft)"><path d="M104 40C100 52 220 52 216 40L218 66C220 78 100 78 102 66Z" fill="#f3e6d1"/></g>` +
      `<path d="M104 42Q124 30 142 42T180 42T216 42" fill="none" stroke="#b5926f" stroke-width="1.2" stroke-dasharray="2 3"/>` +
      `<path d="M104 62H216" stroke="#a37850" stroke-width="2"/>` +
      `<g filter="url(#domeSoft)"><rect x="138" y="118" width="44" height="32" rx="3" fill="#fbf7ef"/></g><path d="M146 130H174M150 138H170" stroke="#b5926f"/>`;
  }
};

const PLATE_DISHES = ["pasta", "cookies", "sandwich", "grain", "fish", "chicken", "cutlets", "meat", "potato", "veg", "dumplings", "pancakes"];
const HOT_DISHES = ["soup", "pasta", "grain", "chicken", "cutlets", "meat", "potato", "dumplings", "pancakes", "eggs", "fish", "pie"];

// Полная сцена 320×210: стол, салфетка, блюдо, приборы, пар, свет
function dishScene(kind, family, variant) {
  const rnd = makeRandom(`${kind}|${family}|${variant}`);
  const tint = TINTED.includes(kind) ? FAMILIES[family] : null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 210" width="800" height="525"><defs>${DEFS}</defs>` +
    table(rnd) + napkin(rnd) + DISHES[kind](rnd, tint) +
    (PLATE_DISHES.includes(kind) ? cutlery() : "") +
    (HOT_DISHES.includes(kind) ? steam(rnd) : "") +
    `<rect width="320" height="210" fill="url(#light)"/></svg>`;
}
