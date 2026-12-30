# 버전 번호를 한 번에 올리는 도구 (2026-12-18)
# 쓰는 법(프로젝트 폴더에서):  python -I tools/bump_version.py           → 지금 번호 + 1
#                             python -I tools/bump_version.py 2026121480 → 그 번호로
# 바꾸는 곳: index.html·tong.html(통독모드)의 APP_VERSION(js 파일 번호도 이것을 따라가요), index.html의 …css?v=·…js?v=, sw.js의 …css?v=·…js?v=, version.json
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
# index.html이 부르는 파일(css·js 줄 + APP_JS 목록)과 sw.js가 미리 저장하는 파일이 똑같은지 확인
html_files = set(re.findall(r'(?:href|src)="(?:\./)?([\w/-]+\.(?:css|js))\?v=', html))
html_files |= {f"js/{n}.js" for n in re.findall(r'"(\w+)"', re.search(r"const APP_JS=\[(.*?)\];", html).group(1))}
html_files.add("js/voice-worker.js")   # 화면이 아니라 js/voice.js가 부르는 일꾼 파일(sw.js 목록엔 있어야 함)
sw_files = set(re.findall(r'"\./([\w/-]+\.(?:css|js))\?v=', sw))
if n1 != 1 or n2 == 0 or html_files != sw_files:
    sys.exit(f"멈춤: APP_VERSION {n1}곳. sw.js 목록에 없는 파일: {sorted(html_files - sw_files)}, index.html에 없는 파일: {sorted(sw_files - html_files)}"
             " — css·js 파일을 더했으면 index.html(APP_JS 또는 css 줄)과 sw.js 목록에 같이 넣어 주세요.")
write(html_p, html); write(sw_p, sw)
# 통독모드 클론(tong.html, 2026-12-21): 같은 번호로. tong/css·tong/js는 sw.js 목록에 없고 처음 열 때 보관돼요
tong_p = root / "tong.html"
if tong_p.exists():
    t = read(tong_p)
    t, m1 = re.subn(r"const APP_VERSION=\d+;", f"const APP_VERSION={new};", t)
    t, m2 = re.subn(r'((?:href|src)="(?:\./)?[\w/-]+\.(?:css|js)\?v=)\d+', rf"\g<1>{new}", t)
    if m1 != 1: sys.exit("멈춤: tong.html의 APP_VERSION을 못 찾음")
    write(tong_p, t)
write(ver_p, json.dumps({"version": new}) + "\n")
print(f"버전 {cur} → {new}  (css·js 파일 {len(sw_files)}개 — index.html·sw.js 목록 같음, version.json)")
