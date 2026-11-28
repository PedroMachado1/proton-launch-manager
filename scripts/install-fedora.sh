#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}"
TARGET_DIR="${DATA_HOME}/millennium/plugins/proton-launch-manager"

cd "${REPO_ROOT}"

if [[ ! -d node_modules ]]; then
  echo "[1/3] Installing Node dependencies..."
  npm install
fi

if [[ ! -f .millennium/Dist/index.js ]]; then
  echo "[2/3] Building Millennium frontend (.millennium/Dist/index.js)..."
  npm run build
else
  echo "[2/3] Build found at .millennium/Dist/index.js (rebuilding to ensure latest version)..."
  npm run build
fi

echo "[3/3] Installing plugin to: ${TARGET_DIR}"
mkdir -p "${TARGET_DIR}/backend" "${TARGET_DIR}/.millennium/Dist"

cp -f "${REPO_ROOT}/plugin.json" "${TARGET_DIR}/plugin.json"
cp -f "${REPO_ROOT}/backend/main.lua" "${TARGET_DIR}/backend/main.lua"
cp -rf "${REPO_ROOT}/.millennium/Dist/." "${TARGET_DIR}/.millennium/Dist/"

echo "Done! Restart the Steam client and enable 'Proton & Gamescope Launch Manager' under Millennium -> Plugins."
