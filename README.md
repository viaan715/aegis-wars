# NutriMetric

A full-stack meal planner & grocery tracker that generates weekly meal plans based
on dietary restrictions, calculates the exact ingredients needed for the week,
tracks pantry stock, and syncs the resulting grocery list directly to Instacart
for delivery.

## Features

- **Accounts** — email/password signup & login, plus "Sign in with Google". Profile changes the
  password and logs out other devices, such as a lost phone.
- **Shared kitchens** — invite someone from Profile, and you both see the same plan, fridge,
  grocery list, receipts and shopping date, kept up to date every 15 seconds. Favorites and
  ratings stay personal. An invite link works for one person, for 7 days.
- **An app without an app store** — a button (or, on an iPhone, the steps) puts it on the home
  screen, full screen and with its own icon.
- **Works without internet** — the plan, fridge and lists open from the last copy, and what you
  tick off in a store without signal is sent once there is a connection (`client/public/sw.js`).
- **Dietary restrictions** — vegetarian, vegan, gluten-free, dairy-free, keto, low-carb,
  paleo, and nut-free, combinable per user.
- **Weekly meal plans** — breakfast, lunch, dinner, and a snack for all 7 days,
  generated from a curated recipe dataset, scaled to your household size. A week repeats a few
  meals that share ingredients and use what's at home, which halves the grocery list.
- **Swap meals** — regenerate a single meal slot without redoing the whole week.
- **Favorites** — star recipes so they're prioritized in future plans.
- **Printing** — the week and the grocery list print without menus and buttons, in light colours.
- **Nutrition dashboard** — daily and weekly calorie/protein/carb/fat totals, and an optional
  daily calorie goal per person.
- **Fridge, freezer and pantry** — track what's at home and where it's kept. It comes off the
  grocery list, also under a similar name or in another unit (a gallon of milk covers 3½ cups);
  what can't be compared, such as a package, is shown as a note (`server/src/services/foods.js`).
  "Used up" puts an item on the next shopping list.
- **Update with Gemini** — photograph the inside of the fridge, freezer or pantry, or write what you
  bought and used up, and check the list Google's Gemini makes before it's saved. Each person
  connects their own free key from Google AI Studio (18 or older). The key stays in their browser, which
  calls Gemini directly (`client/src/utils/gemini.js`); nobody else can use it, and it never belongs
  in this repository. On Google's free plan, photos and messages can be used to improve its products.
- **Plan from your own menus** — photograph menus you have on paper, one per meal. Gemini reads them and
  picks a week, you check it and swap dishes, and it writes a recipe for each dish the kitchen has none
  for yet (`client/src/utils/menuPlan.js`). The recipes are kept with your own, so the grocery list and
  the calories work, and the next week only asks for new dishes. The photos stay on the device for the
  next week (`client/src/utils/menuPhotos.js`), until someone removes them or logs out, and never go
  to NutriMetric's server. When the main model's free tries are used up, the smaller one answers instead.
- **What you can make** — a chart on the Fridge page with up to three breakfasts, lunches and
  dinners that use the most of what's at home, and what each one still needs. It follows
  your diets and household size.
- **Receipts** — photograph a receipt (or upload a photo) and check what was read. It
  records the store, date and prices, and puts the items in your fridge or pantry. The
  text is read in the browser with [Tesseract.js](https://tesseract.projectnaptha.com),
  which downloads from a CDN on first use; photos aren't uploaded or stored. Someone who has
  connected Gemini can let it read their receipts instead, which sends the photo to Google.
- **Next shopping trip** — pick a date and get a notification at 8 AM that day on every device that
  asked for one (Web Push, `server/src/services/push.js`; no setup needed), and the list by email
  (needs email set up, see below).
- **Grocery list** — ingredients aggregated across the week, grouped by aisle
  category, with a checklist for shopping.
- **Shopping mode** — a full-screen, large-text, thumb-friendly version of the
  grocery checklist for use while actually walking around a store.
- **Recipe detail view** — click any planned meal to see its full ingredient
  list, step-by-step instructions, and nutrition.
- **Instacart sync** — one-click button that calls the Instacart Developer
  Platform to turn your grocery list into a shoppable Instacart cart link.
- **Browse & search recipes** — filter the full catalog by name, meal type,
  and diet, independent of what's currently planned.
- **Custom recipes** — add your own recipes (ingredients, steps, nutrition,
  diet tags); they're private to your account and participate in plan
  generation exactly like the built-in dataset.
- **Ratings** — thumbs up/down a recipe to steer future plans more strongly
  than favoriting alone.
- **Meal plan history** — every generated week is kept; browse and revisit
  past plans read-only.
- **Grocery cost estimate** — a rough per-category dollar ballpark for the
  week's list (not real store pricing — there's no pricing feed wired up).
- **Themed generation** — bias a generated week toward high-protein,
  lower-calorie, or budget-friendly recipes, or ask for a different meal every time.
- **Drag-and-drop swapping** — drag a meal onto another day (same meal type)
  to swap their positions.
- **Email verification & password reset** — via [Resend](https://resend.com);
  optional, see below.

## Architecture

```
├── server/   Node.js + Express + SQLite (better-sqlite3) REST API
└── client/   React + Vite + Tailwind CSS frontend
```

## Design

The look comes from an oven-glass measuring jug: clear glass, printed marks, and food as
the colour. Colours live in `client/src/index.css` (light, then `.dark`) and are used by
name through Tailwind, never as raw hex values.

- **Vessel** (`components/Vessel.jsx`): a day as a jug, filled to its calories. Give days
  shown together the same `max`; `goal` draws a dashed line. It is hidden from screen
  readers, so pair it with text.
- **`mark`**: the printed measuring colour. Use it for scales, the current page and "Today".
- **`primary`**: one main button per screen. Everything else is `btn-secondary` or `link`.
- **`panel`**: an open-topped container for a group of things.
- **`swatch`**: a small jug in a meal's colour. Always next to the meal's name.
- **Amounts come first** in lists of food, in bold, as they do in a recipe.
- **Words come in many colours**, as in Promptly. `data-tone="0"` to `"7"` or `data-meal` on a
  container picks the colour; headings use it, and so does anything with `toned`. The colour
  belongs to the place or meal, so it never shuffles. Light mode has deep versions of each.
- **Dark mode** is Promptly's charcoal, with gold for the main button.
- **`flood`**: a full-colour band (red in light, steel in dark) with a many-coloured edge.
- **Type**: Mona Sans, set wide for headings and `font-display`.
- Meal colours were checked for colour-blind readers in both modes. Check again if you change one.

## Running locally with Docker Compose

```bash
cp server/.env.example server/.env   # fill in JWT_SECRET, optionally GOOGLE_CLIENT_ID / INSTACART_API_KEY
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000

Works the same way in GitHub Codespaces or any other forwarded/remote dev
environment — open the forwarded port-5173 URL in the browser. The frontend
talks to the API through a same-origin `/api` dev-server proxy (see
`client/vite.config.js`), so there's no hardcoded `localhost` API URL to break
when the browser isn't on the same machine as the containers. Just don't set
`VITE_API_BASE_URL` in `client/.env` unless you specifically want to point at
a different, already-deployed API.

## Running without Docker

```bash
# Backend
cd server
cp .env.example .env
npm install
npm run dev

# Frontend (separate terminal)
cd client
npm install
npm run dev
```

## Instacart integration

Sending a grocery list to Instacart uses the public [Instacart Developer
Platform](https://docs.instacart.com/developer_platform_api) "Create shopping
list page" endpoint. Set `INSTACART_API_KEY` (and optionally
`INSTACART_ENV=development|production`) in `server/.env`. Without a key, the button
is hidden; every other feature works with no external API.

## Google Sign-In

Set `GOOGLE_CLIENT_ID` in `server/.env` and `client/.env` (`VITE_GOOGLE_CLIENT_ID`)
to enable "Sign in with Google". Email/password auth works without any setup.

## Email verification & password reset

Set `RESEND_API_KEY` in `server/.env` (get one free at [resend.com](https://resend.com))
to send verification, password-reset and shopping-list emails. `RESEND_FROM_EMAIL` defaults to
Resend's shared `onboarding@resend.dev` address, which
[only delivers to your own Resend account's email](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).
To email anyone else, verify a domain with Resend and set `RESEND_FROM_EMAIL` to an
address on it. Without a key, signup and login still work; "forgot password" and the
shopping email say that emails aren't set up.

Shopping emails and reminders are sent by a once-a-minute check inside the server. A server that
sleeps when idle (Render's free plan) sends them late, when it next wakes up.

## Running tests

```bash
cd server
npm test
```

Covers the meal-plan generator (diet-restriction filtering, household-size
scaling, unfulfillable-slot handling, ratings/template weighting, custom-recipe
inclusion), the grocery-list/nutrition math (ingredient aggregation, pantry
deduction, per-person nutrition — including that nutrition must *not* scale
with household size the way grocery quantities do), the cost estimator, receipt
parsing, unit conversion, passwords and signing out devices, and the shopping list with its
emails and reminders.

## Running it as a page inside Claude

`cd client && npm run build:claude` builds `client/dist-claude`: NutriMetric as a Claude artifact, with
no server or accounts. The same `server/src/routes` run in the page on an in-memory SQLite, and
`client/claude/backend.js` saves what they change to the artifact's own database. Claude reads the
receipt photos, and "Email it now" sends the list from the viewer's connected Gmail. There is no
timed 8 AM email there, because nothing runs while the page is closed.

Publish all five files, and declare these capabilities:

```json
{ "db": {}, "camera": {}, "sample": { "images": true },
  "mcp": { "servers": [{ "server": "Gmail", "tools": ["send_message"] }] } }
```

Table and column names are the saved format, so add columns rather than renaming them.

## Putting it on the internet

`wrangler.jsonc` runs the whole site on [Cloudflare Workers](https://developers.cloudflare.com/workers/):
the built client as files, and the routes in `server/src` inside a Durable Object, whose SQLite
storage survives restarts and new versions. It fits the free plan, and doesn't go to sleep.

1. In the Cloudflare dashboard: **Workers & Pages → Create application → GitHub**, and pick this repo.
2. Keep the suggested settings and press **Save and Deploy**. Every push to `main` then updates the site.

Nothing else is needed: the secret that signs sessions is made on first start and kept in the storage.
`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `INSTACART_API_KEY` and `INSTACART_ENV` can be added under the
Worker's **Settings → Variables and Secrets**. Google sign-in isn't set up there.

- **Never rename or remove the `Kitchens` class, or its binding, in `wrangler.jsonc`.** The data goes with it.
- Schema changes go in `server/src/db/schema.sql`, and new columns also in `server/src/db/migrate.js`.
- To run it locally: `npx wrangler dev`.

## Deploying to Render

`render.yaml` in the repo root is a [Render Blueprint](https://render.com/docs/blueprint-spec)
that deploys the API as a Docker web service and the frontend as a static site.

1. In the Render dashboard: **New → Blueprint**, connect this repo. Render reads `render.yaml`.
2. It'll prompt for each env var marked "generate later" — at minimum, set `JWT_SECRET`
   to a random string (`openssl rand -hex 32`). You can leave `CLIENT_ORIGIN` and
   `VITE_API_BASE_URL` blank for now — they need URLs that don't exist until step 3.
3. Once both services deploy, copy their public URLs from the dashboard, then:
   - On `plately-server` → Environment: set `CLIENT_ORIGIN` to the client's URL
     (e.g. `https://plately-client.onrender.com`).
   - On `plately-client` → Environment: set `VITE_API_BASE_URL` to the server's
     URL + `/api` (e.g. `https://plately-server.onrender.com/api`). This is a
     build-time variable, so changing it triggers a rebuild of the static site.
4. Optionally set `GOOGLE_CLIENT_ID` (both services), `INSTACART_API_KEY`, and
   `RESEND_API_KEY` (server only), same as local setup.

**Free-tier caveats**, worth knowing before you rely on this:
- Free web services spin down after 15 minutes of inactivity and take a few
  seconds to cold-start on the next request.
- Free services have no persistent disk, so the SQLite database resets on
  every restart or redeploy — fine for trying the app out, not for real use.
  For real persistence, upgrade `plately-server`'s plan in the Render
  dashboard and uncomment the `disk:` block in `render.yaml`.
