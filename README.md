<p align="center">
  <img src="packaging/AppIcon.png" width="128" height="128" alt="Petal icon">
</p>

<h1 align="center">Petal</h1>

<p align="center">
  <b>Petal tells you what's safe to delete on your Mac, why, and exactly what you'll get back.</b><br>
  A fast disk-space explorer for macOS that understands APFS clones, hard links, snapshots and purgeable space.<br>
  Free and open source, works offline, written in <a href="https://github.com/anomalyco/blood">Blood</a> with a native Metal interface.
</p>

<p align="center">
  <a href="https://github.com/henrydennis/petal/actions/workflows/ci.yml"><img src="https://github.com/henrydennis/petal/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/macOS-15%2B-black?logo=apple" alt="macOS 15+ on Apple silicon">
  <a href="package.blood"><img src="https://img.shields.io/badge/Blood-0.0.19-b3273b" alt="Blood 0.0.19"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/henrydennis/petal@main/docs/petal.mp4"><img src="docs/video-poster.jpg" width="820" alt="Petal in 50 seconds: play the video"></a><br>
  <sub>▶ <b><a href="https://cdn.jsdelivr.net/gh/henrydennis/petal@main/docs/petal.mp4">Watch Petal in 50 seconds</a></b> (with sound)</sub>
</p>

---

Petal shows your disk as a sunburst: the centre is the folder you're looking at, each ring is one
level deeper, and the size of a slice is how much space it takes. Prefer bars or boxes? The same
picture also comes as an icicle or a treemap. It draws the picture *while* it reads, tells you which
big folders are safe to clear, and tells you exactly how much deleting them will free.

## What Petal tells you

When a scan finishes, Petal lists the space hogs it found, largest first. Here are three of them as
Petal shows them (the sizes are only examples):

| Finding | Label | Why, in Petal's words | What you get back |
|---|---|---|---|
| Xcode build files | **Safe to delete** | Xcode rebuilds these when you next build | What deleting the folder frees, e.g. 14.2 GB |
| Downloads | **Review first** | Old installers and archives tend to pile up here | Whatever you pick out of it: click the finding to open the folder |
| Unpacked Git data | **Review first** | In 3 repos; `git gc` packs it | Petal deletes nothing here; it copies the `git gc` commands for you to paste in Terminal |

A third label, **Manage in app**, marks data an app looks after itself, such as Docker's disk image
or your Claude Code history; Petal explains it but never offers it for the Trash.

For findings you can delete, the size is what deleting them *really* frees, which on APFS isn't
always the folder's size. Say you have a 1 GB video and a copy of it made with Finder's
**Duplicate**. That copy is a clone: the two files share the same blocks on disk. Delete just one
and you get almost nothing back; delete both and you get 1 GB, once. Petal works this out for those
findings and for whatever you put in the Collector, counting clones and hard links once. The tests
exercise real hard links, APFS clones and partly edited clones in temporary folders. The
chart's sizes count hard links once too; like Finder, they show each clone at its full allocated
size.

## Highlights

- **Live from the first second.** The chart appears straight away and fills in as Petal reads. Folders
  turn from muted to full colour the moment their total is final. The chart grows in place as one
  piece, folds over into size order when the scan finishes, and zooms like a camera.
- **Three ways to see it.** A sunburst; an icicle, the sunburst unrolled into rows that fall from the
  folder you're in, one per level, with room for names; or a treemap, the folder's contents as boxes
  sized by the space they take. Switch with the **Chart** toggle in the toolbar or ⌘1, ⌘2, ⌘3.
- **Parallel scanning.** Petal reads directory entries in batches with `getattrlistbulk` and
  opens subfolders with `openat`. The [performance notes](docs/PERFORMANCE.md) include measured
  times and file counts for several scan roots.
- **Exact.** Sizes are allocated blocks, so they match Finder's "on disk", and hard links count once.
  For the startup disk, every other APFS volume (macOS itself, Preboot, VM, Recovery…) gets an exact
  slice, so the chart adds up to the disk's used space. The exception is APFS clones: like Finder,
  the chart shows each clone at its full size, so files that share blocks can add up to more than
  the disk really uses.
- **Findings.** Petal checks the usual suspects first (Trash, Downloads, Xcode build files and
  archives, iOS device support and simulators, iPhone backups, Docker's disk image, app caches,
  Homebrew, npm, the pnpm store, Cargo, Gradle, Movies, Mail, `node_modules`, Cargo `target` folders,
  local AI models from Ollama, LM Studio and Hugging Face, Claude Code and Codex histories, Chrome's
  update leftovers, Git repositories bloated with unpacked objects) and labels each **Safe to
  delete**, **Review first** or **Manage in app**, with a one-line explanation. "Manage in app"
  items are never offered for the Trash. Where a tool has its own way to clean up (`git gc`, `brew
  cleanup`, `pnpm store prune`, `docker system prune`), Petal copies the command for you rather than
  deleting anything. The first ones show up within a fraction of a second.
- **Savings you can trust.** Petal quotes what deleting your selection *really* frees, counting APFS
  clones and hard links once ([how it works](#what-petal-tells-you)).
- **Snapshots and purgeable space.** On the startup disk Petal lists the APFS snapshots that keep
  deleted files' space in use, and can delete Time Machine's (macOS asks for your password). It also
  shows how much space is *purgeable*, meaning macOS frees it by itself when it needs room.
- **Collect, then clean up.** Drag folders (or press **+**) into the Collector, check the total, and
  move them to the Trash in one go. Nothing is deleted outright; you can put things back from the Trash.
- **Reads protected folders too.** Folders that belong to macOS or other users can be read as an
  administrator. Only those folders are read again, and their sizes slot into the results without a rescan.
- **Safe by design.** Petal only reads file metadata. It never downloads iCloud files that are only in
  the cloud, never sends anything over the network, and has no analytics.

## Screenshots

| | |
|---|---|
| ![Results with findings](docs/results.png) | ![Scanning, with the chart filling in live](docs/live.png) |
| **Results.** Findings, folder list and the full chart. | **Scanning.** Final folders in colour, the rest still counting. |
| ![Zoomed into Library, hovering Caches](docs/zoom.png) | ![Collector with two items](docs/collector.png) |
| **Explore.** Click a slice to zoom in; hover for sizes. | **Collector.** What deleting your selection frees, exactly. |
| ![The same folder as an icicle](docs/icicle.png) | ![The same folder as a treemap, hovering Library](docs/treemap.png) |
| **Icicle.** One row per level, falling from the folder, with names on the bars. | **Treemap.** The folder's contents as boxes sized by space; click one to go inside. |

<p align="center"><img src="docs/live-scan.gif" width="720" alt="A live scan, slowed down 8×"><br><sub>A real scan of a sample home folder, slowed down 8×.</sub></p>

<sub>All screenshots and the video use a made-up home folder generated by
[`scripts/make-demo-home.py`](scripts/make-demo-home.py), not anyone's real files.</sub>

## Install

### Download

**[Download Petal 0.6.0 (DMG)](https://github.com/henrydennis/petal/releases/latest/download/Petal-0.6.0.dmg)** for Apple silicon Macs.

Petal 0.6 and later require macOS 15 or later. On macOS 13 or 14, use
[Petal 0.5.1](https://github.com/henrydennis/petal/releases/tag/v0.5.1).

1. Open the DMG and drag **Petal** into **Applications**.
2. Open Petal. This build isn't notarized by Apple yet, so macOS says it can't verify the app. Click
   **Done**, then open **System Settings › Privacy & Security**, scroll down and click **Open Anyway**
   next to the message about Petal. You only need to do this once.

Notarizing Petal needs a paid Apple Developer membership. I'm working on the funds for it, and once
it's in place this extra step goes away.

All releases are on the [Releases page](https://github.com/henrydennis/petal/releases).

### Homebrew

```bash
brew install --cask henrydennis/tap/petal
```

The first time Petal opens, macOS needs the same **Open Anyway** step as above, until Petal is
notarized. Update with `brew upgrade --cask petal`.

### Build from source

Use an Apple silicon Mac with macOS 15 or later, the Xcode Command Line Tools
(`xcode-select --install`) and [Blood](https://github.com/anomalyco/blood#get-started).
The compiler version is pinned in [package.blood](package.blood). The exact official packages
are recorded in [package.lock](package.lock).

```bash
git clone https://github.com/henrydennis/petal.git
cd petal
blood pkg fetch
scripts/bundle.sh
```

Open `dist/Petal.app` or drag it into **Applications**. The script signs the app ad hoc
for use on the Mac that built it. Add `--dmg` to create a disk image as well.
Run `scripts/verify-dmg.sh dist/Petal.dmg` to verify the image, signature, version
and CLI using the copy inside the disk image.

To launch the app directly or build a standalone command-line executable, specify
the `petal.main` entry point. The project also has separate entry points for the
classifier trainer and APFS integration check.

```bash
blood run --release petal.main -- ~/Downloads
blood build --release petal.main -o petal
./petal scan ~/Downloads --json
```

### Full Disk Access

macOS keeps some folders private (Mail, Messages, Safari, other apps' data) unless an app has Full
Disk Access. Petal works without it, but shows how much it couldn't read, and offers a button
that opens **System Settings › Privacy & Security › Full Disk Access**. Turn Petal on there; the card
in Petal notices within a couple of seconds and offers to rescan.

When you run Petal from a terminal, macOS asks about the terminal app instead of Petal.

### Folders that belong to macOS or other users

Some folders can't be read even with Full Disk Access: other users' home folders, and parts of
`/Library` and `/private/var` that belong to macOS. Choose **File › Read Protected Folders as
Administrator…** (or click the button on the card Petal shows) and macOS asks for an administrator's
password. Petal then reads just those folders and updates the results in place. Petal itself never runs
as root. It starts a one-off copy of itself with administrator rights, which reads names and sizes,
sends them back and exits. A few folders stay private even to administrators.

### Snapshots and purgeable space

APFS snapshots are frozen copies of a volume. While a snapshot exists, deleting a file doesn't free its
space. Petal lists the startup disk's snapshots with their dates. APFS doesn't report how much space
each one holds, so when there are snapshots the slice for what Petal couldn't read is called
**Snapshots and unreadable**. Time Machine's local snapshots (a day's worth of quick undo; your backups
are elsewhere) can be deleted from the snapshots card, and Petal then tells you how much that freed.
Snapshots from macOS updates and other apps are left to whatever made them.

*Purgeable* space is space macOS frees by itself when it runs short, such as Time Machine snapshots,
iCloud files it can download again, and some caches. Petal shows it on the Disks screen and at the top of
the results. It's already included in the chart's sizes.

## Using Petal

The first time you open Petal it starts scanning your startup disk straight away. After that it opens
on the **Disks** screen, with your volumes, **Scan Home Folder** and **Choose Folder…**.

- **Hover** a slice or a row to see its size; the two stay in sync.
- **Click** a folder (in the chart or the list) to zoom in. Click the centre (the bar along the top of
  the icicle or treemap), or use the breadcrumbs, to go back up. In the treemap, a folder that holds
  little but one other folder (an app's `Contents`, say) opens straight through to what's inside.
- **Chart** in the toolbar draws the same folders as a sunburst, icicle or treemap; **Colour** colours
  them by folder, kind or safety.
- **Colour: Safety** colours what the findings cover: green if safe to delete, amber if worth a
  review first, purple if it's for its app to manage. Everything else is grey, which means no
  finding covers it, not that it's safe.
- **Click a finding** to open its folder in the chart; press **+** on it to collect it.
- In the list, **⌕** reveals an item in Finder and **+** adds it to the Collector.
- **Move to Trash…** asks for confirmation, moves the collected items to the Trash, and updates every
  total in place without rescanning.
- **File › Read Protected Folders as Administrator…** reads the folders that couldn't be read, after
  asking for an administrator's password.

| Keys | Action |
|---|---|
| ⌘O | Choose a folder to scan |
| ⌘R | Rescan |
| ⌫, Esc or ⌘↑ | Go to the enclosing folder |
| ⇧⌘D | Back to the Disks screen |
| ⌘1, ⌘2, ⌘3 | Show the chart as a sunburst, icicle or treemap |
| ⌘Q | Quit |

You can also pass a folder on the command line: `petal ~/Library`.

## Command line

Two commands work without opening a window, for scripts and coding agents. Add `--json` for
machine-readable output; without it they print a short summary.

```bash
petal scan ~/Library --json                  # sizes of a folder and what's in it
petal scan ~/Library --json --depth 3 --top 10
petal findings --json                        # findings in your home folder
petal findings ~/code --json                 # findings in another folder
```

From the app bundle, run `/Applications/Petal.app/Contents/MacOS/petal`. (A folder called `scan`
or `findings` in the current folder now needs `./`: `petal ./scan` opens it in the app.)

- `--depth N` lists N levels of folders below the scanned folder (default 2).
- `--top N` lists the N largest items in each folder (default 20). The rest are added up into one
  `"other"` entry, so a folder's entries always add up to its size.
- Invalid arguments print the usage on stderr and exit with status 2. A folder that's missing or
  can't be read prints a plain message on stderr (never JSON) and exits with status 1.

**Sizes.** Every size is a whole number of bytes, and is *allocated* size (blocks on disk, like
Finder's "on disk"). A file with several hard links is counted once. An APFS clone is counted at its
full allocation in scan sizes, as Finder counts it. `frees_bytes` is different: it's what deleting
all of a finding would really free, so clone data shared with files outside it, and hard-linked
files with links outside it, free nothing and aren't counted.

**Text.** Output is UTF-8. A name that isn't valid UTF-8 has its invalid bytes replaced with U+FFFD
(`�`), so such a path can't be used to open the file.

**Stability.** `schema_version` is 1. Fields may be added in any release, so ignore fields you don't
know. Fields are never removed or renamed, nor their meaning changed, without increasing
`schema_version`.

### `petal scan PATH --json`

| Field | Type | Meaning |
|---|---|---|
| `schema_version` | integer | Version of this schema: 1 |
| `petal_version` | string | Petal's version, such as `"0.5.0"` |
| `command` | string | `"scan"` |
| `root` | string | The folder scanned, as an absolute path. Scanning `/` reads the startup disk's Data volume, so this is where it's mounted (usually `/System/Volumes/Data`) |
| `size_bytes` | integer | Total size. For the startup disk this includes the other APFS volumes and what couldn't be read, so it matches the disk's used space |
| `files` | integer | Files counted (each name of a hard-linked file counts) |
| `folders` | integer | Folders inside `root` |
| `errors` | integer | Entries that couldn't be read |
| `unreadable` | array | Folders that couldn't be read: `{"path": string, "whole": bool}`; `whole` is false when only some entries in it failed |
| `cloud_only_folders` | integer | iCloud folders whose contents are only in the cloud, which Petal skips rather than downloads |
| `purgeable_bytes` | integer or null | Space macOS can free by itself, when `root` is a whole volume |
| `snapshots` | array | On the startup disk, its APFS snapshots: `{"name": string, "created": integer}` (seconds since 1970) |
| `depth`, `top` | integer | The limits used |
| `tree` | entry | The scanned folder, as an entry |

Each entry has:

| Field | Type | Meaning |
|---|---|---|
| `name` | string | File or folder name |
| `path` | string or null | Absolute path; null for `slice` and `other` |
| `kind` | string | `"folder"`, `"file"`, `"slice"` (space with nothing to open, such as the macOS volume or "Not readable" on the startup disk) or `"other"` (smaller items added up) |
| `size_bytes` | integer | Size, including everything inside |
| `files` | integer | Files inside (1 for a file) |
| `own_bytes` | integer | Folders whose contents are listed: the folder's own allocation, so `own_bytes` plus the children's `size_bytes` equals `size_bytes` |
| `children` | array | Folders above the depth limit: their contents, largest first, at most `top` entries plus one `other` |
| `count` | integer | `other` entries only: how many items were added up |

### `petal findings [PATH] --json`

`PATH` defaults to your home folder, as in the app. The CLI calculates `frees_bytes`
after the scan finishes so that it can account for links created during the scan.
The live app can show an early estimate and refresh it when it detects changes
within the scanned folder. If you create or remove a hard link outside that
folder, rescan to update the estimate.

| Field | Type | Meaning |
|---|---|---|
| `schema_version`, `petal_version` | | As for `scan` |
| `command` | string | `"findings"` |
| `root` | string | The folder scanned |
| `min_size_bytes` | integer | Findings whose allocated size is below this are left out (50 MB) |
| `findings` | array | Largest first |

Each finding has:

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Stable machine name, such as `"xcode_build_files"`, `"node_modules"` or `"unpacked_git_data"`. A tool that keeps its data in more than one place (LM Studio, pnpm) can have a finding for each, with the same id |
| `title` | string | What the app shows, such as `"Xcode build files"` |
| `explanation` | string | The app's one-line explanation |
| `safety` | string | `"safe"` (rebuilt or downloaded again when needed), `"review"` (look first: it may hold things you want) or `"manage_in_app"` (it belongs to an app, such as Docker's disk image or your Claude Code conversations: clear it there, never delete it) |
| `action` | string | `"trash"` (delete its folders), `"git_gc"` (run the `commands`; never delete a `.git` folder), `"command"` (run the tool's own command in `commands`, such as `brew cleanup --prune=all`, rather than deleting the folder) or `"in_app"` (manage it in its app; nothing to run). More may be added |
| `collectable` | boolean | Whether the app offers its folders for the Trash: true only for `"trash"` |
| `paths` | array of strings | Every folder involved |
| `allocated_bytes` | integer | Allocated size of its folders (for `git_gc`, of the repositories' loose objects) |
| `frees_bytes` | integer or null | Exactly what deleting all of `paths` would free; null unless `collectable` |
| `commands` | array of strings | Shell commands to run instead of deleting: `git gc` for each repository, or the one command for `"command"`; empty otherwise |

## How it works

The app, CLI, administrator helper and [path classifier trainer](tools/path-classifier/README.md)
are written in Blood. The desktop app uses the official `ui`, `ui.desktop` and `objc` packages
for Metal rendering, AppKit menus, the folder picker and native confirmation dialogs.
The sunburst and icicle share a partition of the current folder. The treemap lays out the
same top-level entries as rectangles. The `motion` package animates changes to their boundaries.

1. **Outline.** Petal starts watching the selected folder with `watch` before reading it.
   The first listing fills in the top level. Petal previews the next level while priority
   work is pending, or fills it in as the main walk reaches each folder.
2. **Hotspots.** Recognised folders from the findings catalog are scanned in parallel.
   The rest of the walk reuses those results. A top-level hotspot supplies its own preview.
3. **Main walk.** The scanner uses the Darwin record decoder from `walk` and Blood's
   task pool. It keeps a live summary of the top four levels and marks finished folders
   as their totals become final.
4. **Results.** The UI receives a flat tree sorted by size. Background tasks calculate
   savings, and filesystem events trigger fresh listings of affected directories.
   The path classifier supplies colours. Separate findings rules determine cleanup guidance.

| Source | Responsibility |
|---|---|
| [main.blood](src/main.blood), [cli.blood](src/cli.blood) | Launch modes, CLI arguments and output |
| [app.blood](src/app.blood), [ui_loop.blood](src/ui_loop.blood), [view_window.blood](src/view_window.blood) | Window, input, navigation and controls |
| [worker.blood](src/worker.blood), [session.blood](src/session.blood) | Worker queues, cancellation, scan state and refresh |
| [scan_passes.blood](src/scan_passes.blood), [scan_walk.blood](src/scan_walk.blood), [dirlist.blood](src/dirlist.blood) | Directory traversal and metadata |
| [disk.blood](src/disk.blood), [scan_frees.blood](src/scan_frees.blood) | APFS volumes, snapshots, hard links and clone accounting |
| [findings.blood](src/findings.blood), [safety.blood](src/safety.blood), [collector.blood](src/collector.blood) | Cleanup guidance, selection and Trash |
| [admin.blood](src/admin.blood), [admin_auth.blood](src/admin_auth.blood) | Administrator requests and metadata replies |
| [chart.blood](src/chart.blood), [sunburst.blood](src/sunburst.blood), [treemap.blood](src/treemap.blood), [motion.blood](src/motion.blood) | Layout, animation and hit testing |

## Development

Run the project checks from the repository root. The clone tests require an APFS temporary folder.

```bash
blood check src tools
blood lint src tools
blood test --release
blood run --release petal.trainer.main -- eval
blood build --release petal.main -o petal
./petal --bench-scan ~/Library 6
./petal --bench-live ~/Library 3
./petal --check-access
```

The explicit paths check all Petal sources, including the trainer. Blood 0.0.19's
unscoped check also visits unused class registration functions in the upstream `objc`
package and rejects their raw-memory requirements.

For an independent check of deletion estimates, run
`blood run --release petal.apfs_check.main`. It creates a temporary 300 MiB sparse
disk image, mounts it without opening Finder, compares the predicted savings with
the space released by removing test files, then detaches and removes the image.

`bench/ab.sh` runs two builds alternately and compares their medians. It checks the file,
node and byte counts before reporting a result. See [docs/PERFORMANCE.md](docs/PERFORMANCE.md)
for the method and measurements. Node.js and npm are only used for
[release notes and version management](.changeset/README.md).

### Screenshots and video without Screen Recording permission

Petal can render a scripted session to PNGs or record a 30 fps video with `ffmpeg`.
The recorder pauses the app's clock while it captures each frame. The demo generator
allocates about 8 GB of real files. Use a fresh temporary directory for each run.

```bash
demo=$(mktemp -d)
scripts/make-demo-home.py "$demo"
HOME="$demo/alex" PETAL_STATE_DIR="$demo/state" PETAL_HIDE_ACCESS=1 \
PETAL_SNAPSHOT="$demo/petal" PETAL_SCRIPT="until-done 10; wait 1.2; shot results; quit" \
./petal "$demo/alex"

HOME="$demo/alex" PETAL_STATE_DIR="$demo/state" PETAL_HIDE_ACCESS=1 \
PETAL_VIDEO="$demo/petal.mp4" \
PETAL_SCRIPT="hide-pointer; until-done 10; wait 1; show-pointer; move 1100 700; glide 904 363 1; click; wait 2; quit" \
./petal "$demo/alex"
```

Both modes accept `wait S`, `move X Y`, `click`, `until-done MAX` and `quit`.
Coordinates are in points within the window. For PNGs, use `shot NAME` or
`burst NAME COUNT MS`. Video adds `glide X Y S`, `slow-motion N`, `hide-pointer` and
`show-pointer`.

### Packaging for other Macs

`scripts/bundle.sh` signs ad hoc by default. For a notarized release, use a
Developer ID and a saved keychain profile.

```bash
PETAL_SIGN_ID="Developer ID Application: Your Name (TEAMID)" PETAL_NOTARY_PROFILE=petal-notary scripts/bundle.sh --dmg
```

Save the notary profile once with `xcrun notarytool store-credentials petal-notary`.
Follow the [release checklist](.changeset/README.md#preparing-the-release) to check
the signer and the stapled ticket on the exact image you plan to upload. macOS ties
Full Disk Access to the code signature, so a stable Developer ID signature also keeps access granted
across updates.

## Credits

- Inspired by [DaisyDisk](https://daisydiskapp.com), which pioneered the sunburst disk explorer on
  the Mac. Petal is an independent project, not affiliated with it.
- The "smaller objects" segment, which shows a folder's too-small files together instead of
  leaving them out, comes from Taras Brizitsky's
  [Sunburst — An interactive guide](https://tbrizitsky.github.io/Sunburst-article/) (code CC0).
- Built with [Blood](https://github.com/anomalyco/blood) and its
  [official packages](https://github.com/anomalyco/blood/tree/v0.0.19/pkg).
- The promo video was edited in Tesseract with motion graphics made in
  [Remotion](https://www.remotion.dev), and narration and music from [ElevenLabs](https://elevenlabs.io).

## License

[MIT](LICENSE)
