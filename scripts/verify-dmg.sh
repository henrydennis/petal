#!/bin/bash
# Check the actual download, including the app and CLI inside the disk image.
set -euo pipefail
image=${1:-dist/Petal.dmg}
manifest="$(dirname "$0")/../package.blood"
version=$(awk -F'"' '/^[[:space:]]*version:/ {print $2; exit}' "$manifest")
[[ -n "$version" ]]
hdiutil verify "$image"
work=$(mktemp -d)
mount="$work/mount"
mounted=false
cleanup() {
    if $mounted; then
        hdiutil detach -quiet "$mount" || return 1
    fi
    rm -rf "$work"
}
trap cleanup EXIT
mkdir -p "$mount" "$work/fixture/documents"
hdiutil attach -quiet -readonly -nobrowse -mountpoint "$mount" "$image"
mounted=true

app="$mount/Petal.app"
cli="$app/Contents/MacOS/petal"
plist="$app/Contents/Info.plist"
codesign --verify --strict "$app"
codesign --display --verbose=2 "$app"
lipo "$cli" -verify_arch arm64
# Standalone assignments preserve the commands' exit status under set -e.
applications=$(readlink "$mount/Applications")
bundle_version=$(plutil -extract CFBundleShortVersionString raw "$plist")
minimum_system=$(plutil -extract LSMinimumSystemVersion raw "$plist")
cli_version=$("$cli" --version)
[[ "$applications" == /Applications ]]
[[ "$bundle_version" == "$version" ]]
[[ "$minimum_system" == "15.0" ]]
[[ "$cli_version" == "petal $version" ]]

echo fixture > "$work/fixture/documents/hello.txt"
"$cli" scan "$work/fixture" --json > "$work/scan.json"
"$cli" findings "$work/fixture" --json > "$work/findings.json"
python3 - "$work" "$version" "$cli" <<'PY'
import json, os, pathlib, subprocess, sys
temp = pathlib.Path(sys.argv[1])
scan = json.loads((temp / "scan.json").read_text())
found = json.loads((temp / "findings.json").read_text())
assert scan["schema_version"] == found["schema_version"] == 1
assert scan["petal_version"] == found["petal_version"] == sys.argv[2]
assert scan["files"] == scan["folders"] == 1 and scan["errors"] == 0
assert scan["tree"]["children"][0]["children"][0]["name"] == "hello.txt"
assert found["findings"] == []

# Start with no reader so the write always sees EPIPE, even on a small scan.
reader, writer = os.pipe()
os.close(reader)
with os.fdopen(writer, "wb") as pipe:
    subprocess.run([sys.argv[3], "scan", temp / "fixture", "--json"], stdout=pipe, check=True)
PY
echo "Packaged app and CLI smoke tests passed for Petal $version in $image"
