# 별성경 — 앱 파일만 테스트 저장소(jungwoo-bible-test) 폴더로 옮겨요(올리기는 그 폴더에서 git으로 따로).
# 쓰는 법(프로젝트 폴더에서): python -I tools/to_test.py <테스트 저장소를 내려받은 폴더>
# · 앱이 쓰는 파일만 골라 복사하고, 이제 없는 파일은 그 폴더에서 지워요. wrangler.jsonc는 이름만 byeol-bible-test로 바꿔 넣어요.
import filecmp, pathlib, re, shutil, subprocess, sys

src, dst = pathlib.Path(".").resolve(), pathlib.Path(sys.argv[1]).resolve()
url = subprocess.run(["git", "-C", str(dst), "remote", "get-url", "origin"], capture_output=True, text=True).stdout.strip()
if not re.search(r"jungwoo-bible-test(\.git)?$", url): sys.exit(f"멈춤: 테스트 저장소 폴더가 아니에요({url})")
PICK = ["index.html", "tong.html", "ear-test.html", "recite-test.html", "sw.js", "version.json", "manifest*.webmanifest", "*.webp", "*.png",
        "_redirects", ".assetsignore", "css/**/*", "js/**/*", "tong/**/*", "data/**/*", "img/**/*.webp", "fonts/*", "ai/**/*", "낭독본/결과/*/*.json"]
want = {p.relative_to(src).as_posix() for g in PICK for p in src.glob(g) if p.is_file() and not p.name.endswith(tuple(f".part{i}" for i in range(1, 9)))}
assert not any("pc-only" in f or "nkrv" in f or "rnksv" in f for f in want), "PC에서만 쓰는 역본이 섞였어요"   # 개역개정·새번역(2026-12-30)
n = 0
for f in sorted(want):
    a, b = src / f, dst / f
    if not b.exists() or not filecmp.cmp(a, b, shallow=False):
        b.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(a, b); n += 1
w = (src / "wrangler.jsonc").read_text(encoding="utf8").replace('"name": "byeol-bible"', '"name": "byeol-bible-test"')
assert '"byeol-bible-test"' in w
(dst / "wrangler.jsonc").write_text(w, encoding="utf8", newline="\n")
have = subprocess.run(["git", "-C", str(dst), "-c", "core.quotepath=off", "ls-files", "-z"], capture_output=True).stdout.decode().split("\0")
gone = [f for f in have if f and f not in want and f not in ("wrangler.jsonc", ".nojekyll", ".gitignore") and (dst / f).exists()]
for f in gone: (dst / f).unlink()
print(f"복사 {n}개, 지움 {len(gone)}개: {gone}")
