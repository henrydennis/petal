#!/bin/bash
# Interleaved A/B scan benchmark: ./bench/ab.sh <binary A> <binary B> <rounds> <path>
# Alternates A and B (flipping order each round) so both see the same background load.
set -euo pipefail
A=$1; B=$2; ROUNDS=${3:-8}; DIR=${4:-$HOME}
ta=(); tb=(); ma=(); mb=()
run() {
  /usr/bin/time -l "$1" --bench-scan "$DIR" 1 2>&1 | awk '
    /^run 0:/ && $3 ~ /^[0-9.]+s$/ && $4 ~ /^files=[0-9]+$/ && $5 ~ /^bytes=[0-9]+$/ &&
      $6 ~ /^nodes=[0-9]+$/ && $7 ~ /^errors=[0-9]+$/ && $8 ~ /^cloud_only=[0-9]+$/ {
        line=$3 " " $4 " " $5 " " $6 " " $7 " " $8
      }
    /maximum resident set size/ { rss=$1 }
    END {
      if (!line || !rss) { print "Missing scan results or peak RSS" > "/dev/stderr"; exit 1 }
      print rss, line
    }'
}
for i in $(seq 1 "$ROUNDS"); do
  if (( i % 2 )); then ra=$(run "$A"); rb=$(run "$B"); else rb=$(run "$B"); ra=$(run "$A"); fi
  ma+=("${ra%% *}"); mb+=("${rb%% *}")
  ra=${ra#* }; rb=${rb#* }
  ta+=("${ra%%s *}"); tb+=("${rb%%s *}")
  # Files/nodes must match exactly; bytes may drift by up to 1 MB on a live tree (TOLERANCE=0 for exact).
  read -r fa ba na ea ca <<<"$(echo "${ra#* }" | tr '=' ' ' | awk '{print $2, $4, $6, $8, $10}')"
  read -r fb bb nb eb cb <<<"$(echo "${rb#* }" | tr '=' ' ' | awk '{print $2, $4, $6, $8, $10}')"
  drift=$(( ba > bb ? ba - bb : bb - ba ))
  # COUNT_TOLERANCE: allowed file/node count drift (0 = exact); only for live trees like /.
  dfiles=$(( fa > fb ? fa - fb : fb - fa )); dnodes=$(( na > nb ? na - nb : nb - na ))
  if [[ $dfiles -gt ${COUNT_TOLERANCE:-0} || $dnodes -gt ${COUNT_TOLERANCE:-0} || $drift -gt ${TOLERANCE:-1000000} ||
        $ea -ne $eb || $ca -ne $cb ]]; then
    echo "FINGERPRINT MISMATCH: A=${ra#* } B=${rb#* }"; exit 1
  fi
done
fp="${ra#* }"
median() { printf '%s\n' "$@" | sort -n | awk '{a[NR]=$1} END {print (NR%2 ? a[(NR+1)/2] : (a[NR/2]+a[NR/2+1])/2)}'; }
wins=0; for i in "${!ta[@]}"; do awk -v a="${ta[$i]}" -v b="${tb[$i]}" 'BEGIN{exit !(b<a)}' && wins=$((wins+1)); done
sa=$(median "${ta[@]}"); sb=$(median "${tb[@]}")
ratio=$(awk -v a="$sa" -v b="$sb" 'BEGIN{if (a) printf "%.3f", b/a; else print "n/a"}')
echo "A median ${sa}s | B median ${sb}s | B/A $ratio | B faster in $wins/$ROUNDS pairs"
awk -v a="$(median "${ma[@]}")" -v b="$(median "${mb[@]}")" 'BEGIN{printf "Median peak RSS | A %.2f MiB | B %.2f MiB\n", a/1048576, b/1048576}'
echo "fingerprint (both): $fp"
