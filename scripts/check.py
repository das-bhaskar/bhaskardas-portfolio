#!/usr/bin/env python3
"""Check the site before publishing.

Run from anywhere:  python3 scripts/check.py
It exits with an error if anything below fails. GitHub runs it on every pull request.

  - every local file a page or the stylesheet points to exists;
  - index.html and 404.html load the same ?v= version of the CSS and JS;
  - every story has a short line and a full version;
  - no wording that signals a job search, and no phone number.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
problems = []


def read(path):
    return path.read_text(encoding="utf-8")


pages = sorted(ROOT.glob("*.html"))

# 1. Local links and images exist.
for page in pages:
    html = read(page)
    for ref in re.findall(r'(?:href|src|data-blink)="([^"]+)"', html):
        if re.match(r"^(https?:|mailto:|#|data:)", ref) or ref.startswith("./#") or ref == "./":
            continue
        target = ref.split("#")[0].split("?")[0]
        if target.startswith("/bhaskardas-portfolio/"):
            target = target[len("/bhaskardas-portfolio/"):]
        if target and not (ROOT / target).exists():
            problems.append(f"{page.name}: missing file {ref}")

css = read(ROOT / "css/site.css")
for ref in re.findall(r'url\("?([^")]+)"?\)', css):
    if not (ROOT / "css" / ref).resolve().exists():
        problems.append(f"css/site.css: missing file {ref}")

# 2. Both pages load the same version of the CSS and JS.
versions = {p: set(re.findall(r"site\.(?:css|js)\?v=(\d+)", read(ROOT / p))) for p in ("index.html", "404.html")}
if len(set().union(*versions.values())) != 1:
    problems.append(f"CSS/JS versions differ or are missing: {versions}. Run scripts/stamp.py.")

# 3. Stories are complete.
index = read(ROOT / "index.html")
for story in re.findall(r'<li class="story[^"]*">(.*?)</li>', index, re.S):
    if 'class="short"' not in story or 'class="full"' not in story:
        first = re.sub(r"<[^>]+>", "", story).strip()[:60]
        problems.append(f"index.html: story without a short line or a full version: {first!r}")

# 4. Nothing that signals a job search, and no phone number.
text = re.sub(r"<[^>]+>", " ", index)
for phrase in ("open to work", "looking for", "seeking", "available for", "job search", "hire me"):
    if phrase in text.lower():
        problems.append(f"index.html: avoid the phrase {phrase!r}")
if re.search(r"\+?\d[\d ().-]{8,}\d", re.sub(r"\d{4}-\d{2}-\d{2}|v=\d+", "", text)):
    problems.append("index.html: something that looks like a phone number")

if problems:
    print("\n".join(problems))
    sys.exit(1)
print(f"OK: {len(pages)} pages checked.")
