#!/usr/bin/env bash
# VAI build notification (managed by vai/apps/tools/build-notify)
if [[ "${BASH_SOURCE[0]}" == "$0" && -z "${GITHUB_ACTIONS:-}${VAI_BUILD_ACTIVE:-}" ]]; then
  _vai_notify="$(dirname "${BASH_SOURCE[0]}")/.github/vai_notify.py"
  case " $* " in
    *" --help "*|*" -h "*|*" --list "*|*" --dry-run "*|*" --no-feishu "*) ;;
    *) if [[ -f "$_vai_notify" ]] && command -v python3 >/dev/null; then
         exec python3 -I "$_vai_notify" "$BASH" "$0" "$@"
       fi ;;
  esac
  unset _vai_notify
fi
# End VAI build notification
set -euo pipefail
cd "$(dirname "$0")"
[[ $# == 4 && $1 == --sheet && $3 == --images && $4 == vai-space ]] || { echo "Usage: $0 --sheet AMD_with_cuda|ARM_without_cuda --images vai-space"; exit 2; }
case "$2:$(uname -m)" in
 AMD_with_cuda:x86_64) arch=amd64; prefix=amd;;
 ARM_without_cuda:aarch64) arch=arm64; prefix=arm;;
 *) exit 2;;
esac
D=$HOME/dev/build/vai-space
mkdir -p "$D/context" "$D/tmp"
export TMPDIR=$D/tmp GOCACHE=$D/cache GOPATH=$D/gopath CGO_ENABLED=0
if [[ -x "$D/go-tool/usr/lib/go-1.22/bin/go" ]]; then
 export GOROOT=$D/go-tool/usr/lib/go-1.22
 export PATH=$GOROOT/bin:$PATH
fi
go build -trimpath -ldflags="-s -w" -o "$D/context/serve" launcher/main.go
cp launcher/Dockerfile "$D/context/"
repo=swr.cn-southwest-2.myhuaweicloud.com/ictrek/vai-space
tag=${prefix}_$(date +%Y%m%d)_$(sha256sum "$D/context/serve" launcher/Dockerfile|cut -d' ' -f1|sha256sum|cut -c1-10)
docker buildx build --load --provenance=false --sbom=false --platform linux/$arch -t "$repo:$tag" "$D/context"
cid=$(docker run -d --network none --read-only --cap-drop ALL "$repo:$tag")
trap 'docker rm -f "$cid" >/dev/null' EXIT
docker exec "$cid" /serve check
docker restart "$cid" >/dev/null
docker exec "$cid" /serve check
docker push "$repo:$tag"
docker manifest inspect "$repo:$tag" >/dev/null
python3 ictrek.app/scripts/record_image.py --sheet "$2" --component vai-space --repository "$repo" --tag "$tag"
