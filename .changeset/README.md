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

Once that pull request is merged, build the DMG with `scripts/bundle.sh --dmg`
and check it with `scripts/verify-dmg.sh dist/Petal.dmg`. Upload the verified
image to the GitHub release as `Petal-<version>.dmg`. State the signing and
notarisation status in the release notes.
