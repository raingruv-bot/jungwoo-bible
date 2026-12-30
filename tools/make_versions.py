# 역본 원본(역본/원본/…)에서 앱용 본문(data/bible/<역본>/01.json … 66.json)을 뽑는 도구 (2026-12-30)
# 쓰는 법(프로젝트 폴더에서):  python -I tools/make_versions.py            → 모두 만들고 보고서까지
#                            python -I tools/make_versions.py --check    → 파일은 안 만들고 세기만
#
# 지키는 것
#   · 글자는 원본 그대로. 각주·소제목·낱말 번호(strong) 같은 '꼬리표'만 떼요. 원본 폴더는 읽기만 해요.
#   · 장·절 자리는 앱 자리(개역한글 = KJV 나눔)로 맞춰요. 자리가 다른 역본(프랑스어 등)은 tools/versions-map.json의 표대로
#     제자리에 넣고, 원래 번호가 다르면 data/bible/<역본>/ref.json 에 적어 두어요 → 화면에 그 역본의 원래 번호도 작게 보여요.
# 새 역본을 더할 때: 아래 SRC에 한 줄 + js/versions.js의 VERS에 한 줄.
import json, pathlib, re, sys, html, gzip, collections

root = pathlib.Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf8")
RAW, OUT = root / "역본" / "원본", root / "data" / "bible"
B = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
SRC = {"en": "영어-BSB", "kjv": "영어-KJV", "web": "영어-WEB", "ja": "일본어-口語訳-1955초판", "es": "스페인어-RV1909", "fr": "프랑스어-LSG1910"}
KEEP = {"en"}   # en(BSB)은 예전부터 앱에 있던 파일을 그대로 써요(여기서는 견주기만)

# 절 글이 아닌 줄(소제목·머리말·시편 표제 등) — 이 표시로 시작하는 문단은 다음 문단 표시까지 버려요
SKIP = re.compile(r"(?:id|ide|h|toc\d|toca\d|mt\d?|mte\d?|imt\d?|is\d?|ip|ipi|im|imi|ib|ie|io\d?|iot|iex|s\d?|sr|r|mr|ms\d?|d|sp|cl|cp|cd|rem|sts|qa|qd)$")
PARA = re.compile(r"(?:p|m|po|pr|pc|cls|pmo|pm|pmc|pmr|pi\d?|mi|nb|ph\d?|lh|lf|li\d?|lim\d?|ili\d?|q\d?|qr|qc|qm\d?|b|tr|table)$")


def usfm(text):
    """USFM 글 하나 → {(장, 절): 글}"""
    text = re.sub(r"\\(f|fe|x|ef)\s.*?\\\1\*", "", text, flags=re.S)          # 각주·앞뒤 참조
    text = re.sub(r"\\(ior|rq|fv|vp|va|ca)\s.*?\\\1\*", "", text, flags=re.S)
    text = re.sub(r"\\\+?w\s+(.*?)(?:\|[^\\]*?)?\\\+?w\*", r"\1", text, flags=re.S)  # \w 낱말|strong="…"\w* → 낱말
    out, ch, key, skip = collections.OrderedDict(), 0, None, True
    for m in re.finditer(r"\\(\+?[a-z]+\d?)(?:(\*)|[ \t]?)|([^\\]+)", text):
        tag, close, body = m[1], m[2], m[3]
        if body is not None:
            if tag_wait == "c":
                n = re.match(r"\s*(\d+)", body); ch, key, tag_wait, skip = int(n[1]), None, None, True
                body = body[n.end():]
            elif tag_wait == "v":
                n = re.match(r"\s*(\d+)(?:-(\d+))?\s*", body); key, tag_wait, skip = (ch, int(n[1])), None, False
                out.setdefault(key, "")
                if n[2]:
                    for v in range(int(n[1]) + 1, int(n[2]) + 1): out.setdefault((ch, v), None)   # 묶인 절
                body = body[n.end():]
            if key and not skip: out[key] += body
            continue
        t = tag.lstrip("+")
        if t in ("c", "v"): tag_wait = t; continue
        tag_wait = None
        if close: continue
        if SKIP.match(t): skip = True
        elif PARA.match(t):
            skip = False
            if key: out[key] += " "
        elif re.match(r"t[ch]r?\d", t) and key: out[key] += " "
    return {k: (None if v is None else re.sub(r"\s+", " ", html.unescape(v)).strip()) for k, v in out.items()}


def load(v):
    d = RAW / SRC[v]
    if v == "ja":
        got = {b: {} for b in B}
        for line in next(d.glob("*/data/kougo_full.jsonl")).read_text("utf8").splitlines():
            x = json.loads(line); got[x["book_usfm"]][(x["chapter"], x["verse"])] = x["text"]
        return got
    got = {}
    for f in d.rglob("*.usfm"):
        t = f.read_text("utf-8-sig"); i = re.match(r"\\id\s+(\w{3})", t)[1]
        if i in B: got[i] = usfm(t)
    assert len(got) == 66, (v, len(got))
    return got


def app(v):
    return {b: {(c, i): t for c, ch in enumerate(json.loads((OUT / v / f"{n:02d}.json").read_text("utf8")), 1) for i, t in enumerate(ch, 1)} for n, b in enumerate(B, 1)}


def place(v, g):
    """원래 자리 글 → 앱 자리 글. 돌려주는 것: {책: [[절 글…]…]}, {책: {"장:절": 원래 번호}}, {책: {"장:절": -1|1}}(글이 앞·다음 절에 붙어 있음)"""
    ko, to = app("ko"), {}
    for line in json.loads((root / "tools" / "versions-map.json").read_text("utf8")).get(v, []):
        b, src, dst = line.split(" "); c, r = src.split(":"); a, z = (r.split("-") + [r])[:2]; dc, dv = map(int, dst.split(":"))
        for i in range(int(a), int(z) + 1): to[b, int(c), i] = (dc, dv + i - int(a))
    text, ref, join, used = {}, {}, {}, 0
    for b in B:
        put = collections.OrderedDict((k, []) for k in ko[b])
        for (c, i), t in g[b].items():
            if not t: continue
            at = to.get((b, c, i), (c, i))
            if at not in put: at = (at[0], max(x for y, x in put if y == at[0])); print("   마지막 절에 붙임", v, b, (c, i), "→", at)
            put[at].append(((c, i), t)); used += 1
        keys = list(put)
        for k in keys:   # 한 자리에 여러 절이 오면 원래 차례대로
            put[k].sort()
        text[b] = [[] for _ in range(max(c for c, _ in keys))]; ref[b] = {}; join[b] = {}
        for n, k in enumerate(keys):
            text[b][k[0] - 1].append(" ".join(t for _, t in put[k]) if v != "ja" else "".join(t for _, t in put[k]))
            src = [x for x, _ in put[k]]; name = f"{k[0]}:{k[1]}"
            if src and src != [k]: ref[b][name] = f"{src[0][0]}:{src[0][1]}" + (f"-{src[-1][1]}" if len(src) > 1 else "")
            if not src and k not in OMIT.get(v, {}).get(b, []): join[b][name] = 1 if v == "ja" and (b, k) != ("SNG", (6, 14)) else -1
    assert used == sum(bool(t) for x in g.values() for t in x.values())   # 한 절도 안 버렸는지
    return text, {b: x for b, x in ref.items() if x}, {b: x for b, x in join.items() if x}


# 그 역본에 정말 없는 절(번호만 있거나 본문비평으로 뺀 절)
OMIT = {"web": {"LUK": [(17, 36)], "ACT": [(8, 37), (15, 34), (24, 7)]}}


def build(vs):
    for v in vs:
        text, ref, join = place(v, load(v)); d = OUT / v; d.mkdir(exist_ok=True); size = zipped = 0
        for n, b in enumerate(B, 1):
            raw = ("[\n" + ",\n".join(json.dumps(ch, ensure_ascii=False, separators=(",", ":")) for ch in text[b]) + "\n]\n").encode()
            (d / f"{n:02d}.json").write_bytes(raw); size += len(raw); zipped += len(gzip.compress(raw, 6))
        num = lambda x: {str(B.index(b)): y for b, y in x.items()}
        raw = json.dumps({"ref": num(ref), "join": num(join)}, ensure_ascii=False, separators=(",", ":")).encode()
        (d / "ref.json").write_bytes(raw); size += len(raw); zipped += len(gzip.compress(raw, 6))
        print(v, f"저장 {size/1e6:.1f}MB · 받는 양 {zipped/1e6:.1f}MB · 원래 번호가 다른 자리 {sum(map(len, ref.values()))} · 이웃 절에 붙은 자리 {sum(map(len, join.values()))}", dict(list(join.items())[:40]) if len(join) < 12 else list(join))


# BSB는 앱에 있던 파일을 그대로 쓰되, 절 자리가 하나 밀리던 고린도후서 13장만 개역한글 자리로 맞춰요(글자는 그대로: 13:12 뒤에 13:13을 붙이고, 13:14 → 13:13 자리)
def fix_en():
    p = OUT / "en" / "47.json"; t = json.loads(p.read_text("utf-8")); ch = t[12]
    if len(ch) == 14:
        t[12] = ch[:11] + [ch[11] + " " + ch[12], ch[13]]
        p.write_bytes(("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False, separators=(",", ":")) for c in t) + "\n]\n").encode())
    ref = {"ref": {"46": {"13:12": "13:12-13", "13:13": "13:14"}}, "join": {"21": {"6:14": -1}, "63": {"1:15": -1}}}
    (OUT / "en" / "ref.json").write_text(json.dumps(ref, separators=(",", ":")), "utf-8")


if __name__ == "__main__" and "--check" not in sys.argv:
    fix_en()
    build([v for v in SRC if v not in KEEP])
if __name__ == "__main__" and "--check" in sys.argv:
    ko = app("ko"); kc = {b: collections.Counter(c for c, _ in x) for b, x in ko.items()}
    for v in SRC:
        g = load(v); full = {b: collections.Counter(c for c, _ in x) for b, x in g.items()}
        dif = [(b, c, kc[b][c], full[b][c]) for b in B for c in sorted(set(kc[b]) | set(full[b])) if kc[b][c] != full[b][c]]
        print("==", v, "절", sum(map(len, g.values())), "빈", sum(not t for x in g.values() for t in x.values()), "| 개역한글과 절 수 다른 장", len(dif))
        print("  ", " ".join(f"{b}{c}:{a}→{z}" for b, c, a, z in dif))
        odd = collections.Counter(ch for x in g.values() for t in x.values() if t for ch in t if not (ch.isalpha() or ch.isspace() or ch.isdigit()))
        print("   기호", dict(odd.most_common(40)))
        if v == "en":
            a = app("en"); bad = [(b, k, a[b].get(k), t) for b in B for k, t in g[b].items() if (a[b].get(k) or "") != (t or "")]
            print("   앱의 BSB와 다른 절", len(bad)); [print("    ", *x) for x in bad[:12]]
