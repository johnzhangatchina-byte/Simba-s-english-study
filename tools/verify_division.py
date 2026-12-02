#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verify (and optionally build) data/division-lessons.json for the grade-3 division course."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
JSON_PATH = ROOT / "data" / "division-lessons.json"

MNEMONICS = {
    "leading": "够除看一位，不够看两位；商写在哪位，对齐最右边。",
    "middleZero": "这位不够除，先商0占位，再和下一位合起来除。",
    "trailingZero": "后面还有0，0除还是0，商的位数不能少。",
    "check": "先看商的位数，再查中间和末尾有没有漏写0；验算：商×除数+余数=被除数。",
}


def classify(dividend: int, divisor: int) -> dict:
    q, r = divmod(dividend, divisor)
    dstr = str(dividend)
    first = int(dstr[0])
    leading_short = first < divisor
    qstr = str(q)
    mid_zero = (len(qstr) >= 3 and "0" in qstr[1:-1])
    end_zero = qstr.endswith("0")
    return {
        "quotient": q,
        "remainder": r,
        "leading_short": leading_short,
        "mid_zero": mid_zero,
        "end_zero": end_zero,
        "qstr": qstr,
    }


def item(typ, dividend, divisor, *, ask_remainder=None, kind=None, **extra):
    info = classify(dividend, divisor)
    if ask_remainder is None:
        ask_remainder = info["remainder"] > 0
    rec = {
        "type": typ,
        "dividend": dividend,
        "divisor": divisor,
        "quotient": info["quotient"],
        "remainder": info["remainder"],
        "askRemainder": bool(ask_remainder),
        "kind": kind or "practice",
    }
    rec.update(extra)
    return rec


def lesson(day, title, focus, focus_label, mnemonic_key, explain_steps, items, example=None, explain_title=None):
    out = {
        "id": f"day-{day:02d}",
        "day": day,
        "title": title,
        "focus": focus,
        "focusLabel": focus_label,
        "mnemonicKey": mnemonic_key,
        "mnemonic": MNEMONICS[mnemonic_key],
        "explainTitle": explain_title or "今天怎么算",
        "explainSteps": explain_steps,
        "items": [],
    }
    if example:
        out["example"] = example
    for i, it in enumerate(items, 1):
        rec = dict(it)
        rec["id"] = f"d{day:02d}-{i:02d}"
        out["items"].append(rec)
    return out


def build():
    lessons = []

    lessons.append(lesson(
        1,
        "热身：表内除法和简单竖式",
        "warmup",
        "表内除法 · 首位够除",
        "leading",
        [
            "除法是把一个数平均分成几份，或者看看里面有几个几。",
            "表内除法可以想乘法口诀：三六十八，所以 18÷6=3。",
            "做竖式时，从最高位看起。如果首位够除，商就写在这一位的上面。",
            "用「商×除数」写在下面，对齐相减，再把下一位拉下来继续除。",
            "如果最后还有剩，而且比除数小，那就是余数。验算：商×除数+余数=被除数。",
        ],
        [
            item("oral", 24, 6, ask_remainder=False, kind="table"),
            item("oral", 35, 7, ask_remainder=False, kind="table"),
            item("oral", 48, 8, ask_remainder=False, kind="table"),
            item("oral", 63, 9, ask_remainder=False, kind="table"),
            item("oral", 56, 7, ask_remainder=False, kind="table"),
            item("oral", 45, 5, ask_remainder=False, kind="table"),
            item("oral", 36, 4, ask_remainder=False, kind="table"),
            item("oral", 72, 8, ask_remainder=False, kind="table"),
            item("oral", 17, 5, ask_remainder=True, kind="table"),
            item("oral", 29, 6, ask_remainder=True, kind="table"),
            item("vertical", 246, 2, ask_remainder=False, kind="leading-enough"),
            item("vertical", 369, 3, ask_remainder=False, kind="leading-enough"),
            item("vertical", 848, 4, ask_remainder=False, kind="leading-enough"),
            item("vertical", 639, 3, ask_remainder=False, kind="leading-enough"),
            item("vertical", 487, 4, ask_remainder=True, kind="leading-enough"),
        ],
        example={"dividend": 246, "divisor": 2},
        explain_title="先复习表内除法，再试简单竖式",
    ))

    lessons.append(lesson(
        2,
        "首位不够除：三位数（没有余数）",
        "leading-short",
        "首位不够除 · 三位数整除",
        "leading",
        [
            "先看被除数的最高位。如果它比除数小，就不够除。",
            "这时要看前两位，用前两位去除。",
            "第一位商要写在这前两位的最右边上面，不要写到左边去。",
            "乘一乘、减一减，再把下一位拉下来，继续除到结束。",
            "今天的题都能除尽，余数是 0。做完用乘法验算一遍。",
        ],
        [
            item("oral", 108, 6, kind="leading-short"),
            item("oral", 124, 4, kind="leading-short"),
            item("oral", 132, 6, kind="leading-short"),
            item("oral", 144, 8, kind="leading-short"),
            item("oral", 156, 6, kind="leading-short"),
            item("oral", 168, 8, kind="leading-short"),
            item("vertical", 184, 8, kind="leading-short"),
            item("vertical", 196, 7, kind="leading-short"),
            item("vertical", 217, 7, kind="leading-short"),
            item("vertical", 245, 7, kind="leading-short"),
            item("vertical", 256, 8, kind="leading-short"),
            item("vertical", 273, 7, kind="leading-short"),
            item("vertical", 284, 4, kind="leading-short"),
            item("vertical", 325, 5, kind="leading-short"),
            item("vertical", 368, 8, kind="leading-short"),
        ],
        example={"dividend": 132, "divisor": 6},
    ))

    lessons.append(lesson(
        3,
        "首位不够除：三位数（有余数）",
        "leading-short-rem",
        "首位不够除 · 三位数有余数",
        "leading",
        [
            "方法和昨天一样：首位不够除，就看前两位；商写在前两位的最右边上面。",
            "一直除到个位。如果最后剩下的数比除数小，它就是余数。",
            "余数一定要比除数小，否则还可以再商 1。",
            "写答案时，商和余数都要写清楚。",
            "验算：商×除数+余数=被除数。",
        ],
        [
            item("oral", 132, 5, ask_remainder=True, kind="leading-short"),
            item("oral", 145, 6, ask_remainder=True, kind="leading-short"),
            item("oral", 158, 7, ask_remainder=True, kind="leading-short"),
            item("oral", 173, 6, ask_remainder=True, kind="leading-short"),
            item("oral", 185, 7, ask_remainder=True, kind="leading-short"),
            item("oral", 194, 6, ask_remainder=True, kind="leading-short"),
            item("vertical", 215, 8, ask_remainder=True, kind="leading-short"),
            item("vertical", 237, 8, ask_remainder=True, kind="leading-short"),
            item("vertical", 251, 6, ask_remainder=True, kind="leading-short"),
            item("vertical", 268, 9, ask_remainder=True, kind="leading-short"),
            item("vertical", 314, 6, ask_remainder=True, kind="leading-short"),
            item("vertical", 347, 8, ask_remainder=True, kind="leading-short"),
            item("vertical", 359, 6, ask_remainder=True, kind="leading-short"),
            item("vertical", 127, 4, ask_remainder=True, kind="leading-short"),
            item("vertical", 238, 5, ask_remainder=True, kind="leading-short"),
        ],
        example={"dividend": 132, "divisor": 5},
    ))

    lessons.append(lesson(
        4,
        "首位不够除：四位数",
        "leading-short-4",
        "首位不够除 · 四位数",
        "leading",
        [
            "四位数也一样：先看最高位，不够除就看前两位。",
            "第一位商写在前两位的最右边上面，所以今天的商一般是三位数。",
            "一位一位往下除，不要跳位，也不要少写一位。",
            "有的题能除尽，有的题有余数。余数要比除数小。",
            "算完用「商×除数+余数」验算。",
        ],
        [
            item("oral", 1344, 6, kind="leading-short"),
            item("oral", 1568, 8, kind="leading-short"),
            item("oral", 1458, 6, kind="leading-short"),
            item("oral", 1848, 8, kind="leading-short"),
            item("vertical", 2177, 7, kind="leading-short"),
            item("vertical", 2568, 8, kind="leading-short"),
            item("vertical", 1638, 6, kind="leading-short"),
            item("vertical", 2856, 8, kind="leading-short"),
            item("vertical", 1248, 4, kind="leading-short"),
            item("vertical", 1575, 7, kind="leading-short"),
            item("oral", 1324, 5, ask_remainder=True, kind="leading-short"),
            item("vertical", 1459, 6, ask_remainder=True, kind="leading-short"),
            item("vertical", 2179, 7, ask_remainder=True, kind="leading-short"),
            item("vertical", 1849, 7, ask_remainder=True, kind="leading-short"),
        ],
        example={"dividend": 1344, "divisor": 6},
    ))

    lessons.append(lesson(
        5,
        "商的中间带零：三位数",
        "mid-zero",
        "商中间有0 · 三位数",
        "middleZero",
        [
            "先按平常的方法除。除完一位，把下一位拉下来。",
            "如果拉下来以后，这个数比除数小，这一位不够除。",
            "不够除时，要先商 0 占位，不能空着，也不能把这一位丢掉。",
            "再把下一位拉下来，合在一起继续除。",
            "例如 812÷4：8÷4=2，拉下 1 不够除，先商 0，再拉下 2，12÷4=3，商是 203，不是 23。",
        ],
        [
            item("oral", 606, 3, kind="mid-zero"),
            item("oral", 808, 4, kind="mid-zero"),
            item("oral", 812, 4, kind="mid-zero"),
            item("oral", 816, 4, kind="mid-zero"),
            item("oral", 909, 3, kind="mid-zero"),
            item("oral", 515, 5, kind="mid-zero"),
            item("vertical", 412, 4, kind="mid-zero"),
            item("vertical", 618, 6, kind="mid-zero"),
            item("vertical", 721, 7, kind="mid-zero"),
            item("vertical", 824, 8, kind="mid-zero"),
            item("vertical", 927, 9, kind="mid-zero"),
            item("vertical", 424, 4, kind="mid-zero"),
            item("vertical", 707, 7, kind="mid-zero"),
            item("vertical", 818, 4, ask_remainder=True, kind="mid-zero"),
            item("vertical", 613, 6, ask_remainder=True, kind="mid-zero"),
        ],
        example={"dividend": 812, "divisor": 4},
    ))

    lessons.append(lesson(
        6,
        "商的中间带零：四位数",
        "mid-zero-4",
        "商中间有0 · 四位数",
        "middleZero",
        [
            "四位数同样可能在中间商 0。",
            "有的题首位不够除，先看前两位；后面某一位又不够除，就要商 0 占位。",
            "例如 2408÷4：前两位 24÷4=6，拉下 0 不够除，先商 0，再拉下 8，8÷4=2，商是 602，不是 62。",
            "中间的 0 是占位的，丢掉就会少一位。",
            "算完数一数商有几位，再用乘法验算。",
        ],
        [
            item("oral", 2408, 4, kind="mid-zero"),
            item("oral", 3606, 6, kind="mid-zero"),
            item("oral", 4808, 8, kind="mid-zero"),
            item("oral", 2412, 4, kind="mid-zero"),
            item("vertical", 1608, 4, kind="mid-zero"),
            item("vertical", 3216, 8, kind="mid-zero"),
            item("vertical", 1604, 4, kind="mid-zero"),
            item("vertical", 3612, 6, kind="mid-zero"),
            item("vertical", 4816, 8, kind="mid-zero"),
            item("vertical", 1212, 3, kind="mid-zero"),
            item("vertical", 2424, 4, kind="mid-zero"),
            item("vertical", 3636, 6, kind="mid-zero"),
            item("vertical", 2409, 4, ask_remainder=True, kind="mid-zero"),
            item("vertical", 1610, 4, ask_remainder=True, kind="mid-zero"),
        ],
        example={"dividend": 2408, "divisor": 4},
    ))

    lessons.append(lesson(
        7,
        "商的末尾带零：三位数",
        "end-zero",
        "商末尾有0 · 三位数",
        "trailingZero",
        [
            "有的被除数末尾是 0，除完前面以后，把 0 拉下来。",
            "0 除以任何不是 0 的数都还是 0，所以这一位要商 0。",
            "有时最后拉下来的数不是 0，但比除数小，这一位也要商 0，剩下的是余数。",
            "例如 560÷7：56÷7=8，拉下 0，商 0，商是 80，不是 8。",
            "商的位数不能少，末尾的 0 不能丢掉。",
        ],
        [
            item("oral", 560, 7, kind="end-zero"),
            item("oral", 320, 4, kind="end-zero"),
            item("oral", 240, 3, kind="end-zero"),
            item("oral", 630, 7, kind="end-zero"),
            item("oral", 420, 6, kind="end-zero"),
            item("oral", 360, 4, kind="end-zero"),
            item("vertical", 810, 9, kind="end-zero"),
            item("vertical", 480, 6, kind="end-zero"),
            item("vertical", 350, 5, kind="end-zero"),
            item("vertical", 640, 8, kind="end-zero"),
            item("vertical", 270, 3, kind="end-zero"),
            item("vertical", 560, 8, kind="end-zero"),
            item("vertical", 561, 7, ask_remainder=True, kind="end-zero"),
            item("vertical", 481, 6, ask_remainder=True, kind="end-zero"),
        ],
        example={"dividend": 560, "divisor": 7},
    ))

    lessons.append(lesson(
        8,
        "商的末尾带零：四位数",
        "end-zero-4",
        "商末尾有0 · 四位数",
        "trailingZero",
        [
            "四位数也可能商的末尾有 0，有时还有两个 0，比如 1500÷5=300。",
            "每拉下一位 0，就要在商的这一位写 0，不能一次少写。",
            "先确定商有几位，再一位一位除。",
            "末尾有余数时，如果这一位不够除，仍然要先商 0，再写下余数。",
            "验算时看一看：商×除数+余数是不是等于被除数。",
        ],
        [
            item("oral", 1500, 5, kind="end-zero"),
            item("oral", 2400, 8, kind="end-zero"),
            item("oral", 1600, 4, kind="end-zero"),
            item("oral", 2100, 7, kind="end-zero"),
            item("oral", 1800, 6, kind="end-zero"),
            item("vertical", 2700, 9, kind="end-zero"),
            item("vertical", 1200, 4, kind="end-zero"),
            item("vertical", 3600, 6, kind="end-zero"),
            item("vertical", 1360, 8, kind="end-zero"),
            item("vertical", 2170, 7, kind="end-zero"),
            item("vertical", 1540, 7, kind="end-zero"),
            item("vertical", 1502, 5, ask_remainder=True, kind="end-zero"),
            item("vertical", 2171, 7, ask_remainder=True, kind="end-zero"),
            item("vertical", 1361, 8, ask_remainder=True, kind="end-zero"),
        ],
        example={"dividend": 1500, "divisor": 5},
    ))

    lessons.append(lesson(
        9,
        "综合练习：三种难点混合",
        "mixed",
        "混合练习 · 三种难点",
        "check",
        [
            "今天三种情况都会出现，先想一想这题属于哪一种。",
            "首位不够除：够除看一位，不够看两位；商要对齐最右边。",
            "中间不够除：先商 0 占位，再和下一位合起来除。",
            "末尾还有 0，或最后一位不够除：末尾也要商 0，位数不能少。",
            "每题算完都验算：商×除数+余数=被除数。",
        ],
        [
            item("oral", 54, 9, ask_remainder=False, kind="table"),
            item("oral", 184, 8, kind="leading-short"),
            item("oral", 173, 6, ask_remainder=True, kind="leading-short"),
            item("oral", 824, 8, kind="mid-zero"),
            item("oral", 707, 7, kind="mid-zero"),
            item("oral", 630, 7, kind="end-zero"),
            item("oral", 1800, 6, kind="end-zero"),
            item("vertical", 256, 8, kind="leading-short"),
            item("vertical", 251, 6, ask_remainder=True, kind="leading-short"),
            item("vertical", 1608, 4, kind="mid-zero"),
            item("vertical", 424, 4, kind="mid-zero"),
            item("vertical", 480, 6, kind="end-zero"),
            item("vertical", 1540, 7, kind="end-zero"),
            item("vertical", 1459, 6, ask_remainder=True, kind="leading-short"),
            item("oral", 1212, 3, kind="mid-zero"),
        ],
        example={"dividend": 812, "divisor": 4},
    ))

    lessons.append(lesson(
        10,
        "挑战日：综合自查（找出漏写的0）",
        "challenge",
        "综合挑战 · 自查漏写的0",
        "check",
        [
            "先估计商有几位：被除数有几位、首位够不够除，决定商是几位数。",
            "再检查中间和末尾：哪一位不够除，就必须写 0，不能丢掉。",
            "有人会把 812÷4 写成 23，漏掉了中间的 0。正确商是 203。",
            "看别人的答案时，先问「对不对」，不对再写出正确的商和余数。",
            "最后用「商×除数+余数=被除数」做自查。",
        ],
        [
            item("spot", 812, 4, kind="spot-mid", wrongQuotient=23, wrongRemainder=0,
                 wrongNote="有人把商写成了 23，漏掉了中间的 0。"),
            item("spot", 2408, 4, kind="spot-mid", wrongQuotient=62, wrongRemainder=0,
                 wrongNote="有人把商写成了 62，漏掉了中间的 0。"),
            item("spot", 560, 7, kind="spot-end", wrongQuotient=8, wrongRemainder=0,
                 wrongNote="有人把商写成了 8，漏掉了末尾的 0。"),
            item("spot", 1500, 5, kind="spot-end", wrongQuotient=30, wrongRemainder=0,
                 wrongNote="有人把商写成了 30，少写了一个 0。正确商是 300。"),
            item("spot", 606, 3, kind="spot-mid", wrongQuotient=22, wrongRemainder=0,
                 wrongNote="有人把商写成了 22，漏掉了中间的 0。"),
            item("spot", 368, 8, kind="spot-ok", wrongQuotient=46, wrongRemainder=0,
                 wrongNote="这个商是对的：368÷8=46。", isCorrectShown=True),
            item("vertical", 3612, 6, kind="mid-zero"),
            item("vertical", 561, 7, ask_remainder=True, kind="end-zero"),
            item("oral", 927, 9, kind="mid-zero"),
            item("vertical", 2856, 8, kind="leading-short"),
            item("oral", 2400, 8, kind="end-zero"),
            item("vertical", 613, 6, ask_remainder=True, kind="mid-zero"),
            item("oral", 238, 5, ask_remainder=True, kind="leading-short"),
            item("oral", 1604, 4, kind="mid-zero"),
            item("vertical", 4035, 5, kind="mid-zero"),
        ],
        example={"dividend": 812, "divisor": 4},
        explain_title="综合自查：别让 0 溜走",
    ))

    data = {
        "title": "数学·除法专项",
        "subtitle": "三年级 · 除数是一位数的除法",
        "audience": "给辛巴的十天小课程",
        "version": 1,
        "progressKey": "simba-division-progress-v1",
        "mnemonics": MNEMONICS,
        "lessons": lessons,
    }
    return data


def verify(data: dict) -> list[str]:
    errors = []
    lessons = data.get("lessons") or []
    if len(lessons) != 10:
        errors.append(f"expected 10 lessons, got {len(lessons)}")

    seen_ids = set()
    kinds_by_day = {}

    for i, les in enumerate(lessons, 1):
        day = les.get("day")
        if day != i:
            errors.append(f"lesson index {i} has day={day}")
        items = les.get("items") or []
        n = len(items)
        if n < 12 or n > 15:
            errors.append(f"day {day} has {n} items (need 12–15)")
        if not les.get("explainSteps"):
            errors.append(f"day {day} missing explainSteps")
        if not les.get("mnemonic"):
            errors.append(f"day {day} missing mnemonic")

        kinds_by_day[day] = set()
        for it in items:
            iid = it.get("id")
            if not iid:
                errors.append(f"day {day} item missing id")
            elif iid in seen_ids:
                errors.append(f"duplicate item id {iid}")
            else:
                seen_ids.add(iid)

            a, b = it.get("dividend"), it.get("divisor")
            if not isinstance(a, int) or not isinstance(b, int):
                errors.append(f"{iid}: dividend/divisor not int")
                continue
            if b < 2 or b > 9:
                errors.append(f"{iid}: divisor {b} not in 2–9")
            if a <= 0:
                errors.append(f"{iid}: dividend must be positive")

            q_exp, r_exp = divmod(a, b)
            if it.get("quotient") != q_exp or it.get("remainder") != r_exp:
                errors.append(
                    f"{iid}: stored {a}÷{b}={it.get('quotient')} R{it.get('remainder')}, "
                    f"correct is {q_exp} R{r_exp}"
                )
            if r_exp >= b:
                errors.append(f"{iid}: remainder {r_exp} >= divisor {b}")

            typ = it.get("type")
            if typ not in ("oral", "vertical", "spot"):
                errors.append(f"{iid}: bad type {typ}")

            kind = it.get("kind") or ""
            kinds_by_day[day].add(kind)
            info = classify(a, b)

            if typ == "spot":
                if "wrongQuotient" not in it:
                    errors.append(f"{iid}: spot item missing wrongQuotient")
                else:
                    shown_ok = bool(it.get("isCorrectShown"))
                    same = it["wrongQuotient"] == q_exp and it.get("wrongRemainder", 0) == r_exp
                    if shown_ok and not same:
                        errors.append(f"{iid}: marked isCorrectShown but shown answer is wrong")
                    if not shown_ok and same:
                        errors.append(f"{iid}: shown answer equals correct, but not marked isCorrectShown")

            # Focus checks by day
            if day in (2, 3, 4):
                if typ != "spot" and not info["leading_short"]:
                    errors.append(f"{iid}: day {day} expected leading-short, {a}÷{b} first digit enough")
                if day == 2 and r_exp != 0:
                    errors.append(f"{iid}: day 2 should have no remainder")
                if day == 3 and r_exp == 0:
                    errors.append(f"{iid}: day 3 should have remainder")
                if day in (2, 3) and (info["mid_zero"] or info["end_zero"]):
                    errors.append(f"{iid}: day {day} should not mix mid/end zero ({info['qstr']})")
            if day in (5, 6):
                if typ != "spot" and not info["mid_zero"]:
                    errors.append(f"{iid}: day {day} expected mid-zero quotient, got {info['qstr']}")
            if day in (7, 8):
                if typ != "spot" and not info["end_zero"]:
                    errors.append(f"{iid}: day {day} expected trailing-zero quotient, got {info['qstr']}")

    # Coverage: three difficulty types appear as planned
    def day_has(day, pred):
        les = lessons[day - 1]
        return any(pred(it) for it in les["items"])

    if not any(day_has(d, lambda it: classify(it["dividend"], it["divisor"])["leading_short"]) for d in (2, 3, 4)):
        errors.append("leading-short coverage missing in days 2–4")
    if not any(day_has(d, lambda it: classify(it["dividend"], it["divisor"])["mid_zero"]) for d in (5, 6)):
        errors.append("mid-zero coverage missing in days 5–6")
    if not any(day_has(d, lambda it: classify(it["dividend"], it["divisor"])["end_zero"]) for d in (7, 8)):
        errors.append("end-zero coverage missing in days 7–8")

    # Day 9 mixed should include all three
    if lessons and len(lessons) >= 9:
        flags = {"leading_short": 0, "mid_zero": 0, "end_zero": 0}
        for it in lessons[8]["items"]:
            info = classify(it["dividend"], it["divisor"])
            for k in flags:
                if info[k]:
                    flags[k] += 1
        for k, n in flags.items():
            if n == 0:
                errors.append(f"day 9 missing type {k}")

    # Day 10 should include spot-the-missing-zero
    if lessons and len(lessons) >= 10:
        spots = [it for it in lessons[9]["items"] if it.get("type") == "spot"]
        if len(spots) < 4:
            errors.append(f"day 10 expected several spot items, got {len(spots)}")
        missing_zero = [
            it for it in spots
            if not it.get("isCorrectShown") and "0" in str(it.get("quotient"))
        ]
        if len(missing_zero) < 3:
            errors.append("day 10 should include spotting a missing 0 in a quotient")

    return errors


def main(argv: list[str]) -> int:
    write = "--write" in argv
    if write or not JSON_PATH.exists():
        data = build()
        JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
        JSON_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"wrote {JSON_PATH}")
    else:
        data = json.loads(JSON_PATH.read_text(encoding="utf-8"))

    errors = verify(data)
    lessons = data.get("lessons") or []
    print(f"lessons: {len(lessons)}")
    for les in lessons:
        kinds = {}
        for it in les["items"]:
            kinds[it["type"]] = kinds.get(it["type"], 0) + 1
        print(f"  Day {les['day']}: {les['title']} — {len(les['items'])} items {kinds}")
    if errors:
        print(f"FAIL: {len(errors)} error(s)")
        for e in errors:
            print("  -", e)
        return 1
    print("PASS: all problems have correct quotient and remainder; counts and coverage OK.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
