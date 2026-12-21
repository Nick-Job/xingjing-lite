#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
arch=${1:-$(uname -m)}
dist=${2:-"$root/dist"}
version=1.3.3
electron_version=43.4.0
cache=${XINGJING_ELECTRON_CACHE:-"$root/.cache/electron"}
case "$arch" in
  arm64|x64) ;;
  *) echo "用法：$0 <arm64|x64> [输出目录]" >&2; exit 1 ;;
esac
mkdir -p "$cache" "$dist"
zip="$cache/electron-v$electron_version-darwin-$arch.zip"
url="https://github.com/electron/electron/releases/download/v$electron_version/electron-v$electron_version-darwin-$arch.zip"
sums="$cache/electron-v$electron_version-SHASUMS256.txt"
if [ ! -f "$sums" ]; then
  curl -fL --retry 3 -o "$sums.tmp" "https://github.com/electron/electron/releases/download/v$electron_version/SHASUMS256.txt"
  mv "$sums.tmp" "$sums"
fi
verify_zip() {
  local expected actual
  expected=$(awk -v file="$(basename "$zip")" '$2 == file || substr($2, 2) == file { print $1 }' "$sums")
  [ -n "$expected" ] || return 1
  actual=$(shasum -a 256 "$zip" | awk '{ print $1 }')
  [ "$expected" = "$actual" ]
}
if [ ! -f "$zip" ] || ! verify_zip; then
  echo "下载 Electron macOS $arch 运行时…"
  curl -fL --retry 3 -o "$zip.tmp" "$url"
  mv "$zip.tmp" "$zip"
fi
verify_zip || { echo "Electron 运行时 SHA-256 校验失败：$zip" >&2; exit 1; }
stage="$dist/.stage/mac-$arch"
python3 -c 'import shutil,sys; shutil.rmtree(sys.argv[1],ignore_errors=True)' "$stage"
mkdir -p "$stage"
ditto -x -k "$zip" "$stage"
app="$stage/星镜.app"
mv "$stage/Electron.app" "$app"
resources="$app/Contents/Resources/app"
mkdir -p "$resources"
swift_target=$([ "$arch" = "arm64" ] && echo arm64 || echo x86_64)
node_include=$(node -p 'require("path").join(process.execPath,"..","..","include","node")')
test -f "$node_include/node_api.h"
clang++ -arch "$swift_target" -std=c++17 -O2 -bundle -undefined dynamic_lookup -mmacosx-version-min=12.0 -I"$node_include" mac/native-hook.mm -framework ApplicationServices -framework Carbon -framework CoreFoundation -o "$resources/native-hook.node"
clang -arch arm64 -arch x86_64 -O2 source/work/lite/typing.c -framework CoreGraphics -o "$resources/typing-mac"
chmod +x "$resources/typing-mac"
cp mac/desktop.cjs mac/preload.cjs mac/media.cjs mac/visualizer.cjs mac/tray.png "$resources/"
cp mac/AppIcon.icns "$app/Contents/Resources/AppIcon.icns"
cp mac/Assets.car "$app/Contents/Resources/Assets.car"
cp server.cjs "$resources/server.cjs"
printf '\nmodule.exports=server\n' >> "$resources/server.cjs"
python3 - "$root/web" "$resources/web" <<'PY'
import shutil,sys
shutil.rmtree(sys.argv[2],ignore_errors=True)
shutil.copytree(sys.argv[1],sys.argv[2])
PY
cp Mesh-Avatar-Studio-LICENSE fflate-LICENSE ws-LICENSE "$resources/"
cat > "$resources/package.json" <<'JSON'
{"name":"xingjing","productName":"星镜","version":"1.3.3","main":"desktop.cjs","description":"星镜工作室"}
JSON
python3 - "$app/Contents/Info.plist" <<'PY'
import plistlib,sys
path=sys.argv[1]
with open(path,'rb') as f: info=plistlib.load(f)
info.update({
  'CFBundleDisplayName':'星镜',
  'CFBundleName':'星镜',
  'CFBundleIdentifier':'studio.xingjing.desktop',
  'CFBundleIconName':'AppIcon',
  'CFBundleIconFile':'AppIcon',
  'CFBundleShortVersionString':'1.3.3',
  'CFBundleVersion':'133',
  'NSCameraUsageDescription':'在本机捕捉角色表情',
  'NSMicrophoneUsageDescription':'在本机分析麦克风声音并驱动口型',
})
with open(path,'wb') as f: plistlib.dump(info,f,sort_keys=False)
PY
xattr -cr "$app"
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict --verbose=2 "$app"
if [ "$arch" = "arm64" ]; then
  out="$dist/星镜-AppleSilicon-Mac.zip"
else
  out="$dist/星镜-Intel-Mac.zip"
fi
python3 -c 'import os,sys; os.path.exists(sys.argv[1]) and os.remove(sys.argv[1])' "$out"
ditto -c -k --keepParent "$app" "$out"
unzip -tq "$out" >/dev/null
echo "$out"
