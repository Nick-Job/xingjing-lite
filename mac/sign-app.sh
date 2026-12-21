#!/bin/bash
set -euo pipefail
app=${1:?"用法：$0 <星镜.app>"}
identity=${XINGJING_SIGN_IDENTITY:-"Xingjing Studio Code Signing"}
if [ "$identity" = "-" ]; then
  require_stable=${XINGJING_REQUIRE_STABLE_SIGNING:-0}
  if [ "$require_stable" = "1" ]; then
    echo "发布构建禁止使用临时签名；请先安装固定代码签名证书。" >&2
    exit 1
  fi
  codesign --force --deep --sign - "$app"
else
  if ! security find-identity -v -p codesigning 2>/dev/null | grep -Fq "\"$identity\""; then
    echo "未找到可用的代码签名身份：$identity" >&2
    exit 1
  fi
  codesign --force --deep --sign "$identity" --timestamp=none "$app"
fi
codesign --verify --deep --strict "$app"
requirement=$(codesign -d -r- "$app" 2>&1 | tail -n 1)
if [ "$identity" != "-" ]; then
  case "$requirement" in
    *cdhash*) echo "签名要求仍绑定构建哈希：$requirement" >&2; exit 1 ;;
    *certificate*) ;;
    *) echo "签名要求未绑定固定证书：$requirement" >&2; exit 1 ;;
  esac
  echo "$requirement"
fi
