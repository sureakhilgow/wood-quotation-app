# UKD Industries — portfolio site

The public-facing site for the business the quotation backend serves: what UKD
builds, in what finishes, at what rates, and a form for prospective clients to
ask for a quote.

Plain HTML, CSS and JavaScript — no framework, no build step, no dependencies.
Edit a file, reload the page.

```
portfolio/
├── index.html      all page content
├── styles.css      design tokens + every component (light and dark themes)
├── elevation.js    draws the SVG elevations from unit dimensions
├── projects.js     the gallery's project data  ← sample content, replace this
├── main.js         nav, theme, filtering, dialog, form submission
└── assets/
    └── favicon.svg
```

## Running it

The Express app serves it as static files:

```bash
npm install
npm run dev
# → http://localhost:3000/portfolio/
```

It is also served at `/` whenever the quotation SPA (`../frontend/index.html`)
is not present. Because nothing is compiled, you can equally open
`portfolio/index.html` straight from disk — only the enquiry form needs the
server (it falls back to showing the email address and phone number).

## The elevation drawings

Instead of stock photography, each unit is drawn to scale from its dimensions,
the way a workshop drawing is set out. `elevation.js` holds one template per
unit type — `wardrobe`, `tv_unit`, `kitchen_module` — mirroring the templates in
`src/engine/panelGenerator.js`, so a unit type added to the backend can be added
here the same way.

Drawings come from a spec object (feet throughout):

```js
{ type: 'wardrobe', H: 7, W: 5, D: 1.5, partitions: 1, shelves: 4, drawers: 3, loft: true }
```

In HTML, put the spec in a `data-elevation` attribute and it is drawn on load:

```html
<div class="service-art" data-elevation='{"type":"wardrobe","H":7,"W":5,"D":1.5,"compact":true}'></div>
```

`compact: true` drops the dimension lines, for small cards. `UKD.elevation.panelArea(spec)`
returns the approximate finished panel area using the same break-down as the
costing engine — for the 7 × 5 × 1.5 ft wardrobe with one partition and four
shelves per section it returns the 146.5 sq ft that `src/db/seed.sql` works
through by hand.

## Editing the content

**Projects** live in `projects.js`. Add an entry, and its card, elevation,
filter and detail dialog all follow. `type` must be one of `wardrobe`,
`tv_unit`, `kitchen_module` so the filter chips keep working.

**Finish and hardware rates** in `index.html` mirror the `finish_rates` and
`hardware_master` settings seeded in `src/db/seed.sql`. If you change the rates
in the app, change them here too — they are hard-coded in the markup rather than
fetched, so the page stays readable without the API.

**Business details** (address, phone, email) also mirror the seeded settings and
appear in the contact section and footer.

## Before this goes live

- [ ] **Replace the six sample projects in `projects.js`.** They are written to
      demonstrate the gallery, not to describe jobs that were built. The
      localities, dimensions, hardware lists and timelines are all invented.
- [ ] Confirm the business address, phone number and email in `index.html`
      (they currently repeat the placeholder values in `seed.sql`).
- [ ] Check the finish and hardware rates against what you actually charge.
- [ ] Decide whether the warranty terms in the hero, process section and footer
      (5-year carcass, 1-year hardware, 30-day validity, 50% deposit, GST 18%)
      match your current terms and conditions.
- [ ] Add real photographs if you have them — the elevations are a deliberate
      style choice, but photographs of finished work sell better alongside them.

## Enquiry form

The form posts JSON to `POST /api/enquiries`:

```json
{ "name": "…", "phone": "…", "email": "…", "project_type": "wardrobe", "city": "…", "message": "…" }
```

`name`, `phone` and `message` are required on both sides. Submissions land in
the `enquiries` table (`src/routes/enquiries.js`); read them back with
`GET /api/enquiries` (optionally `?status=new`) and move one along with
`PATCH /api/enquiries/:id` — `new` → `contacted` → `quoted` → `closed`.

Nothing is emailed anywhere. If sending fails, the form shows the email address
and phone number instead, so an enquiry is never silently lost.

## Accessibility and browser support

Skip link, landmarks, labelled fields with inline errors, keyboard-operable
dialog (Escape closes, focus returns to the card), `prefers-reduced-motion`
honoured, and a print stylesheet. Theme follows the OS by default and remembers
an explicit choice in `localStorage`. Fonts load from Google Fonts with system
fallbacks, so the page still reads correctly offline.
