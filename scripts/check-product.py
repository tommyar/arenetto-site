#!/usr/bin/env python3
"""Flag native contract changes that warrant a review of the public copy."""

import argparse
import json
import subprocess
from pathlib import Path


def read_json(repo, ref, path):
    data = subprocess.check_output(["git", "-C", str(repo), "show", f"{ref}:{path}"])
    return json.loads(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repo", type=Path, help="native digitalAccordion checkout")
    parser.add_argument("--ref", default="HEAD", help="release tag or source revision")
    args = parser.parse_args()
    contract = read_json(args.repo, args.ref, "Shared/Contracts/arenetto-product.json")
    learning = contract["timedSongLearning"]
    catalog = read_json(args.repo, args.ref, learning["catalog"])["songs"]
    layouts = {row["rawValue"]: row["buttonCount"] for row in contract["buttonLayouts"]}
    tunings = {row["rawValue"]: row["compactName"] for row in contract["tunings"]}
    families = {row["rawValue"]: row for row in contract["soundFamilies"]}
    published_examples = {"mi-casa-nueva-los-invasores-de-nuevo-leon", "el-doctor-marca-registrada",
                          "olvidala-binomio-de-oro-de-america"}

    passages = {song["id"]: song for song in catalog}
    norte = passages.get("mi-casa-nueva-los-invasores-de-nuevo-leon", {})
    valle = passages.get("olvidala-binomio-de-oro-de-america", {})
    guide = json.loads((Path(__file__).resolve().parents[1] / "content/songbook.json").read_text())
    checks = {
        "Song guide titles and setups": (
            sorted((s["title"], s["family"], s["tuning"], s["buttons"]) for s in guide),
            sorted((s["title"], s["soundFamily"], tunings[s["tuning"]], layouts[s["layout"]])
                   for s in catalog)),
        "Mi Casa Nueva setup": ([norte.get(k) for k in ("soundFamily", "layout", "tuning", "register")],
                                ["norteno", "thirtyFour", "fBbEb", "clarinet"]),
        "Olvídala setup": ([valle.get(k) for k in ("soundFamily", "layout", "tuning")],
                           ["vallenato", "thirtyFour", "adg"]),
        "G–C–F closing G and opening D major": (
            any((p["pushPitchClass"], p["pullPitchClass"], p["pullThird"]) == (7, 2, 4)
                for p in contract["vallenatoBass"]["gcfPairs"]), True),
        "Vallenato voices": ([v["rawValue"] for v in families["vallenato"]["variants"]],
                             ["brillante", "armonizado"]),
        "Norteño layouts": (sorted(layouts[key] for key in families["norteno"]["buttonLayouts"]), [28, 31, 34, 46]),
        "Vallenato layouts": (sorted(layouts[key] for key in families["vallenato"]["buttonLayouts"]), [28, 31, 34]),
        "Norteño tunings": ([tunings[key] for key in families["norteno"]["tunings"]], ["G–C–F", "F–B♭–E♭", "E–A–D"]),
        "Vallenato tunings": ([tunings[key] for key in families["vallenato"]["tunings"]],
                              ["A–D–G", "G–C–F", "B♭–E♭–A♭", "D–G–C", "C♯–F♯–B"]),
        "Norteño register count": (len(contract["registers"]), 5),
        "Vallenato bass and chord pairs": (len(contract["vallenatoBass"]["gcfPairs"]), 6),
        "Mobile learning platforms": (sorted(learning["platforms"]), ["android", "ios"]),
        "Learning device classes": (sorted(learning["deviceClasses"]), ["phone", "tablet"]),
        "Learning modes": (sorted(learning["modes"]), ["play", "practice"]),
        "Play speeds": (sorted(learning["speeds"]), [0.5, 0.75, 1.0]),
        "Piano practice port": (learning["pianoPort"]["source"], "effective-mode-edition"),
        "Public song examples present": (published_examples <= {song["id"] for song in catalog}, True),
    }
    differences = 0
    for name, (actual, expected) in checks.items():
        if actual != expected:
            differences += 1
            print(f"REVIEW {name}: source {actual!r}, website {expected!r}")
    print(f"{args.ref}: {len(catalog)} catalog passages, {len(checks) - differences}/{len(checks)} checked website claims match")
    return int(bool(differences))


if __name__ == "__main__":
    raise SystemExit(main())
