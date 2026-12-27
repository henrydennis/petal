# Measuring Petal’s scanner

A useful scan reports the same files and allocated bytes each time on a stable tree. The live chart should reach that total without changing a folder after it has been marked complete. Petal has separate benchmarks for the finished scan and for the chart during a scan.

## Petal 0.7.1

The largest scan speedup was in a tree of 10,000 empty folders. Median scan time fell from 112.5 to 19.5 ms. We also measured shorter scans for a collection of albums and a set of mixed projects. A single folder containing 50,000 files showed no reliable improvement.

| Workload | 0.7.0 median (ms) | 0.7.1 candidate median (ms) | Pairs faster on candidate | Median peak RSS (MiB), old / new |
| --- | ---: | ---: | ---: | ---: |
| 10,000 empty folders | 112.5 | 19.5 | 48 of 48 | 20.1 / 19.4 |
| 100,000 files in 400 albums | 61 | 43 | 45 of 48 | 22.9 / 24.3 |
| 32,420 files in 200 projects | 26 | 19 | 47 of 48 | 17.0 / 18.8 |
| 50,000 files in one folder | 238.5 | 248 | 21 of 48 | 19.7 / 19.6 |

For the single large folder, an initial 20-pair run showed a slowdown from 163 to 195 ms. In the 48 pairs above, individual scans ranged from 100 to 494 ms on 0.7.0 and from 100 to 486 ms on the candidate. The candidate took 1 ms longer at the median of the paired differences. Peak memory also rose slightly on albums and projects.

We compared the executable from the published 0.7.0 disk image with a Blood 0.0.19 release build containing changes #40 through #94, before updating its version number. We used an Apple M5 Pro with 18 logical CPUs, 48 GiB of memory, macOS 26.5.1 and internal APFS storage. These warm-cache measurements cover tree construction on one Mac. They exclude launching the app and drawing the chart.

Each of two sessions ran one warm-up per build and 24 pairs per workload. We reversed the workload order in the second session and alternated which build ran first in each pair. Each run started a new process with `/usr/bin/time -l petal --bench-scan PATH 1`. The table uses Petal’s scan timer and the peak resident size reported by `time`.

Each album held 250 files. Each project had two manifests, 10 source files, 100 dependency files and 50 build files. Every tenth project also had a 3 MiB dependency file. In each set of numbered files, the first file and every hundredth after it held 4 KiB. The rest were empty.

Both builds reported the same file, byte and node counts in every pair, with no errors or cloud-only files. Parsed JSON matched across all four trees for default scans, two limited listings (`--depth 1 --top 20` and `--depth 2 --top 15`), complete listings (`--depth 10 --top 50010`) and `findings`.

## Second Blood tuning pass

On the demo home, computing findings and cleanup estimates took 46% less time than Petal 0.5.1 and 38% less than the first Blood tuning pass. Avoiding a second listing helped most in shallow trees. The smallest differences on deep, file-heavy trees were within the variation between runs.

These are medians from an Apple M5 Pro with 18 logical CPUs, 48 GiB of RAM, macOS 26.5.1 and internal APFS storage. We compared the released Rust 0.5.1 executable with ad hoc release bundles built using Blood 0.0.19. The previous Blood build was commit `73bde37` (#32). The 48-round comparison used `b1722a5` for the new build, before the worker limit for very wide folders and the CLI freshness fix described below. Both local Blood builds report 0.6.0 and include work after the public 0.6.0 release.

| Workload | Rust ms | Previous Blood ms | New Blood ms | Peak RSS in MiB, in the same order |
| --- | ---: | ---: | ---: | ---: |
| Findings with savings | 456.6 | 399.5 | 245.8 | 34.1 / 31.8 / 18.9 |
| Demo home | 255 | 212 | 213 | 33.1 / 31.4 / 31.1 |
| Demo home with live chart | 260 | 240 | 230 | 33.4 / 31.8 / 31.6 |
| System frameworks | 95 | 80 | 78 | 24.6 / 19.6 / 19.5 |
| `/usr/share` | 45.5 | 42 | 44.5 | 19.4 / 17.0 / 16.6 |
| 25,040 files in Downloads | 102 | 99 | 53 | 20.1 / 18.6 / 18.6 |
| 25,000 files in one folder | 176.5 | 77 | 84.5 | 19.3 / 17.2 / 17.3 |
| 80,000 files in 400 albums | 204 | 205 | 104 | 29.2 / 21.8 / 21.8 |
| 5,000 mostly empty folders | 102 | 54 | 30.5 | 16.8 / 14.9 / 15.1 |
| 40,080 hard-linked names | 77 | 78.5 | 39 | 22.3 / 17.8 / 17.8 |
| Nested project folders | 107 | 74 | 74 | 20.3 / 17.4 / 17.4 |
| 100,000 files in 1,000 folders | 144 | 140 | 140 | 33.4 / 26.9 / 26.7 |
| Same files five levels deeper | 141.5 | 137.5 | 137.5 | 32.9 / 26.4 / 26.1 |

Each workload ran in two sessions, in reverse workload order the second time. Each session had one warm-up per executable and 24 measured rounds, with all six running orders shuffled in each block of six. The table pools all 48 samples per executable. Each run started a new process. The scan and live timers measure tree construction and the live benchmark takes a snapshot every 100 ms. Findings include process startup, estimation and JSON output. Memory is peak resident set size from `/usr/bin/time -l`. These are warm-cache measurements on one Mac. They do not predict whole-disk performance.

The runs checked file, byte, node, error and cloud-only counts. All live runs agreed with the final tree. No completed folder changed size, and all 11 early findings matched. Text and JSON output on the demo home matched after normalizing the version. Separate full exports compared 476,920 paths across 12 trees, including each directory's own allocation and the sum for every device and inode. The name credited for a multiply linked file can differ across parallel walks.

The 25,000-file folder varied between sessions. The previous and new Blood medians were 59 and 59 ms in the first session, then 94 and 92.5 ms in the second. The pooled median for the new build was 7.5 ms higher despite those close within-session results. The `/usr/share` lead over Rust also varied. The new build took 41 ms versus 44.5 ms in the first session and 55.5 ms versus 52.5 ms in the second.

### Very wide folders

A separate stress test generated ten groups of 100 folders, each holding 1,000 files. One file in every hundred contained a small payload. With the full task pool the new Blood scanner built the one-million-file tree in 1,724.5 ms versus 1,700 ms for Rust across 18 balanced rounds. A pool-width experiment showed that more simultaneous bulk reads increased kernel work.

The final change limits the number of extra workers for these very wide listings. In six new rounds covering every process order, median scan time was 1,547.0 ms for the final package, 1,753.0 ms for #32 and 1,731.5 ms for Rust. Median peak memory was 107.3, 111.6 and 223.5 MiB respectively. Every run reported 1,000,000 files, 1,001,011 nodes, 40,960,000 allocated bytes and zero errors.

### CLI output and interface work

The early findings speedup in the table used ownership information gathered during the scan. A hard link created later could change what deletion would free. The final CLI measures savings after the scan, so the earlier findings timing does not describe the final command.

The live app can reuse the early estimate. It watches only the scanned folder and its descendants. Creating or removing a hard link outside that tree may leave the estimate stale until the next scan.

Eight JSON reports matched the previous Blood build byte for byte. In 12 alternating runs per case, the complete 100,000-file export went from 184.5 to 177.3 ms and from 81.9 to 53.5 MiB. The same tree with `--depth 2 --top 20` went from 149.6 to 149.7 ms and from 27.2 to 13.9 MiB. The full demo-home export took longer (283.4 to 293.8 ms) and used less memory (98.0 to 68.1 MiB). Each timed command wrote its output to the null device.

| Synthetic operation | Previous Blood ms | New Blood ms |
| --- | ---: | ---: |
| 50,000 siblings · growing | 3.876 | 0.905 |
| 50,000 siblings · settled | 7.500 | 0.243 |
| Resize 1,200 icicle marks | 2.068 | 0.015 |
| Redraw 2,500 selections | 4.538 | 0.125 |
| Select 2,500 projects | 7.587 | 0.171 |
| Update 2,500 folders | 29.126 | 0.228 |
| 2,500 events · 20,000 folders | 55.183 | 0.409 |

These component times exclude disk I/O and GPU presentation. Live snapshots and chart updates used seven alternating runs, headless Collector redraws used nine, and selection, refresh and file-event lookup used 15. A deterministic replay compared 178,117 records of ordering, geometry, colour and animation in all three chart modes.

## First Blood tuning pass

On a Mac17,8 with 18 logical CPUs, 48 GiB RAM, macOS 26.5.1 and internal APFS storage, we compared the released 0.5.1 and 0.6.0 executables with the tuned Blood build from its ad hoc app bundle. Each workload had one warm-up per executable and 24 measured rounds. All six possible running orders appeared four times. Each run started a new process. These are medians on one machine. Background activity and filesystem caches can change the results, particularly for the generated trees.

| Workload | 0.5.1 ms | 0.6.0 ms | Tuned ms | Peak RSS in MiB, in the same order |
| --- | ---: | ---: | ---: | ---: |
| `/usr/share` | 39 | 38 | 34 | 19.4 / 22.1 / 16.7 |
| `/System/Library/Frameworks` | 95 | 117 | 80.5 | 24.5 / 32.7 / 19.6 |
| Demo home | 251.5 | 247 | 222.5 | 33.0 / 50.1 / 31.5 |
| Demo home with the live chart | 250 | 250 | 215 | 33.4 / 49.3 / 31.5 |
| Demo home findings, including estimates | 445.5 | 441.7 | 383.7 | 34.1 / 49.8 / 31.7 |
| 25,000 files in one folder | 102 | 99 | 51 | 19.3 / 17.4 / 17.2 |
| 100,000 files across 1,000 folders | 117 | 114 | 113 | 33.4 / 40.6 / 26.9 |
| Same folders under five extra levels | 117.5 | 116 | 113.5 | 32.9 / 40.0 / 26.4 |

The scan timer covers tree construction. The live timer samples the same scan every 100 ms and reports to the nearest 10 ms. The findings timer covers the entire JSON command, including launch and reclamation estimates. Peak RSS is the maximum resident set size from macOS `/usr/bin/time -l` for each process. The demo home was generated by `scripts/make-demo-home.py` and used as `HOME` for all three executables.

The benchmarks checked file counts, nodes, allocated bytes, errors and cloud-only counts in every scan. All live runs passed the final-size check, with zero changes to settled folders and all 11 early findings correct. The demo home produced the same text and JSON for scans and findings, allowing for the version field. On system trees, different workers may reach a hard link first, so attribution can move between names. Compare the sum for each device and inode, alongside the full set of paths and folder allocations.

## Original migration measurements

Measured on a Mac17,8 with 18 logical CPUs, 48 GiB RAM, macOS 26.5.1 and an internal APFS volume. The reference was the pre-migration Petal 0.5.1 release build. The Blood 0.0.19 build used the application’s scan, disk, clock, findings and live-chart sources with a minimal headless entry point. These timings cover the scan itself. They exclude application launch, rendering and estimates of reclaimable space.

Each session ran one warm-up pair followed by ten pairs per path. The first binary alternated each round. Each process performed a single scan. The two numbers in each time column are the medians in milliseconds from two separate sessions, in the same order for both binaries.

| Scan root | Files | Nodes | Allocated bytes | Reference ms | Blood ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/usr/share` | 19,288 | 20,180 | 265,641,984 | 41 / 40 | 40.5 / 39 |
| Generated folders | 100,000 | 101,011 | 40,960,000 | 34.5 / 118 | 33 / 116 |
| Same folders under five more levels | 100,000 | 101,016 | 40,960,000 | 40 / 116 | 38 / 115 |
| `/System/Library/Frameworks` | 26,311 | 40,905 | 835,784,704 | 104.5 / 94 | 183 / 117.5 |

Every pair agreed on all three counts, with zero errors and zero cloud-only folders. A separate recursive `lstat` walk also confirmed the `/usr/share` totals. The generated tree had ten groups of 100 directories, each with 100 files. Every tenth file held 128 bytes and the rest were empty. The deeper run started five directories above that tree.

The generated workload varied substantially between sessions for both binaries. On the directory-heavy Frameworks tree, the Blood median was slower in both sessions. These measurements cover selected folders on one machine. Whole-disk performance and peak memory on a multi-million-file tree remain unmeasured.

The complete release executable was also checked against the reference on the 7.92 GB synthetic home in `scripts/make-demo-home.py`. With 64,734 files, text and JSON output matched byte for byte for both `scan` and `findings`. The JSON scan listed four levels with up to 25 children per folder. Both executables reported a median of 0.25 s for two live scans. In both runs the final counts agreed, no settled folder changed size, and all 11 early findings matched the finished tree.

## How the scan works

- **Directory reads.** `src/dirlist.blood` requests 32 KiB batches from Darwin’s `getattrlistbulk` and decodes them with the official Blood `walk` package. The scanner includes hidden and ignored files. It checks mount devices, detects dataless entries and disables cloud materialization for the process.
- **Parallel work.** The scanner assigns sibling IDs in listing order before workers append descendants to a shared tree. A scan starts with up to five workers to reduce directory-open contention. Every 32 directories it reassesses the average file count. Between 48 and 511 files per directory the scanner can use the whole task pool. At 512 or more, concurrent bulk reads can saturate the filesystem. The scanner then lends up to three additional worker slots above the original five, subject to the pool width. The estimate pass shares the smaller worker budget across nested folders. No worker waits for a slot while holding a parent directory open.
- **Early results.** `src/scan_passes.blood` keeps the root listing and scans existing, non-overlapping hotspots first. A separate preview of the next level is useful only where those jobs delay the main walk. Top-level hotspots publish their own children. `src/live.blood` keeps stable IDs for directories in the top four levels and adds deeper totals at the nearest visible ancestor. Once a child becomes visible it keeps its place. Only the remaining children need sorting on later snapshots.
- **Reports.** The desktop keeps a complete tree. The CLI folds files below the requested depth into their folder totals and counts each hard-linked inode once. The findings command keeps the file names used by the catalog, project detectors and Git accounting. The JSON writer reuses one path buffer and an explicit stack. When a result exceeds the pretty printer's depth or size limit, it emits compact JSON.
- **Volume accounting.** A startup scan walks the Data volume. Other APFS volumes and the unreadable remainder appear as separate slices. The progress bar uses the volume’s item count when available. The ETA smooths throughput over three seconds and waits for at least 1.5 seconds and 1% of the items.
- **Updates.** The official `watch` package reports changes. A burst of events builds a temporary name index for wide folders visited more than once. `src/scan_changes.blood` rereads changed listings, walks new folders and carries size and file-count deltas up to the root. A batch restores sibling order once per affected parent. Tests compare the attached paths, kinds, sizes and file counts against a fresh scan.
- **Reclaimable space.** During live priority scans the scanner requests sharing flags. A complete, unshared catalog folder can reuse its allocated size as the estimate. A hard link, shared extent, missing attribute, skipped branch or read error invalidates this shortcut. Grouped selections and changed folders still get a separate survey. Single files use a direct metadata query with a listing fallback for incomplete results. A hard-linked file counts after every link is selected. A pure clone family counts once when every member is selected. An edited clone contributes its private allocation.

## Reproducing the checks

Run from the repository root on macOS with an APFS temporary directory.

```sh
blood build --release petal.main -o /tmp/petal-bench
/tmp/petal-bench --bench-scan /usr/share 6
/tmp/petal-bench --bench-live /System/Library/Frameworks 3
PETAL_PHASES=1 /tmp/petal-bench --bench-scan /usr/share 1
blood test
```

Run `blood run --release petal.apfs_check.main` to compare estimated and measured savings on a temporary APFS disk image. The six cases cover an ordinary file, an edited clone, three unedited copies, their original and two hard links. On the test machine the six predictions were within 1 MiB of the change in volume usage. That tolerance allows for filesystem metadata.

For a comparison, warm both executables once on the same path. Then run the interleaved benchmark with the path to each executable. The script reports median scan time and peak RSS and rejects changes in error or cloud-only counts. A tolerance of zero requires an exact match in allocated bytes as well as file and node counts.

```sh
TOLERANCE=0 COUNT_TOLERANCE=0 ./bench/ab.sh /path/to/reference /tmp/petal-bench 10 /usr/share
```

The live benchmark samples at 100 ms intervals and takes a final snapshot at completion. In one Frameworks run, 1,668 live nodes took 0.11 ms per periodic snapshot on average, with a maximum of 0.12 ms. Coverage reached 50% at 0.10 s and 90% at 0.20 s in a 0.22 s scan. Short scans may finish before the first periodic sample.

| Output | Meaning |
| --- | --- |
| `gate ok` | Final live bytes equal the finished tree. |
| `premature-final 0` | No settled folder changed size. |
| `findings … wrong 0` | Early findings agree with their final paths and sizes. |
| `cover50`, `cover90` | Time to display that fraction of all scanned bytes. |
| `final50`, `final90` | Time for that fraction to be in completed folders. |
| `top3` | Earliest sample after which the three largest folders retain their final ranking. |
| `useful@5%` | Earliest sample after which the top-level byte shares stay within 5% total variation distance of the final shares. |

Volume slices and the unreadable remainder are excluded from coverage and ranking. Set `PETAL_DEBUG_PREMATURE=1` to print the first eight settled folders whose sizes later changed.
