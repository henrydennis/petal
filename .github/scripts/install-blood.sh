#!/usr/bin/env bash
# GitHub-hosted runners. Update both archive digests with the toolchain pin.
set -euo pipefail
version=$(awk -F'"' '/^[[:space:]]*toolchain:/ {print $2; exit}' package.blood)
case "$version-$(uname -s)-$(uname -m)" in
  0.0.19-Linux-aarch64)
    target=linux-arm64
    sha=248d179c4d42c238a05ab8508b5de2c9ee32782290532274e8056393e46d1e90 ;;
  0.0.19-Darwin-arm64)
    target=macos-arm64
    sha=7cbb55dae59d7224e2d1fb1c6a204a4d360105c258f7a8a0e463637ced922128 ;;
  *)
    echo "No verified Blood $version archive for $(uname -sm)" >&2
    exit 1 ;;
esac

archive="blood-$version-$target.tar.gz"
cd "$(mktemp -d "$RUNNER_TEMP/blood.XXXXXXXX")"
curl --fail --silent --show-error --location --retry 3 --connect-timeout 15 --max-time 120 \
  "https://github.com/anomalyco/blood/releases/download/v$version/$archive" -o "$archive"
echo "$sha  $archive" | shasum -a 256 -c -
tar -xzf "$archive"
./blood --version
echo "$PWD" >> "$GITHUB_PATH"
