# Apartment Tracker

A private apartment comparison app built with Next.js, PostgreSQL, Prisma, and OpenStreetMap.

## Features

- Add, edit, search, and delete apartment listings.
- Record optional deposits and monthly rent in Philippine pesos.
- Add duration-based surcharges (month threshold + surcharge amount).
- Record multiple bedspace configurations, capacity, monthly price, and optional deposit.
- Store latitude/longitude and see every geocoded listing on an interactive OpenStreetMap map.
- Map popups show the apartment name, address, rent, and deposit.
- HTTP Basic Authentication protects the app and API routes.

## Stack

- Next.js 15 App Router + TypeScript
- PostgreSQL hosted through Neon (connected to Vercel Marketplace)
- Prisma ORM
- Leaflet / React Leaflet with OpenStreetMap tiles
- Zod request validation

## Local setup

1. Install Node.js 20.9+.
2. Clone the repository and run `npm install`.
3. Copy `.env.example` to `.env`.
4. Create a PostgreSQL database (Neon is recommended) and set `DATABASE_URL`.
5. Set a strong `APP_USER` and `APP_PASSWORD`.
6. Run:

```bash
npx prisma db push
npm run dev
```

Open http://localhost:3000. The browser will prompt for the Basic Auth username and password.

## Deploy to Vercel

1. In Vercel, import this GitHub repository.
2. In the Vercel project, open **Storage / Marketplace** and create or connect a Neon PostgreSQL database. Copy the pooled connection string into the `DATABASE_URL` environment variable. The database is a managed PostgreSQL service connected to your Vercel project; it is not a database process running inside the Vercel deployment.
3. Add `APP_USER` and a long, unique `APP_PASSWORD` in Vercel Project Settings → Environment Variables. Do not commit real credentials.
4. Deploy. After the database is connected, run `npx prisma db push` once against the production `DATABASE_URL` (locally with the production env loaded, or via a controlled deployment task) to create the tables.
5. Redeploy if you added or changed environment variables.

The build script runs `prisma generate`. For production schema evolution, create and commit Prisma migrations rather than relying on repeated `db push` commands.

## Notes

- Keep the Vercel project private to your account and retain Basic Auth credentials securely. A private GitHub repository does **not** make the deployed website private.
- OpenStreetMap map tiles are provided by the OpenStreetMap tile service and are subject to its usage policy: https://operations.osmfoundation.org/policies/tiles/.
- Coordinates are optional, but only listings with both latitude and longitude appear as map markers.
- Duration surcharge entries are saved as rules for reference; the app does not automatically prorate or calculate a final lease quote.
