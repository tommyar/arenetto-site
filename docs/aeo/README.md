# Arenetto discovery audit

Run this workflow from the website checkout when a release changes a public product claim or when reviewing organic discovery. Keep audit runs, raw answers and console exports in a local directory outside the website checkout. GitHub Pages publishes from the repository root.

## Start a run

Requires Git, Bash and Python 3. The runner retrieves the OpenAEO commit it pins and runs the original technical checker and answer scorer. To patch or upgrade it, review the upstream changes and run its fixture tests before changing the pin. Crawler requests go to Arenetto's public site. AI questions go through the chosen consumer surface only. [OpenAEO repository and method](https://github.com/wespreadjam/openaeo/tree/c2ceed6613c58da37aea4b5e1e4df97f8fb3d659)

```sh
run="../ArenettoArtifacts/OpenAEO-$(date -u +%Y%m%dT%H%M%SZ)"
scripts/run-openaeo.sh init "$run"
scripts/run-openaeo.sh technical "$run"
python3 -B scripts/check-product.py ../digitalAccordion
```

The technical result is a live snapshot. A numeric-price warning on this site is expected because the public copy says the app is free and the application offer is zero. Crawler impersonation tests last-mile HTTP responses from one IP. Check real crawler logs or the engine's URL-inspection tools when investigating a block.

## Collect answers

[Prompt set v1](prompts.md) contains 23 unbranded discovery questions, two competitor-seeded comparisons and five branded accuracy checks. The generated `paste-pack.md` is organized by question, language, intended market and cohort. Inputs are frozen inside each run. The prompts draw on observed search terms, player questions and the instrument's actual features. They are a test panel with coverage across jobs and markets. Search Console query counts and store reviews are separate evidence of demand.

- Collect at least two comparable consumer surfaces when access permits. Use a fresh Temporary Chat, incognito thread or signed-out session per question. Log the surface, actual location, interface language, account/search state, model if shown and UTC. Mexico and Colombia in a prompt describe the audience. They cannot establish the location of the test.
- Track ChatGPT Search, Google AI Mode, Google AI Overviews, Perplexity, Gemini, Copilot and Claude in separate series. For an AI Overview record whether it appeared. If using a separately configured Claude CLI in a clean directory, label it `claude-cli` and record the tool/search configuration. Codex with existing Arenetto context must never supply an answer in this dataset.
- Copy the answer verbatim after generation has finished. Preserve headings, lists and citation order. Record actual destination URLs separately when the UI copies redirect tokens. Append one row to [collection.csv](collection.csv) for each attempt. Leave blocked, absent, interrupted and empty responses out of the answer directories and record their status in the sheet.
- Use `answers/discovery/<surface>/p01.md` and `answers/comparison/<surface>/p04.md`. Put independent repeats in `answers/<cohort>/sample-2/<surface>/p01.md` and `sample-3`. Branded answers go under `answers/branded/<surface>/b01.md` and are reviewed against the product contract, public listings and site.
- Make a fresh answer file for each sample. For the 11 core prompts, aim for three separate answers per available surface. Collect two pre-publication waves on different days for a measure of variation. Repeat the same cells roughly two and six weeks after discovery of the changed pages, then monthly or after major releases.

## Score and compare

```sh
scripts/run-openaeo.sh score "$run" discovery
scripts/run-openaeo.sh score "$run" discovery 2
scripts/run-openaeo.sh score "$run" comparison
```

The scorer reads the prompts, brand list and answer files. For each answer in the result JSON, fill `recommended` with the options offered to the user in order. Use an empty list for a completed answer making no recommendation. Rerun the command to calculate recommendation and first-place rates. Keep qualifying details in the collection log. A real recommendation can carry an incorrect claim or fail the device or repertoire requirement. Report that mismatch alongside the score. An option cited only as a source, an app named in passing and the prompt's comparison seed are excluded from recommendation lists unless explicitly offered as a suitable choice. Check for newly named apps and ambiguous labels, especially “Melodeon” and shorthand “Mezquite”. Resolve products by developer or store URL before adding aliases. Stores are third-party citation hosts and stay out of competitor domain aliases.

Compare reviewed discovery results with their collection logs beside them. The comparison command requires matching question text, surface, mode, sign-in state, model, recorded location and interface language. Treat a match on an uncontrolled location as a same-condition pilot only.

```sh
python3 -B scripts/compare-aeo.py "$before/results-discovery-1.json" "$after/results-discovery-1.json"
```

Copy aggregate counts to a local copy of [history.csv](history.csv). Report denominators for mentions, recommendations, first picks, official-domain citations and claim errors. State share of voice as the fraction of all recommended slots. Keep comparison and branded rows separate. Review matched prompt and surface cells on repeated dates before drawing a conclusion. Expand the prompt panel if needed with new stable IDs and report the added cells as a separate cohort.

## Check claims at release time

Run `check-product.py` against each store-verified release tag as well as development HEAD. It compares layouts, tunings, bass and register counts, lesson modes and song example availability with the website's current claims. Spot-check current store descriptions, pricing, public build availability, regional listings and Mac differences separately. Update the site copy, checker and sitemap date together if the player-facing facts change. Use Git to inspect differences since the last reviewed revision.

```sh
python3 -B scripts/check-product.py ../digitalAccordion --ref ios-v1.2.17
python3 -B scripts/check-product.py ../digitalAccordion --ref android-v1.3.16
node scripts/build-site.mjs
python3 -B scripts/check-site.py
node --test scripts/test-*.mjs
git diff --check
```

Write down the site revision, what was approved for release, when both language pages went live and when the indexed copy first reflected the change. Track Search Console Web impressions and clicks for branded and unbranded queries, split by country and landing page where volume allows. Treat undisclosed query rows as unavailable. Check Apple campaign downloads and Play web/referral acquisitions under their own definitions. Existing download redirects and store aggregation cannot attribute every AI answer or click to a specific engine. Keep the privacy-preserving approach and use existing console metrics before considering any new collection. [Google guidance on AI search features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

## Evaluate candidate sources

For each new source, save the URL, what was actually said, relevant country or language, whether the answer cited it or a web search found it, what product facts are missing, and what would help the reader. Prioritize current store descriptions, independently useful videos and tutorials, and fact corrections on pages that already mention Arenetto. Draft outreach locally and obtain approval before sending anything.
