# Muataz Yahya · engineering portfolio

Static HTML, CSS and an offline simulation workbench for GitHub Pages. English is the default. Simplified Chinese and Arabic have their own URLs, document languages and downloadable one-page CVs. The vehicle is a concept illustration. The lab shows AI-assisted software exercises pending personal review.

## Preview

Use Python 3.11+ from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ and try the links, controls, reset, language navigation and CV downloads. No backend, analytics, remote fonts or build command are required by Pages. The .nojekyll marker keeps generation static. The review branch does not change the configured Pages source.

## Edit and verify

Edit the UTF-8 tab-separated rows in `_src/strings.tsv` and the templates. The generator rebuilds the three pages and draws the SVG from projected geometry. Keep the existing English, Chinese and Arabic column order.

```sh
python _src/build.py
python tests/check.py
```

For the optional PDF regeneration and browser checks, install Python Playwright and its Chromium. Use Noto Sans Arabic and Noto Sans CJK SC for the corresponding glyphs. Set CHROME to a custom executable if required.

```sh
python -m pip install playwright
python -m playwright install chromium
python _src/build.py --pdf
python tests/browser.py
```

The lab is a static copy of the sibling learning repository's web demo. When its code changes, copy its web directory to lab, run its numerical tests, and rerun the checks here. The math and interface have no runtime package dependencies. The source links point to the reviewed snapshot to avoid depending on merge order. After approval, decide whether to follow the default branch.

## Scope

The site contains no contact form or data collection. Technical enquiries use public GitHub issues. Review the study year, project status, languages and links each semester. No model training, hardware or independent student validation is implied.

## Interactive studies

The portfolio opens the planar arm first. Visual inspection replays a real classification error from the synthetic stress set. Drive and PID share the original workbench. Each panel keeps its state when switching studies and links to its own code or a full-size local view. English, Chinese and Arabic have separate entries.

The offline browser suite exercises the panel switches, arm reach states, image controls, recorded misclassification, benchmark table, motion controls and PDF downloads. To check selected WCAG A/AA rules at 390 px as well, set AXE_JS to a local axe-core distribution before running tests/browser.py. This optional check requires no CDN.
