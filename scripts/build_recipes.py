"""
Сборщик рецептов из интернета.

Берёт открытый набор русских рецептов (собран с сайта vkuso.ru):
    https://github.com/chipslays/russian-recipes-parser
отбирает лучшие, чистит и сохраняет в js/data-web.js — сайт читает этот файл.

Запуск:
    git clone --depth 1 https://github.com/chipslays/russian-recipes-parser /tmp/rrp
    python3 scripts/build_recipes.py /tmp/rrp
"""
import glob
import html
import json
import random
import re
import sys
from pathlib import Path

# Сколько рецептов брать из каждой категории (всего ~2000)
QUOTA = {
    "Вторые блюда": 1400, "Выпечка": 900, "Салаты": 600, "Закуски": 500,
    "Десерты": 450, "Супы": 400, "Напитки": 60, "Соусы": 50,
}

# Правила выбора рисунка: (слова в названии, вид рисунка). Проверяются по порядку.
PIC_RULES = [
    (r"блин|оладь|оладуш|панкейк|сырник", "pancakes"),
    (r"пельмен|вареник|манты|хинкал|равиол", "dumplings"),
    (r"пицц", "pizza"),
    (r"торт(?!иль)|чизкейк|тирамису|рулет бисквит", "cake"),
    (r"печень|пряник|крекер|макарун", "cookies"),
    (r"кекс|маффин|капкейк", "muffin"),
    (r"хлеб|булоч|батон|багет|лепешк|лаваш|бриош|чиабат", "bread"),
    (r"пирог|пирож|шарлотк|тарт|киш|штрудел|галет|ватрушк|расстега|кулебяк", "pie"),
    (r"бутерброд|тост|сэндвич|брускет|канапе|тартин|бургер|шаурм", "sandwich"),
    (r"макарон|паст[аы]|спагетти|лапш|фетучин|лазань|феттуч", "pasta"),
    (r"плов|рис|гречк|каша|ризотто|перлов|булгур|кус-кус|пшен|овсян", "grain"),
    (r"омлет|яичниц|фриттат|шакшук|яйц", "eggs"),
    (r"рыб|лосос|семг|форел|скумбри|треск|минта|сельд|горбуш|тилапи|судак|карп|щук|кревет|кальмар|миди|тунец|хек|окун|морепрод", "fish"),
    (r"куриц|курин|цыпл|индей|утк|окорочок|крыл|бедр|грудк", "chicken"),
    (r"котлет|тефтел|фрикадел|биточ|зраз", "cutlets"),
    (r"говяд|свин|мяс|стейк|баран|телят|отбивн|шашлык|ребр|печен|гуляш|бефстроган|буженин|фарш", "meat"),
    (r"картоф|картош|драник", "potato"),
]
CATEGORY_PIC = {
    "Супы": "soup", "Салаты": "salad", "Соусы": "sauce", "Напитки": "drink",
    "Десерты": "parfait", "Выпечка": "pie", "Закуски": "sandwich", "Вторые блюда": "veg",
}


def choose_picture(title, category):
    t = title.lower()
    if category == "Напитки":
        return "drink"
    if category in ("Супы", "Салаты", "Соусы"):
        return CATEGORY_PIC[category]
    for pattern, pic in PIC_RULES:
        if re.search(pattern, t):
            return pic
    return CATEGORY_PIC.get(category, "veg")


SITE = "https://vkuso.ru/recipe/"
PHOTOS = "https://st.vkuso.ru/data/cache/thumb/"


def parse_minutes(text):
    """'1 час 20 минут' → 80"""
    if not text:
        return None
    hours = re.search(r"(\d+)\s*час", text)
    mins = re.search(r"(\d+)\s*мин", text)
    total = (int(hours.group(1)) * 60 if hours else 0) + (int(mins.group(1)) if mins else 0)
    return total or None


def difficulty(raw, steps):
    """Три уровня: лёгкий / средний / сложный.
    Источник даёт «Низкая/Средняя/Высокая», но «Высокая» встречается редко,
    поэтому длинные рецепты средней сложности тоже считаем сложными."""
    level = raw.get("difficulty")
    minutes = parse_minutes(raw.get("cooktime")) or 0
    if level == "Высокая" or (level == "Средняя" and (len(steps) >= 10 or minutes >= 120)):
        return "hard"
    if level == "Средняя" or len(steps) >= 9 or minutes >= 90:
        return "medium"
    return "easy"


def clean(text):
    text = html.unescape(text or "")
    return re.sub(r"\s+", " ", text).strip()


def convert(raw):
    """Переводим рецепт из формата набора в компактный формат сайта."""
    title = clean(raw.get("title"))
    category = raw.get("category")
    if not title or category not in QUOTA:
        return None

    ingredients = []
    for group in raw.get("ingredients") or []:
        for item in group.get("list") or []:
            name = clean(item.get("name"))
            if not name:
                continue
            amount = " ".join(x for x in (clean(item.get("value")), clean(item.get("type"))) if x)
            note = clean(item.get("notes")).strip("() ")
            if note:
                amount = f"{amount} ({note})" if amount else note
            ingredients.append([name, amount])

    steps = [clean(s.get("text")) for s in raw.get("instruction") or []]
    steps = [s for s in steps if len(s) > 5]

    # Берём только подробные рецепты: от 3 шагов и от 350 символов текста
    total = sum(len(s) for s in steps)
    if not (3 <= len(ingredients) <= 18 and 3 <= len(steps) <= 16):
        return None
    if not (350 <= total <= 3500):
        return None

    poster = raw.get("poster") or ""
    return {
        "t": title,
        "c": category,
        "k": clean(raw.get("cuisine")) or None,
        "m": parse_minutes(raw.get("cooktime")),
        "i": ingredients,
        "s": steps,
        "u": raw.get("source") or "",
        "p": poster if poster.startswith("https://") else "",
        "pic": choose_picture(title, category),
        "d": difficulty(raw, steps),
        "ds": clean(raw.get("description"))[:260] or None,   # короткое описание
        "tip": clean(raw.get("note"))[:320] or None,          # совет автора
    }


def main():
    source_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/rrp")
    files = sorted(glob.glob(str(source_dir / "storage/recipes/*/*.json")))
    print(f"Найдено файлов: {len(files)}")

    by_category = {c: [] for c in QUOTA}
    seen_titles = set()
    for path in files:
        try:
            raw = json.loads(Path(path).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        recipe = convert(raw)
        if not recipe:
            continue
        key = recipe["t"].lower()
        if key in seen_titles:  # убираем повторы
            continue
        seen_titles.add(key)
        by_category[recipe["c"]].append(recipe)

    random.seed(7)  # одинаковый результат при каждом запуске
    chosen = []
    for category, limit in QUOTA.items():
        items = by_category[category]
        # Сначала рецепты с указанным временем и самыми подробными шагами
        items.sort(key=lambda r: (r["m"] is None, -min(len(r["s"]), 8), random.random()))
        chosen.extend(items[:limit])
        print(f"  {category}: {min(limit, len(items))} из {len(items)}")

    random.shuffle(chosen)
    for n, recipe in enumerate(chosen):
        recipe["id"] = f"w{n}"
        # Укорачиваем ссылки: общее начало адреса сайт допишет сам (экономия ~400 КБ)
        recipe["u"] = recipe["u"].replace(SITE, "")
        recipe["p"] = recipe["p"].replace(PHOTOS, "")

    out = Path(__file__).resolve().parent.parent / "js" / "data-web.js"
    body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in chosen)
    out.write_text(
        "// Рецепты из интернета (vkuso.ru, открытый набор chipslays/russian-recipes-parser).\n"
        "// Файл создан автоматически скриптом scripts/build_recipes.py — руками не править.\n"
        f"const WEB_RECIPES = [\n{body}\n];\n",
        encoding="utf-8",
    )
    print(f"Сохранено {len(chosen)} рецептов в {out} ({out.stat().st_size // 1024} КБ)")


if __name__ == "__main__":
    main()
