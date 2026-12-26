# 낭독본 만들기 — 성경 앱 본문을 수퍼토닉 낭독본(소리로 읽힐 글)으로 바꾸는 도구 (2026-12-23)
#
# 쓰는 법(프로젝트 폴더에서):  python -I tools/낭독본_만들기.py 개역한글
#   → 낭독본/역본/개역한글/ 의 규칙으로 앱 본문을 바꿔서 낭독본/결과/개역한글/ 에 저장해요.
#   역본 이름만 바꾸면 다른 역본도 같은 프로그램으로 돌아가요(낭독본/README.md).
#
# 읽는 것 : 낭독본/공통/공통-규칙.json + 낭독본/역본/<역본>/(역본-규칙.json, 예외목록.csv, 쉼자리.csv, 기대-결과-예시.txt)
#           + 앱 본문(역본-규칙.json의 '앱_본문', 예: data/bible/ko/{NN}.json — 읽기만 하고 절대 안 고쳐요)
# 만드는 것: 낭독본/결과/<역본>/NN.json(책마다 하나, 앱 본문 파일과 같은 번호) · 낭독본-전체.txt(눈으로 보기용) · 검사-보고서.md
#
# 규칙이나 목록(예외목록.csv, 쉼자리.csv)을 고치면 이 명령을 다시 돌리기만 하면 돼요.
import csv, json, pathlib, re, sys
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parent.parent
NB = ROOT / "낭독본"
PUNCT = ".,?!"
JAMO_V = [chr(0x314F + i) for i in range(21)]      # ㅏ ~ ㅣ (홀모음 자모, 늘여 읽기 표시)


def stop(msg):
    print(msg)
    sys.exit(1)


# ───────────── 파일 읽기 ─────────────
def load(name):
    vdir = NB / "역본" / name
    if name.startswith("_") or not vdir.is_dir():
        have = sorted(p.name for p in (NB / "역본").iterdir() if p.is_dir() and not p.name.startswith("_"))
        stop(f"❌ 역본 폴더가 없어요: 낭독본/역본/{name}/\n   있는 역본: {', '.join(have) or '(없음)'}")
    common_p = NB / "공통" / "공통-규칙.json"
    if not common_p.is_file():
        stop("❌ 공통 규칙 파일이 없어요: 낭독본/공통/공통-규칙.json")
    common = json.loads(common_p.read_text("utf-8-sig"))
    need = common.get("파일_형식", {}).get("역본 폴더에 있어야 할 파일",
                                        ["역본-규칙.json", "예외목록.csv", "쉼자리.csv", "기대-결과-예시.txt"])
    miss = [f for f in need if not (vdir / f).is_file()]
    if miss:
        stop(f"❌ 낭독본/역본/{name}/ 에 빠진 파일이 있어요: {', '.join(miss)}")
    rules = json.loads((vdir / "역본-규칙.json").read_text("utf-8-sig"))
    probs = []
    app = rules.get("앱_본문", "")
    if not app or app.startswith("(") or "찾아" in app:
        probs.append("역본-규칙.json의 '앱_본문'에 앱 본문 파일 경로가 안 적혀 있어요")
    if len(rules.get("책", [])) != 66:
        probs.append(f"역본-규칙.json의 '책'이 66권이 아니에요({len(rules.get('책', []))}권)")
    if not rules.get("장_제목_틀"):
        probs.append("역본-규칙.json에 '장_제목_틀'이 없어요")
    if not rules.get("단계"):
        probs.append("역본-규칙.json에 '단계'가 없어요")
    if probs:
        stop("❌ " + "\n❌ ".join(probs))
    books = []
    for i in range(66):
        p = ROOT / app.replace("{NN}", f"{i + 1:02d}") if "{NN}" in app else None
        if p is not None and not p.is_file():
            stop(f"❌ 앱 본문 파일이 없어요: {p.relative_to(ROOT)}")
        if p is not None:
            books.append(json.loads(p.read_text("utf-8-sig")))
    if "{NN}" not in app:
        p = ROOT / app
        if not p.is_file():
            stop(f"❌ 앱 본문 파일이 없어요: {app}")
        books = json.loads(p.read_text("utf-8-sig"))
        if len(books) != 66:
            stop(f"❌ 앱 본문이 66권이 아니에요: {app}")

    def rows(f):
        with open(vdir / f, encoding="utf-8-sig", newline="") as fh:
            return [r for r in csv.DictReader(fh) if any((v or "").strip() for v in r.values())]
    return vdir, common, rules, books, rows("예외목록.csv"), rows("쉼자리.csv"), (vdir / "기대-결과-예시.txt").read_text("utf-8-sig")


# ───────────── 숫자 읽기(한자어 수) ─────────────
DIG = "영일이삼사오육칠팔구"


def ko_num(n):
    if n == 0:
        return "영"
    if n >= 10000:
        return ko_num(n // 10000) + "만" + (ko_num(n % 10000) if n % 10000 else "")
    out = ""
    for val, unit in ((1000, "천"), (100, "백"), (10, "십"), (1, "")):
        d = n // val % 10
        if d:
            out += ("" if d == 1 and unit else DIG[d]) + unit
    return out


# ───────────── 도우미 ─────────────
def hangul_n(s):
    return sum(1 for ch in s if "가" <= ch <= "힣")


def core(tok):
    return tok.rstrip(PUNCT)


def has_p(tok):
    return bool(tok) and tok[-1] in PUNCT


def vowel_of(ch):
    if "가" <= ch <= "힣":
        return JAMO_V[(ord(ch) - 0xAC00) // 28 % 21]
    return None


class Ctx:
    """한 역본의 규칙에서 쓰는 낱말 목록을 모아 둠"""

    def __init__(self, rules):
        self.set = {**rules.get("설정", {})}
        st = {str(s["번호"]): s for s in rules["단계"]}
        self.st = st
        s8 = st.get("8", {})
        self.end = s8.get("끝맺는_말", [])
        self.end_ex = s8.get("끝맺는_말_제외", [])
        self.ask = s8.get("묻는_말", [])
        self.names = set(s8.get("이름_제외", []))
        self.ask_next_ex = s8.get("물음표_제외_다음_시작", [])
        s7 = st.get("7", {})
        self.say = [w.split() for w in s7.get("말하는_말", [])] + [w.split() for w in s7.get("부르는_말", [])]
        s9 = st.get("9", {})
        self.end9 = s9.get("끝_마침표_말", ["이라", "지라", "하라", "말라", "으라", "찌라", "자라"])
        self.end9_ex = s9.get("끝_마침표_제외", [])
        self.end_ask9 = s9.get("끝_물음표_말", [])
        self.ch_end_dot = s9.get("장_끝_마침표_말", [])
        self.ch_end_ask = s9.get("장_끝_물음표_말", [])
        s10 = st.get("10", {})
        self.link = s10.get("이음_말", [])
        self.link_ex = set(s10.get("제외_낱말", []))
        self.link_next_ex = s10.get("다음_낱말_제외_시작", [])
        self.link_short = s10.get("짧은_이음_말", [])
        self.link_short_n = s10.get("짧은_이음_최소_글자수", 8)

    def is_end(self, w):
        return any(w.endswith(e) for e in self.end) and not any(w.endswith(e) for e in self.end_ex)

    def is_ask(self, w):
        return w not in self.names and any(w.endswith(e) for e in self.ask)

    @staticmethod
    def quote_next(nxt):
        if nxt.startswith("하") and not (nxt.startswith("하나님") or nxt.startswith("하늘")):
            return True
        return nxt.startswith(("이르", "일컫", "일컬", "칭하", "말하"))


# ───────────── 단계별 바꾸기 ─────────────
def step_regex(text, step, ctx):
    """'바꾸기' [정규식, 바꿀 글] 목록을 차례로 (단계 3·4·5, 새 역본의 기호 단계도)"""
    off = step.get("번호") == 3 and ctx.set.get("셀라_읽기") is False
    for pat, rep in step.get("바꾸기", []):
        text = re.sub(pat, "" if off else rep, text)
    return text


def step_paren(text, ctx, note):
    """단계 6 괄호"""
    def last_word(s):
        w = s.rstrip().split(" ")
        return core(w[-1]) if w and w[-1] else ""

    while True:
        m = re.search(r"\(([^()]*)\)", text)
        if not m:
            break
        before, inner, after = text[:m.start()], m.group(1).strip(), text[m.end():]
        b = before.rstrip()
        if not b or b[-1] in PUNCT:
            pre = ""
        else:
            pre = "." if ctx.is_end(last_word(b)) else ","
        if not after.strip():
            post, after = "", ""
        elif after[0] == " ":
            post = ","
            iw = core(inner.split(" ")[-1]) if inner else ""
            if inner and not has_p(inner) and ctx.is_end(iw):
                post = "."          # 괄호 안이 끝맺는 말로 끝나면 마침표(2026-12-23 제이쌤)
                note("괄호 안이 끝맺는 말로 끝나고 뒤에 말이 이어져 마침표를 둠", m.group(0))
            elif inner and not has_p(inner) and ctx.is_ask(iw):
                note("괄호 안이 묻는 말로 끝나는데 뒤가 띄어쓰기라 규칙대로 쉼표를 둠", m.group(0))
        else:
            post = ""
        text = (b + pre + " " if b else "") + inner + post + after
    if "(" in text and ")" not in text.split("(", 1)[1]:      # 앞 절에서 시작해 다음 절로 걸친 괄호
        i = text.index("(")
        b = text[:i].rstrip()
        mark = "" if not b or b[-1] in PUNCT else ("." if ctx.is_end(core(b.split(" ")[-1])) else ",")
        text = (b + mark + " " if b else "") + text[i + 1:].lstrip()
        note("여러 절에 걸친 괄호 '('", f"(앞에 '{mark}')" if mark else "")
    if ")" in text:
        text = text.replace(")", " ")
        note("여러 절에 걸친 괄호 ')'", "")
    return text


def tokens_phrase_comma(toks, phrases):
    for ph in phrases:
        n = len(ph)
        for i in range(len(toks) - n + 1):
            if all(core(toks[i + k]) == ph[k] for k in range(n)) and all(not has_p(toks[i + k]) for k in range(n - 1)):
                if not has_p(toks[i + n - 1]):
                    toks[i + n - 1] += ","
    return toks


def step7(text, ctx):
    toks = text.split()
    toks = tokens_phrase_comma(toks, ctx.say)
    for i, t in enumerate(toks):
        if not has_p(t) and t.endswith(("음이여", "심이여", "함이여")):
            toks[i] += ","
    return " ".join(toks)


def step8(text, ctx, ask_log):
    toks = text.split()
    for i in range(len(toks) - 1):
        t = toks[i]
        if has_p(t):
            continue
        nxt = core(toks[i + 1])
        if t == "아멘":
            toks[i] += "."
        elif ctx.quote_next(nxt):
            continue
        elif ctx.is_end(t):
            toks[i] += "."
        elif ctx.is_ask(t) and not nxt.startswith(tuple(ctx.ask_next_ex)):
            toks[i] += "?"
            ask_log[t] += 1
    return " ".join(toks)


def step9(text, ctx, ask_log, last_in_chapter=False, new_ask=None):
    text = text.rstrip()
    if not text or text[-1] in PUNCT:
        return text
    w = text.split()[-1]
    if ctx.is_ask(w):
        ask_log[w] += 1
        return text + "?"
    if w.endswith(tuple(ctx.end_ask9)):
        if w in ctx.names:
            if new_ask is not None:
                new_ask.append(("이름", w))
        else:
            if new_ask is not None:
                new_ask.append(("물음", w))
            return text + "?"
    if w.endswith("다") or ctx.is_end(w) or w == "아멘" or (
            w.endswith(tuple(ctx.end9)) and not w.endswith(tuple(ctx.end9_ex))):
        return text + "."
    if last_in_chapter:            # 장의 마지막 절 = 문장이 끝나는 자리
        if w.endswith(tuple(ctx.ch_end_ask)):
            return text + "?"
        if w.endswith(tuple(ctx.ch_end_dot)):
            return text + "."
    return text + ","


def step10(text, ctx):
    if not ctx.set.get("이음_쉼표_넣기", True):
        return text
    mn, mn_after = ctx.set.get("이음_쉼표_최소_글자수", 12), ctx.set.get("이음_쉼표_뒤_최소_글자수", 6)
    toks = text.split()
    run = 0
    for i, t in enumerate(toks):
        run += hangul_n(t)
        if has_p(t):
            run = 0
            continue
        if i == len(toks) - 1:
            break
        short = t.endswith(tuple(ctx.link_short)) if ctx.link_short else False   # '~매'처럼 늘 절이 끊기는 말은 더 짧아도 쉼표(2026-12-26)
        if t in ctx.link_ex or not (short or t.endswith(tuple(ctx.link))):
            continue
        if core(toks[i + 1]).startswith(tuple(ctx.link_next_ex)):
            continue
        if run >= (min(mn, ctx.link_short_n) if short else mn) and hangul_n(" ".join(toks[i + 1:])) >= mn_after:
            toks[i] += ","
            if run >= mn and t.endswith(tuple(ctx.link)):   # 짧은 이음 쉼표는 더하기만 — 뒤에 있던 쉼표 자리는 그대로
                run = 0
    return " ".join(toks)


def step12(text, unit_of):
    """장:절 표기와 숫자(한국어)"""
    def ref(m):
        u = "편" if unit_of(m.string[:m.start()]) == "편" else "장"
        c, v1, v2 = int(m.group(1)), int(m.group(2)), m.group(3)
        s = f"{ko_num(c)}{u} {ko_num(v1)}절"
        return s + (f"부터 {ko_num(int(v2))}절까지" if v2 else "")
    text = re.sub(r"(\d+):(\d+)(?:-(\d+))?", ref, text)
    text = re.sub(r"(\d+)\s*(장|편|절)", lambda m: ko_num(int(m.group(1))) + m.group(2), text)
    return re.sub(r"\d+", lambda m: ko_num(int(m.group(0))), text)


def step13(text):
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"^[\s,.]+", "", text)
    text = re.sub(r"\s+([,.?!])", r"\1", text)
    for _ in range(3):
        text = re.sub(r",{2,}", ",", text)
        text = re.sub(r",\.|\.,", ".", text)
        text = text.replace(",?", "?")
    text = re.sub(r"([,.?!])(?=[^\s,.?!])", r"\1 ", text)
    return re.sub(r" {2,}", " ", text).strip()


# ───────────── 검사(단계 14) ─────────────
def letters(s):
    return re.sub(r"[\s,.?!()\[\]「」…—\u314F-\u3163]", "", s)


def odd_chars(s, allow_jamo, pairs={}):
    bad = []
    for i, ch in enumerate(s):
        if "가" <= ch <= "힣" or ch in " ,.?!\n":
            continue
        if allow_jamo and "\u314F" <= ch <= "\u3163":
            j = i - 1
            while j >= 0 and "\u314F" <= s[j] <= "\u3163":
                j -= 1
            if j >= 0 and (vowel_of(s[j]) == ch or pairs.get(vowel_of(s[j])) == ch):
                continue
            bad.append(f"늘여 읽기 자모 '{ch}'가 앞 글자 모음과 다름(짝 모음도 아님)")
            continue
        bad.append(f"'{ch}' (U+{ord(ch):04X})")
    return bad


# ───────────── 범위 읽기 ─────────────
def parse_scope(scope, name_to_i):
    """'창세기 10:12; 마가복음 15:34' → [(b,c,v)], '전체' → 'all', '장 제목' → 'title'"""
    scope = (scope or "").strip()
    if scope == "전체":
        return "all"
    if scope == "장 제목":
        return "title"
    out = []
    for part in scope.split(";"):
        m = re.fullmatch(r"\s*(.+?)\s+(\d+):(\d+)\s*", part)
        if not m or m.group(1) not in name_to_i:
            return None
        out.append((name_to_i[m.group(1)], int(m.group(2)), int(m.group(3))))
    return out


# ───────────── 기대 결과 읽기 ─────────────
def parse_expected(txt):
    chs, cur = [], None
    for line in txt.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        if "\t" in line:
            v, t = line.split("\t", 1)
            if cur is not None and v.strip().isdigit():
                cur["verses"][int(v)] = t
        else:
            cur = {"title": line.strip(), "verses": {}}
            chs.append(cur)
    return chs


# ───────────── 본체 ─────────────
def main():
    if len(sys.argv) != 2:
        stop("쓰는 법: python -I tools/낭독본_만들기.py <역본 이름>   (예: 개역한글)")
    name = sys.argv[1].strip()
    vdir, common, rules, books, exc_rows, pause_rows, expected_txt = load(name)
    ctx = Ctx(rules)
    shift = common.get("설정", {}).get("장_제목_쉼", ",,,")
    blist = rules["책"]
    name_to_i = {b["화면_이름"]: i for i, b in enumerate(blist)}
    allow_jamo = bool(rules.get("설정", {}).get("늘여_읽기_쓰기", False))
    pairs = common.get("늘여_읽기", {}).get("짝_모음", {})
    known_steps = {"1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "13-2", "14"}

    R = defaultdict(list)          # 보고서 항목
    notes = Counter()
    note_where = defaultdict(list)

    for s in rules["단계"]:
        k = str(s["번호"])
        if k not in known_steps and not s.get("바꾸기"):
            R["규칙에 있는데 프로그램이 모르는 단계"].append(f"단계 {k} {s.get('이름', '')} — 이 단계는 건너뛰었어요")

    # 원문에 규칙이 다루지 않는 기호가 있는지
    handled = set(" ,.?!()[]「」…—") | set("0123456789:-")
    odd_src = Counter()
    for b in books:
        for ch in b:
            for v in ch:
                for x in v:
                    if not ("가" <= x <= "힣") and x not in handled:
                        odd_src[x] += 1
    for x, n in odd_src.items():
        R["앱 본문에 있는데 규칙에 없는 기호"].append(f"'{x}' (U+{ord(x):04X}) {n}번 — 낭독본에 그대로 남겨 두고 검사에 걸리게 했어요")

    # 예외 목록 정리
    exc = []
    for r in exc_rows:
        if (r.get("바꿈") or "").strip() != "예":
            continue
        sc = parse_scope(r.get("범위"), name_to_i)
        if sc is None:
            R["예외 목록에서 범위를 못 읽은 줄"].append(f"{r.get('원문')} → 범위 '{r.get('범위')}'")
            continue
        exc.append({"src": r["원문"], "dst": r["낭독_표기"], "scope": sc, "used": 0})
    exc.sort(key=lambda e: -len(e["src"]))

    # 쉼 자리 목록
    pauses = {}
    for r in pause_rows:
        sc = parse_scope(r.get("범위"), name_to_i)
        if not sc or sc in ("all", "title") or len(sc) != 1:
            R["쉼 자리 목록에서 범위를 못 읽은 줄"].append(f"'{r.get('범위')}'")
            continue
        pauses[sc[0]] = r

    def unit_of(prefix):
        for b in blist:
            if prefix.rstrip().endswith(b["화면_이름"]) or prefix.rstrip().endswith(b["낭독_이름"]):
                return b["장_단위"]
        return "장"

    ask_log = Counter()
    new_ask_log = defaultdict(list)
    out_books, skip_n, changed_by_exc, verse_count = [], 0, set(), 0
    steps = sorted(rules["단계"], key=lambda s: (int(str(s["번호"]).split("-")[0]), str(s["번호"])))
    skip_re = ctx.st.get("1", {}).get("정규식")

    for bi, chapters in enumerate(books):
        binfo = blist[bi]
        ob = {"book": bi + 1, "name": binfo["화면_이름"], "chapters": []}
        for ci, verses in enumerate(chapters):
            title = rules["장_제목_틀"].format(낭독_이름=binfo["낭독_이름"], 쉼=shift, 장=ko_num(ci + 1), 단위=binfo["장_단위"])
            for e in exc:
                if e["scope"] == "title":
                    if e["src"] in title:
                        title = title.replace(e["src"], e["dst"])
                        e["used"] += 1
                    elif binfo["화면_이름"] == e["src"] and e["dst"] in title:
                        e["used"] += 1          # 책 목록의 낭독_이름이 이미 그렇게 되어 있음
            oc = {"chapter": ci + 1, "title": title, "verses": []}
            readable = [i for i, x in enumerate(verses) if not (skip_re and re.match(skip_re, x))]
            last_v = readable[-1] if readable else -1
            for vi, src in enumerate(verses):
                verse_count += 1
                key = (bi, ci + 1, vi + 1)
                where = f"{binfo['화면_이름']} {ci + 1}:{vi + 1}"

                def note(kind, frag, where=where):
                    notes[kind] += 1
                    if len(note_where[kind]) < 40:
                        note_where[kind].append(where + (f" {frag}" if frag else ""))

                if skip_re and re.match(skip_re, src):
                    oc["verses"].append({"v": vi + 1, "text": "", "skip": True})
                    skip_n += 1
                    continue
                t = src
                for s in steps:
                    k = str(s["번호"])
                    if k == "1" or k == "11":
                        continue
                    if k == "2":
                        for e in exc:
                            if e["scope"] == "all" or (isinstance(e["scope"], list) and key in e["scope"]):
                                if e["src"] in t:
                                    t = t.replace(e["src"], e["dst"])
                                    e["used"] += 1
                                    changed_by_exc.add(key)
                    elif k == "6":
                        t = step_paren(t, ctx, note)
                    elif k == "7":
                        t = step7(t, ctx)
                    elif k == "8":
                        t = step8(t, ctx, ask_log)
                    elif k == "9":
                        na = []
                        t = step9(t, ctx, ask_log, vi == last_v, na)
                        for kind, w in na:
                            new_ask_log[kind].append(f"{where} {w}")
                    elif k == "10":
                        t = step10(t, ctx)
                    elif k == "12":
                        t = step12(t, unit_of)
                    elif k == "13":
                        t = step13(t)
                    elif k == "13-2":
                        r = pauses.get(key)
                        if r:
                            if re.sub(r"\s", "", r["원문_절"]) == re.sub(r"\s", "", src):
                                t = r["낭독본_절"].strip()
                                r["_used"] = True
                            else:
                                R["쉼 자리 목록인데 원문이 앱 본문과 달라서 안 바꾼 절"].append(
                                    f"{where}\n    목록: {r['원문_절']}\n    앱  : {src}")
                                r["_used"] = "다름"
                    elif s.get("바꾸기"):
                        t = step_regex(t, s, ctx)
                # 검사(단계 14)
                if letters(t) != letters(src):
                    if key in changed_by_exc:
                        R["_예외로 글자가 바뀐 절"].append(f"{where}: {t}")
                    else:
                        R["❗ 글자가 달라진 절(예외 목록에 없음)"].append(f"{where}\n    원문: {src}\n    낭독: {t}")
                bad = odd_chars(t, allow_jamo, pairs)
                if bad:
                    R["❗ 낭독본에 남은 이상한 글자"].append(f"{where}: {', '.join(sorted(set(bad)))} — {t}")
                oc["verses"].append({"v": vi + 1, "text": t, "skip": False})
            bad = odd_chars(oc["title"], allow_jamo, pairs)
            if bad:
                R["❗ 장 제목에 남은 이상한 글자"].append(f"{oc['title']}: {', '.join(set(bad))}")
            ob["chapters"].append(oc)
        out_books.append(ob)

    for e in exc:
        if not e["used"]:
            R["예외 목록에서 본문에 못 찾은 줄"].append(f"{e['src']} (범위 {e['scope'] if isinstance(e['scope'], str) else len(e['scope'])})")
    for k, r in pauses.items():
        if not r.get("_used"):
            R["쉼 자리 목록에서 적용 못 한 줄"].append(r.get("범위"))
    for kind, n in notes.items():
        R["규칙대로 했지만 들어 볼 곳"].append(f"{kind}: {n}곳 — " + "; ".join(note_where[kind]))

    # 저장
    od = NB / "결과" / name
    od.mkdir(parents=True, exist_ok=True)
    for ob in out_books:
        (od / f"{ob['book']:02d}.json").write_text(json.dumps(ob, ensure_ascii=False, separators=(",", ":")), "utf-8")
    lines = []
    for ob in out_books:
        for oc in ob["chapters"]:
            lines += [oc["title"], ""] + [f"{x['v']}\t{x['text'] if not x['skip'] else '(읽지 않음)'}" for x in oc["verses"]] + [""]
    (od / "낭독본-전체.txt").write_text("\n".join(lines), "utf-8")

    # 기대 결과와 비교
    by_title = defaultdict(list)
    for ob in out_books:
        for oc in ob["chapters"]:
            by_title[oc["title"]].append(oc)
    diffs, same, compared = [], 0, 0
    for ch in parse_expected(expected_txt):
        cands = by_title.get(ch["title"], [])
        mine = None
        for oc in cands:      # 같은 제목(예: 시편 장)이 여러 개면 절 수가 맞는 것
            if len(oc["verses"]) == len(ch["verses"]):
                mine = oc
                break
        if mine is None:
            diffs.append(f"[{ch['title']}] 이 장 제목을 결과에서 못 찾았어요")
            continue
        for v, et in sorted(ch["verses"].items()):
            compared += 1
            x = mine["verses"][v - 1] if v - 1 < len(mine["verses"]) else None
            got = "(읽지 않음)" if x and x["skip"] else (x["text"] if x else "(없음)")
            if got == et:
                same += 1
            else:
                diffs.append(f"[{ch['title']}] {v}절\n    기대: {et}\n    결과: {got}")

    exc_changed = R.pop("_예외로 글자가 바뀐 절", [])
    rep = [f"# 낭독본 검사 보고서 — {name}", "",
           f"- 앱 본문: {rules['앱_본문']}",
           f"- 절 {verse_count}개, 읽지 않는 절(skip) {skip_n}개",
           f"- 예외 목록 적용: {sum(1 for e in exc if e['used'])}/{len(exc)}줄 · 쉼 자리 목록 적용: {sum(1 for r in pauses.values() if r.get('_used') is True)}/{len(pauses)}절",
           f"- 기대-결과-예시.txt: {compared}줄 중 {same}줄 같음, {len(diffs)}줄 다름", ""]
    order = ["❗ 글자가 달라진 절(예외 목록에 없음)", "❗ 낭독본에 남은 이상한 글자", "❗ 장 제목에 남은 이상한 글자",
             "앱 본문에 있는데 규칙에 없는 기호", "규칙에 있는데 프로그램이 모르는 단계", "예외 목록에서 범위를 못 읽은 줄",
             "예외 목록에서 본문에 못 찾은 줄", "쉼 자리 목록에서 범위를 못 읽은 줄", "쉼 자리 목록인데 원문이 앱 본문과 달라서 안 바꾼 절",
             "쉼 자리 목록에서 적용 못 한 줄", "규칙대로 했지만 들어 볼 곳"]
    for k in order + [k for k in R if k not in order]:
        items = R.get(k, [])
        rep.append(f"## {k}: {len(items)}개" + ("" if items else " ✅"))
        rep += [f"- {x}" for x in items]
        rep.append("")
    mine = rules.get("스스로_정한_것", [])
    rep.append(f"## 스스로 정한 것(판단 원칙으로 정함, 역본-규칙.json '스스로_정한_것'): {len(mine)}개")
    rep += [f"- {x}" for x in mine] + [""]
    rep.append(f"## 예외 목록으로 글자(순서)가 바뀐 절: {len(exc_changed)}개 (검사 (1)에서 예외라 괜찮음)")
    rep += [f"- {x}" for x in exc_changed] + [""]
    rep.append(f"## 절 끝 '~냐'·'~인고'로 물음표를 붙인 곳(단계 9 '끝_물음표_말', 묻는_말 목록 밖): {len(new_ask_log['물음'])}곳")
    rep += [f"- {x}" for x in new_ask_log["물음"]] + [""]
    rep.append(f"## 사람·곳 이름이라 물음표를 안 붙인 곳(단계 8 '이름_제외'): {len(new_ask_log['이름'])}곳")
    rep += [f"- {x}" for x in new_ask_log["이름"]] + [""]
    rep.append("## 물음표가 붙은 '~랴' 낱말 (사람·땅 이름이면 역본-규칙.json 단계 8 '이름_제외'에 더하기)")
    rep.append("- " + ", ".join(f"{w}({n})" for w, n in sorted(ask_log.items()) if w.endswith("랴")))
    rep.append("")
    tail = Counter()
    tail_where = defaultdict(list)
    for ob in out_books:
        for oc in ob["chapters"]:
            vs = [x for x in oc["verses"] if not x["skip"]]
            if vs and vs[-1]["text"].endswith(","):
                w = core(vs[-1]["text"].split()[-1])
                tail[w[-2:]] += 1
                if len(tail_where[w[-2:]]) < 6:
                    tail_where[w[-2:]].append(f"{ob['name']} {oc['chapter']}:{vs[-1]['v']} …{w}")
    rep.append(f"## 장 마지막 절이 쉼표로 끝난 곳: {sum(tail.values())}곳 (끝 두 글자별 — 문장 끝이면 단계 9 목록에 더할지 정하기)")
    rep += [f"- '{k}' {n}곳: " + "; ".join(tail_where[k]) for k, n in tail.most_common()] + [""]
    rep.append(f"## 기대-결과-예시.txt와 다른 줄: {len(diffs)}개")
    rep += [f"- {x}" for x in diffs]
    (od / "검사-보고서.md").write_text("\n".join(rep) + "\n", "utf-8")

    # 화면에 요약
    print(f"✅ {name} 낭독본을 만들었어요 → 낭독본/결과/{name}/ (책 66개 + 낭독본-전체.txt + 검사-보고서.md)")
    print("\n".join(rep[2:7]))
    for k in order:
        if R.get(k):
            print(f"  · {k}: {len(R[k])}개")
    print(f"  · 기대 결과와 다른 줄: {len(diffs)}개")
    print(f"  자세한 건 낭독본/결과/{name}/검사-보고서.md")


if __name__ == "__main__":
    main()
