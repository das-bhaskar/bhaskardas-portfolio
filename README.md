# bhaskardas-portfolio

Bhaskar Das's personal site: https://das-bhaskar.github.io/bhaskardas-portfolio/

A single static page with no build step. GitHub Pages serves the repository as it is.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole site. It reads completely with JavaScript off. |
| `css/site.css` | The only stylesheet. |
| `js/site.js` | Optional extras: stories that open one at a time, click-to-play video, blinking crew, current-section marker, keyboard shortcuts, doodle mode. |
| `404.html` | The not-found page. Uses absolute `/bhaskardas-portfolio/...` paths, because GitHub Pages serves it at any missing address. |
| `experience.html`, `projects.html`, `skills.html`, `profile.html`, `linkup.html` | Redirects from the old site's pages to the matching section, so old links keep working. Safe to delete once nobody uses the old links. |
| `sitemap.xml` | One URL. `scripts/stamp.py` keeps `lastmod` current. |
| `scripts/stamp.py` | Run before publishing a change: new `?v=` tag on the CSS and JS, sitemap date, "Updated" month. |
| `scripts/check.py` | Checks for missing files, mismatched versions, incomplete stories, job-search wording and phone numbers. GitHub runs it on every pull request (`.github/workflows/check.yml`). |
| `assets/resume/Bhaskar_Das_Resume.pdf` | The resume. |
| `assets/crew/`, `assets/marks/`, `assets/fonts/crew-print.otf` | Bhaskar's own drawings and handwriting typeface. |
| `assets/og.png`, `assets/icons/` | Share image (the crew and his handwriting) and favicons (Peek). |

## Publishing a change

1. Edit `index.html` (and `css/site.css` or `js/site.js` if needed).
2. Run `python3 scripts/stamp.py`, then `python3 scripts/check.py`.
3. Commit on a branch and open a pull request. GitHub runs the check again.

The `?v=` tag matters: without a new one, browsers keep showing the old stylesheet.

## Adding things

Everything is plain HTML in `index.html`. Copy the nearest existing block and change the words.

**A story** (inside any `<ul class="stories">`, in a job or under a project). The short line shows by default with a "more" link; the full version opens in place. The `s-…` class is just a label.

```html
<li class="story s-name">
  <p class="short">One plain sentence about what you did.</p>
  <div class="full">
    <p>The longer version, one or two short paragraphs.</p>
    <p class="tags">Python, PostgreSQL</p>
  </div>
</li>
```

**A job**: copy a whole `<article class="job">` in Experience. Newest first. It needs `job-top` (name and dates), `role`, one intro sentence, and a `stories` list.

**A project**: copy one `<li>` in the Projects list. A one-liner needs only the title link, the `date` and a `<p class="d">`. A big one can copy AetherShell's `<li class="feature">`: `role`, `lede`, an optional `media` row, `stories` and `links`.

**A video**: an `<a class="video" data-yt="VIDEO_ID" data-title="…">` with the YouTube thumbnail inside. It plays in place on click and opens YouTube with JavaScript off.

**A skill row**: copy one `<div><dt>…</dt><dd>…</dd></div>` in Skills.

## When your situation changes

The job title and graduation date appear in a few places. Change them together:

- the intro in the side column;
- `<title>`, `meta name="description"` and `og:description` in the `<head>`;
- the JSON-LD block in the `<head>` (`jobTitle`, `worksFor`, `alumniOf`);
- the resume PDF.

Never write "open to work", "looking for roles" or "available"; `scripts/check.py` fails if it finds them.

## Updating the resume

Replace `assets/resume/Bhaskar_Das_Resume.pdf` with a new file of the same name. Nothing else needs to change. To use a different file name, edit the one "Resume (PDF)" link in `index.html`. The `R` keyboard shortcut follows that link.

## Doodle mode

An optional mode that turns the page into a notebook: dot-grid paper, titles and dates in Bhaskar's handwriting, rules drawn with his own pen stroke, his marks next to what they mean (music notes by the speech work, a puff of dust behind Dash), section characters that sway, and now and then a crew member walking along the bottom of the screen. It is off by default, has no sound, and its images load only once it is on.

- Turn it on with the "Doodle mode" button, the `D` key, the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) or `?mode=doodle`. `?mode=retro` also works.
- Turn it off with the same controls or `?mode=plain`.
- The choice is remembered in `localStorage`.
- Walking and blinking stop when the visitor's system asks for reduced motion.

## Keyboard shortcuts

`R` resume, `G` GitHub, `L` LinkedIn, `E` email, `S` / `F` short or full stories, `D` doodle mode, `?` the list.

Visitors can turn the single-key shortcuts off in that list (WCAG 2.1.4). They never fire while a modifier key is held or while typing in a field.

## Credits

The characters (Buzz, Peek, Doze, Dash, Tock, Nosh), the hand-drawn marks and the Crew Print typeface are Bhaskar's own work from his Plips project. They are not licensed for reuse.

Body text is set in IBM Plex Sans and IBM Plex Mono (SIL Open Font License), served by Google Fonts.
