# Thikal Mobile & Electronics — Customer Hub

A responsive customer management system built with React, TypeScript, Vite, Tailwind CSS, Cloudflare Workers and Neon PostgreSQL. The React assets and `/api/*` endpoints ship together through one Worker deployment and use one origin.

## Prerequisites

- Node.js 22.19 or newer and npm
- A Cloudflare account with Workers enabled
- A Neon account
- A GitHub repository

## 1. Create a separate Neon project

Sign in to Neon and choose **New project** in your existing account. Create a new project named `thikal-loyalty` in a region close to the shop. Keep the Cheque Management System project and database untouched. Select the new project and copy its pooled connection string from **Connect**. The value should include TLS/SSL settings.

## 2. Create the schema

Run the SQL in `migrations/001_create_customers.sql` against the new project's database using the Neon SQL Editor or `psql`. The migration creates only the `customers` table and search/order indexes. It does not add sample records.

## 3. Configure local development

```sh
npm install
```

Copy `.dev.vars.example` to `.dev.vars` and put the new project's connection string in `DATABASE_URL`. `.dev.vars` is ignored by Git. Never put this secret in a `VITE_*` variable or commit it.

```sh
npm run dev
```

Vite serves the UI at `http://localhost:5173`; its `/api` proxy forwards to a small Node.js development adapter at port `8787`. The adapter invokes the same Worker fetch handler used in production, so local development does not need to start Cloudflare's `workerd.exe`. This is only a local development bridge; deployment still runs the Worker and static assets together on Cloudflare. A database connection is required for the pages and API to return customer data.

## 4. Check and build

```sh
npm run typecheck
npm test
npm run build
```

`npm run deploy` builds the static assets and deploys the Worker in one command.

## 5. Push to GitHub

Create a private GitHub repository, then from this project directory:

```sh
git init
git add .
git commit -m "Build Thikal customer management system"
git branch -M main
git remote add origin https://github.com/YOUR-ACCOUNT/thikal-loyalty.git
git push -u origin main
```

Do not add `.dev.vars` or database credentials to GitHub. Review `.gitignore` before committing.

## 6. Deploy one Worker

Authenticate Wrangler and save the production secret:

```sh
npx wrangler login
npx wrangler secret put DATABASE_URL
```

Paste the connection string from the **new loyalty Neon project** when prompted. Do this before deploying. Then deploy:

```sh
npm run deploy
```

`wrangler.jsonc` binds `dist` as Worker static assets, routes `/api/*` to the Worker first, and serves `index.html` for frontend routes so refreshes at `/add-customer` and `/manage-customers` work. The Worker and UI share the `*.workers.dev` URL. Add a custom domain in the Worker **Settings → Domains & Routes** if desired; it remains the same single deployment and domain for both frontend and API.

## 7. Restrict access with Cloudflare Access

Customer records are private. Before making the URL available to staff, open the Cloudflare Zero Trust dashboard and create a **Self-hosted** Access application for the Worker hostname (and custom hostname if configured). Add an allow policy for the shop's staff email identities or approved identity provider group. Do not add a public/bypass policy. Access protects the whole hostname, including `/api/*`; verify a signed-out browser cannot load the dashboard or call the API, and an allowed staff identity can use both. Keep Access on the custom domain if you use one. This project does not implement its own login system.

## API

- `GET /api/health`
- `GET /api/customers/stats`
- `GET /api/customers/today`
- `GET /api/customers?q=&page=&limit=`
- `GET /api/customers/:id`
- `POST /api/customers`
- `PUT /api/customers/:id`
- `DELETE /api/customers/:id`

Phone numbers must be entered as exactly 10 Sri Lankan local digits, for example `0771234567`. They are stored and displayed in that same local format without a `+94` prefix. Database uniqueness is the final authority for duplicate prevention. Displayed IDs are derived from the database primary key (`TM000001`). Dashboard date boundaries and displayed timestamps use `Asia/Colombo`.

## Notes

- Apply migrations to the separate loyalty project only.
- API validation errors use HTTP 422; duplicate phones use 409; missing records use 404.
- Database credentials are read only by the Worker through the `DATABASE_URL` secret.
- No customer records are seeded by this repository.
