# 버전 번호를 한 번에 올리는 도구 (2026-12-18)
# 쓰는 법(프로젝트 폴더에서):  python -I tools/bump_version.py           → 지금 번호 + 1
#                             python -I tools/bump_version.py 2026121480 → 그 번호로
# 바꾸는 곳: index.html의 APP_VERSION, index.html의 …css?v=·…js?v=, sw.js의 …css?v=·…js?v=, version.json
# (version.json은 깃허브에 맨 마지막에 올릴 것)
import json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
html_p, sw_p, ver_p = root / "index.html", root / "sw.js", root / "version.json"

def read(p): return p.read_bytes().decode("utf-8")
def write(p, s): p.write_bytes(s.encode("utf-8"))   # 줄바꿈(CRLF/LF)을 그대로 둠

html = read(html_p)
cur = int(re.search(r"const APP_VERSION=(\d+);", html).group(1))
new = int(sys.argv[1]) if len(sys.argv) > 1 else cur + 1

html, n1 = re.subn(r"const APP_VERSION=\d+;", f"const APP_VERSION={new};", html)
html, n2 = re.subn(r'((?:href|src)="(?:\./)?[\w/-]+\.(?:css|js)\?v=)\d+', rf"\g<1>{new}", html)
sw, n3 = re.subn(r'("\./[\w/-]+\.(?:css|js)\?v=)\d+', rf"\g<1>{new}", read(sw_p))
if n1 != 1 or n2 == 0 or n2 != n3:
    sys.exit(f"멈춤: APP_VERSION {n1}곳, index.html CSS·JS {n2}곳, sw.js CSS·JS {n3}곳 — 수가 서로 달라요. css·js 파일을 더했으면 sw.js 목록에도 넣어 주세요.")
write(html_p, html); write(sw_p, sw)
write(ver_p, json.dumps({"version": new}) + "\n")
print(f"버전 {cur} → {new}  (index.html CSS·JS {n2}개, sw.js CSS·JS {n3}개, version.json)")
