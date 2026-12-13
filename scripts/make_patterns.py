"""
Рисует узоры для сайта и сохраняет их в папку css/:
  lace.svg — кружевная лента в стиле белья (шантильи): сетка-тюль, розы,
             листья, фестоны с «ресничкой» по краю. Ставится по бокам страницы.
  tray.svg — фоновый узор: поднос, слева вилка, справа нож.

Запуск:  python3 scripts/make_patterns.py
"""
import math
from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / "css"

LACE = "#c4a585"      # кружево — на пару тонов темнее фона
CORD = "#a98463"      # толстая обводка мотивов (в кружеве это «корднет»)

W, H = 120, 160       # размер одного повторяющегося кусочка ленты
EDGE = 84             # где начинаются фестоны
R = 20                # радиус фестона


def petal(cx, cy, rx, ry, angle):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" '
            f'transform="rotate({angle} {cx} {cy})"/>')


def rose(cx, cy, size):
    """Роза: внешние лепестки по кругу + закрученная серединка."""
    out = [f'<g fill="{LACE}" fill-opacity=".55" stroke="{CORD}" stroke-width="1.1">']
    for i in range(6):
        a = i * 60
        x = cx + math.cos(math.radians(a)) * size * .55
        y = cy + math.sin(math.radians(a)) * size * .55
        out.append(petal(round(x, 1), round(y, 1), size * .5, size * .34, a))
    out.append(f'<circle cx="{cx}" cy="{cy}" r="{size * .45}" fill-opacity=".8"/>')
    # спираль в центре
    pts = []
    for k in range(40):
        t = k / 39 * 4 * math.pi
        r = size * .38 * (1 - k / 45)
        pts.append(f"{cx + math.cos(t) * r:.1f} {cy + math.sin(t) * r:.1f}")
    out.append(f'<path d="M{" L".join(pts)}" fill="none" stroke-width=".9"/>')
    out.append("</g>")
    return "".join(out)


def leaf(x, y, length, angle):
    return (f'<g transform="translate({x} {y}) rotate({angle})">'
            f'<path d="M0 0C{length * .3} -{length * .3} {length * .7} -{length * .3} {length} 0'
            f'C{length * .7} {length * .3} {length * .3} {length * .3} 0 0Z" '
            f'fill="{LACE}" fill-opacity=".5" stroke="{CORD}" stroke-width="1"/>'
            f'<path d="M2 0H{length - 3}" stroke="{CORD}" stroke-width=".6"/>'
            + "".join(f'<path d="M{length * k / 6} 0l3 -{length * .12}M{length * k / 6} 0l3 {length * .12}" '
                      f'stroke="{CORD}" stroke-width=".4"/>' for k in range(1, 6))
            + "</g>")


def small_flower(cx, cy, r):
    out = [f'<g fill="{LACE}" fill-opacity=".5" stroke="{CORD}" stroke-width=".9">']
    for i in range(5):
        a = math.radians(i * 72 - 90)
        out.append(f'<circle cx="{cx + math.cos(a) * r:.1f}" cy="{cy + math.sin(a) * r:.1f}" r="{r * .62:.1f}"/>')
    out.append(f'<circle cx="{cx}" cy="{cy}" r="{r * .45}" fill="{CORD}" fill-opacity=".7"/></g>')
    return "".join(out)


def make_lace():
    # Контур ленты: прямой край слева, фестоны справа
    scallops = "".join(f"A{R} {R} 0 0 1 {EDGE} {y + 2 * R}" for y in range(0, H, 2 * R))
    band = f"M0 0H{EDGE}{scallops}H0Z"

    # «Ресничка» — тонкие волоски по краю фестонов, как на кружеве для белья
    lashes, picots = [], []
    for y0 in range(0, H, 2 * R):
        cy = y0 + R
        for k in range(1, 18):
            a = math.radians(-90 + k * 10)
            x1, y1 = EDGE + math.cos(a) * R, cy + math.sin(a) * R
            ln = 5 + (k % 3) * 2.5
            x2, y2 = EDGE + math.cos(a) * (R + ln), cy + math.sin(a) * (R + ln)
            lashes.append(f"M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}")
            if k % 2 == 0:
                picots.append(f'<circle cx="{x1:.1f}" cy="{y1:.1f}" r="1.5"/>')

    # Стебли, соединяющие мотивы (идут через стык кусочков, чтобы узор был бесшовным)
    stems = (f'<path d="M30 -10C10 20 60 20 42 40M42 40C30 70 70 70 58 86M58 86C40 100 20 100 26 118'
             f'M26 118C30 140 40 150 30 170" fill="none" stroke="{CORD}" stroke-width="1.2"/>')

    motifs = (rose(42, 40, 20) + leaf(56, 70, 26, 40) + leaf(22, 70, 22, 150) +
              small_flower(28, 120, 9) + leaf(44, 130, 22, -20) + leaf(14, 150, 18, 110) +
              small_flower(66, 106, 6))

    # Полоса плотного плетения у прямого края
    border = (f'<path d="M6 0V{H}M10 0V{H}" stroke="{CORD}" stroke-width="1"/>'
              + "".join(f'<circle cx="8" cy="{y}" r="1.6" fill="{CORD}"/>' for y in range(4, H, 8)))

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>
  <pattern id="net" width="7" height="6" patternUnits="userSpaceOnUse">
    <path d="M0 3L1.75 0H5.25L7 3L5.25 6H1.75Z" fill="none" stroke="{LACE}" stroke-width=".55"/>
  </pattern>
</defs>
<path d="{band}" fill="url(#net)"/>
<path d="{band}" fill="none" stroke="{CORD}" stroke-width="1.6"/>
<path d="{"".join(lashes)}" stroke="{CORD}" stroke-width=".55" stroke-linecap="round"/>
<g fill="{CORD}">{"".join(picots)}</g>
{border}
{stems}
{motifs}
</svg>'''
    (CSS / "lace.svg").write_text(svg, encoding="utf-8")


def make_tray():
    c = "#e3d3bf"   # чуть темнее фона — узор едва заметный
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="300" height="190" viewBox="0 0 300 190">
<g fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <!-- поднос -->
  <rect x="70" y="45" width="160" height="100" rx="18"/>
  <rect x="80" y="55" width="140" height="80" rx="12" stroke-dasharray="2 5"/>
  <rect x="90" y="65" width="120" height="60" rx="8"/>
  <path d="M120 50H180M120 140H180" stroke-width="5" opacity=".5"/>
  <!-- вилка слева -->
  <path d="M40 60V82C40 90 52 90 52 82V60M44 60V80M48 60V80"/>
  <path d="M46 90V140" stroke-width="5"/>
  <!-- нож справа -->
  <path d="M258 140V96C258 80 262 66 270 58C270 76 268 88 266 98V140" stroke-width="2"/>
  <path d="M262 106V140" stroke-width="5"/>
</g>
<g fill="{c}"><circle cx="150" cy="22" r="2"/><circle cx="150" cy="168" r="2"/><circle cx="0" cy="95" r="2"/><circle cx="300" cy="95" r="2"/></g>
</svg>'''
    (CSS / "tray.svg").write_text(svg, encoding="utf-8")


if __name__ == "__main__":
    make_lace()
    make_tray()
    print("Готово: css/lace.svg, css/tray.svg")
