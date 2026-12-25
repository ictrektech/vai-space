#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
v=${1:?Pass the next version, e.g. 0.1.0}
[[ "$v" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]
[[ -z $(git status --porcelain) && $(git branch --show-current) == main ]]
git fetch origin main --tags
[[ $(git rev-parse HEAD) == $(git rev-parse origin/main) ]]
tag=vos-vai-space-v$v
for t in "$tag" "v$v"; do
 if git show-ref --verify --quiet "refs/tags/$t"; then echo "Already exists: $t"; exit 1; fi
done
python3 - "$v" <<'PY'
import subprocess,sys,re
def ver(v):return tuple(map(int,v.split('.')))
v=ver(sys.argv[1])
for tag in subprocess.check_output(['git','tag'],text=True).splitlines():
 m=re.fullmatch(r'(?:vos-vai-space-)?v(\d+\.\d+\.\d+)',tag)
 if m and v<=ver(m[1]):sys.exit('Choose a newer version')
PY
if [[ $(cat ictrek.app/VERSION) != "$v" ]];then
 echo "$v" >ictrek.app/VERSION
 git commit --only ictrek.app/VERSION -m "Release VAI Space $v"
fi
git tag "$tag"
git push --atomic origin main "$tag"
