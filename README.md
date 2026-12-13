# Muataz Yahya · engineering portfolio

Static HTML, CSS and an offline simulation workbench for GitHub Pages. English is the default. Simplified Chinese and Arabic have their own URLs, document languages and downloadable one-page CVs. The vehicle is a concept illustration. The lab shows AI-assisted software exercises pending personal review.

[English](https://muatazy.github.io/) · [中文](https://muatazy.github.io/zh.html) · [العربية](https://muatazy.github.io/ar.html)

[Replay a classification error](https://muatazy.github.io/lab/vision/index.html?example=miss) · [Try the arm](https://muatazy.github.io/lab/arm/index.html) · [Test the controller](https://muatazy.github.io/lab/index.html?mode=pid)

## Preview

On Windows, extract the download and open index.html, ar.html or zh.html. To serve the site over local HTTP, use Python 3.11+ from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ and try the links, controls, reset, language navigation and CV downloads. No backend, analytics, remote fonts or build command are required by Pages. The .nojekyll marker keeps generation static.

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

The lab is a static copy of the sibling learning repository's web demo. When its code changes, copy its web directory to lab, run its numerical tests, and rerun the checks here. The math and interface have no runtime package dependencies. Set the revision once in _src/build.py, then regenerate the HTML and all three PDFs. Run python tests/check.py with LAB_WEB set to the matching local web directory to verify the complete copy byte for byte.

## Scope

The site contains no contact form or data collection. Recruiters can use the email on each page and CV. GitHub issues are for public technical discussions. Review the study year, project status, languages and links each semester. Training is performed offline on synthetic images. Personal replication and hardware validation are still pending.

## Interactive studies

The portfolio opens the planar arm first. Visual inspection replays a real classification error from the synthetic stress set. Drive and PID share the original workbench. Each panel keeps its state when switching studies and links to its own code or a full-size local view. Full view preserves the motion mode and selected settings in the link. English, Chinese and Arabic have separate entries.

The offline browser suite exercises the panel switches, arm reach states, image controls, recorded misclassification, benchmark table, motion controls and PDF downloads. To check selected WCAG A/AA rules at 390 px as well, set AXE_JS to a local axe-core distribution before running tests/browser.py. This optional check requires no CDN.
