# Cravely

Food discovery and delivery MVP for Ibadan, Nigeria.

## Run locally

Requirements: Node.js 20+ and Docker Compose.

```bash
cp .env.example .env.local
npm install
docker compose up -d db
npm run db:setup
npm run dev
```

Open http://localhost:3000. `db:setup` creates the Prisma schema and seeds the local database with restaurants, menus, test accounts, and an available rider. Seeding can be repeated safely.

## Local demo accounts

All seeded accounts use `CravelyDemo123!`. These accounts and credentials are for local development only.

| Role | Username |
|---|---|
| Administrator | `admin` |
| Customer | `user123` |
| Rider | `rider` |
| Restaurant owner | `owner_the_native_pot` |
| Restaurant owner | `owner_rice_republic` |
| Restaurant owner | `owner_grill_district` |
| Restaurant owner | `owner_bun_and_beyond` |
| Restaurant owner | `owner_mamas_kitchen` |
| Restaurant owner | `owner_sip_society` |

After sign-in, customers can choose a restaurant and menu, add items to their cart, place a pay-on-delivery order, and track its status. The restaurant workspace can accept and prepare the order; the assigned rider can mark it picked up and delivered.

## Stack and features

- Next.js App Router, React, TypeScript, and responsive styling
- PostgreSQL with Prisma and a repeatable local seed
- Password-hashed accounts and signed, HTTP-only session cookies
- Customer, restaurant, rider, and administrator workspaces
- Restaurant-specific menu items and delivery fees
- Server-validated checkout and pay-on-delivery order creation
- Order status and delivery tracking

## Production work still needed

This is a local MVP, not a production-ready delivery operation. Before launch, replace the seeded data and local credentials, use production-grade authentication and account recovery, add rate limiting and verification, configure managed PostgreSQL and migrations, integrate and verify payment settlement, and define real delivery zones, rider dispatch, notifications, and monitoring. Do not use the local demo accounts or secrets in production.

## Launch market

Ibadan, Oyo State, Nigeria. The city model supports adding more Nigerian cities.
