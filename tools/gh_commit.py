# 정우의 성경 — 파일 여러 개를 깃허브의 한 갈래(branch)에 커밋 하나로 올려요.
# 쓰는 법: python -I tools/gh_commit.py <갈래> "<커밋 메시지>" 파일1 [파일2 ...]
#   예)   python -I tools/gh_commit.py split-code "읽기 부분 나누기" index.html js/read.js
# 프로젝트 폴더에서 실행해요(파일 경로는 프로젝트 폴더 기준). gh CLI 로그인이 필요해요.
# 파일 이름 앞에 "지움:"을 붙이면 그 파일을 깃허브 갈래에서 지워요(예: 지움:ai/옛파일).
# main(실제 사이트)에 올릴 때는 갈래 이름을 main으로 직접 써야 해요(실수로 올리지 않게).
import subprocess, json, base64, sys, os, tempfile

REPO = "raingruv-bot/jungwoo-bible"
GH = r"C:\Program Files\GitHub CLI\gh.exe"
if len(sys.argv) < 4:
    sys.exit(__doc__ or "쓰는 법: gh_commit.py <갈래> <메시지> 파일...")
branch, msg, *files = sys.argv[1:]
local = os.getcwd()
if any("pc-only" in f.replace("\\", "/").lower() for f in files): sys.exit("pc-only/ 안의 글(개역개정·새번역)은 PC에서만 써요. 올리지 않았어요.")   # 2026-12-30

def api(method, path, body=None):
    args = [GH, "api", "-X", method, f"repos/{REPO}/{path}"]
    tmp = None
    if body is not None:
        fd, tmp = tempfile.mkstemp(suffix=".json"); os.close(fd)
        with open(tmp, "w", encoding="utf-8") as f: json.dump(body, f)
        args += ["--input", tmp]
    try:
        out = subprocess.run(args, capture_output=True, check=True).stdout
    finally:
        if tmp: os.remove(tmp)
    return json.loads(out)

head = api("GET", f"git/ref/heads/{branch}")["object"]["sha"]
base_tree = api("GET", f"git/commits/{head}")["tree"]["sha"]
tree = []
for f in files:
    if f.startswith("지움:"):
        tree.append({"path": f[3:], "mode": "100644", "type": "blob", "sha": None}); continue
    with open(os.path.join(local, f), "rb") as fh:
        blob = api("POST", "git/blobs", {"content": base64.b64encode(fh.read()).decode(), "encoding": "base64"})
    tree.append({"path": f.replace("\\", "/"), "mode": "100644", "type": "blob", "sha": blob["sha"]})
new_tree = api("POST", "git/trees", {"base_tree": base_tree, "tree": tree})["sha"]
commit = api("POST", "git/commits", {"message": msg + "\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>", "tree": new_tree, "parents": [head]})["sha"]
api("PATCH", f"git/refs/heads/{branch}", {"sha": commit})
print(f"{branch} ← commit {commit[:10]} ({len(files)}개 파일)")
