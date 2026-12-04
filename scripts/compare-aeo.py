#!/usr/bin/env python3
"""Compare reviewed OpenAEO discovery results for the same collection conditions."""

import argparse
import csv
import json
from collections import Counter
from pathlib import Path


def load(path):
    result = json.loads(path.read_text())
    with path.with_name("collection.csv").open(newline="") as source:
        records = {(row["surface"], row["prompt_id"]): row for row in csv.DictReader(source)
                   if row["status"] == "valid" and row["cohort"] == "discovery"
                   and row["sample"] == path.stem.rsplit("-", 1)[-1]}
    answers = {}
    for row in result["answers"]:
        key = row["engine"], row["id"]
        if row["type"] == "branded" or row.get("recommended_as_matched") is None or key not in records:
            continue
        metadata = records[key]
        conditions = tuple(metadata[name] for name in (
            "mode", "session_state", "model", "actual_market", "interface_language"))
        answers[(*key, row["prompt"], *conditions)] = row
    return result["brand"], answers


def summarize(rows, brand):
    picked = Counter()
    mentions = citations = first = 0
    for row in rows:
        picks = row["recommended_as_matched"]
        mentions += row["brand_named"]
        citations += row["own_site_cited"]
        first += bool(picks) and picks[0] == brand
        picked.update(picks)
    return {"mentions": mentions, "site_citations": citations, "recommendations": picked[brand],
            "first_picks": first, "recommended_options": dict(picked.most_common())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("before", type=Path)
    parser.add_argument("after", type=Path)
    args = parser.parse_args()
    if any(not path.name.startswith("results-discovery-") for path in (args.before, args.after)):
        parser.error("supply discovery results, with collection.csv beside each file")
    brand, before = load(args.before)
    after_brand, after = load(args.after)
    if brand != after_brand:
        parser.error("both results must use the same brand identity")
    matched = before.keys() & after.keys()
    by_surface = {}
    for surface in sorted({key[0] for key in matched}):
        keys = sorted(key for key in matched if key[0] == surface)
        by_surface[surface] = {
            "matched_prompts": [key[1] for key in keys],
            "before": summarize([before[key] for key in keys], brand),
            "after": summarize([after[key] for key in keys], brand),
        }
    print(json.dumps({"matched": len(matched), "before_only": len(before.keys() - matched),
                      "after_only": len(after.keys() - matched), "by_surface": by_surface}, indent=2))
    return int(not matched)


if __name__ == "__main__":
    raise SystemExit(main())
