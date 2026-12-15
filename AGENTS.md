# AGENTS

- Static site in `public/`, which is the publish directory set in `netlify.toml`. There is no build step.
- `public/index.html` holds all content in Italian, plus the JSON-LD for the Dentist schema.
- `public/styles.css` holds the design tokens (CSS variables), with Fraunces for display text and Instrument Sans for body text.
- `public/app.js` handles the live open/closed status (computed in Europe/Rome time from the `HOURS` map), the accordion, the reviews slider, the lightbox and copy-address.
- `public/img/` holds the photos taken from the Google Maps listing. They are served through `/.netlify/images?url=...&w=...`.
- If the opening hours change, update both the `HOURS` map in `app.js` and the hours table in `index.html`.
