#!/usr/bin/env node
// Changesets owns package.json. Keep the Blood manifest, CLI, app bundle,
// npm lockfile and download links on that same release.
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const { version } = JSON.parse(read("package.json"));
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Invalid release version ${version}`);
const check = process.argv.includes("--check");

function update(file, pattern, replacement) {
  const text = updates.get(file) ?? read(file);
  if (!pattern.test(text)) throw new Error(`Cannot find ${pattern} in ${file}`);
  updates.set(file, text.replace(pattern, replacement));
}

// Validate all inputs before rewriting any file.
const updates = new Map();
update("package.blood", /^(\s*version: )"[^"]+"/m, `$1"${version}"`);
update("src/version.blood", /^(pub const PETAL_VERSION: str = )"[^"]+"/m, `$1"${version}"`);
update("README.md", /Petal \d+\.\d+\.\d+( \(DMG)/g, `Petal ${version}$1`);
update("README.md", /Petal-\d+\.\d+\.\d+\.dmg/g, `Petal-${version}.dmg`);

const lock = JSON.parse(read("package-lock.json"));
lock.version = version;
lock.packages[""].version = version;
updates.set("package-lock.json", JSON.stringify(lock, null, 2) + "\n");

for (const [file, text] of updates) {
  if (text === read(file)) continue;
  if (check) throw new Error(`${file} is out of sync. Run node scripts/sync-version.mjs`);
  writeFileSync(new URL(file, root), text);
}
console.log(`${check ? "Verified" : "Synced"} Petal ${version} in ${[...updates.keys()].join(", ")}`);
