# Airbnb Clone — Full-Stack Vacation Rental Platform

A full-stack **Airbnb web application clone** built with **Next.js 14 (App Router, TypeScript, Tailwind CSS)** and **FastAPI (SQLAlchemy 2.0, Pydantic v2, SQLite)**. It replicates Airbnb's visual design and core workflows—including location/date/guest search, category & advanced filters, interactive map exploration, availability-validated bookings, My Trips, wishlists, reviews, and a full Host CRUD dashboard.

---

## Live Demo

- **Live App (Frontend):** [https://airbnb-clone-virid-three-62.vercel.app](https://airbnb-clone-virid-three-62.vercel.app)
- **Backend API:** `https://airbnb-clone-zlxi.onrender.com` (OpenAPI docs at `/docs`)

> **Cold-Start & Free-Tier Notice:** The backend is hosted on Render's free tier, so the first request after an idle period can take **30–60 seconds** while the container wakes up (the frontend automatically retries and displays a friendly waking-up skeleton state). In addition, the SQLite demo database seeds automatically on startup, so newly created bookings or listings may reset if the server restarts.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, `lucide-react`, `react-day-picker`, `date-fns`, `leaflet` + `react-leaflet` (OpenStreetMap) |
| **Backend** | Python 3.12+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, SQLite, Pytest + HTTPX |
| **Deployment** | Vercel (Frontend), Render Free Tier via root `render.yaml` (Backend), Docker Compose |

---

## Architecture Overview & Project Structure

The repository uses a clean monorepo split between a Next.js App Router frontend and a layered FastAPI REST backend:

```text
airbnb-clone/
├── backend/
│   ├── app/
│   │   ├── core/          # Env settings (config.py), mock auth dependencies (deps.py)
│   │   ├── db/            # SQLAlchemy engine, PRAGMA foreign_keys, Base & SessionLocal
│   │   ├── models/        # ORM entities (User, Listing, ListingImage, Amenity, Booking, Review, Wishlist)
│   │   ├── schemas/       # Pydantic v2 request/response contracts and date validators
│   │   ├── services/      # Business logic (search, quotes, overlap checks, reviews, wishlist)
│   │   ├── routers/       # Thin /api/v1 REST routers (auth, listings, bookings, host, wishlist, uploads)
│   │   ├── main.py        # FastAPI app, CORS + regex, exception handlers, /health, /uploads mount
│   │   └── seed.py        # Idempotent database seed script (python -m app.seed)
│   ├── tests/
│   │   └── test_api.py    # Pytest suite (11 tests covering quotes, 409 overlaps, CRUD, reviews, health, CORS)
│   ├── uploads/           # Local uploaded image storage (ephemeral on Render free tier)
│   ├── .env.example
│   ├── Dockerfile
│   ├── Procfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/           # App Router pages (/, /listings/[id], /book/[id], /trips, /wishlists, /host)
│   │   ├── components/    # Modular UI primitives, layout shell, search/filters, cards, map, host wizard
│   │   ├── context/       # AuthContext (demo account switcher + optimistic wishlists), ToastContext, ThemeContext
│   │   └── lib/           # Typed API client with cold-start retry (api.ts), types, constants, utils
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── docker-compose.yml
├── render.yaml            # Render free-tier blueprint (rootDir: backend)
├── .gitignore
└── README.md
```

---

## Setup Instructions (Local Development)

### 1. Backend (`http://localhost:8000`)

```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

# Seed SQLite (skips if listings already exist; pass --reset to wipe and reseed)
python -m app.seed

# Start FastAPI server (OpenAPI docs at http://localhost:8000/docs)
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
cd backend
pytest -v
```

### 2. Frontend (`http://localhost:3000`)

```bash
cd frontend
npm install
cp .env.example .env.local

npm run dev
```

Frontend verification commands:
```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

### 3. Docker Compose (Optional)

```bash
docker-compose up --build
```

### Environment Variables

#### Backend (`backend/.env`)
| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./airbnb.db` | SQLAlchemy database URL |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed origins |
| `CORS_ORIGIN_REGEX` | `https://.*\.vercel\.app` | Regex allowing Vercel preview & production deployments |
| `UPLOAD_DIR` | `uploads` | Directory for host-uploaded listing photos (served at `/uploads`) |
| `API_V1_PREFIX` | `/api/v1` | Versioned API route prefix |

#### Frontend (`frontend/.env.local`)
| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Base URL for FastAPI backend |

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

### Table Descriptions & Relationships
- **`users`**: Stores traveler and host accounts (`is_host` boolean, avatar URL, bio). One user can own many `listings`, place many `bookings`, write many `reviews`, and save many `wishlists`.
- **`listings`**: Core property catalog linked to `users` via `host_id` (cascade delete). Stores pricing (`price_per_night`, `cleaning_fee`, `service_fee_pct`), geo coordinates (`latitude`, `longitude`), capacity/room counts, and cached rating metrics (`rating_avg`, `review_count`) recomputed from `reviews`.
- **`listing_images`**: Ordered photo gallery (`position`) belonging to a `listing` via `listing_id` (cascade delete).
- **`amenities` & `listing_amenities`**: Normalized many-to-many amenity catalog (`icon_key`, `category`) joined to `listings` via a composite primary key `(listing_id, amenity_id)`.
- **`bookings`**: Tracks reservations with `CHECK(check_out > check_in)`, `CHECK(guests >= 1)`, `status` (`confirmed`, `cancelled`, `completed`), unique `confirmation_code`, and a composite index `(listing_id, check_in, check_out)` for fast overlap queries.
- **`reviews`**: Guest reviews (`1–5` overall + 6 sub-category scores) linked to `listings`, `users`, and optionally `bookings` (`ON DELETE SET NULL`).
- **`wishlists`**: User-saved stays enforcing `UNIQUE(user_id, listing_id)` so a listing cannot be saved twice by the same user.

---

## API Overview (`/api/v1` + Health)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check returning `{"status": "ok"}` |
| `GET` | `/api/v1/users` | List all seeded traveler and host accounts |
| `POST` | `/api/v1/auth/login` | Mock login by `user_id` or `email`; returns bearer token + user |
| `GET` | `/api/v1/me` | Return current user (`X-User-Id` header or `Authorization: Bearer`) |
| `PATCH` | `/api/v1/me/role` | Toggle current user between Traveling (`is_host=false`) and Hosting (`is_host=true`) |
| `GET` | `/api/v1/amenities` | List all available amenities |
| `GET` | `/api/v1/listings` | Search/filter/sort paginated listings (`location`, `check_in`, `check_out`, `guests`, `min_price`, `max_price`, `property_type`, `place_type`, `category`, `amenities`, `bedrooms`, `beds`, `bathrooms`, `superhost_only`, `sort`, `page`, `page_size`) |
| `GET` | `/api/v1/listings/{id}` | Get listing details, ordered photos, amenities, host profile, and rating breakdown |
| `GET` | `/api/v1/listings/{id}/availability` | Return confirmed future booked ranges (`[{check_in, check_out}]`) |
| `GET` | `/api/v1/listings/{id}/reviews` | List reviews for a listing |
| `POST` | `/api/v1/listings/{id}/reviews` | Create review (requires completed stay) and recompute listing `rating_avg`/`review_count` |
| `POST` | `/api/v1/listings` | Create a new listing as the authenticated host |
| `PUT` | `/api/v1/listings/{id}` | Update an owned listing (`403` if caller is not the owner) |
| `DELETE` | `/api/v1/listings/{id}` | Delete an owned listing (`403` if caller is not the owner) |
| `GET` | `/api/v1/host/listings` | Fetch all listings owned by the authenticated user |
| `GET` | `/api/v1/host/bookings` | Fetch all reservations across the host's owned listings |
| `POST` | `/api/v1/bookings/quote` | Compute nights, subtotal, cleaning fee, service fee, and total price |
| `POST` | `/api/v1/bookings` | Re-validate dates, capacity, and overlap inside a transaction (`409` on conflict) and create booking |
| `GET` | `/api/v1/bookings/me` | Return current user's trips grouped into `upcoming`, `past`, and `cancelled` |
| `POST` | `/api/v1/bookings/{id}/cancel` | Cancel an upcoming reservation and free its dates |
| `GET` | `/api/v1/wishlist` | List saved wishlist properties for current user |
| `POST` | `/api/v1/wishlist/{listing_id}` | Save listing to wishlist |
| `DELETE` | `/api/v1/wishlist/{listing_id}` | Remove listing from wishlist |
| `POST` | `/api/v1/uploads` | Upload an image file (`jpg`, `png`, `webp`, `gif`, max 8 MB) to `/backend/uploads` |

---

## Booking Overlap Logic

- **Database Guards:** `bookings` enforces `CHECK(check_out > check_in)` and indexes `(listing_id, check_in, check_out)`.
- **Overlap Formula:** Two half-open stays `[new.check_in, new.check_out)` and `[existing.check_in, existing.check_out)` conflict if and only if:
  ```text
  new.check_in < existing.check_out AND new.check_out > existing.check_in
  ```
- **Same-Day Turnover:** Allowed. If an existing confirmed guest checks out on `2027-02-15`, another guest can check in on `2027-02-15` because `2027-02-15 < 2027-02-15` evaluates to `false`.
- **Server-Side Transaction Check:** `POST /api/v1/bookings` re-validates date order, non-past check-in, `guests <= max_guests`, and active (`status = 'confirmed'`) overlaps inside the database transaction before inserting—returning **HTTP 409 Conflict** if any overlap exists. Cancelled bookings do not block dates.
- **Search Availability Exclusion:** `GET /api/v1/listings?check_in=...&check_out=...` excludes listings with any overlapping `confirmed` booking.

---

## How to Use the Demo

### Switching Between Seeded Users (Guest & Host)
1. On first visit, you are automatically logged in as seeded guest **Alex Rivera** (`alex.rivera@example.com`, with pre-seeded upcoming, past, and cancelled trips plus saved wishlists).
2. Click the **hamburger + avatar pill** in the top-right header and select **Switch demo user** to switch instantly between any of the 8 seeded accounts:
   - **Guests:** **Alex Rivera**, **Sofia Alvarez**, **Liam Chen**, **Nadia Patel**
   - **Hosts with seeded listings:** **Maya Lin** (`maya.lin@example.com`, owns 12 listings across Malibu, Big Sur, Tahoe, Napa, Joshua Tree, Kyoto, Bali, Tokyo, Beverly Hills, etc.), **Mateo Rossi**, **Clara Lindqvist**, and **Julian Brooks**.
3. You can also toggle **Switch to hosting / Switch to traveling** directly from the avatar menu.

### Quick Walkthrough
1. **Search & Filter:** Click the center search pill (`Anywhere | Any week | Add guests`), enter a city (e.g. `Malibu`), pick check-in/check-out dates and guest counts, or browse the 16 horizontal category tabs and open **Filters** for price range, rooms/beds, property types, amenities, and live result counts. Toggle **Show map** for the split Leaflet map view.
2. **Book & Verify Blocked Dates:** Open any listing, inspect the 1+4 photo gallery and 2-month calendar, select available dates to view the live price breakdown, click **Reserve**, and submit **Confirm and pay** to receive a confirmation code (`HM...`). Returning to that listing shows those booked dates disabled and crossed out.
3. **My Trips & Reviews:** Visit **Trips** (`/trips`) to see **Upcoming**, **Past**, and **Cancelled** stays. Cancel an upcoming stay to release its dates, or submit a star rating & review on a completed stay.
4. **Wishlists:** Click the heart icon on any card or detail page to save/remove stays and view your collection at `/wishlists`.
5. **Host CRUD:** Switch to **Maya Lin** (or any account) and open **Host dashboard** (`/host`) to view KPI metrics, inspect the **Reservations** table, or use **Create listing** (7-step wizard with URL & file upload + photo reordering), **Edit**, and **Delete**.

---

## Feature Checklist

| Requirement | Status | Notes |
| --- | --- | --- |
| **Home grid & search (location / dates / guests)** | **Done** | Sticky condensing header, 3-part expanding search bar, URL-synced query params |
| **Category strip & Filters modal** | **Done** | 16 categories with scroll arrows, histogram price slider, rooms/amenities/Superhost & live count |
| **Pagination & infinite scroll** | **Done** | `IntersectionObserver` infinite scroll + "Show more" fallback |
| **Listing detail page** | **Done** | 1+4 gallery + fullscreen lightbox, host highlights, amenities modal, map, host card |
| **Availability calendar & price breakdown** | **Done** | 2-month `react-day-picker` disabling booked ranges, live `/bookings/quote` breakdown |
| **Reviews & rating breakdown** | **Done** | 6-category bars, reviews modal, completed-stay-only review submission |
| **Booking flow & 409 overlap validation** | **Done** | Mocked checkout (`/book/[id]`), transactional overlap guard, confirmation code |
| **My Trips** | **Done** | Upcoming / Past / Cancelled tabs, cancellation modal, review CTA |
| **Host CRUD & dashboard** | **Done** | KPI stats, Listings & Reservations tabs, 7-step Create/Edit wizard, delete confirmation |
| **Wishlist** | **Done** | Optimistic heart toggles persisted in SQLite + `/wishlists` page |
| **Toasts & modals** | **Done** | Bottom-center dark pill toast system; ESC/backdrop/focus-trapped modals |
| **Responsive design** | **Done** | 1–6 column grid, mobile search overlay, mobile map view, bottom tab bar (`390px` verified) |
| **Dark mode** | **Done** | Header sun/moon toggle persisted in `localStorage` |
| **Interactive map** | **Done** | Split-screen Leaflet + OpenStreetMap map with clickable price pins & popups |

---

## Assumptions & Known Limitations

### Assumptions
- **Mock Authentication:** No passwords or OAuth; users select seeded profiles via the account switcher modal (`X-User-Id` header persisted in `localStorage`).
- **Mock Payments:** Checkout simulates card, Apple Pay, and PayPal entry without contacting any payment processor.
- **Coming Soon Placeholders:** Messages, Identity verification, Gift cards, Language/currency, and Help Center open informative "Coming soon" modals.

### Known Limitations
- **Free-Tier Persistence:** On Render's free tier (no attached disk), SQLite resets and re-runs `python -m app.seed` when the container restarts, and uploaded files in `backend/uploads/` are ephemeral.
- **Single-Node SQLite:** For multi-instance horizontal scaling, point `DATABASE_URL` to a managed PostgreSQL database and move uploads to object storage (e.g., S3/R2).
- **Map Filtering:** Map pins reflect current search/filter results rather than triggering new queries on map pan/zoom.

---

## Deployment Steps

### Backend on Render (Free Tier via `render.yaml`)
1. Connect the GitHub repository in Render via **New → Blueprint**; Render reads the root [`render.yaml`](render.yaml) (`rootDir: backend`, `plan: free`, `PYTHON_VERSION: 3.12.3`).
2. Set `CORS_ORIGINS` to your Vercel production URL (e.g. `https://airbnb-clone-virid-three-62.vercel.app`). `CORS_ORIGIN_REGEX=https://.*\.vercel\.app` also permits all Vercel preview URLs.
3. Render runs `pip install -r requirements.txt` and starts with `python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

### Frontend on Vercel
1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Add environment variable:
   - `NEXT_PUBLIC_API_URL=https://airbnb-clone-zlxi.onrender.com/api/v1`
3. Deploy — Vercel builds and serves the Next.js 14 App Router bundle automatically.
