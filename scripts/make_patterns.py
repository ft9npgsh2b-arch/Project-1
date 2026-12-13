"""
Рисует узоры сайта и сохраняет в css/:
  lace.svg      — кружевная лента для боковых краёв страницы (как кружево на белье:
                  неровная сетка-тюль, цветы и завитки с мелкой сеткой внутри,
                  толстая обводка-шнур, фестоны с «ресничкой»).
  lace-logo.svg — кружевной медальон вокруг названия сайта.
  tray.svg      — фоновый узор: круглый поднос, слева вилка, справа нож.

Запуск:  python3 scripts/make_patterns.py
"""
import math
import random
from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / "css"

# Две палитры: светлая тема и тёмная («вечерняя»). Функции рисования берут
# цвета из глобальных переменных, а use_palette() их переключает.
PALETTES = {
    "": {"NET": "#c3a383", "FILL": "#bf9d7b", "CORD": "#9a7352", "HOLE": "#f1e6d8", "PAPER": "#fbf7f1", "TRAY": "#e2d1bc"},
    "-dark": {"NET": "#6e5644", "FILL": "#8a6c52", "CORD": "#b8946f", "HOLE": "#2b211b", "PAPER": "#3a2d25", "TRAY": "#3e3129"},
}
NET = FILL = CORD = HOLE = PAPER = TRAY = FINE_MESH = ""


def use_palette(name):
    global NET, FILL, CORD, HOLE, PAPER, TRAY, FINE_MESH
    pal = PALETTES[name]
    NET, FILL, CORD, HOLE, PAPER, TRAY = (pal[k] for k in ("NET", "FILL", "CORD", "HOLE", "PAPER", "TRAY"))
    FINE_MESH = (f'<pattern id="mesh" width="4.2" height="3.6" patternUnits="userSpaceOnUse">'
                 f'<path d="M0 1.8L1.05 0H3.15L4.2 1.8L3.15 3.6H1.05Z" fill="none" stroke="{FILL}" stroke-width=".75"/></pattern>')


def f(x):
    """Короткая запись числа для SVG."""
    return f"{x:.1f}".rstrip("0").rstrip(".")


def poly(points, close=True):
    d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in points)
    return d + ("Z" if close else "")


# ---------------- Сетка-тюль ----------------
def irregular_net(width, height, cell=8.0, seed=3):
    """Шестиугольная сетка со случайно сдвинутыми узлами (как настоящий тюль).
    Сдвиги повторяются с периодом height, поэтому узор бесшовный по вертикали."""
    rnd = random.Random(seed)
    dx, dy = cell * math.sqrt(3) / 2, cell * 0.75
    rows = int(round(height / dy))
    dy = height / rows                       # подгоняем, чтобы ряды ровно уложились в период
    cols = int(width / dx) + 3
    jit = {(c, r): (rnd.uniform(-1.4, 1.4), rnd.uniform(-1.2, 1.2)) for c in range(cols) for r in range(rows)}

    def node(c, r):
        jx, jy = jit[(c % cols, r % rows)]
        return (c * dx + (dx / 2 if r % 2 else 0) + jx - dx, r * dy + jy)

    segs = []
    for r in range(-1, rows + 1):
        for c in range(cols):
            x1, y1 = node(c, r)
            for c2, r2 in ((c + 1, r), (c + (r % 2), r + 1), (c - 1 + (r % 2), r + 1)):
                if 0 <= c2 < cols:
                    x2, y2 = node(c2, r2)
                    segs.append(f"M{f(x1)} {f(y1)}L{f(x2)} {f(y2)}")
    return "".join(segs)




def motif(path_d, cord=2.0):
    """Мотив кружева: плотная подложка + мелкая сетка + толстый шнур по контуру."""
    return (f'<path d="{path_d}" fill="{FILL}" fill-opacity=".38"/>'
            f'<path d="{path_d}" fill="url(#mesh)"/>'
            f'<path d="{path_d}" fill="none" stroke="{CORD}" stroke-width="{cord}" stroke-linejoin="round"/>'
            # тонкая вторая линия внутри контура — как двойной шнур на кружеве
            f'<path d="{path_d}" fill="none" stroke="{HOLE}" stroke-width=".6" stroke-opacity=".7" '
            f'stroke-dasharray="1.2 1.8"/>')


# ---------------- Элементы узора ----------------
def petal(cx, cy, angle, r0, length, width):
    """Лепесток с волнистым кончиком."""
    a = math.radians(angle)
    ux, uy = math.cos(a), math.sin(a)          # вдоль лепестка
    vx, vy = -uy, ux                           # поперёк
    P = lambda t, s: (cx + ux * (r0 + t * length) + vx * s * width, cy + uy * (r0 + t * length) + vy * s * width)
    pts = [P(0, -0.25), P(0.35, -0.55), P(0.7, -0.5)]
    for k in range(5):                         # волнистый край на кончике
        s = -0.5 + k * 0.25
        pts.append(P(0.92 + (0.08 if k % 2 == 0 else 0), s))
    pts += [P(0.7, 0.5), P(0.35, 0.55), P(0, 0.25)]
    return smooth(pts)


def smooth(pts):
    """Плавная замкнутая кривая через точки (сплайн Кэтмулла–Рома → кривые Безье)."""
    n = len(pts)
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}"
    return d + "Z"


def flower(cx, cy, r, petals=6, rot=0):
    out = "".join(motif(petal(cx, cy, rot + i * 360 / petals, r * 0.28, r * 0.78, r * 0.42), 1.8)
                  for i in range(petals))
    # серединка: плотный кружок с дырочками
    out += f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r * .32)}" fill="{FILL}" stroke="{CORD}" stroke-width="1.8"/>'
    for i in range(7):
        a = i * 2 * math.pi / 7
        out += f'<circle cx="{f(cx + math.cos(a) * r * .18)}" cy="{f(cy + math.sin(a) * r * .18)}" r="1.3" fill="{HOLE}"/>'
    return out


def swirl(cx, cy, r, turns=1.25, rot=0, mirror=False):
    """Завиток-«огурец»: спиральная лента, сужающаяся к центру, с бусинами по оси."""
    outer, inner, axis = [], [], []
    steps = 60
    for i in range(steps + 1):
        t = i / steps
        th = math.radians(rot) + (-1 if mirror else 1) * t * turns * 2 * math.pi
        rad = r * (1 - 0.78 * t)
        w = r * 0.24 * (1 - 0.7 * t) + 1.2
        x, y = cx + math.cos(th) * rad, cy + math.sin(th) * rad
        nx, ny = math.cos(th), math.sin(th)
        outer.append((x + nx * w, y + ny * w))
        inner.append((x - nx * w, y - ny * w))
        axis.append((x, y))
    d = poly(outer + inner[::-1])
    beads = "".join(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.25" fill="{HOLE}" stroke="{CORD}" stroke-width=".6"/>'
                    for x, y in axis[2:-4:3])
    return motif(d, 2.0) + beads


def leaf(x, y, length, angle, width=0.32):
    a = math.radians(angle)
    ux, uy, vx, vy = math.cos(a), math.sin(a), -math.sin(a), math.cos(a)
    P = lambda t, s: (x + ux * t * length + vx * s * length * width, y + uy * t * length + vy * s * length * width)
    pts = [P(0, 0), P(0.3, -0.85), P(0.7, -0.7), P(1, 0), P(0.7, 0.7), P(0.3, 0.85)]
    vein = f'<path d="M{f(x)} {f(y)}L{f(x + ux * length * .95)} {f(y + uy * length * .95)}" stroke="{CORD}" stroke-width="1"/>'
    side = "".join(
        f'<path d="M{f(P(t, 0)[0])} {f(P(t, 0)[1])}L{f(P(t + .12, s * .55)[0])} {f(P(t + .12, s * .55)[1])}" stroke="{CORD}" stroke-width=".6"/>'
        for t in (0.25, 0.45, 0.65) for s in (-1, 1))
    return motif(smooth(pts), 1.6) + vein + side


def cord_line(points, w=1.6):
    return f'<path d="{poly(points, False)}" fill="none" stroke="{CORD}" stroke-width="{w}" stroke-linecap="round"/>'


def stem(x1, y1, x2, y2, bend):
    mx, my = (x1 + x2) / 2 + bend, (y1 + y2) / 2
    return f'<path d="M{f(x1)} {f(y1)}Q{f(mx)} {f(my)} {f(x2)} {f(y2)}" fill="none" stroke="{CORD}" stroke-width="1.6"/>'


# ---------------- Кружевная лента для краёв страницы ----------------
def make_side_lace():
    W, H, EDGE, R = 150, 300, 116, 15
    scallops = "".join(f"A{R} {R} 0 0 1 {EDGE} {y + 2 * R}" for y in range(0, H, 2 * R))
    band = f"M0 0H{EDGE}{scallops}H0Z"

    lashes, picots = [], []
    for y0 in range(0, H, 2 * R):
        cy = y0 + R
        for k in range(1, 18):
            a = math.radians(-90 + k * 10)
            x1, y1 = EDGE + math.cos(a) * R, cy + math.sin(a) * R
            ln = 4 + (k * 7 % 5) * 1.6
            lashes.append(f"M{f(x1)} {f(y1)}l{f(math.cos(a) * ln)} {f(math.sin(a) * ln)}")
            if k % 3 == 0:
                picots.append(f'<circle cx="{f(x1)}" cy="{f(y1)}" r="1.7"/>')

    # Мотивы. Те, что пересекают верх/низ кусочка, рисуем дважды (со сдвигом на H),
    # чтобы при повторении узор не обрывался.
    def scene(dy):
        return (stem(30, -40 + dy, 60, 70 + dy, -30) + stem(60, 70 + dy, 40, 175 + dy, 35) +
                stem(40, 175 + dy, 80, 250 + dy, -25) + stem(80, 250 + dy, 30, 340 + dy, 30) +
                leaf(16, 118 + dy, 34, 100) + leaf(84, 196 + dy, 30, -35) +
                leaf(22, 232 + dy, 30, 150) + leaf(98, 30 + dy, 26, -70) + leaf(14, 20 + dy, 24, 60) +
                swirl(96, 128 + dy, 24, 1.2, 20, mirror=True) +
                swirl(40, 166 + dy, 36, 1.35, 200) +
                flower(58, 72 + dy, 46, 7, 15) +
                flower(84, 248 + dy, 30, 6, -10) +
                flower(100, 172 + dy, 12, 5, 30) + flower(18, 270 + dy, 13, 5, 0) +
                swirl(30, 300 + dy, 18, 1.0, 120, mirror=True))

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>{FINE_MESH}<clipPath id="band"><path d="{band}"/></clipPath></defs>
<g clip-path="url(#band)">
  <path d="{irregular_net(W, H)}" stroke="{NET}" stroke-width=".8" fill="none"/>
  {scene(0)}{scene(-H)}{scene(H)}
</g>
<path d="M{EDGE} 0{scallops}" fill="none" stroke="{CORD}" stroke-width="2.2"/>
<path d="{"".join(lashes)}" stroke="{CORD}" stroke-width=".6" stroke-linecap="round"/>
<g fill="{CORD}">{"".join(picots)}</g>
<path d="M5 0V{H}M10 0V{H}" stroke="{CORD}" stroke-width="1.2"/>
{"".join(f'<circle cx="7.5" cy="{y}" r="1.8" fill="{CORD}"/>' for y in range(5, H, 10))}
</svg>'''
    (CSS / f"lace{SUFFIX}.svg").write_text(svg, encoding="utf-8")


# ---------------- Кружевной медальон вокруг названия ----------------
def make_logo_lace():
    W, H = 440, 120
    cx, cy = W / 2, H / 2
    RX, RY = 186, 36            # внутренний овал (место для текста)
    BAND = 20                   # ширина кружевного кольца
    n = 34                      # число фестонов

    def ell(rx, ry, k, total):
        a = 2 * math.pi * k / total
        return cx + math.cos(a) * rx, cy + math.sin(a) * ry

    # Внешний край — фестоны, полукружия наружу
    outer = []
    for k in range(n * 6):
        a = 2 * math.pi * k / (n * 6)
        bump = abs(math.sin(math.pi * (k % 6) / 6)) * 6
        outer.append((cx + math.cos(a) * (RX + BAND + bump), cy + math.sin(a) * (RY + BAND * .55 + bump * .5)))
    inner = [ell(RX, RY, k, 120) for k in range(120)]
    ring = poly(outer) + poly(inner[::-1])

    lashes = []
    for k in range(n * 6):
        if k % 6 in (2, 3, 4):
            a = 2 * math.pi * k / (n * 6)
            x, y = outer[k]
            lashes.append(f"M{f(x)} {f(y)}l{f(math.cos(a) * 5)} {f(math.sin(a) * 4)}")

    # Цветы и завитки по кольцу
    # Цветы и завитки плывут по кругу вдоль овала: <animateMotion> двигает каждый
    # мотив по одной и той же траектории, но с разным стартом — получается хоровод.
    erx, ery = RX + BAND * .5, RY + BAND * .3
    track = f"M{f(cx + erx)} {f(cy)}A{f(erx)} {f(ery)} 0 1 1 {f(cx - erx)} {f(cy)}A{f(erx)} {f(ery)} 0 1 1 {f(cx + erx)} {f(cy)}"
    DUR, COUNT = 48, 16
    deco = ""
    for k, (sz, kind) in enumerate([(15, "f"), (10, "s"), (12, "f"), (10, "s")] * 4):
        shape = flower(0, 0, sz, 5, k * 20) if kind == "f" else swirl(0, 0, sz, 1.0, k * 40, mirror=k % 2 == 0)
        spin = (f'<animateTransform attributeName="transform" type="rotate" from="0" to="{360 if k % 2 else -360}" '
                f'dur="{12 + k % 5 * 3}s" repeatCount="indefinite"/>')
        deco += (f'<g><animateMotion dur="{DUR}s" begin="-{f(DUR * k / COUNT)}s" repeatCount="indefinite" path="{track}"/>'
                 f'<g>{spin}{shape}</g></g>')

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>{FINE_MESH}<clipPath id="ring"><path d="{ring}" clip-rule="evenodd"/></clipPath></defs>
<ellipse cx="{cx}" cy="{cy}" rx="{RX}" ry="{RY}" fill="{PAPER}"/>
<g clip-path="url(#ring)"><path d="{irregular_net(W, H, 6.5, 9)}" stroke="{NET}" stroke-width=".7" fill="none"/></g>
<path d="{ring}" fill="none" stroke="{CORD}" stroke-width="1.6" fill-rule="evenodd"/>
<path d="{"".join(lashes)}" stroke="{CORD}" stroke-width=".55" stroke-linecap="round"/>
{deco}
<ellipse cx="{cx}" cy="{cy}" rx="{RX - 5}" ry="{RY - 4}" fill="none" stroke="{FILL}" stroke-width=".8" stroke-dasharray="1.5 3"/>
</svg>'''
    (CSS / f"lace-logo{SUFFIX}.svg").write_text(svg, encoding="utf-8")


# ---------------- Фон: круглый поднос, вилка и нож ----------------
def make_tray():
    c = TRAY
    cx, cy, R = 150, 135, 78
    beads = "".join(
        f'<circle cx="{f(cx + math.cos(a) * (R - 7))}" cy="{f(cy + math.sin(a) * (R - 7))}" r="1.4" fill="{c}"/>'
        for a in (i * 2 * math.pi / 48 for i in range(48)))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="300" height="270" viewBox="0 0 300 270">
<g fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="{cx}" cy="{cy}" r="{R}"/>
  <circle cx="{cx}" cy="{cy}" r="{R - 14}"/>
  <circle cx="{cx}" cy="{cy}" r="{R - 34}" stroke-dasharray="2 5"/>
  <path d="M{cx - 20} {cy}a20 20 0 0 1 40 0" stroke-width="1.4"/>
  <!-- вилка слева -->
  <path d="M38 80V108C38 118 52 118 52 108V80M43 80V104M47 80V104"/>
  <path d="M45 118V190" stroke-width="5"/>
  <!-- нож справа -->
  <path d="M256 190V120C256 100 260 86 268 76C268 98 266 110 264 122V190" />
  <path d="M260 132V190" stroke-width="5"/>
</g>
{beads}
</svg>'''
    (CSS / f"tray{SUFFIX}.svg").write_text(svg, encoding="utf-8")


SUFFIX = ""

if __name__ == "__main__":
    for SUFFIX in PALETTES:          # "" — светлая тема, "-dark" — тёмная
        use_palette(SUFFIX)
        make_side_lace()
        make_logo_lace()
        make_tray()
    print("Готово: css/lace(-dark).svg, css/lace-logo(-dark).svg, css/tray(-dark).svg")
