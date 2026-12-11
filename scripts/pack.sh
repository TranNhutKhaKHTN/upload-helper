#!/usr/bin/env bash
# Zip the extension folder for a GitHub Release: dist/upload-helper-v<version>.zip
# Personal data (extension/videos.json) is never included.
set -euo pipefail
cd "$(dirname "$0")/.."
ver=$(node -p "require('./extension/manifest.json').version")
mkdir -p dist
out="dist/upload-helper-v$ver.zip"
rm -f "$out"
(cd extension && zip -qr "../$out" . -x "videos.json" -x ".*" -x "*/.*")
echo "Đã tạo $out"
