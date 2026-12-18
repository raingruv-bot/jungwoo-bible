# 정우의 성경 — 이 폴더(PC)와 깃허브 한 갈래(branch)의 파일이 같은지 비교해요.
# 쓰는 법: python -I tools/gh_sync.py <갈래>                 → 다른 파일만 알려 줘요
#          python -I tools/gh_sync.py <갈래> apply <백업폴더>  → 깃허브 쪽으로 PC 파일을 바꿔요(바꾸기 전 백업)
# 프로젝트 폴더에서 실행해요. 깃허브에 없는 PC 파일(CLAUDE.md, tools/check-out 등)은 비교하지 않아요.
import subprocess, json, hashlib, os, sys, base64, shutil

REPO = "raingruv-bot/jungwoo-bible"
GH = r"C:\Program Files\GitHub CLI\gh.exe"
branch = sys.argv[1] if len(sys.argv) > 1 else "split-code"
mode = sys.argv[2] if len(sys.argv) > 2 else "diff"
backup = sys.argv[3] if len(sys.argv) > 3 else None
local = os.getcwd()

def gh(path):
    return json.loads(subprocess.run([GH, "api", path], capture_output=True, check=True).stdout)

def blob_sha(p):
    data = open(p, "rb").read()
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()

tree = gh(f"repos/{REPO}/git/trees/{branch}?recursive=1")
remote = {t["path"]: t["sha"] for t in tree["tree"] if t["type"] == "blob"}
changed, missing = [], []
for path, sha in sorted(remote.items()):
    lp = os.path.join(local, path)
    if not os.path.exists(lp):
        missing.append(path)
    elif blob_sha(lp) != sha:
        changed.append(path)
print(f"[{branch}] 잘림: {tree.get('truncated')}")
print("다른 파일:", changed)
print("깃허브에만 있는 파일:", missing)

if mode == "apply":
    if not backup:
        sys.exit("apply에는 백업 폴더가 꼭 필요해요")
    for path in changed + missing:
        lp = os.path.join(local, path)
        if os.path.exists(lp):
            bp = os.path.join(backup, path)
            os.makedirs(os.path.dirname(bp), exist_ok=True)
            shutil.copy2(lp, bp)
        data = base64.b64decode(gh(f"repos/{REPO}/git/blobs/{remote[path]}")["content"])
        os.makedirs(os.path.dirname(lp) or local, exist_ok=True)
        open(lp, "wb").write(data)
        assert blob_sha(lp) == remote[path], path
        print("바꿈:", path)
