"""
Сборщик рецептов из интернета.

Берёт открытый набор русских рецептов (собран с сайта vkuso.ru):
    https://github.com/chipslays/russian-recipes-parser
чистит их и сохраняет частями в js/data/web-N.js — сайт читает эти файлы.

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
    category = raw.get("category") or "Разное"
    if not title:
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

    # Берём все рецепты, где есть хотя бы 2 ингредиента и 1 шаг
    if len(ingredients) < 2 or not steps:
        return None

    # Порции: в названии группы ингредиентов бывает «Ингредиенты на 6 порции»
    groups = " ".join(g.get("name") or "" for g in raw.get("ingredients") or [])
    found = re.search(r"на (\d+) порц", groups)
    servings = int(found.group(1)) if found and 0 < int(found.group(1)) <= 40 else None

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
        "n": servings,                                         # на сколько порций (None — неизвестно)
        "ds": clean(raw.get("description"))[:260] or None,   # короткое описание
        "tip": clean(raw.get("note"))[:320] or None,          # совет автора
    }


FIRST = 800    # рецептов в первом файле: он грузится сразу
CHUNK = 2500   # рецептов в остальных файлах: они догружаются в фоне


def quality(r):
    """Чем подробнее рецепт, тем раньше он окажется (первый файл — лучшие рецепты)."""
    text = sum(len(x) for x in r["s"])
    return (r["m"] is not None) + min(len(r["s"]), 8) / 4 + min(text, 1500) / 500 + (r["n"] is not None)


def main():
    source_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/rrp")
    files = sorted(glob.glob(str(source_dir / "storage/recipes/*/*.json")))
    print(f"Найдено файлов: {len(files)}")

    recipes, seen_titles = [], set()
    for path in files:
        try:
            raw = json.loads(Path(path).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        recipe = convert(raw)
        if not recipe or recipe["t"].lower() in seen_titles:   # убираем повторы
            continue
        seen_titles.add(recipe["t"].lower())
        recipes.append(recipe)

    random.seed(7)  # одинаковый результат при каждом запуске
    random.shuffle(recipes)
    recipes.sort(key=quality, reverse=True)
    # Внутри каждой части перемешиваем, чтобы категории шли вперемешку
    # Первая часть маленькая — чтобы сайт открылся быстро
    chunks = [recipes[:FIRST]] + [recipes[i:i + CHUNK] for i in range(FIRST, len(recipes), CHUNK)]

    out_dir = Path(__file__).resolve().parent.parent / "js" / "data"
    out_dir.mkdir(exist_ok=True)
    for old in out_dir.glob("web-*.js"):
        old.unlink()
    n = 0
    for k, chunk in enumerate(chunks, 1):
        random.shuffle(chunk)
        for recipe in chunk:
            recipe["id"] = f"w{n}"
            n += 1
            # Укорачиваем ссылки: общее начало адреса сайт допишет сам
            recipe["u"] = recipe["u"].replace(SITE, "")
            recipe["p"] = recipe["p"].replace(PHOTOS, "")
        body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in chunk)
        path = out_dir / f"web-{k}.js"
        path.write_text(f"// Часть {k} из {len(chunks)}. Создано scripts/build_recipes.py\naddWebRecipes([\n{body}\n]);\n",
                        encoding="utf-8")
        print(f"  {path.name}: {len(chunk)} рецептов, {path.stat().st_size // 1024} КБ")

    (out_dir / "manifest.js").write_text(
        "// Сколько частей с рецептами и сколько рецептов всего\n"
        f"const WEB_CHUNKS = {len(chunks)};\nconst WEB_TOTAL = {len(recipes)};\n", encoding="utf-8")
    old = out_dir.parent / "data-web.js"
    if old.exists():
        old.unlink()
    print(f"Всего рецептов: {len(recipes)}")


if __name__ == "__main__":
    main()
