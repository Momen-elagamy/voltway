# VoltWay

VoltWay is an EV charging marketplace connecting electric vehicle drivers with charging station operators across Egypt — station discovery and live map, bookings, real-time charging sessions, wallets & payments with server-computed invoices, owner revenue analytics, and an admin operations center.

> **Live demo:** <https://voltway-demo.vercel.app>
>
> Demo accounts - Driver: `driver@voltway.demo` | Owner: `owner@voltway.demo` | Admin: `admin@voltway.demo` | Password: `demo1234`
>
> The hosted build runs in demo mode (`VITE_API_URL` unset), so it uses the in-browser demo backend and seeded demo data.

## Overview

Three portals share one codebase:

| Portal | What it does |
|---|---|
| **Driver** | Discover stations (list/map/favorites), book connectors, run charging sessions, pay by card or wallet, download invoices, review stations, open support tickets |
| **Station Owner** | Onboard a business, manage stations/chargers/pricing/schedules, watch live operations over WebSocket, track revenue, request payouts, handle maintenance |
| **Admin** | Approve owners & stations, operate the network (Operations Center + Network Map), reconcile payments/payouts, resolve disputes, edit notification templates, audit logs |

All money math (fees, wallet ledger, invoice line items) is computed **server-side**; the pricing engine supports base/peak/off-peak/weekend rules per station.

## Tech Stack

- **Backend**: Django 6, Django REST Framework, SimpleJWT (rotation + blacklist), django-filter, drf-spectacular
- **Realtime**: Django Channels 4 over Daphne (ASGI), Redis channel layer in production, JWT-authenticated WebSocket consumers
- **Async**: Celery 5 + Redis broker (notification delivery, periodic stale-booking expiry)
- **Database**: PostgreSQL (psycopg 3)
- **Frontend**: React 19 + Vite, TanStack Query, react-hook-form + zod, Recharts, Leaflet, Bootstrap-based design system
- **Static files**: WhiteNoise (compressed manifest storage)

## Arabic and RTL

The interface is bilingual. English and Arabic strings live in one dictionary (`frontend/src/lib/ui/i18n.js`) and screens read them through `useUi()`.

- A language button switches between `ع` and `EN`: on the public landing page, and in the header once signed in. The choice is stored in `localStorage` under `vw.lang`.
- The header switch is shown for the driver, owner and admin roles. Auth screens follow the stored language.
- When Arabic is active, each translated screen sets `dir="rtl"` on its own container. `UiProvider` keeps the document shell at `dir="ltr"`, so a screen that has not been translated never flips to RTL with English copy inside it.
- Left-to-right values inside Arabic text keep their own direction: emails, station addresses and ratings use `dir="ltr"`, and the error page renders codes and values with `direction: ltr; unicode-bidi: isolate`.

## Project Structure

```
voltway/
├── backend/
│   ├── apps/            # accounts, stations, vehicles, bookings, charging,
│   │                    # payments, wallet, payouts, reviews, disputes,
│   │                    # maintenance, staff, fleets, notifications, pricing,
│   │                    # owner, operations
│   ├── config/          # settings/{base,development,production}.py, asgi.py,
│   │                    # celery.py, ws_auth.py (JWT WS middleware), health.py
│   ├── manage.py
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/         # axios client + per-domain API modules
│   │   ├── components/  # ui kit, layouts, guards
│   │   ├── pages/       # driver / owner / admin / auth / landing
│   │   └── hooks/ contexts/ navigation/ lib/
│   └── vite.config.js
├── .github/workflows/ci.yml
├── render.yaml          # one-click Render Blueprint
├── .env.example
└── README.md
```

## Local Development

Prerequisites: Python 3.12+, Node 20+, PostgreSQL 14+, Redis (optional locally — Celery falls back to synchronous delivery).

```bash
# 1. Environment
copy .env.example .env            # Windows  (cp on macOS/Linux)
# set SECRET_KEY / DATABASE_URL for your machine

# 2. Backend
python -m venv .venv
.venv\Scripts\activate            # source .venv/bin/activate on macOS/Linux
pip install -r backend\requirements.txt
cd backend && python manage.py migrate && python manage.py runserver

# 3. Frontend (new terminal, repo root)
cd frontend && npm install && npm run dev
# Vite proxies /api, /media and /ws to http://127.0.0.1:8000
```

Swagger UI: http://127.0.0.1:8000/api/docs/

### Demo data (local development)

A complete fictional Egyptian dataset (58 users, 51 stations nationwide, 138 chargers, 226 bookings/sessions, reconciled wallets & ledgers):

```bash
python manage.py seed_demo_data              # idempotent
python manage.py seed_demo_data --flush-demo # wipe demo rows only
```

Demo accounts use password `Demo123!`:

```
Driver : ahmed.hassan.drv@demo.voltway.eg
Owner  : tarek.elsayed.own@demo.voltway.eg
Admin  : ops.admin.x@demo.voltway.eg
```

> Never run `seed_demo_data` against a real production database — it is for development/demo environments only.

## Environment Variables

See [`.env.example`](.env.example) for the full annotated list. Highlights:

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Django secret (auto-generated by render.yaml) |
| `DEBUG` | Must be `False` in production |
| `ALLOWED_HOSTS` | Comma-separated hosts |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Celery broker + Channels layer (prod) |
| `CORS_ALLOWED_ORIGINS` | Frontend origins allowed to call the API |
| `CSRF_TRUSTED_ORIGINS` | Scheme-included origins for CSRF (prod) |
| `FRONTEND_BASE_URL` | Absolute SPA URL used inside emails |
| `VITE_API_URL` | Frontend build-time API base URL |
| `EMAIL_*`, `DEFAULT_FROM_EMAIL` | SMTP for password reset / verification |

## WebSocket Architecture

Two JWT-authenticated consumers (token via `?token=` query param or `Authorization` header):

- `ws(s)://<backend>/ws/notifications/` — personal notification push (`notification.new`)
- `ws(s)://<backend>/ws/owner/live/` — charger status + session events for the owner's stations

The frontend derives the WS origin from `VITE_API_URL`, so dev (Vite proxy, same-origin) and prod (cross-origin Render domains) both work without code changes.

## Running Celery

```bash
celery -A config worker -l info --concurrency 2 -B   # -B embeds beat scheduler
```
Periodic task: stale booking expiry every 15 minutes (`CELERY_BEAT_SCHEDULE`).

## Testing

```bash
# Backend (uses its own PostgreSQL test database)
cd backend && python -m pytest -q

# Frontend
cd frontend && npm run lint && npm test -- --run && npm run build
```

CI runs migration checks, the backend suite (Postgres service), lint, unit tests and the production build on every push/PR.

## CI status

Backend job: green (migration check and pytest against Postgres 16). Frontend job: red since August 2026. It stops at `npm run lint` (89 errors, mostly unused `lang` / `tf` / `t` bindings left by the Arabic work); `npm test` also fails 8 of 23 assertions in `src/pages/auth/__tests__/LoginPage.test.jsx`, where a query matches more than one element.

## Production Deployment (Render)

The repository ships a [Blueprint](render.yaml): **New Project → Blueprint → pick this repo.**

It provisions:

1. `voltway-db` — Render PostgreSQL
2. `voltway-redis` — Redis (broker + channel layer)
3. `voltway-api` — Daphne ASGI web service
   - build: `pip install -r requirements.txt && collectstatic && migrate`
   - start: `daphne -b 0.0.0.0 -p $PORT config.asgi:application`
   - health check: `/health/`
4. `voltway-worker` — Celery worker (+ embedded beat)
5. `voltway-web` — Static site (`npm ci && npm run build`) with SPA rewrites to `/index.html`

After the first deploy:

1. Copy the API URL into `VITE_API_URL` (`https://<api>.onrender.com/api/v1`) and the frontend URL into the API's `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` and `FRONTEND_BASE_URL`, then redeploy both.
2. Replace wildcard `ALLOWED_HOSTS` with your actual Render domain.
3. Set SMTP credentials so password reset / email verification can send mail.
4. Optional: load demo data once from a shell (`seed_demo_data`) if this is a demo environment.

### Media persistence note

Render's default filesystem is **ephemeral**: avatar/station images uploaded at runtime are lost on redeploy. Local development is unaffected. For production-grade persistence, plug an object store (S3-compatible) via a custom `STORAGES["default"]` backend — `django-storages` is the standard integration point. Station demo photos are re-downloadable at any time via `seed_media_images`.

## Security

- JWT access (30 min) + rotating refresh (7 days) with blacklist; password changes embed a fingerprint claim that instantly invalidates older tokens
- Optional TOTP two-factor authentication (setup/activate/disable, enforced at login)
- Server-side authorization everywhere (ownership scoping, role guards); admin-only operations endpoints
- Throttling on auth, bookings, payouts/top-ups; signed expiring reset/verification links; no account enumeration
- Production: HSTS, secure cookies, SSL redirect option, restricted CORS, WhiteNoise hardened static serving
- Simulated payment rails are clearly labelled in-product — swap-in point for a real gateway is `apps/payments/services.py`

## Known Limitations

- Media storage is ephemeral on Render without object storage integration
- Payment gateway simulation (no PSP credentials wired yet)
- Email delivery requires user-supplied SMTP configuration in production
- Demo dataset is fictional and intended for non-production environments

## Roadmap

- S3-compatible media storage backend
- Real PSP integration (cards/wallet providers operating in Egypt)
- OCPP-style charger telemetry ingestion
- Mobile app (React Native) sharing the same API
