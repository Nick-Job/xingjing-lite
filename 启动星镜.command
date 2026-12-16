#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.local/bin:$PATH"
export XINGJING_PORT=5216
url=http://127.0.0.1:5216/
function xingjing_ready(){ curl -fs --max-time 1 "$url" | grep -q 'XINGJING-STUDIO'; }
if ! xingjing_ready; then
  if curl -s --max-time 1 "$url" >/dev/null; then
    export XINGJING_PORT=5217
    url=http://127.0.0.1:5217/
  fi
fi
if ! xingjing_ready; then
  node server.cjs &
  pid=$!
  trap 'kill "$pid" 2>/dev/null' EXIT
  for n in {1..50}; do xingjing_ready && break; sleep .15; done
fi
xingjing_ready || { echo "启动失败，请检查 Node.js 和端口 $XINGJING_PORT。"; exit 1; }
open -a "Google Chrome" "$url"
if [[ -n "$pid" ]]; then
 echo "使用期间请保留窗口。按 Control + C 退出服务。"
 wait "$pid"
fi
