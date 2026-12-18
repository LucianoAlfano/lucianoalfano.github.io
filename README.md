# lucianoalfano.github.io

Engineering portfolio for Luciano Alfano, live at https://lucianoalfano.github.io/

## Files
- `index.html`: homepage (hero, player profile, five projects, contact section)
- `contact.html`: contact page
- `projects.html`: redirects to the homepage
- `style.css` + `script.js`: original design, 8-bit space background, sparks, Konami-code warp, photo viewer
- `arcade.css` + `arcade.js` (Dec 2026 upgrade): first-visit boot screen, hero entrance, text scramble,
  photo and panel reveals, active level tracking, achievement toast, count-up stats, hide-on-scroll header,
  page transitions, back to top
- `img/`: web-sized photos (`-800` and `-1600` WebP), favicon and link-preview image (`og-image.jpg`)
- Full-size originals stay in the root folder; the photo viewer opens them on click.

## Adding a photo
Export a web copy into `img/` (WebP, 800 px wide and 1600 px wide), then copy an existing
`<figure class="photo">` block and point `src`, `srcset` and `data-full` at the new files.

## Accessibility and fallbacks
Animations are skipped for visitors with reduced motion turned on. Content never depends on
JavaScript: if a script fails to load, everything is shown after 4 seconds.
