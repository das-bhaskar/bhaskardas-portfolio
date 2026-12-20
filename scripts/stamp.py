#!/usr/bin/env python3
"""Stamp the site before publishing a change.

Run from anywhere:  python3 scripts/stamp.py

It does the things that are easy to forget:
  1. gives the CSS and JS files a new ?v= tag in index.html and 404.html,
     so browsers fetch the new files instead of using cached ones;
  2. sets <lastmod> in sitemap.xml to today;
  3. sets the analytics release tag (data-tag) to today, so the dashboard can
     compare visits before and after this change.
"""
import datetime
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
now = datetime.datetime.now()
version = now.strftime("%Y%m%d%H%M")


def edit(name, pattern, repl):
    path = ROOT / name
    text = path.read_text(encoding="utf-8")
    new, count = re.subn(pattern, repl, text)
    if count == 0:
        raise SystemExit(f"{name}: nothing matched {pattern!r}")
    path.write_text(new, encoding="utf-8")
    print(f"{name}: {count} change(s)")


for page in ("index.html", "404.html"):
    edit(page, r"((?:site|stats)\.(?:css|js))\?v=\d+", rf"\1?v={version}")
    edit(page, r'(data-tag=")[^"]*(")', rf"\g<1>{now:%Y-%m-%d}\g<2>")
edit("sitemap.xml", r"<lastmod>[^<]*</lastmod>", f"<lastmod>{now:%Y-%m-%d}</lastmod>")
