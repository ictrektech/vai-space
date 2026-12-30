#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
v=${PACKAGE_VERSION:?}
[[ $v == "$(cat VERSION)" && "$v" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]
mkdir -p dist
out=$PWD/dist/vai-space_${v}_pull.tar
tmp=$(mktemp -d "${RUNNER_TEMP:-$HOME/dev/build/vai-space}/space.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
resolve() {
 python3 scripts/record_image.py --resolve --sheet "$1" --component vai-space --repository swr.cn-southwest-2.myhuaweicloud.com/ictrek/vai-space
}
amd=$(resolve AMD_with_cuda)
arm=$(resolve ARM_without_cuda)
[[ $amd == *:amd_* && $arm == *:arm_* ]]
echo "$amd"; echo "$arm"
mkdir "$tmp/root"
printf 'VAI_SPACE_AMD_IMAGE=%s\nVAI_SPACE_ARM_IMAGE=%s\n' "$amd" "$arm" >"$tmp/root/.env"
python3 - "$tmp/root" "$v" <<'PY'
from pathlib import Path
import hashlib,sys,yaml,re
sys.path.insert(0,'scripts')
import chamber_dependency
requirement=chamber_dependency.resolve()
bot=chamber_dependency.resolve_bot()
root=Path(sys.argv[1])
env=dict(l.split('=',1) for l in (root/'.env').read_text().splitlines())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
from entry import entry, bundle
module=bundle()
for p in Path('src').rglob('*'):
 if not p.is_file():continue
 dest=root/p.relative_to('src')
 dest.parent.mkdir(parents=True,exist_ok=True)
 content=p.read_bytes()
 if p.suffix!='.png':
  s=content.decode().replace('__VIVIBOT_RANGE__',bot).replace('__CHAMBER_RANGE__',requirement).replace('__APP_VERSION__',sys.argv[2]).replace('__SHA256__',hashlib.sha256(module).hexdigest())
  for k,v in env.items():s=s.replace('${'+k+'}',v)
  checked=s.replace('__OPENCHAMBER_API_BASE_URL__','') if str(p.relative_to('src'))==entry else s
  assert not re.search(r'__[A-Z_]+__|\$\{\w+_IMAGE\}',checked),p
  content=s.encode()
 dest.write_bytes(module if str(p.relative_to("src"))==entry else content)
load=lambda p:yaml.safe_load((root/p).read_text())
m=load('manifest.yml')
assert m['dependencies']['apps']==[dict(id=chamber_dependency.BOT,version=bot,optional=False),dict(id=chamber_dependency.APP,version=requirement,optional=False)]
sp,=m['spaces']
assert sp['entry']==entry and sp['entry-sha256']==sha(root/entry)
assert all((root/f).is_file() for f in [*sp['styles'],sp['icon'],m['icon'],'README.en.md','README.zh-CN.md','configs.yml','.env'])
assert sha(root/sp['icon']) == sha(root/m['icon']), 'Space and catalog icons must match'
c=load('docker-compose.yml')
assert c['networks']['vos_default']['external']
for v in c['services'].values():
 assert v['image'] in env.values() and v['networks']['vos_default']['aliases']==['vai-space-launcher']
page,=load('routers.yml')['routers']
assert page['id']=='workspace' and page['kind']=='page' and page['entry-point'] and page['iframe-src']=='./app/'+m['id']+'/'
PY
tar -C "$tmp/root" -czf "$tmp/app.tar.gz" .env manifest.yml docker-compose.yml configs.yml routers.yml icon.png README.en.md README.zh-CN.md spaces
python3 scripts/check_offline.py "$tmp/app.tar.gz"
tar -C "$tmp" -cf "$out" app.tar.gz
[[ $(tar tf "$out") == app.tar.gz ]]
