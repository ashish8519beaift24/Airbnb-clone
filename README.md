# Airbnb Clone — Full-Stack Web Application

A production-quality, full-stack **Airbnb web application clone** built with **Next.js 14 (App Router, TypeScript, Tailwind CSS)** and **FastAPI (SQLAlchemy 2.0, Pydantic v2, SQLite)**. Designed for pixel-level Airbnb fidelity with end-to-end persistence for browsing, filtering, map exploration, availability-validated bookings, My Trips, wishlists, reviews, and a complete Host CRUD dashboard.

---

## Live Demo

- **Frontend (Vercel):** `https://<your-vercel-app>.vercel.app` *(replace with deployed URL)*
- **Backend API (Render):** `https://<your-render-service>.onrender.com/api/v1` *(replace with deployed URL)*
- **OpenAPI Docs:** `https://<your-render-service>.onrender.com/docs`

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, `lucide-react`, `react-day-picker`, `date-fns`, `leaflet` + `react-leaflet` (OpenStreetMap) |
| **Backend** | Python 3.12+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, SQLite, Pytest + HTTPX |
| **Deployment** | Vercel (Frontend), Render Free Tier (Backend via root `render.yaml`), Docker Compose |

---

## Quick Start (Local Development)

### 1. Backend Setup (`http://localhost:8000`)

```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

# Seed the SQLite database (idempotent; use --reset to wipe & re-seed)
python -m app.seed

# Start FastAPI server (OpenAPI docs available at http://localhost:8000/docs)
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
cd backend
pytest -v
```

### 2. Frontend Setup (`http://localhost:3000`)

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

> **Windows Note:** If the workspace directory path contains `&` (such as `S&UL`), Windows `cmd.exe` splits `.bin/*.cmd` wrappers on `&`. Use `node ./node_modules/next/dist/bin/next dev` (or keep the repo in a path without `&`) if `npm run dev` triggers a path error.

### 3. Docker Compose (Optional)

```bash
docker-compose up --build
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./airbnb.db` | SQLAlchemy database connection string |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed CORS origins |
| `CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` | Regex allowing Vercel preview/production origins |
| `UPLOAD_DIR` | `uploads` | Directory for uploaded listing images (served at `/uploads`) |
| `API_V1_PREFIX` | `/api/v1` | Versioned API route prefix |

### Frontend (`frontend/.env.local`)
| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Base URL for FastAPI backend |

---

## Architecture Overview

- **`/backend/app`**: Clean 4-layer FastAPI architecture:
  - `models/` — SQLAlchemy 2.0 ORM entities with foreign keys, cascade deletes, check constraints, and composite indexes.
  - `schemas/` — Pydantic v2 request/response contracts with strict date & numeric validation.
  - `services/` — All domain/business logic (search filtering, booking quote math, transactional overlap validation, ownership checks, review rating aggregation).
  - `routers/` — Thin REST endpoints under `/api/v1` delegating directly to services.
  - `seed.py` — Idempotent seed script creating 8 users (4 guests, 4 hosts), 22 amenities, 48 global listings across 16 Airbnb categories, 370 reviews (ratings `3.9`–`5.0`), 28 bookings, and sample wishlists.
- **`/frontend/src`**:
  - `app/` — Next.js App Router pages: `/` (Explore + Map), `/listings/[id]` (Listing Detail), `/book/[id]` (Checkout & Confirmation), `/trips` (My Trips), `/wishlists` (Saved Stays), `/host` (Host Dashboard & Listing Wizard).
  - `components/` — Modular `ui/`, `layout/`, `search/`, `listing/`, and `host/` components.
  - `context/` — `AuthContext` (mocked demo login + optimistic wishlist state), `ToastContext`, and `ThemeContext` (dark mode toggle).
  - `lib/` — Typed `api.ts` client, `types.ts`, `constants.ts`, and `utils.ts`.

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    users ||--o{ listings : "hosts"
    users ||--o{ bookings : "books"
    users ||--o{ reviews : "writes"
    users ||--o{ wishlists : "saves"
    listings ||--o{ listing_images : "has"
    listings ||--o{ bookings : "receives"
    listings ||--o{ reviews : "receives"
    listings ||--o{ wishlists : "saved_in"
    listings ||--o{ listing_amenities : "offers"
    amenities ||--o{ listing_amenities : "linked_to"
    bookings |o--o| reviews : "reviewed_by"

    users {
        int id PK
        string name
        string email UK
        string avatar_url
        bool is_host
        text bio
        datetime created_at
    }
    listings {
        int id PK
        int host_id FK
        string title
        text description
        string property_type
        string place_type
        string category
        float price_per_night
        float cleaning_fee
        float service_fee_pct
        string city
        string state
        string country
        string address
        float latitude
        float longitude
        int max_guests
        int bedrooms
        int beds
        float bathrooms
        float rating_avg
        int review_count
        bool is_superhost
        datetime created_at
        datetime updated_at
    }
    listing_images {
        int id PK
        int listing_id FK
        string url
        int position
    }
    amenities {
        int id PK
        string name UK
        string icon_key
        string category
    }
    listing_amenities {
        int listing_id PK,FK
        int amenity_id PK,FK
    }
    bookings {
        int id PK
        int listing_id FK
        int guest_id FK
        date check_in
        date check_out
        int guests
        float nightly_rate
        int nights
        float cleaning_fee
        float service_fee
        float total_price
        string status
        string confirmation_code UK
        string guest_message
        datetime created_at
    }
    reviews {
        int id PK
        int listing_id FK
        int user_id FK
        int booking_id FK
        int rating
        float cleanliness
        float accuracy
        float checkin
        float communication
        float location
        float value
        text comment
        datetime created_at
    }
    wishlists {
        int id PK
        int user_id FK
        int listing_id FK
        datetime created_at
    }
```

---

## Booking & Date Overlap Logic

- **Database Constraint**: `CHECK(check_out > check_in)` and composite index `(listing_id, check_in, check_out)` on `bookings`.
- **Overlap Rule**: Two date intervals `[new_in, new_out)` and `[existing_in, existing_out)` overlap if and only if:
  ```text
  new.check_in < existing.check_out AND new.check_out > existing.check_in
  ```
- **Same-day turnover**: Allowed! If an existing booking checks out on `2026-06-10`, a new guest can check in on `2026-06-10` because `2026-06-10 < 2026-06-10` is `false`.
- **Transactional Validation**: `POST /api/v1/bookings` re-checks guest limits, date validity, and confirmed booking overlaps inside the database transaction before inserting; any conflict returns **HTTP 409 Conflict**.
- **Search Availability Exclusion**: `GET /api/v1/listings?check_in=...&check_out=...` excludes all listings that have an overlapping `confirmed` booking.

---

## API Overview (`/api/v1`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/users` | List all seeded demo users |
| `POST` | `/auth/login` | Mock login by `user_id` or `email` -> returns bearer token + user |
| `GET` | `/me` | Get currently authenticated user (`X-User-Id` or `Authorization: Bearer`) |
| `PATCH` | `/me/role` | Switch current user between Traveling (`is_host=false`) and Hosting (`is_host=true`) |
| `GET` | `/amenities` | List all amenities |
| `GET` | `/listings` | Search/filter/sort paginated listings (`location`, `check_in`, `check_out`, `guests`, `min_price`, `max_price`, `property_type`, `place_type`, `category`, `amenities`, `bedrooms`, `beds`, `bathrooms`, `superhost_only`, `sort`, `page`, `page_size`) |
| `GET` | `/listings/{id}` | Get full listing details, images, amenities, host, and rating breakdown |
| `GET` | `/listings/{id}/availability` | Get confirmed future booked date ranges |
| `GET` | `/listings/{id}/reviews` | Get listing reviews |
| `POST` | `/listings/{id}/reviews` | Submit a review (requires completed stay) & recompute rating |
| `POST` | `/listings` | Host creates a new listing |
| `PUT` | `/listings/{id}` | Host updates an owned listing (403 for non-owner) |
| `DELETE` | `/listings/{id}` | Host deletes an owned listing (403 for non-owner) |
| `GET` | `/host/listings` | List properties owned by current host |
| `GET` | `/host/bookings` | List reservations across host's properties |
| `POST` | `/bookings/quote` | Calculate nights, subtotal, cleaning fee, service fee, and total |
| `POST` | `/bookings` | Validate availability & create confirmed booking (409 on conflict) |
| `GET` | `/bookings/me` | Get guest's trips grouped into `upcoming`, `past`, and `cancelled` |
| `POST` | `/bookings/{id}/cancel` | Cancel an upcoming reservation |
| `GET` | `/wishlist` | Get saved wishlist listings |
| `POST` | `/wishlist/{listing_id}` | Add listing to wishlist |
| `DELETE` | `/wishlist/{listing_id}` | Remove listing from wishlist |
| `POST` | `/uploads` | Upload an image file to `/backend/uploads` |

---

## Assumptions & Mocked Systems

1. **Mock Authentication**: No passwords or OAuth flows are used. Users authenticate by selecting any seeded traveler or host in the account switcher modal; the frontend sends `X-User-Id` (persisted in `localStorage`) and defaults to seeded guest **Alex Rivera** (`user_id=1`) on initial visit.
2. **Mock Payments**: The checkout page (`/book/[id]`) accepts card/Apple Pay/PayPal inputs for UI completeness without contacting any external payment gateway.
3. **Mocked Auxiliary Flows**: Messages, Identity Verification, Gift Cards, and Help Center open informative "Coming soon" modals.

---

## Feature Checklist

- [x] Sticky Airbnb header with condensing scroll behavior, 3-part expanding search pill (Where / When / Who), and user account menu
- [x] Sticky horizontally scrollable 16-category filter strip with scroll arrows & fade edges
- [x] Filters modal with price histogram slider, type of place, rooms/beds steppers, property types, amenities, Superhost toggle, sorting, and live count preview
- [x] Responsive 1–6 column listing grid with image carousels, optimistic wishlist hearts, Guest Favourite / Superhost badges, skeleton loaders, and infinite scroll
- [x] Interactive Leaflet + OpenStreetMap split map view with clickable price pins
- [x] Listing detail page with 1+4 photo grid, fullscreen lightbox, amenities modal, 2-month availability calendar with crossed-out booked dates, sticky booking card with live quote math, reviews breakdown, and host card
- [x] Checkout & confirmation page with editable trip summary, mocked payment form, server-side overlap validation, and confirmation code
- [x] My Trips page (Upcoming / Past / Cancelled) with cancellation modal and completed-stay review submission
- [x] Wishlists collection page
- [x] Host Dashboard with KPI cards, Listings & Reservations tabs, 7-step Create/Edit listing wizard (URL + local file upload + drag reorder), and delete confirmation
- [x] Responsive mobile search modal & bottom tab navigation + Dark mode toggle

---

## Deployment Guide

### Backend on Render (Free Tier via `render.yaml`)
1. Push repository to GitHub (`https://github.com/ashish8519beaift24/Airbnb-clone.git`).
2. In Render, select **New → Blueprint** and connect the repository — Render automatically picks up the root [`render.yaml`](render.yaml) (`rootDir: backend`, `plan: free`, Python `3.12.3`).
3. When prompted, set `CORS_ORIGINS` to your deployed Vercel frontend URL (note that `CORS_ORIGIN_REGEX=https://.*\.vercel\.app` also permits all `*.vercel.app` preview and production URLs out of the box).
4. Start command runs `python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

> **Free Tier Persistence Note:** Render's free tier uses ephemeral container storage without a persistent disk. Whenever the free-tier service restarts or spins down from inactivity, `airbnb.db` is recreated and reseeded automatically by `python -m app.seed`, and any locally uploaded files in `backend/uploads/` are not persisted across restarts (image URLs seeded or added by hosts continue working normally).

*(If upgrading to a paid Render plan or Railway, attach a persistent volume and point `DATABASE_URL` and `UPLOAD_DIR` to the mounted disk path.)*

### Frontend on Vercel
1. Import repository in Vercel and set **Root Directory** to `frontend`.
2. Add environment variable `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api/v1`.
3. Deploy — Vercel automatically builds Next.js App Router pages.

---

## Known Limitations

- SQLite is single-node; for high-concurrency production scale, swap `DATABASE_URL` to PostgreSQL.
- Uploaded images stored on local disk require a persistent volume in containerized/PaaS deployments (or object storage such as S3/R2 for multi-instance setups).
- Map search filters by city/country text rather than bounding-box pan events.
