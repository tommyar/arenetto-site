#!/bin/bash
set -euo pipefail

site_root="$(cd "$(dirname "$0")/.." && pwd)"
openaeo_revision="c2ceed6613c58da37aea4b5e1e4df97f8fb3d659"
openaeo_url="https://github.com/wespreadjam/openaeo.git"

usage() {
    printf '%s\n' 'Usage: scripts/run-openaeo.sh init|technical|score RUN_DIR [discovery|comparison] [sample]'
}

if [[ $# -lt 2 ]]; then
    usage >&2
    exit 2
fi
action="$1"
run_dir="$2"

if [[ "$action" == init ]]; then
    mkdir -p "$run_dir/answers/"{discovery,comparison,branded}
    for name in brand.json prompts.md collection.csv; do
        if [[ ! -e "$run_dir/$name" ]]; then
            cp "$site_root/docs/aeo/$name" "$run_dir/$name"
        fi
    done
    if [[ ! -e "$run_dir/paste-pack.md" ]]; then
        awk -F '|' '
            $2 ~ /^[[:space:]]*[pb][0-9]+[[:space:]]*$/ {
                for (i = 2; i <= NF; i++) gsub(/^[ \t]+|[ \t]+$/, "", $i)
                printf "### %s · %s · %s · %s\n\n%s\n\n", $2, $6, $7, $8, $3
            }
        ' "$run_dir/prompts.md" > "$run_dir/paste-pack.md"
    fi
    printf 'Run directory: %s\n' "$run_dir"
    exit
fi

if [[ "$action" != technical && "$action" != score ]] || [[ ! -f "$run_dir/brand.json" ]]; then
    usage >&2
    exit 2
fi

upstream="$run_dir/.openaeo-upstream"
if [[ ! -d "$upstream/.git" ]]; then
    git init -q "$upstream"
fi
if ! git -C "$upstream" cat-file -e "$openaeo_revision^{commit}" 2>/dev/null; then
    git -C "$upstream" fetch --quiet --depth=1 "$openaeo_url" "$openaeo_revision"
fi
run_upstream() {
    git -C "$upstream" show "$openaeo_revision:skills/openaeo/scripts/$1.py" > "$upstream/$1.py"
    local helper="$1"
    shift
    python3 -I "$upstream/$helper.py" "$@"
}

case "$action" in
    technical)
        run_upstream site_check arenetto.app --pricing / --crawl 30 --out "$run_dir/site-check.json"
        ;;
    score)
        cohort="${3:-discovery}"
        sample="${4:-1}"
        case "$cohort" in discovery|comparison) ;; *) usage >&2; exit 2 ;; esac
        if [[ ! "$sample" =~ ^[1-9][0-9]*$ ]]; then
            usage >&2
            exit 2
        fi
        answers="$run_dir/answers/$cohort"
        if [[ "$sample" != 1 ]]; then
            answers="$answers/sample-$sample"
        fi
        shopt -s nullglob
        files=("$answers"/*/p[0-9][0-9].{md,txt})
        if (( ${#files[@]} == 0 )); then
            printf 'No answer files to score in %s\n' "$answers"
            exit 0
        fi
        run_upstream score_answers "$run_dir" --answers "$answers" --out "$run_dir/results-$cohort-$sample.json"
        ;;
esac
