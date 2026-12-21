#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export XINGJING_REQUIRE_STABLE_SIGNING=${XINGJING_REQUIRE_STABLE_SIGNING:-1}
npm ci --ignore-scripts --no-audit --no-fund
bash mac/package-release.sh arm64
bash mac/package-release.sh x64
bash windows/package-release.sh
