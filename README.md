# Cravely

Premium food discovery and delivery platform, launching in Ibadan, Nigeria.

## Stack
- Next.js App Router, React and TypeScript
- Tailwind CSS 4 and custom responsive styling
- PostgreSQL + Prisma schema prepared for later database connection
- Server-side demo authentication using signed, HTTP-only session cookies

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Demo login accounts
These credentials are for development previews only.

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `admin` |
| Customer | `user123` | `users` |

After login:
- Admin: `/admin`
- Customer: `/customer`
- Restaurant workspace preview: `/restaurant`
- Rider workspace preview: `/rider`

The admin account can preview all four workspaces. Only the admin and customer credentials above are configured as login accounts.

## Current implementation
- Customer-facing homepage with restaurant discovery, category filtering and search
- Login and logout API endpoints
- Signed HTTP-only demo session cookie
- Role-protected admin, customer, restaurant and rider pages
- Customer sample food menu and client-side basket preview
- Restaurant sample order workflow and status controls
- Rider sample delivery opportunities
- Admin overview, management module placeholders and portal previews
- Prisma schema for users, cities, restaurants, menu items, addresses, orders, riders, deliveries and payments
- Health endpoint at `/api/health`

## Database and production notes
The database is intentionally not connected yet. The dashboards currently use sample data and temporary in-browser state; they do not create real orders, process payments, or persist restaurant/rider operations.

Before production:
1. Connect PostgreSQL and run Prisma migrations.
2. Replace demo login with database-backed accounts and strong password hashing.
3. Set a long random `DEMO_SESSION_SECRET` or replace the demo session implementation with production authentication.
4. Add role/account provisioning, email or phone verification, password reset and rate limiting.
5. Integrate Paystack with verified server-side payment webhooks.
6. Add delivery pricing, service zones, maps, notifications and operational monitoring.
7. Replace all sample restaurant data, ratings, delivery fees and menu items with verified live data.

Copy `.env.example` to `.env.local` when configuring local environment variables.

## Launch market
Ibadan, Oyo State, Nigeria. The city model is designed to support additional Nigerian cities as Cravely expands.
