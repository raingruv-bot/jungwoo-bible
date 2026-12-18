# 성경 본문을 책 한 권씩 나누는 도구 (코드 나누기 3단계, 2026-12-18)
# 쓰는 법(프로젝트 폴더에서):  python -I tools/split_bible.py
#
# 하는 일
#   ko.json(한글 4.5MB)·en.json(영어 3.9MB) 통째 파일을 읽어서
#   data/bible/ko/01.json … 66.json, data/bible/en/01.json … 66.json 으로 나눠요.
#   (01 = 창세기, 66 = 요한계시록. 한 파일 = 한 권 = [장][절] 글자 목록)
#   그리고 책마다 장 수·장마다 절 수를 data/bible/counts.js 에 적어요.
#   → 앱은 처음에 지금 읽는 책 한 권(수십~수백 KB)만 받으면 바로 열려요.
#     장 넘기기·책 고르기·장절 바로 가기는 counts.js만 보고 해요(본문을 받지 않아도 돼요).
#
# 통째 파일 ko.json·en.json은 나눈 뒤 지웠어요. 다시 필요하면 깃허브 이름표 before-split에 있어요.
# 본문 글자를 고칠 때는 data/bible/ko/NN.json 을 바로 고치면 돼요(절 수가 바뀌면 이 도구의 --counts 로 counts.js만 다시 만들기).
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "data" / "bible"
LANGS = ["ko", "en"]


def dump(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def split():
    for lang in LANGS:
        src = root / f"{lang}.json"
        books = json.loads(src.read_text("utf-8"))
        assert len(books) == 66, f"{src.name}: 책이 66권이 아니에요"
        d = out / lang
        d.mkdir(parents=True, exist_ok=True)
        for b, book in enumerate(books):
            # 장마다 한 줄씩(사람이 열어 봐도 장을 찾기 쉽게)
            text = "[\n" + ",\n".join(dump(ch) for ch in book) + "\n]\n"
            (d / f"{b + 1:02d}.json").write_text(text, "utf-8", newline="\n")
        print(f"{lang}: 66권 나눔 → data/bible/{lang}/")


def load(lang):
    return [json.loads((out / lang / f"{b + 1:02d}.json").read_text("utf-8")) for b in range(66)]


def counts():
    vn = {lang: [[len(ch) for ch in book] for book in load(lang)] for lang in LANGS}
    lines = [
        "/* 성경 장·절 수 (tools/split_bible.py가 만든 파일, 손으로 고치지 마세요)",
        "   BIBLE_VN.ko[책][장] = 그 장의 한글 절 수, BIBLE_VN.en[책][장] = 영어 절 수. 책·장 번호는 0부터.",
        "   본문(data/bible/언어/NN.json)을 받기 전에도 장 넘기기·책 고르기·장절 바로 가기를 할 수 있게 해요. */",
        "const BIBLE_VN={",
        *[f"{lang}:{dump(vn[lang])}{',' if i < len(LANGS) - 1 else ''}" for i, lang in enumerate(LANGS)],
        "};",
        "",
    ]
    (out / "counts.js").write_text("\n".join(lines), "utf-8", newline="\n")
    print("counts.js 만듦")


def verify():
    # 나눈 파일을 다시 합쳐서 통째 파일과 글자 하나까지 같은지 확인
    for lang in LANGS:
        src = root / f"{lang}.json"
        if not src.exists():
            print(f"{lang}: 통째 파일이 없어서 비교는 건너뜀")
            continue
        same = load(lang) == json.loads(src.read_text("utf-8"))
        print(f"{lang}: {'같아요 ✅' if same else '달라요 ❌'}")
        if not same:
            sys.exit(1)


if __name__ == "__main__":
    if "--counts" not in sys.argv:
        split()
    counts()
    verify()
