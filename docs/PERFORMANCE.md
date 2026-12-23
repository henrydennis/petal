# Measuring Petal’s scanner

A useful scan reports the same files and allocated bytes each time on a stable tree. The live chart should reach that total without changing a folder after it has been marked complete. Petal has separate benchmarks for the finished scan and for the chart during a scan.

## Migration measurements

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
- **Parallel work.** `src/scan_walk.blood` counts files inline and distributes subdirectories through `std.tasks.par_map_dynamic`. A worker uses relative directory opens and reuses a buffer across sequential descendants. The limit on nested parallelism counts actual branches. A single chain of parent directories leaves the budget available when many children appear.
- **Early results.** `src/scan_passes.blood` outlines two levels and scans existing, non-overlapping hotspots first. The main walk reuses those results. `src/live.blood` keeps stable IDs for directories in the top four levels and adds deeper totals at the nearest visible ancestor. The final tree sorts siblings by size.
- **Volume accounting.** A startup scan walks the Data volume. Other APFS volumes and the unreadable remainder appear as separate slices. The progress bar uses the volume’s item count when available. The ETA smooths throughput over three seconds and waits for at least 1.5 seconds and 1% of the items.
- **Updates.** The official `watch` package reports changes. `src/scan_changes.blood` rereads changed listings, walks new folders and carries size and file-count deltas up to the root. Tests compare the attached paths, kinds, sizes and file counts against a fresh scan.
- **Reclaimable space.** `src/scan_frees.blood` requests clone metadata only for the selected paths. A hard-linked file counts after every link is selected. A pure clone family counts once when every member is selected. An edited clone contributes its private allocation. The tests exercise real hard links, pure clones and an edited clone on the temporary volume.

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

For a comparison, warm both executables once on the same path. Then run the interleaved benchmark with the path to each executable. A tolerance of zero requires an exact match in allocated bytes as well as file and node counts.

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
