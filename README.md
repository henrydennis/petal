<p align="center">
  <img src="packaging/AppIcon.png" width="128" height="128" alt="Petal icon">
</p>

<h1 align="center">Petal</h1>

<p align="center">
  <b>Petal tells you what's safe to delete on your Mac, why, and how much space you could recover.</b><br>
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
  <a href="docs/results.png"><img src="docs/results.png" width="920" alt="Petal in Split view with a storage map and expandable folder list"></a><br>
  <sub>Split view keeps the storage map and folder list on the same selection.</sub>
</p>

---

Start with **Orbit** to see which folders take the most space. Open **Split** to follow a
slice into the folder list, or **Outline** to compare files and inspect a folder in detail.
Switch views without losing your place. Petal shows which items are safe to clear and calculates
how much disk space you would get back.

The screenshots and shortcuts below describe the current source tree. The latest published
download may have an earlier interface.

## What Petal tells you

When a scan finishes, Petal lists the space hogs it found, largest first. Here are three of them as
Petal shows them (the sizes are only examples):

| Finding | Label | Why, in Petal's words | What you get back |
|---|---|---|---|
| Xcode build files | **Safe to delete** | Xcode rebuilds these when you next build | What deleting the folder frees, e.g. 14.2 GB |
| Downloads | **Review first** | Old installers and archives tend to pile up here | Choose **Explore** to inspect the folder and pick individual items |
| Unpacked Git data | **Review first** | In 3 repos; `git gc` packs it | Petal deletes nothing here; it copies the `git gc` commands for you to paste in Terminal |

A third label, **Manage in app**, marks data an app looks after itself, such as Docker's disk image
or your Claude Code history; Petal explains it but never offers it for the Trash.

For findings you can delete, Petal estimates what deleting them could free, which on APFS isn't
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
- **Three layouts.** Switch with ⌘1, ⌘2 and ⌘3. Petal remembers the layout, light or dark
  appearance and sidebar visibility between launches.
- **Three chart types.** Use the controls below the map for a sunburst, an icicle with a row for
  each level, or a treemap with boxes sized by space. Choose folder, file kind or safety colours.
- **Search the scan.** Press ⌘F to find files, folders and cleanup suggestions anywhere in the
  scanned tree. Search runs locally and stops at 100 matches.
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
- **Estimated savings.** Petal counts APFS clones and hard links once when estimating savings ([how it works](#what-petal-tells-you)).
- **Snapshots and purgeable space.** On the startup disk Petal lists the APFS snapshots that keep
  deleted files' space in use, and can delete Time Machine's (macOS asks for your password). It also
  shows how much space is *purgeable*, meaning macOS frees it by itself when it needs room.
- **Collect, then clean up.** Drag a row or an Orbit label onto **Collector**, or use **Collect**.
  Check the paths and reclaimable total before confirming **Move to Trash…**. You can put items back
  from the Trash in Finder.
- **Reads protected folders too.** Folders that belong to macOS or other users can be read as an
  administrator. Only those folders are read again, and their sizes slot into the results without a rescan.
- **Safe by design.** Petal only reads file metadata. It never downloads iCloud files that are only in
  the cloud, never sends anything over the network, and has no analytics.

## Screenshots

| | |
|---|---|
| ![Orbit with labels for the largest folders](docs/orbit.png) | ![Outline with an inspector for Library](docs/outline.png) |
| **Orbit** shows where space goes. Each ring takes you one level deeper. | **Outline** shows file counts, each folder’s share of the total and a preview of the selection. |
| ![A scan in progress with the first finding](docs/live.png) | ![Searching for Xcode across the home folder](docs/search.png) |
| **Live scan** shows the current path and early findings while the chart fills in. | **Search** brings up matching findings and paths together. |
| ![Cleanup suggestions limited to Library](docs/findings.png) | ![Collector with three paths selected](docs/collector.png) |
| **Findings** explains each recommendation and how to act on it. | **Collector** shows what the selected paths would free together. |
| ![Icicle chart of the example home folder](docs/icicle.png) | ![Treemap of the same home folder](docs/treemap.png) |
| **Icicle** shows a row for each folder level. | **Treemap** compares the size of sibling folders. |

[See Split in dark mode inside Library](docs/zoom.png). The screenshots use a sample home folder
generated by [`scripts/make-demo-home.py`](scripts/make-demo-home.py).

The [50-second video](https://cdn.jsdelivr.net/gh/henrydennis/petal@main/docs/petal.mp4)
and [slow-motion scan](docs/live-scan.gif) show an earlier version of the interface.

## Install

### Download

**[Download Petal 0.8.0 (DMG)](https://github.com/henrydennis/petal/releases/latest/download/Petal-0.8.0.dmg)** for Apple silicon Macs.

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
Disk Access. Petal works without it. Open **Scan details** using the information or warning
icon in the toolbar to see what Petal could read. Choose **Open Settings…** to open
**System Settings › Privacy & Security › Full Disk Access**. Turn on Petal, then rescan to
include the newly accessible folders.

When you run Petal from a terminal, macOS asks about the terminal app instead of Petal.

### Folders that belong to macOS or other users

Some folders can't be read even with Full Disk Access: other users' home folders, and parts of
`/Library` and `/private/var` that belong to macOS. Choose **File › Read Protected Folders as
Administrator…** and macOS asks for an administrator's password. When Full Disk Access is on
and protected folders remain unreadable, **Scan details** also offers **Read as administrator…**
until you’ve tried it. If Full Disk Access is off, **Scan details** offers **Open Settings…**
even after you dismiss the reminder. The File menu command is still available.

Petal reads just those folders and updates the results in place. Petal itself never runs
as root. It starts a one-off copy of itself with administrator rights, which reads names and sizes,
sends them back and exits. A few folders stay private even to administrators.

### Snapshots and purgeable space

APFS snapshots are frozen copies of a volume. While a snapshot exists, deleting a file doesn't free its
space. **Scan details** shows snapshot counts and the oldest date for the startup disk. APFS doesn't report how much space
each one holds, so when there are snapshots the slice for what Petal couldn't read is called
**Snapshots and unreadable**. Time Machine's local snapshots (a day's worth of quick undo; your backups
are elsewhere) can be deleted from **Scan details**, and Petal then tells you how much that freed.
Snapshots from macOS updates and other apps are left to whatever made them.

*Purgeable* space is space macOS frees by itself when it runs short, such as Time Machine snapshots,
iCloud files it can download again, and some caches. Petal shows it under **All disks** and in **Scan details** when available. It's already included in the chart's sizes.

## Using Petal

On first launch Petal starts scanning the startup disk. Later launches open **All disks**.
Choose a volume, **Scan Home Folder** or **Open folder…**. You can also open a folder from
the command line with `petal ~/Library`.

### Explore

- Click a slice, label or row to select it. Double-click to open a folder or inspect a file.
  In **Split**, click the sunburst centre to open the selection. In **Orbit**, the centre takes
  you up a level. The top bar of the icicle and treemap also takes you up.
- Use the sidebar for common locations and the breadcrumbs for enclosing folders. **All disks**
  lets you look at other volumes without closing the current results.
- **Back** and **Forward** return to previous locations, including a folder’s findings. Each
  history holds up to 640 locations. Adding one more keeps the 512 most recent locations.
- Expand a folder with its disclosure arrow. Sort by **Name**, **Size** or **Files** where shown.
  Sorting leaves the chart in place. In **Outline**, the inspector previews the selection.
- Use the colour menu under the chart to switch between **Folder**, **File kind** and **Safety**.
  Safety colours are green for safe to delete, amber for review first and purple for manage in app.
  Grey means Petal has no finding for that item and its safety is unknown.

### Review and collect

Open **Findings** for the whole scan, or choose **Review** on a folder to limit the list to
that folder. A grouped cleanup appears in a folder only when all its paths are inside it.
Select a finding to see why it matters. Depending on the item you can explore it, add it to
the Collector, copy a suggested command or manage it in its own app.

When a finding covers multiple projects, click a location to inspect its full path and size.
Choose **Add** or **Remove** for one location, or **Add all** to collect the group.
Command suggestions still copy the command for the group.

Petal keeps your home folder, Desktop, Documents, Downloads, Movies, Music, Pictures, Library,
Mail and device backup folders in place. Explore a folder to choose individual items.
Manage Mail in Mail, device backups in Finder and the Trash in Finder.

**Collector** shows each item’s safety label and the estimated savings for the selection.
Click a row to see its full path in **Item details**. Scroll within a long path to read it all.
Remove a row or choose **Clear all** to change the selection. **Undo** is available briefly
for those changes. APFS snapshots may retain some or all of the space after you empty the Trash.

Check the paths before choosing **Move to Trash…**. The confirmation shows the item name or
the number of items. After a move, use Finder to restore items or empty the Trash to free space.

| Keys | Action |
|---|---|
| ⌘1, ⌘2, ⌘3 | Switch to Orbit, Split or Outline |
| ⌥⌘1, ⌥⌘2, ⌥⌘3 | Show a sunburst, icicle or treemap |
| ⌃⌘S | Hide or show the sidebar |
| ⌘F or / | Search the current scan |
| ⌘[ or ⌘] | Go back or forward |
| ↑ or ↓ in Split or Outline | Select the previous or next row |
| ↑ or ↓ in Search | Select the previous or next result |
| ← or → | In Split or Outline, collapse, move to a parent, expand or move to the first child |
| Return | Open the selection in Explore or choose a search result |
| Space or ⌘I | Inspect the selected item in Explore |
| ⌘↑ | Go to the enclosing folder |
| Esc | Close a panel, return to Explore or go up a level |
| ⌘Z | Undo a recent removal or clear in Collector |
| ⌘O | Choose a folder to scan |
| ⌘R | Rescan |
| ⇧⌘D | Show all disks |
| ⌘Q | Quit |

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
full allocation in scan sizes, as Finder counts it. `frees_bytes` is different: it estimates what deleting
all of a finding could free, so clone data shared with files outside it, and hard-linked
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
| `action` | string | `"trash"` (delete its folders), `"git_gc"` (run the `commands`; never delete a `.git` folder), `"command"` (run the tool's own command in `commands`, such as `brew cleanup --prune=all`, rather than deleting the folder) or `"in_app"` (inspect individual items or manage it in its app). More may be added |
| `collectable` | boolean | Whether the app offers its folders for the Trash: true only for `"trash"` |
| `paths` | array of strings | Every folder involved |
| `allocated_bytes` | integer | Allocated size of its folders (for `git_gc`, of the repositories' loose objects) |
| `frees_bytes` | integer or null | Estimated bytes freed after emptying the Trash, before snapshot retention. Null unless `collectable` |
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
| [app.blood](src/app.blood), [ui_loop.blood](src/ui_loop.blood), [view_window.blood](src/view_window.blood) | Window, input and controls |
| [navigation.blood](src/navigation.blood), [search.blood](src/search.blood) | Layouts, selection, history and search |
| [view_orbit.blood](src/view_orbit.blood), [view_outline.blood](src/view_outline.blood), [view_selection.blood](src/view_selection.blood) | Chart labels, folder outline and inspector |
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
for the method and measurements. Node.js runs the CI checks and npm manages
[release notes and versions](.changeset/README.md). The app uses neither at runtime.

### Continuous integration

[CI](.github/workflows/ci.yml) uses [standard GitHub-hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners#standard-github-hosted-runners-for-public-repositories),
which are free for public repositories. New pushes supersede earlier first attempts
on the same PR or branch. Reruns use a separate queue so an old retry cannot
displace a pending check for a newer revision.

1. **checks** runs on Ubuntu ARM64. It verifies version metadata, tests CI recovery,
   checks and lints the Blood sources, and tests and evaluates the trainer.
2. **test** runs on Apple silicon with macOS 15 after the Linux checks pass.
   It runs the full release suite, builds an ad hoc disk image, and verifies the
   packaged app and CLI. A green Linux check alone does not verify the Mac build.

If GitHub fails to assign a Mac, [recovery](.github/workflows/retry-macos.yml)
can requeue just that job. It stops at four total attempts, including any fork
approval attempt. It skips failed tests, manual cancellations and incomplete
job lists. When GitHub omits the PR number for a fork, recovery requires exactly
one PR from that branch, including closed PRs in the count.

Immediately before submitting a retry, recovery checks that the original PR
is open at the same commit or that `main` still points to the failed commit.
GitHub's [job rerun API](https://docs.github.com/en/rest/actions/workflow-runs#re-run-a-job-from-a-workflow-run)
accepts no expected commit, so a push or PR closure during submission can
still leave an older job in the Mac queue. If recovery skips a run or capacity
remains unavailable, use **Re-run jobs** when a Mac is available.

PR jobs have read-only repository access. Recovery runs trusted code from the
default branch and reads GitHub metadata only. To check the retry rules
locally, run `node --test .github/scripts/retry-macos.test.mjs`. When updating
Blood, update both pinned checksums in [the installer](.github/scripts/install-blood.sh).

### Screenshots and video without Screen Recording permission

Petal can render a scripted session to PNGs or record a 30 fps video with `ffmpeg`.
The recorder pauses the app's clock while it captures each frame. The demo generator
allocates about 8 GB of real files. Use a fresh temporary directory for each run.

```bash
demo=$(mktemp -d)
scripts/make-demo-home.py "$demo"
HOME="$demo/alex" PETAL_STATE_DIR="$demo/state" PETAL_HIDE_ACCESS=1 \
PETAL_SNAPSHOT="$demo/petal" PETAL_SCRIPT="until-done 10; wait 1.2; click 1064 105; move 600 75; wait 0.6; shot results; quit" \
./petal "$demo/alex"

HOME="$demo/alex" PETAL_STATE_DIR="$demo/state" PETAL_HIDE_ACCESS=1 \
PETAL_VIDEO="$demo/petal.mp4" \
PETAL_SCRIPT="hide-pointer; until-done 10; wait 1; show-pointer; move 1100 700; glide 1064 105 1; click; wait 2; quit" \
./petal "$demo/alex"
```

Both modes accept `wait S`, `move X Y`, `click`, `until-done MAX` and `quit`.
Coordinates are in points within the window, which defaults to 1240 × 800. Set `PETAL_SIZE=860x560`
to check the smallest layout. PNG scripts also accept `shot NAME`, `burst NAME COUNT MS`,
`type TEXT` and `key NAME` (for example `key down` or `key return`). Video adds `glide X Y S`, `slow-motion N`, `hide-pointer` and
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
