// ============================================================
// РИСОВАННЫЕ ИЛЛЮСТРАЦИИ БЛЮД
// Каждая картинка — векторный рисунок SVG, который собирается кодом.
// Мелкие детали (зелень, ягоды, кусочки) раскладываются «случайно»,
// но случайность зависит от названия рецепта — поэтому у одного и того же
// рецепта картинка всегда одинаковая, а у разных — разная.
// ============================================================

// ---------- Генератор псевдослучайных чисел из строки ----------
function makeRandom(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// ---------- Оттенок блюда по продуктам (борщ — красный, тыква — оранжевая) ----------
function dishTint(recipe) {
  const title = normalize(recipe.title || "");
  const main = normalize((recipe.names || recipe.ingredients || []).slice(0, 4).join(" "));
  const tints = [
    [/свекл|борщ|вишн|малин|клубник|клюкв|смородин|ягод/, "#b0303f"],
    [/томат|помидор|кетчуп|паприк/, "#c8452e"],
    [/тыкв|морков|апельсин|абрикос|манго|облепих/, "#e08a2c"],
    [/шоколад|какао|кофе/, "#5e3826"],
    [/гриб|гречк/, "#8a6440"],
    [/шпинат|щавел|зелен|огур|киви|мят|брокколи/, "#6d9440"],
    [/черник|голубик|слив(?!оч|к)/, "#4c3d6e"],
    [/банан|лимон|сыр|кукуруз/, "#e9c45a"],
    [/молок|сливк|творог|сметан|йогурт/, "#f3ead8"]
  ];
  for (const [re, color] of tints) if (re.test(title)) return color;
  for (const [re, color] of tints) if (re.test(main)) return color;
  return null;
}

// ---------- Мелкие детали, которые повторяются в разных блюдах ----------
const leaf = (x, y, s, a, c = "#5f8a3a") =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">` +
  `<path d="M0 0C3-2 6-8 11-8C13-11 18-10 19-6C23-5 24 0 20 2C22 6 17 9 13 7C9 10 3 6 0 0Z" fill="${c}"/>` +
  `<path d="M0 0C4-1 8-3 12-6M9-3C12-2 16 0 19 1M10-2C12 2 13 4 14 6" stroke="#2f5220" stroke-width=".7" fill="none" opacity=".75"/>` +
  `<path d="M6-4C8-7 12-8 15-8" stroke="#fff" stroke-width=".8" fill="none" opacity=".35"/></g>`;

const herbs = (rnd, n, cx, cy, rx, ry) => {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
    out += leaf(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 0.35 + rnd() * 0.25, rnd() * 360,
      rnd() > 0.5 ? "#6f9a43" : "#4f7d33");
  }
  return out;
};

const tomatoSlice = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#c9372c"/><circle cx="${x}" cy="${y}" r="${r * .78}" fill="#e2584a"/>` +
  [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x + Math.cos(a * Math.PI / 180) * r * .45}" cy="${y + Math.sin(a * Math.PI / 180) * r * .45}" rx="${r * .16}" ry="${r * .1}" fill="#f7d58a" transform="rotate(${a} ${x + Math.cos(a * Math.PI / 180) * r * .45} ${y + Math.sin(a * Math.PI / 180) * r * .45})"/>`).join("") +
  `<ellipse cx="${x - r * .3}" cy="${y - r * .35}" rx="${r * .25}" ry="${r * .12}" fill="#fff" opacity=".35"/>`;

const berry = (x, y, r, c = "#a3233a") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .3}" fill="#fff" opacity=".45"/>`;

const lemonSlice = (x, y, r, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 .55)"><circle r="${r}" fill="#f2d24a"/><circle r="${r * .85}" fill="#fbeea0"/>` +
  [0, 60, 120, 180, 240, 300].map(a => `<path d="M0 0L${Math.cos(a * Math.PI / 180) * r * .8} ${Math.sin(a * Math.PI / 180) * r * .8}" stroke="#f2d24a" stroke-width="1.5"/>`).join("") + `</g>`;

// Кружевная салфетка под тарелкой
function doily(cx, cy, rx, ry) {
  let scallops = "", holes = "";
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    scallops += `<circle cx="${cx + Math.cos(a) * rx}" cy="${cy + Math.sin(a) * ry}" r="${rx * 0.085}"/>`;
    holes += `<circle cx="${cx + Math.cos(a + .11) * rx * .9}" cy="${cy + Math.sin(a + .11) * ry * .9}" r="${rx * .022}"/>`;
  }
  return `<g fill="#f7f0e4" stroke="#d6bfa3" stroke-width=".6">${scallops}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" stroke="none"/></g>` +
    `<g fill="#e7d6c0">${holes}</g><ellipse cx="${cx}" cy="${cy}" rx="${rx * .8}" ry="${ry * .8}" fill="none" stroke="#dcc6aa" stroke-dasharray="2 3"/>`;
}

// Тарелка в перспективе (вид сверху под углом)
const plate = (cx = 160, cy = 128, rx = 118, ry = 62) =>
  `<ellipse cx="${cx + 4}" cy="${cy + 10}" rx="${rx}" ry="${ry * .95}" fill="#5a3b22" opacity=".28" filter="url(#blur6)"/>` +
  `<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx}" ry="${ry}" fill="#d9ccb9"/>` +                      // бортик снизу (толщина фарфора)
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#plate)"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 2}" ry="${ry - 1.2}" fill="none" stroke="url(#gold)" stroke-width="1.6"/>` + // золотой ободок
  `<ellipse cx="${cx}" cy="${cy + 2}" rx="${rx * .74}" ry="${ry * .72}" fill="url(#plateIn)"/>` +
  `<path d="M${cx - rx * .74} ${cy + 2}a${rx * .74} ${ry * .72} 0 0 1 ${rx * 1.48} 0" fill="none" stroke="#cfc0aa" stroke-width="1.2" opacity=".7"/>` + // тень на переходе к дну
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx * .87}" ry="${ry * .85}" fill="none" stroke="#c9a88a" stroke-width=".9" stroke-dasharray="1 3.5" opacity=".7"/>` +
  `<path d="M${cx - rx * .85} ${cy - ry * .2}Q${cx - rx * .7} ${cy - ry * .9} ${cx - rx * .1} ${cy - ry * .96}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9" filter="url(#blur1)"/>`;

// Глубокая миска
const bowl = (cx, cy, rx, ry, depth, fill) =>
  `<ellipse cx="${cx}" cy="${cy + depth + 6}" rx="${rx * .9}" ry="${ry * .7}" fill="url(#shadow)"/>` +
  `<path d="M${cx - rx} ${cy}C${cx - rx} ${cy + depth * 1.2} ${cx + rx} ${cy + depth * 1.2} ${cx + rx} ${cy}Z" fill="url(#bowlSide)"/>` +
  `<path d="M${cx - rx * .9} ${cy + depth * .5}C${cx - rx * .5} ${cy + depth * .85} ${cx + rx * .5} ${cy + depth * .85} ${cx + rx * .9} ${cy + depth * .5}" stroke="#c9a88a" stroke-width="1.2" fill="none" stroke-dasharray="1 4"/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fbf7f0" stroke="#d9cdbd"/>` +
  `<ellipse cx="${cx}" cy="${cy + 1}" rx="${rx * .9}" ry="${ry * .82}" fill="${fill}"/>`;

// Общие градиенты, нужные почти всем рисункам
const COMMON_DEFS = `
  <radialGradient id="bg" cx="38%" cy="30%" r="85%"><stop offset="0" stop-color="#f8f1e7"/><stop offset=".6" stop-color="#eadccb"/><stop offset="1" stop-color="#d9c5ad"/></radialGradient>
  <pattern id="linen" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 .5H4M0 2.5H4" stroke="#c9b293" stroke-width=".35" opacity=".45"/><path d="M.5 0V4M2.5 0V4" stroke="#fff" stroke-width=".35" opacity=".35"/></pattern>
  <linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e8cf8f"/><stop offset=".5" stop-color="#b98d3e"/><stop offset="1" stop-color="#e8cf8f"/></linearGradient>
  <linearGradient id="silver" x1="0" x2="1"><stop offset="0" stop-color="#8f8a84"/><stop offset=".45" stop-color="#f4f2ee"/><stop offset=".6" stop-color="#d2cec8"/><stop offset="1" stop-color="#8a857e"/></linearGradient>
  <filter id="blur1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
  <filter id="blur6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="steamBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
  <filter id="tex" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0" result="g"/>
    <feComponentTransfer in="g" result="soft"><feFuncR type="linear" slope=".45" intercept=".68"/><feFuncG type="linear" slope=".45" intercept=".68"/><feFuncB type="linear" slope=".45" intercept=".68"/></feComponentTransfer>
    <feBlend in="SourceGraphic" in2="soft" mode="multiply" result="m"/>
    <feComposite in="m" in2="SourceGraphic" operator="in"/>
  </filter>
  <radialGradient id="shadow"><stop offset="0" stop-color="#6b4a2c" stop-opacity=".35"/><stop offset="1" stop-color="#6b4a2c" stop-opacity="0"/></radialGradient>
  <radialGradient id="plate" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ebe2d5"/></radialGradient>
  <radialGradient id="plateIn" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fbf8f3"/><stop offset="1" stop-color="#ece4d8"/></radialGradient>
  <linearGradient id="bowlSide" x1="0" x2="1"><stop offset="0" stop-color="#e3d8c8"/><stop offset=".45" stop-color="#fffdf9"/><stop offset="1" stop-color="#d8cab6"/></linearGradient>
  <linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".1"/><stop offset=".8" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>
  <radialGradient id="crust" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e9b768"/><stop offset=".7" stop-color="#c47f35"/><stop offset="1" stop-color="#8f5423"/></radialGradient>
  <radialGradient id="vignette" cx="40%" cy="35%" r="80%"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#6b4a2c" stop-opacity=".18"/></radialGradient>
  <radialGradient id="roast" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#c8793a"/><stop offset=".6" stop-color="#9a5226"/><stop offset="1" stop-color="#5e2f15"/></radialGradient>`;

// ---------- Сами рисунки блюд ----------
// Каждая функция получает: rnd — случайные числа, tint — оттенок блюда.
const DISHES = {
  soup(rnd, tint) {
    const broth = tint || ["#d9a441", "#c9802f", "#e3b85a"][Math.floor(rnd() * 3)];
    let bits = "";
    for (let i = 0; i < 9; i++) {
      const x = 118 + rnd() * 84, y = 102 + rnd() * 26, s = 5 + rnd() * 4;
      const c = ["#e8873a", "#f4e3b5", "#9a6a3c", "#e8873a"][i % 4];
      bits += `<rect x="${x}" y="${y}" width="${s}" height="${s * .7}" rx="1.5" fill="${c}" transform="rotate(${rnd() * 40 - 20} ${x} ${y})"/>`;
    }
    const cream = /b0303f|c8452e/.test(broth) ? `<ellipse cx="164" cy="112" rx="16" ry="7" fill="#fbf6ec"/><ellipse cx="160" cy="110" rx="6" ry="2.5" fill="#fff"/>` : "";
    return doily(160, 132, 140, 66) + bowl(160, 112, 98, 34, 54, broth) +
      `<ellipse cx="135" cy="104" rx="28" ry="6" fill="#fff" opacity=".18"/>` + bits + cream + herbs(rnd, 7, 160, 113, 70, 20) +
      `<path d="M238 70L276 30" stroke="#cbb89f" stroke-width="7" stroke-linecap="round"/><path d="M238 70L276 30" stroke="#efe6d9" stroke-width="3" stroke-linecap="round"/>`;
  },

  salad(rnd) {
    let s = "";
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      s += leaf(160 + Math.cos(a) * 72 * r - 14, 112 + Math.sin(a) * 22 * r, 1.3 + rnd() * .8, rnd() * 360,
        ["#7fae4b", "#5f9238", "#9cc25d", "#4b7d2e"][i % 4]);
    }
    for (let i = 0; i < 4; i++) s += tomatoSlice(120 + rnd() * 80, 100 + rnd() * 24, 9 + rnd() * 3);
    for (let i = 0; i < 4; i++) {
      const x = 115 + rnd() * 90, y = 98 + rnd() * 26;
      s += `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" fill="#4d7a2f"/><ellipse cx="${x}" cy="${y}" rx="8.5" ry="4.8" fill="#d8e7a8"/><ellipse cx="${x}" cy="${y}" rx="4" ry="2" fill="#b9d17c"/>`;
    }
    for (let i = 0; i < 3; i++) s += `<rect x="${125 + rnd() * 70}" y="${98 + rnd() * 24}" width="9" height="8" rx="1.5" fill="#fbf3d9" stroke="#eadbb0"/>`;
    return doily(160, 132, 140, 66) + bowl(160, 112, 100, 34, 46, "#6c9a3f") + s;
  },

  pasta(rnd, tint) {
    let s = "";
    for (let i = 0; i < 14; i++) {
      const r = 14 + i * 3.2;
      s += `<ellipse cx="${160 + rnd() * 6 - 3}" cy="${124 + rnd() * 4 - 2}" rx="${r}" ry="${r * .5}" fill="none" stroke="${i % 2 ? "#f0cf74" : "#e6bd5c"}" stroke-width="3" transform="rotate(${rnd() * 30 - 15} 160 124)"/>`;
    }
    const sauce = tint && tint !== "#f3ead8" ? tint : "#c8452e";
    let top = `<path d="M136 118C140 104 176 100 186 114C192 126 170 134 152 130C140 128 134 124 136 118Z" fill="${sauce}"/><path d="M146 114C150 108 166 106 172 112" stroke="#fff" stroke-width="2" opacity=".3" fill="none"/>`;
    for (let i = 0; i < 18; i++) top += `<circle cx="${130 + rnd() * 60}" cy="${108 + rnd() * 30}" r="${.8 + rnd()}" fill="#fff8e0"/>`;
    return doily(160, 132, 146, 70) + plate() + s + top + leaf(170, 108, 1, -30, "#4f8a35") + leaf(158, 112, .8, 200, "#5f9a3f");
  },

  pancakes(rnd, tint) {
    let s = "";
    for (let i = 0; i < 6; i++) {
      const y = 140 - i * 7;
      s += `<ellipse cx="160" cy="${y + 3}" rx="${68 - i}" ry="20" fill="#a8652a"/><ellipse cx="160" cy="${y}" rx="${68 - i}" ry="19" fill="url(#crust)"/>`;
    }
    s += `<path d="M118 102C130 94 190 94 202 104C206 112 196 120 190 124C186 134 182 140 180 128C176 118 150 124 140 120C128 116 112 110 118 102Z" fill="#a85a1c" opacity=".85"/>`;
    s += `<rect x="150" y="90" width="22" height="14" rx="2" fill="#f8e7a0"/><rect x="150" y="90" width="22" height="5" rx="2" fill="#fdf3c8"/>`;
    for (let i = 0; i < 4; i++) s += berry(124 + rnd() * 70, 98 + rnd() * 10, 5, tint && /3f|6e/.test(tint) ? tint : "#a3233a");
    return doily(160, 140, 140, 62) + plate(160, 140, 110, 52) + s + leaf(180, 96, .8, -20, "#4f8a35");
  },

  cake(rnd, tint) {
    const filling = tint || "#b0303f";
    let roses = "";
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, x = 160 + Math.cos(a) * 60, y = 82 + Math.sin(a) * 18;
      roses += `<circle cx="${x}" cy="${y}" r="7" fill="#fbf4e8" stroke="#e6d8c2"/><path d="M${x - 3} ${y}a3 3 0 1 1 3 3" stroke="#e6d8c2" fill="none"/>`;
    }
    for (let i = 0; i < 5; i++) roses += berry(140 + rnd() * 40, 78 + rnd() * 10, 5.5, filling);
    return `<ellipse cx="160" cy="178" rx="110" ry="22" fill="url(#shadow)"/>` +
      `<ellipse cx="160" cy="166" rx="100" ry="24" fill="#e7dccd"/><ellipse cx="160" cy="162" rx="100" ry="24" fill="url(#plate)" stroke="#d8c9b5"/>` +
      `<path d="M88 82V150C88 168 232 168 232 150V82Z" fill="#f6ead6"/>` +
      `<path d="M88 104C88 114 232 114 232 104V110C232 120 88 120 88 110Z" fill="${filling}" opacity=".85"/>` +
      `<path d="M88 128C88 138 232 138 232 128V134C232 144 88 144 88 134Z" fill="${filling}" opacity=".85"/>` +
      `<path d="M88 82V150C88 160 110 164 120 165V84Z" fill="#000" opacity=".05"/>` +
      `<ellipse cx="160" cy="82" rx="72" ry="22" fill="#fffaf1" stroke="#eadfcd"/>` +
      `<path d="M88 84C96 96 104 88 110 98C118 90 124 100 132 94" stroke="#fffaf1" stroke-width="6" fill="none" stroke-linecap="round"/>` +
      roses + leaf(166, 74, .7, -40, "#4f8a35");
  },

  cookies(rnd) {
    let s = "";
    const spots = [[120, 118], [196, 112], [158, 140], [150, 100], [212, 140]];
    spots.forEach(([x, y], i) => {
      s += `<ellipse cx="${x}" cy="${y + 4}" rx="30" ry="15" fill="#8f5423"/><ellipse cx="${x}" cy="${y}" rx="30" ry="15" fill="url(#crust)"/>`;
      for (let k = 0; k < 6; k++) s += `<ellipse cx="${x - 20 + rnd() * 40}" cy="${y - 8 + rnd() * 16}" rx="3" ry="2" fill="#4a2a17"/>`;
      s += `<path d="M${x - 18} ${y - 5}q8 -6 16 -2" stroke="#f6d79c" stroke-width="1.5" fill="none" opacity=".7"/>`;
    });
    return doily(160, 130, 146, 66) + plate() + s;
  },

  muffin(rnd, tint) {
    const top = tint === "#5e3826" ? "#6b4028" : "#c98a44";
    let pleats = "";
    for (let i = 0; i <= 10; i++) pleats += `<path d="M${116 + i * 8.8} 112L${126 + i * 6.8} 168" stroke="#c9a88a" stroke-width="1.2"/>`;
    let crumbs = "";
    for (let i = 0; i < 14; i++) crumbs += `<circle cx="${124 + rnd() * 72}" cy="${84 + rnd() * 24}" r="${1 + rnd() * 1.5}" fill="#f2d39a" opacity=".8"/>`;
    for (let i = 0; i < 3; i++) crumbs += berry(138 + rnd() * 44, 88 + rnd() * 18, 4.5, tint && tint !== "#5e3826" ? tint : "#4c3d6e");
    return `<ellipse cx="160" cy="172" rx="70" ry="12" fill="url(#shadow)"/>` +
      `<path d="M114 110L126 168H194L206 110Z" fill="#efe2cc"/>` + pleats +
      `<path d="M106 114C100 72 140 52 160 54C186 52 222 72 214 114C190 124 130 124 106 114Z" fill="${top}"/>` +
      `<path d="M120 86C130 66 170 58 186 70" stroke="#fff" stroke-width="5" opacity=".18" fill="none" stroke-linecap="round"/>` + crumbs;
  },

  bread(rnd) {
    let flour = "";
    for (let i = 0; i < 40; i++) flour += `<circle cx="${100 + rnd() * 120}" cy="${84 + rnd() * 40}" r="${.6 + rnd()}" fill="#fff" opacity=".7"/>`;
    const wheat = `<g transform="translate(236 70) rotate(30)"><path d="M0 0V80" stroke="#c49a52" stroke-width="2"/>${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="-5" cy="${i * 9}" rx="4" ry="7" fill="#d9b26a" transform="rotate(-25 -5 ${i * 9})"/><ellipse cx="5" cy="${i * 9 + 4}" rx="4" ry="7" fill="#d1a85d" transform="rotate(25 5 ${i * 9 + 4})"/>`).join("")}</g>`;
    return `<rect x="40" y="128" width="240" height="70" rx="10" fill="#b98a5a"/><rect x="40" y="128" width="240" height="66" rx="10" fill="#d4a774"/>` +
      `<path d="M50 140H270M50 158H270M50 176H270" stroke="#c39364" stroke-width="1" opacity=".6"/>` +
      `<ellipse cx="160" cy="140" rx="96" ry="22" fill="url(#shadow)"/>` +
      `<path d="M74 122C70 80 110 66 160 66C210 66 250 80 246 122C240 142 80 142 74 122Z" fill="url(#crust)"/>` +
      [0, 1, 2, 3].map(i => `<path d="M${110 + i * 30} ${80 + (i % 2) * 2}q12 14 8 34" stroke="#f3d7a0" stroke-width="5" fill="none" stroke-linecap="round"/>`).join("") +
      flour + wheat;
  },

  pie(rnd, tint) {
    const fill = tint || "#c97a2c";
    let lattice = "";
    for (let i = -3; i <= 3; i++) {
      lattice += `<path d="M${160 + i * 22 - 30} 70L${160 + i * 22 + 30} 150" stroke="url(#crust)" stroke-width="10" stroke-linecap="round"/>`;
      lattice += `<path d="M${160 + i * 22 + 30} 70L${160 + i * 22 - 30} 150" stroke="url(#crust)" stroke-width="10" stroke-linecap="round"/>`;
    }
    return doily(160, 120, 146, 68) +
      `<ellipse cx="160" cy="124" rx="112" ry="52" fill="#a86a32"/><ellipse cx="160" cy="118" rx="112" ry="52" fill="url(#crust)"/>` +
      `<clipPath id="pieClip"><ellipse cx="160" cy="116" rx="92" ry="40"/></clipPath>` +
      `<ellipse cx="160" cy="116" rx="92" ry="40" fill="${fill}"/><g clip-path="url(#pieClip)">${lattice}</g>` +
      Array.from({ length: 22 }, (_, i) => `<circle cx="${160 + Math.cos(i / 22 * 6.283) * 102}" cy="${118 + Math.sin(i / 22 * 6.283) * 46}" r="7" fill="#e5ac5e" stroke="#b9772f" stroke-width=".8"/>`).join("");
  },

  pizza(rnd) {
    let toppings = "";
    for (let i = 0; i < 9; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .8;
      const x = 160 + Math.cos(a) * 82 * r, y = 120 + Math.sin(a) * 40 * r;
      toppings += `<ellipse cx="${x}" cy="${y}" rx="11" ry="6" fill="#a42a24"/><ellipse cx="${x - 2}" cy="${y - 1}" rx="7" ry="3.5" fill="#c64236"/>`;
    }
    let cheese = "";
    for (let i = 0; i < 12; i++) cheese += `<ellipse cx="${100 + rnd() * 120}" cy="${96 + rnd() * 48}" rx="${8 + rnd() * 8}" ry="${4 + rnd() * 3}" fill="#fbe7a6" opacity=".9"/>`;
    return `<ellipse cx="160" cy="132" rx="132" ry="62" fill="url(#shadow)"/><ellipse cx="160" cy="126" rx="128" ry="60" fill="#b07a45"/><ellipse cx="160" cy="122" rx="128" ry="60" fill="#c99560"/>` +
      `<path d="M40 122H280M60 100H260M60 144H260" stroke="#b9854f" opacity=".4"/>` +
      `<ellipse cx="160" cy="120" rx="108" ry="50" fill="url(#crust)"/><ellipse cx="160" cy="120" rx="94" ry="43" fill="#c7402c"/>` +
      cheese + toppings + leaf(150, 110, 1, 20, "#3f7d2b") + leaf(190, 126, .9, 160, "#4f8a35") + leaf(124, 130, .8, 80, "#3f7d2b");
  },

  sandwich(rnd) {
    const toast = (x, y, rot) =>
      `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-46 28L-40 -30C-38 -44 38 -44 40 -30L46 28Z" fill="#b67635"/><path d="M-40 24L-34 -26C-32 -38 32 -38 34 -26L40 24Z" fill="#f0d39b"/>` +
      `<path d="M-42 6C-30 -2 -14 12 0 2C14 -8 30 8 42 0L44 14H-44Z" fill="#6f9e3d"/>` +
      tomatoSlice(-14, -4, 11) + tomatoSlice(14, -6, 11) +
      `<path d="M-36 -18H36L30 -6H-30Z" fill="#f5c44a" opacity=".9"/></g>`;
    return doily(160, 132, 146, 66) + plate() + toast(124, 116, -8) + toast(200, 118, 10) + herbs(rnd, 4, 160, 120, 70, 20);
  },

  grain(rnd, tint) {
    const base = tint === "#8a6440" ? "#7a5233" : "#f5ead2";
    const dot = tint === "#8a6440" ? "#5e3c22" : "#e6d4ad";
    let g = `<path d="M84 132C88 96 120 88 160 88C200 88 232 96 236 132C220 146 100 146 84 132Z" fill="${base}"/>`;
    for (let i = 0; i < 160; i++) {
      const x = 92 + rnd() * 136, y = 94 + rnd() * 44;
      g += `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" fill="${i % 3 ? dot : "#fff"}" opacity=".85" transform="rotate(${rnd() * 180} ${x} ${y})"/>`;
    }
    for (let i = 0; i < 12; i++) g += `<rect x="${104 + rnd() * 110}" y="${96 + rnd() * 34}" width="14" height="3.5" rx="1.5" fill="#e8873a" transform="rotate(${rnd() * 60 - 30} 160 120)"/>`;
    for (let i = 0; i < 5; i++) g += `<rect x="${110 + rnd() * 96}" y="${98 + rnd() * 26}" width="11" height="9" rx="3" fill="url(#roast)"/>`;
    return doily(160, 132, 146, 66) + plate() + g + herbs(rnd, 6, 160, 112, 60, 16);
  },

  eggs(rnd) {
    const egg = (x, y) =>
      `<path d="M${x - 30} ${y}C${x - 34} ${y - 20} ${x - 6} ${y - 24} ${x + 8} ${y - 18}C${x + 30} ${y - 22} ${x + 36} ${y} ${x + 24} ${y + 10}C${x + 10} ${y + 20} ${x - 26} ${y + 16} ${x - 30} ${y}Z" fill="#fffdf6" stroke="#efe3c6"/>` +
      `<ellipse cx="${x}" cy="${y - 3}" rx="13" ry="9" fill="#f0a020"/><ellipse cx="${x}" cy="${y - 4}" rx="11" ry="7.5" fill="#f7b733"/><ellipse cx="${x - 4}" cy="${y - 7}" rx="4" ry="2" fill="#fff" opacity=".6"/>`;
    return `<ellipse cx="160" cy="140" rx="120" ry="50" fill="url(#shadow)"/>` +
      `<path d="M256 118L310 100" stroke="#2c2622" stroke-width="12" stroke-linecap="round"/>` +
      `<ellipse cx="160" cy="124" rx="110" ry="54" fill="#2f2a27"/><ellipse cx="160" cy="120" rx="100" ry="48" fill="#3c3632"/><ellipse cx="160" cy="122" rx="88" ry="40" fill="#45403b"/>` +
      egg(130, 120) + egg(188, 126) + tomatoSlice(160, 96, 10) + herbs(rnd, 8, 160, 124, 70, 24);
  },

  fish(rnd) {
    let stripes = "";
    for (let i = 0; i < 6; i++) stripes += `<path d="M${110 + i * 18} 100q8 14 0 32" stroke="#ffd9c0" stroke-width="2.5" fill="none" opacity=".75"/>`;
    return doily(160, 132, 146, 66) + plate() +
      `<path d="M96 120C98 100 140 94 180 96C214 98 228 108 226 122C222 138 180 142 140 140C110 138 94 134 96 120Z" fill="#e8784a"/>` +
      `<path d="M100 114C108 102 150 98 184 100C210 102 220 110 222 116" fill="none" stroke="#c4552c" stroke-width="5" opacity=".6"/>` +
      stripes + `<path d="M120 104C150 98 190 100 210 108" stroke="#fff" stroke-width="3" opacity=".25" fill="none"/>` +
      lemonSlice(220, 140, 20, 10) + lemonSlice(100, 146, 16, -20) + herbs(rnd, 10, 160, 120, 80, 22);
  },

  chicken(rnd) {
    const leg = (x, y, rot) =>
      `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="26" y="-4" width="26" height="8" rx="4" fill="#f4ead8"/><circle cx="54" cy="-4" r="5" fill="#f4ead8"/><circle cx="54" cy="4" r="5" fill="#f4ead8"/>` +
      `<path d="M-34 0C-34 -22 0 -26 18 -10C26 -4 30 -2 30 0C30 2 26 4 18 10C0 26 -34 22 -34 0Z" fill="url(#roast)"/>` +
      `<path d="M-24 -10C-14 -18 4 -16 12 -8" stroke="#f1b77a" stroke-width="3" opacity=".55" fill="none" stroke-linecap="round"/></g>`;
    return doily(160, 132, 146, 66) + plate() + leg(130, 116, -15) + leg(176, 130, 20) + leg(150, 100, 5) +
      tomatoSlice(214, 108, 9) + berry(222, 128, 6, "#c8372c") + herbs(rnd, 9, 160, 120, 80, 24);
  },

  cutlets(rnd) {
    let mash = `<path d="M178 104C180 84 236 82 240 104C244 124 176 126 178 104Z" fill="#f6e6b6"/>`;
    for (let i = 0; i < 6; i++) mash += `<path d="M${186 + i * 8} ${96 + (i % 2) * 6}q4 -6 8 0" stroke="#e9d29a" fill="none"/>`;
    mash += `<rect x="202" y="90" width="12" height="8" rx="2" fill="#fbe58a"/>`;
    const cut = (x, y) => `<ellipse cx="${x}" cy="${y + 5}" rx="30" ry="15" fill="#5e2f15"/><ellipse cx="${x}" cy="${y}" rx="30" ry="15" fill="url(#roast)"/>` +
      Array.from({ length: 8 }, () => `<circle cx="${x - 20 + rnd() * 40}" cy="${y - 8 + rnd() * 14}" r="1.4" fill="#d9944f"/>`).join("");
    return doily(160, 132, 146, 66) + plate() + mash + cut(112, 118) + cut(150, 138) + cut(134, 98) + herbs(rnd, 7, 200, 120, 40, 20);
  },

  meat(rnd) {
    return doily(160, 132, 146, 66) + plate() +
      `<path d="M92 122C86 98 120 88 156 92C196 94 222 100 220 124C218 146 176 148 140 146C110 144 96 138 92 122Z" fill="#4e2512"/>` +
      `<path d="M96 118C92 98 122 90 156 94C192 96 216 102 214 120C212 140 174 142 140 140C112 138 100 132 96 118Z" fill="url(#roast)"/>` +
      [0, 1, 2, 3].map(i => `<path d="M${112 + i * 26} 96L${132 + i * 26} 140" stroke="#3e1d0e" stroke-width="4" opacity=".55"/>`).join("") +
      `<g transform="translate(206 140) rotate(-20)"><path d="M0 0H50" stroke="#4f6d36" stroke-width="2"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${i * 8} 0l-4 -7M${i * 8} 0l-4 7" stroke="#5f8a3a" stroke-width="2.5" stroke-linecap="round"/>`).join("")}</g>` +
      berry(232, 110, 8, "#c8372c") + berry(244, 122, 7, "#d1442f");
  },

  potato(rnd) {
    let s = "";
    for (let i = 0; i < 9; i++) {
      const x = 106 + rnd() * 108, y = 98 + rnd() * 36, rot = rnd() * 180;
      s += `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-18 6C-20 -6 0 -14 18 -6C22 0 16 10 0 10C-10 10 -16 10 -18 6Z" fill="#c9862f"/><path d="M-16 4C-16 -4 0 -10 14 -4" fill="none" stroke="#f6d27a" stroke-width="3" stroke-linecap="round"/></g>`;
    }
    return doily(160, 132, 146, 66) + plate() + s + herbs(rnd, 14, 160, 118, 80, 24);
  },

  veg(rnd) {
    let s = "";
    for (let i = 0; i < 9; i++) {
      const x = 104 + rnd() * 112, y = 96 + rnd() * 40;
      s += `<ellipse cx="${x}" cy="${y}" rx="13" ry="8" fill="#3f6b2a"/><ellipse cx="${x}" cy="${y}" rx="11" ry="6.5" fill="#e4e8a8"/><ellipse cx="${x - 2}" cy="${y - 1}" rx="5" ry="2.5" fill="#c9a24a" opacity=".5"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const x = 100 + rnd() * 100, y = 96 + rnd() * 40;
      s += `<path d="M${x} ${y}q14 -10 28 0" stroke="${["#d43f2a", "#f2b632", "#d43f2a"][i % 3]}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    }
    for (let i = 0; i < 4; i++) s += tomatoSlice(116 + rnd() * 88, 100 + rnd() * 30, 12);
    return doily(160, 132, 146, 66) + plate() + s + herbs(rnd, 8, 160, 118, 70, 22);
  },

  dumplings(rnd) {
    const d = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-20 4C-22 -14 22 -14 20 4C10 10 -10 10 -20 4Z" fill="#f8efdc" stroke="#e5d6b8"/>` +
      `<path d="M-18 3C-8 7 8 7 18 3" stroke="#e5d6b8" stroke-width="3" fill="none" stroke-dasharray="3 2"/><ellipse cx="-4" cy="-6" rx="7" ry="2.5" fill="#fff" opacity=".7"/></g>`;
    let s = "";
    for (let i = 0; i < 11; i++) s += `<g transform="translate(${100 + rnd() * 110} ${98 + rnd() * 40}) scale(1.45)">${d(0, 0, rnd() * 360)}</g>`;
    return doily(160, 132, 146, 66) + plate() + s +
      `<ellipse cx="236" cy="96" rx="22" ry="9" fill="#fbf7f0" stroke="#d9cdbd"/><ellipse cx="236" cy="96" rx="18" ry="6.5" fill="#fffaf0"/>` +
      herbs(rnd, 8, 160, 118, 70, 22);
  },

  drink(rnd, tint) {
    const c = tint || ["#e9a23b", "#c64560", "#8bb04a"][Math.floor(rnd() * 3)];
    let ice = "";
    for (let i = 0; i < 3; i++) ice += `<rect x="${134 + i * 16}" y="${70 + rnd() * 20}" width="18" height="16" rx="3" fill="#fff" opacity=".45" transform="rotate(${rnd() * 30} 160 90)"/>`;
    return `<ellipse cx="160" cy="186" rx="60" ry="12" fill="url(#shadow)"/>` +
      `<path d="M118 50L126 178C126 186 194 186 194 178L202 50Z" fill="${c}" opacity=".85"/>` +
      `<path d="M118 50L122 66C122 72 198 72 198 66L202 50Z" fill="#fff" opacity=".25"/>` + ice +
      `<path d="M112 40L124 182C124 192 196 192 196 182L208 40" fill="url(#glass)" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<ellipse cx="160" cy="40" rx="48" ry="8" fill="none" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<path d="M176 20L168 140" stroke="#efe2cf" stroke-width="7" stroke-linecap="round"/><path d="M176 20L168 140" stroke="#c9a88a" stroke-width="7" stroke-dasharray="6 6"/>` +
      lemonSlice(124, 44, 22, -30) + leaf(190, 34, 1.1, -30, "#4f8a35") + leaf(196, 38, .9, 30, "#5f9a3f");
  },

  sauce(rnd, tint) {
    const c = tint || "#e9d9a8";
    return doily(160, 136, 140, 62) + plate(160, 138, 104, 48) +
      bowl(150, 108, 60, 22, 34, c) + `<ellipse cx="140" cy="104" rx="20" ry="4" fill="#fff" opacity=".3"/>` +
      `<path d="M182 104L250 70" stroke="#cbb89f" stroke-width="8" stroke-linecap="round"/><path d="M182 104L250 70" stroke="#efe6d9" stroke-width="3.5" stroke-linecap="round"/>` +
      herbs(rnd, 5, 150, 108, 40, 10) + lemonSlice(220, 140, 16, 0);
  },

  parfait(rnd, tint) {
    const c = tint || "#b0303f";
    let berries = "";
    for (let i = 0; i < 4; i++) berries += berry(140 + rnd() * 40, 54 + rnd() * 8, 6, c);
    return `<ellipse cx="160" cy="190" rx="54" ry="10" fill="url(#shadow)"/>` +
      `<path d="M160 140V180M132 186C132 178 188 178 188 186Z" stroke="#e3d7c5" stroke-width="6" fill="#efe6d8"/>` +
      `<path d="M112 58C112 128 208 128 208 58Z" fill="#fbf4e6"/>` +
      `<path d="M114 76C114 82 206 82 206 76L204 92C200 98 120 98 116 92Z" fill="${c}" opacity=".85"/>` +
      `<path d="M120 102C130 110 190 110 200 102L194 114C182 124 138 124 126 114Z" fill="#c98a44"/>` +
      `<path d="M108 54C108 136 212 136 212 54" fill="url(#glass)" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<ellipse cx="160" cy="54" rx="52" ry="9" fill="#fffaf1" stroke="#d6c7b2"/>` +
      `<path d="M140 52C150 38 170 38 180 52" fill="#fffaf1"/>` + berries + leaf(164, 44, .8, -50, "#4f8a35");
  },

  jar(rnd, tint) {
    const c = tint || "#c8452e";
    return `<ellipse cx="160" cy="186" rx="60" ry="10" fill="url(#shadow)"/>` +
      `<path d="M112 70C108 80 108 170 116 178C130 186 190 186 204 178C212 170 212 80 208 70Z" fill="${c}" opacity=".85"/>` +
      Array.from({ length: 10 }, () => `<circle cx="${124 + rnd() * 72}" cy="${90 + rnd() * 80}" r="${4 + rnd() * 5}" fill="#fff" opacity=".12"/>`).join("") +
      `<path d="M112 70C108 80 108 170 116 178C130 186 190 186 204 178C212 170 212 80 208 70" fill="url(#glass)" stroke="#d6c7b2" stroke-width="1.5"/>` +
      `<path d="M106 40C102 52 218 52 214 40L216 64C218 76 102 76 104 64Z" fill="#f2e7d4" stroke="#c9a88a"/>` +
      `<path d="M106 42Q124 30 142 42T178 42T214 42" fill="none" stroke="#c9a88a" stroke-dasharray="2 3"/>` +
      `<path d="M140 120H180V150H140Z" fill="#fbf7ef" stroke="#c9a88a"/><path d="M146 132H174M150 140H170" stroke="#c9a88a"/>`;
  }
};

// Какой рисунок взять для рецепта без готового поля pic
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

// Какие блюда стоят на тарелке (к ним кладём вилку и нож) и какие подаются горячими (рисуем пар)
const PLATE_DISHES = ["pasta", "cookies", "sandwich", "grain", "fish", "chicken", "cutlets", "meat", "potato", "veg", "dumplings", "pancakes"];
const HOT_DISHES = ["soup", "pasta", "grain", "chicken", "cutlets", "meat", "potato", "dumplings", "pancakes", "eggs", "fish", "pie"];

// Льняная салфетка в углу
const napkin = rnd => {
  const left = rnd() > .5;
  const x = left ? 0 : 320, dir = left ? 1 : -1;
  return `<path d="M${x} 150L${x + dir * 70} 210H${x}Z" fill="#efe3d1"/>` +
    `<path d="M${x} 158L${x + dir * 62} 210" stroke="#c9a88a" stroke-width="1" stroke-dasharray="2 3"/>` +
    `<path d="M${x} 150L${x + dir * 70} 210" stroke="#d6c3a8" stroke-width="1.2"/>`;
};

// Вилка слева, нож справа
const cutlery = () =>
  `<g opacity=".95"><path d="M20 70V96C20 104 30 104 30 96V70M23.5 70V92M26.5 70V92" fill="none" stroke="url(#silver)" stroke-width="2.2" stroke-linecap="round"/>` +
  `<path d="M25 100V178" stroke="url(#silver)" stroke-width="5" stroke-linecap="round"/>` +
  `<path d="M296 178V110C296 92 299 80 305 72C306 90 304 102 302 112V178Z" fill="url(#silver)"/>` +
  `<path d="M299 120V178" stroke="#7f7a73" stroke-width="5" stroke-linecap="round"/></g>`;

// Пар над горячим блюдом
const steam = rnd => {
  let out = "";
  for (let i = 0; i < 3; i++) {
    const x = 132 + i * 26 + rnd() * 8;
    const begin = (rnd() * 3).toFixed(1), dur = (3 + rnd() * 1.5).toFixed(1);
    // <animate> внутри SVG: пар поднимается вверх и тает, по кругу
    out += `<path d="M${x} 92c-10-12 10-18 0-32c-8-11 8-16 2-26" fill="none" stroke="#fff" stroke-width="${4 + rnd() * 3}" stroke-linecap="round" opacity="0" filter="url(#steamBlur)">` +
      `<animate attributeName="opacity" values="0;.55;0" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite"/>` +
      `<animateTransform attributeName="transform" type="translate" values="0 14;0 -10" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite"/></path>`;
  }
  return out;
};

// Главная функция: рецепт → картинка (data:URI, её можно вставить в <img src>)
const pictureCache = {};
function dishPicture(recipe) {
  const kind = DISHES[recipe.pic] ? recipe.pic : guessPicture(recipe);
  const key = kind + "|" + recipe.id + "|" + recipe.title;
  if (pictureCache[key]) return pictureCache[key];
  const rnd = makeRandom(key);
  // Текстура «корочки»: всё, что залито градиентами crust/roast, получает зернистость
  const dish = DISHES[kind](rnd, dishTint(recipe))
    .replace(/fill="url\(#(crust|roast)\)"/g, '$& filter="url(#tex)"');
  const onPlate = PLATE_DISHES.includes(kind);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 210"><defs>${COMMON_DEFS}</defs>` +
    `<rect width="320" height="210" fill="url(#bg)"/><rect width="320" height="210" fill="url(#linen)"/>` +
    napkin(rnd) + dish + (onPlate ? cutlery() : "") +
    (HOT_DISHES.includes(kind) ? steam(rnd) : "") +
    // мягкий свет сверху слева и затемнение по краям (виньетка)
    `<rect width="320" height="210" fill="url(#vignette)"/></svg>`;
  return (pictureCache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
}
