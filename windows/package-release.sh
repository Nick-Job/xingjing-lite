#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$PWD
dist=${1:-"$root/dist"}
version=1.3.6
electron_version=43.4.0
cache=${XINGJING_ELECTRON_CACHE:-"$root/.cache/electron"}
mkdir -p "$cache" "$dist"
zip="$cache/electron-v$electron_version-win32-x64.zip"
url="https://github.com/electron/electron/releases/download/v$electron_version/electron-v$electron_version-win32-x64.zip"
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
  echo "下载 Electron Windows x64 运行时…"
  curl -fL --retry 3 -o "$zip.tmp" "$url"
  mv "$zip.tmp" "$zip"
fi
verify_zip || { echo "Electron 运行时 SHA-256 校验失败：$zip" >&2; exit 1; }
if [ ! -f node_modules/uiohook-napi/prebuilds/win32-x64/uiohook-napi.node ] || [ ! -d node_modules/node-gyp-build ]; then
  npm ci --ignore-scripts --no-audit --no-fund
fi
test -f node_modules/uiohook-napi/prebuilds/win32-x64/uiohook-napi.node
stage="$dist/.stage/win-x64"
python3 -c 'import shutil,sys; shutil.rmtree(sys.argv[1],ignore_errors=True)' "$stage"
app="$stage/Xingjing"
mkdir -p "$app"
unzip -q "$zip" -d "$app"
mv "$app/electron.exe" "$app/Xingjing.exe"
rm -f "$app/resources/default_app.asar"
resources="$app/resources/app"
mkdir -p "$resources/node_modules"
cp mac/desktop.cjs mac/preload.cjs mac/media.cjs mac/visualizer.cjs mac/tray.png "$resources/"
cp windows/Icon.ico "$resources/Icon.ico"
cp server.cjs "$resources/server.cjs"
printf '\nmodule.exports=server\n' >> "$resources/server.cjs"
python3 - "$root/web" "$resources/web" <<'PY'
import shutil,sys
shutil.rmtree(sys.argv[2],ignore_errors=True)
shutil.copytree(sys.argv[1],sys.argv[2])
PY
cp Mesh-Avatar-Studio-LICENSE fflate-LICENSE ws-LICENSE "$resources/"
cp -R node_modules/uiohook-napi node_modules/node-gyp-build "$resources/node_modules/"
cp node_modules/uiohook-napi/LICENSE "$resources/uiohook-LICENSE"
cat > "$resources/package.json" <<'JSON'
{"name":"xingjing","productName":"星镜","version":"1.3.6","main":"desktop.cjs","description":"星镜工作室"}
JSON
node windows/brand-exe.mjs "$app/Xingjing.exe" windows/Icon.ico
cat > "$app/README-Windows.txt" <<'TXT'
星镜工作室 1.3.6 · Windows x64

1. 将整个「Xingjing」文件夹解压到可写目录（桌面、下载或文档）。
2. 双击「Xingjing.exe」启动。程序未做商业签名，首次运行如出现 SmartScreen 提示，请选择“更多信息 → 仍要运行”。
3. 在「直播」页开启「键鼠展示」后，全局键盘（画面中的全部 63 键，含数字、符号、修饰键和方向键）与全局鼠标即可跨应用联动。星镜只显示按键和鼠标状态，不保存输入内容；输入敏感内容前请退出星镜。
4. 展开「键鼠展示」选项后可以调整「整体缩放」（60%–160%），人物、键盘、鼠标与悬浮键帽会一起缩放并自动保存；「键鼠缩放」（50%–150%，默认 90%）只调整键盘和鼠标的大小，不影响人物，也会自动保存。
5. 摄像头与麦克风首次使用时，请按 Windows 隐私设置提示允许星镜访问；摄像头优先选择 HIK 2K Camera，麦克风优先选择 HECATE 耳机麦克风，手动选择会记住。所有音视频和模型均在本机处理。
6. 直播时在控制台点击“打开直播捕获窗”，再在抖音直播助手中捕获「星镜 · 直播画面」窗口；控制台可隐藏或最小化。

说明：Windows 全局监听基于 uiohook-napi（N-API 预编译模块），无需管理员权限；以管理员身份运行的窗口或安全桌面中的按键可能无法被普通权限应用观察到。
TXT
out="$dist/星镜-Windows-x64.zip"
python3 -c 'import os,sys; os.path.exists(sys.argv[1]) and os.remove(sys.argv[1])' "$out"
(cd "$stage" && zip -qry -X "$out" "Xingjing")
unzip -tq "$out" >/dev/null
echo "$out"
