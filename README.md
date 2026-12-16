# bhaskardas-portfolio

Bhaskar Das's personal site: https://das-bhaskar.github.io/bhaskardas-portfolio/

A single static page with no build step. GitHub Pages serves the repository as it is.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole site. It reads completely with JavaScript off. |
| `css/site.css` | The only stylesheet. |
| `js/site.js` | Optional extras: blinking crew, current-section marker, keyboard shortcuts, doodle mode. |
| `404.html` | The not-found page. Uses absolute `/bhaskardas-portfolio/...` paths, because GitHub Pages serves it at any missing address. |
| `experience.html`, `projects.html`, `skills.html`, `profile.html`, `linkup.html` | Redirects from the old site's pages to the matching section, so old links keep working. |
| `sitemap.xml` | One URL. Update `lastmod` when the page changes. |
| `assets/resume/Bhaskar_Das_Resume.pdf` | The resume. |
| `assets/crew/`, `assets/marks/`, `assets/fonts/crew-print.otf` | Bhaskar's own drawings and handwriting typeface. |
| `assets/og.png`, `assets/icons/` | Share image and favicons, made from the drawings and the typeface. |

## Updating the resume

Replace `assets/resume/Bhaskar_Das_Resume.pdf` with a new file of the same name. Nothing else needs to change. To use a different file name, edit the one "Resume (PDF)" link in `index.html`. The `R` keyboard shortcut follows that link.

## Doodle mode

An optional mode that sets headings in Bhaskar's handwriting and sends a crew member walking along the bottom of the screen now and then. It is off by default and has no sound.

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
