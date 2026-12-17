# AskForge

A form, survey and test builder. Build a form, publish it to a shareable link, and read the results as charts, a response table or a CSV export. Teacher accounts can also build auto-graded tests and print worksheets with answer keys.

## Features

- **Question types:** short and long text, number, email, multiple choice, checkboxes, dropdown, rating, scale, date and file upload.
- **Templates:** ready-made forms, surveys, tests and blank worksheets.
- **Fill experience:** one question at a time or all on one page, with a custom accent color and thank-you screen.
- **Results:** per-question charts, a full response table, response detail and CSV export.
- **Teacher accounts:** auto-graded tests with an answer key and points per question. Scores are calculated on submit.
- **Print:** print any form as a worksheet, or print the answer key.
- **AI (optional):** draft a whole form from a description, or improve a question's wording.
- **Credits:** every account starts with 100 free credits. Pro is unlimited (see [Billing](#billing)).

## Stack

| Part | Tech |
| --- | --- |
| `client/` | React, Vite |
| `server/` | Node, Express, PostgreSQL, JWT auth |
| Tests | Vitest and Supertest, using `pg-mem` (no database needed) |

## Running locally

You need Node 22 or newer and a PostgreSQL database.

```bash
npm run install:all          # installs root, server and client dependencies
cp server/.env.example server/.env
```

Set `DATABASE_URL` in `server/.env`, for example `postgres://user:pass@localhost:5432/askforge`. Tables are created automatically on startup.

```bash
npm run dev                  # API on :4000, client on :5173 (proxied)
```

Open http://localhost:5173, create an account, build a form and publish it.

## Configuration

All settings live in `server/.env` (see `server/.env.example`). Only `DATABASE_URL` is required.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. **Required.** |
| `JWT_SECRET` | Signs login tokens. Set this in production, otherwise one is generated into `server/data/` and is lost when the disk is reset. |
| `ANTHROPIC_API_KEY` | Turns on the AI buttons. Without it they show a "not configured" message. |
| `ANTHROPIC_MODEL` | Optional. Model used for AI features. Defaults to `claude-opus-5-5`. |
| `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL_BASE`, `S3_ENDPOINT`, `S3_REGION` | Turns on file-upload questions. Works with any S3-compatible storage, such as Cloudflare R2 or AWS S3. |
| `TRUST_PROXY` | Set to `1` behind a reverse proxy such as Render, so rate limits see real visitor IPs. |
| `ALLOW_DEMO_UPGRADE` | Set to `true` to let any user flip themselves to Pro. For local demos only. |

Never commit `.env` files or API keys. This repository is public.

## Billing

There is no payment processor yet. The Upgrade to Pro button calls a demo endpoint that is disabled unless `ALLOW_DEMO_UPGRADE=true`, so on a normal deployment nobody can upgrade. Connect a payment provider before selling Pro.

Credit costs: creating a form 5, duplicating a form 5, an AI draft 5, improving a question 1, and each collected response 1 (charged to the form's owner).

## Tests

```bash
npm test --prefix server
```

## Production

```bash
npm run build                # builds client/dist
npm start                    # serves the API and client/dist from one Express process
```

### Deploying to Render

`render.yaml` is a Render Blueprint that creates the web service and a Postgres database together.

1. Push this repository to GitHub.
2. In the Render dashboard choose **New**, then **Blueprint**, and pick this repository and branch.
3. Approve the plan. Render builds the app, creates the database, and fills in `DATABASE_URL` and a random `JWT_SECRET` for you.
4. When the deploy is live, open the service URL and create an account.
5. Optional: in the web service's **Environment** tab, add `ANTHROPIC_API_KEY` for the AI buttons, and the `S3_*` variables for file uploads. Render redeploys when you save.

Free-tier limits change, so check Render's pricing page. At the time of writing, a free web service goes to sleep when idle and the first request after that is slow, and a free Postgres database expires after a set period. Use a paid database before real people depend on the data.

Do not set `ALLOW_DEMO_UPGRADE` on a deployment.

## Project layout

```
client/src/pages        Landing, auth, dashboard, builder, results, public fill page
client/src/components   Shared UI (nav, question editor, fill view, print sheet)
client/src/lib          API client, form templates, question types
server/src/routes       auth, forms, responses, public, billing, ai
server/src/db.js        Schema and migrations
server/test             API tests
```
