# Arenetto public website

A new bilingual, instrument-first website for [Arenetto](https://arenetto.app).
Built as static HTML, CSS and small vanilla JavaScript enhancements, with no
framework, production package dependencies, analytics or account forms.

## Edit and build

Edit `content/site.mjs` for English/Spanish product copy, verified social links,
performance videos and attributed review excerpts. Edit `assets/arenetto.css`
for the design and `assets/arenetto.js` for interactions.

```sh
node scripts/build-site.mjs
python3 scripts/check-site.py
node --test scripts/test-*.mjs
git diff --check
```

Node 22+ is required only to generate the committed HTML and run the tests.
Visitors and GitHub Pages need no Node runtime or build service. Do not edit
generated `index.html` files directly; regenerate them from their content and
templates. `content/legal.json` preserves the published policy and support text;
changes to that text require their own deliberate review.

The checks cover all 23 route documents, local assets/anchors, metadata,
English/Spanish alternate URLs, source-faithful policy text, JSON-LD, font
licenses, campaign attribution, no-JavaScript fallbacks, family selection,
video lifecycle and device-aware download behavior.

Edit the localized instrument chapters in `content/chapters.mjs`. The route pairs
also drive the homepage links, language switchers and metadata. Keep new paths
in `sitemap.xml` and the independent route checks in `scripts/check-site.py`.
The exercises reference G–C–F middle-row buttons 13–15 and the G/D bass
pair in the released pitch maps. Review these and the song catalog when updating
the examples.

The song guide comes from `content/songbook.json`. Verify it with
`python3 -B scripts/check-product.py ../digitalAccordion` before publication.
The ten-button instrument at `/online-accordion/` and `/es/acordeon-virtual/`
uses the G–C–F note pairs in `content/online.mjs`. Its Web Audio reeds are
synthesized locally by `assets/online.js` after interaction. No recordings,
microphone permissions or third-party audio services are needed.

## Search and AI discovery

Use [the OpenAEO workflow](docs/aeo/README.md) to crawl the live site, rerun the
English and Spanish prompts and check public copy against released product
contracts. Keep answer captures and private console exports outside this checkout.

## Preview

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/` or `/es/`. Serve from the repository root: asset
paths are root-relative, and `file://` is not a supported preview environment.

## Design and content

- A real current instrument capture leads the page, followed by Norteño and
  Vallenato, playing basics, tablet customization, performances, reviews and FAQ.
- Black lacquer, warm ivory and restrained champagne accents connect the site
  to the app without reproducing the instrument as a complicated webpage.
- Cormorant Garamond and Manrope are served locally with their SIL OFL licenses.
- Current app captures have local responsive JPEG variants. Images below the
  hero load lazily; no social-player scripts or iframes load initially.
- Videos are attributed to the verified official Arenetto Accordion channel.
  Selecting a video loads YouTube's privacy-enhanced player. Closing the dialog
  removes the iframe, stops playback and returns keyboard focus. All videos
  also work as normal external links without JavaScript.
- Review excerpts from App Store and Google Play are short and attributed.
  English shows explicitly labeled translations with the Spanish originals
  underneath; Spanish shows the exact originals. Public source links and
  verification dates are recorded in `content/site.mjs`. There are no invented
  reviews, aggregate ratings, owner self-reviews or anonymous endorsements.

See `docs/rebuild-2026-10-02.md` for asset sources, evidence and open content needs.

## Preserved public infrastructure

- `CNAME` remains `arenetto.app`; GitHub Pages publishes `main` from the root.
- `/about/` and `/es/about/` contain the bilingual profile of Arenetto’s creator.
- English and Spanish `/privacy/`, `/terms/` and `/support/` retain their policy
  text and addresses. Privacy's website-only statement/effective date are updated
  to disclose the optional external player; the app's privacy promises are unchanged.
- `/download/`, `/instagram/`, `/facebook/`, `/youtube/` and `/tiktok/` preserve
  the existing device-aware router in `assets/download.js`. Embedded social
  browsers keep the established fallback rather than forcing a store handoff.
- Apple campaign labels and Google Play UTM attribution are preserved. Social
  download routes canonicalize to `/download/`, not nonexistent Spanish routes.
- Official store badges, app icon, `robots.txt`, bilingual sitemap and branded
  noindex `404.html` remain available.

## Review and publication

The previous site was frozen before replacement. The backup has a complete Git
bundle and a working-tree archive; retired presentation assets are recoverable
there. **Do not push to `main` until the new design is approved.** A push triggers the
existing GitHub Pages publication workflow. After approval, verify the published
English/Spanish pages, legal/download routes and assets as a distinct deployment
check; a local screenshot is not proof of a successful public deployment.
