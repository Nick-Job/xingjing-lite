#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
url=http://127.0.0.1:5216/
function xingjing_ready(){ curl -fs "$url" | grep -q 'XINGJING-LITE'; }
if ! xingjing_ready; then
  node server.cjs &
  pid=$!
  trap 'kill "$pid" 2>/dev/null' EXIT
  for n in {1..50}; do xingjing_ready && break; sleep .15; done
fi
xingjing_ready || { echo "启动失败，请检查 Node.js 和端口 5216。"; exit 1; }
open -a "Google Chrome" "$url"
if [[ -n "$pid" ]]; then
 echo "使用期间请保留窗口。按 Control + C 退出服务。"
 wait "$pid"
fi
