# Changesets

For each change worth a release note, add a small Markdown file here explaining
what changed for users and choosing a patch, minor or major bump.

```sh
npm run changeset
npm run changeset -- -m "What changed" --minor petal
```

On `main`, the Changesets workflow keeps a “Version Packages” pull request up to
date. It runs `npm run version` to update `CHANGELOG.md` and `package.json`.
Then `scripts/sync-version.mjs` updates `package-lock.json`, `package.blood`,
`src/version.blood` and the README download link.

## Preparing the release

After merging the version PR, build from the merged commit. CI uses ad hoc
signing. Its smoke test checks the packaged app and CLI and prints the app's
signing details. An ad hoc build can pass that test.

For a notarised release, follow the [Developer ID setup](../README.md#packaging-for-other-macs).
Set `PETAL_SIGN_ID` and `PETAL_NOTARY_PROFILE` before building. The bundler
signs the app and image, submits the DMG to Apple and staples the ticket.
Run the distribution checks on that exact image before uploading it.

```sh
export PETAL_SIGN_ID="Developer ID Application: Your Name (TEAMID)"
export PETAL_NOTARY_PROFILE=petal-notary
scripts/bundle.sh --dmg
scripts/verify-dmg.sh dist/Petal.dmg
codesign --verify --strict dist/Petal.dmg
codesign --display --verbose=2 dist/Petal.dmg
xcrun stapler validate dist/Petal.dmg
spctl -a -t open --context context:primary-signature -v dist/Petal.dmg
```

Check that both signatures identify the expected Developer ID and team,
the ticket validates and [Gatekeeper accepts the image](https://developer.apple.com/library/archive/technotes/tn2206/_index.html).
Stop if any check fails. Rebuilding requires a fresh set of checks.

For an explicitly ad hoc release, leave both signing variables unset, run
the build and smoke test above, and clearly label the download as ad hoc
signed and unnotarised. Include the [first-launch instructions](../README.md#download).

Calculate the checksum with `shasum -a 256 dist/Petal.dmg`. Upload that file
as `Petal-<version>.dmg` and match the published asset's checksum before
updating Homebrew.
