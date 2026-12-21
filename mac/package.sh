#!/bin/bash
set -e
cd "$(dirname "$0")"
root=$(cd .. && pwd)
app="${1:-/Applications/星镜.app}"
resources="$app/Contents/Resources/app"
if [ ! -f "$resources/desktop.cjs" ]; then
  echo "请先准备包含 Electron 运行时的星镜应用，再传入 .app 路径。" >&2
  exit 1
fi
node_include=$(node -p 'require("path").join(process.execPath,"..","..","include","node")')
test -f "$node_include/node_api.h"
arch=$(uname -m)
[ "$arch" = "arm64" ] || arch=x86_64
clang++ -arch "$arch" -std=c++17 -O2 -bundle -undefined dynamic_lookup -mmacosx-version-min=12.0 -I"$node_include" native-hook.mm -framework ApplicationServices -framework Carbon -framework CoreFoundation -o "$resources/native-hook.node"
mkdir -p "$resources/web"
cp desktop.cjs preload.cjs media.cjs visualizer.cjs "$resources/"
cp "$root/server.cjs" "$resources/server.cjs"
printf '\nmodule.exports=server\n' >> "$resources/server.cjs"
cp -R "$root/web/." "$resources/web/"
cp AppIcon.icns "$app/Contents/Resources/AppIcon.icns"
cp Assets.car "$app/Contents/Resources/Assets.car"
sed -i '' 's/浏览器没有摄像头权限，请允许后重试。/请在系统设置中允许星镜访问摄像头后重启。/g;s/浏览器没有麦克风权限，请允许后重试。/请在系统设置中允许星镜访问麦克风后重启。/g;s/请用 Chrome 重新打开。/请重启星镜。/g' "$resources/web/app.js"
printf '{"name":"xingjing","productName":"星镜","version":"1.3.5","main":"desktop.cjs"}\n' > "$resources/package.json"
plutil -replace CFBundleShortVersionString -string 1.3.5 "$app/Contents/Info.plist"
plutil -replace CFBundleVersion -string 135 "$app/Contents/Info.plist"
plutil -replace CFBundleIconName -string AppIcon "$app/Contents/Info.plist"
plutil -replace CFBundleIconFile -string AppIcon "$app/Contents/Info.plist"
[[ -x "$root/mac/sign-app.sh" ]] || chmod +x "$root/mac/sign-app.sh"
bash "$root/mac/sign-app.sh" "$app"
echo "已更新 $app"
