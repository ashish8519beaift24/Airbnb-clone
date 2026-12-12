from datetime import date, timedelta
from typing import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models import Amenity, Booking, Listing, ListingImage, User


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _set_fk(dbapi_conn, _record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    host1 = User(name="Host One", email="host1@test.com", is_host=True)
    host2 = User(name="Host Two", email="host2@test.com", is_host=True)
    guest1 = User(name="Guest One", email="guest1@test.com", is_host=False)
    guest2 = User(name="Guest Two", email="guest2@test.com", is_host=False)
    db.add_all([host1, host2, guest1, guest2])
    db.flush()

    wifi = Amenity(name="Wifi", icon_key="wifi", category="Essentials")
    pool = Amenity(name="Pool", icon_key="waves", category="Features")
    db.add_all([wifi, pool])
    db.flush()

    # Listing 1: max 4 guests, Malibu, $200/night
    listing1 = Listing(
        host_id=host1.id,
        title="Ocean View Villa",
        description="A gorgeous sunlit villa overlooking the ocean with private pool.",
        property_type="Villa",
        place_type="Entire home",
        category="Beachfront",
        price_per_night=200.0,
        cleaning_fee=50.0,
        service_fee_pct=0.14,
        city="Malibu",
        state="California",
        country="United States",
        address="100 Coast Hwy",
        latitude=34.03,
        longitude=-118.67,
        max_guests=4,
        bedrooms=2,
        beds=2,
        bathrooms=2.0,
        rating_avg=0.0,
        review_count=0,
        is_superhost=True,
    )
    listing1.amenities = [wifi, pool]
    listing1.images.append(ListingImage(url="https://example.com/1.jpg", position=0))

    # Listing 2: max 2 guests, Kyoto, $120/night
    listing2 = Listing(
        host_id=host2.id,
        title="Kyoto Cedar Studio",
        description="Minimalist cedar micro-stay tucked beside a quiet temple garden.",
        property_type="Tiny home",
        place_type="Entire home",
        category="Tiny homes",
        price_per_night=120.0,
        cleaning_fee=25.0,
        service_fee_pct=0.14,
        city="Kyoto",
        state="Kyoto",
        country="Japan",
        address="32 Higashiyama",
        latitude=35.00,
        longitude=135.77,
        max_guests=2,
        bedrooms=1,
        beds=1,
        bathrooms=1.0,
        rating_avg=0.0,
        review_count=0,
        is_superhost=False,
    )
    listing2.amenities = [wifi]
    listing2.images.append(ListingImage(url="https://example.com/2.jpg", position=0))

    db.add_all([listing1, listing2])
    db.flush()

    today = date.today()
    # Confirmed upcoming booking on listing 1: [today+10, today+15) by guest1
    upcoming_booking = Booking(
        listing_id=listing1.id,
        guest_id=guest1.id,
        check_in=today + timedelta(days=10),
        check_out=today + timedelta(days=15),
        guests=2,
        nightly_rate=200.0,
        nights=5,
        cleaning_fee=50.0,
        service_fee=140.0,
        total_price=1190.0,
        status="confirmed",
        confirmation_code="HMTEST1001",
    )
    # Past completed booking on listing 1: [today-10, today-7) by guest1
    past_booking = Booking(
        listing_id=listing1.id,
        guest_id=guest1.id,
        check_in=today - timedelta(days=10),
        check_out=today - timedelta(days=7),
        guests=2,
        nightly_rate=200.0,
        nights=3,
        cleaning_fee=50.0,
        service_fee=84.0,
        total_price=734.0,
        status="completed",
        confirmation_code="HMTEST1000",
    )
    # Confirmed upcoming booking on listing 2 by guest2 (not completed yet)
    upcoming_listing2 = Booking(
        listing_id=listing2.id,
        guest_id=guest2.id,
        check_in=today + timedelta(days=20),
        check_out=today + timedelta(days=23),
        guests=2,
        nightly_rate=120.0,
        nights=3,
        cleaning_fee=25.0,
        service_fee=50.4,
        total_price=435.4,
        status="confirmed",
        confirmation_code="HMTEST1002",
    )
    # Cancelled booking on listing 2: [today+5, today+8) - should NOT block search or booking
    cancelled_listing2 = Booking(
        listing_id=listing2.id,
        guest_id=guest1.id,
        check_in=today + timedelta(days=5),
        check_out=today + timedelta(days=8),
        guests=1,
        nightly_rate=120.0,
        nights=3,
        cleaning_fee=25.0,
        service_fee=50.4,
        total_price=435.4,
        status="cancelled",
        confirmation_code="HMTEST1003",
    )
    db.add_all([upcoming_booking, past_booking, upcoming_listing2, cancelled_listing2])
    db.commit()
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def test_quote_math_and_validation(client: TestClient) -> None:
    today = date.today()
    ci = (today + timedelta(days=20)).isoformat()
    co = (today + timedelta(days=24)).isoformat()

    res = client.post(
        "/api/v1/bookings/quote",
        json={"listing_id": 1, "check_in": ci, "check_out": co, "guests": 2},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["nights"] == 4
    assert data["subtotal"] == 800.0
    assert data["cleaning_fee"] == 50.0
    assert data["service_fee"] == 112.0
    assert data["total_price"] == 962.0

    invalid_dates = client.post(
        "/api/v1/bookings/quote",
        json={"listing_id": 1, "check_in": co, "check_out": ci, "guests": 2},
    )
    assert invalid_dates.status_code == 422


def test_booking_overlap_409_and_same_day_turnover(client: TestClient) -> None:
    today = date.today()
    headers = {"X-User-Id": "3"}  # Guest One

    # Overlapping [today+12, today+17) against [today+10, today+15) -> 409 Conflict
    conflict_res = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={
            "listing_id": 1,
            "check_in": (today + timedelta(days=12)).isoformat(),
            "check_out": (today + timedelta(days=17)).isoformat(),
            "guests": 2,
        },
    )
    assert conflict_res.status_code == 409

    # Same-day turnover: check_in == existing check_out (today+15) -> 201 Created
    turnover_res = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={
            "listing_id": 1,
            "check_in": (today + timedelta(days=15)).isoformat(),
            "check_out": (today + timedelta(days=18)).isoformat(),
            "guests": 2,
        },
    )
    assert turnover_res.status_code == 201
    booking_id = turnover_res.json()["id"]

    # Cancel frees the dates again
    cancel_res = client.post(f"/api/v1/bookings/{booking_id}/cancel", headers=headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    rebook_res = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={
            "listing_id": 1,
            "check_in": (today + timedelta(days=15)).isoformat(),
            "check_out": (today + timedelta(days=18)).isoformat(),
            "guests": 2,
        },
    )
    assert rebook_res.status_code == 201


def test_search_availability_filter(client: TestClient) -> None:
    today = date.today()

    # [today+11, today+14) overlaps listing 1's confirmed booking, but not listing 2
    res = client.get(
        "/api/v1/listings",
        params={
            "check_in": (today + timedelta(days=11)).isoformat(),
            "check_out": (today + timedelta(days=14)).isoformat(),
        },
    )
    assert res.status_code == 200
    ids = [item["id"] for item in res.json()["items"]]
    assert 1 not in ids
    assert 2 in ids

    # [today+5, today+8) only has a cancelled booking on listing 2 -> listing 2 remains available
    res_cancelled = client.get(
        "/api/v1/listings",
        params={
            "check_in": (today + timedelta(days=5)).isoformat(),
            "check_out": (today + timedelta(days=8)).isoformat(),
        },
    )
    assert res_cancelled.status_code == 200
    assert {item["id"] for item in res_cancelled.json()["items"]} == {1, 2}

    # Same-day turnover search [today+15, today+17) includes listing 1
    res_turnover = client.get(
        "/api/v1/listings",
        params={
            "check_in": (today + timedelta(days=15)).isoformat(),
            "check_out": (today + timedelta(days=17)).isoformat(),
        },
    )
    assert 1 in [item["id"] for item in res_turnover.json()["items"]]


def test_guest_capacity_filter_and_booking_limit(client: TestClient) -> None:
    today = date.today()

    # Listing 1 max_guests=4, Listing 2 max_guests=2
    res_3_guests = client.get("/api/v1/listings", params={"guests": 3})
    assert res_3_guests.status_code == 200
    assert [item["id"] for item in res_3_guests.json()["items"]] == [1]

    # Quote & booking exceeding max_guests -> 400 Bad Request
    bad_quote = client.post(
        "/api/v1/bookings/quote",
        json={
            "listing_id": 2,
            "check_in": (today + timedelta(days=30)).isoformat(),
            "check_out": (today + timedelta(days=32)).isoformat(),
            "guests": 4,
        },
    )
    assert bad_quote.status_code == 400

    bad_booking = client.post(
        "/api/v1/bookings",
        headers={"X-User-Id": "3"},
        json={
            "listing_id": 2,
            "check_in": (today + timedelta(days=30)).isoformat(),
            "check_out": (today + timedelta(days=32)).isoformat(),
            "guests": 4,
        },
    )
    assert bad_booking.status_code == 400


def test_search_location_price_and_amenities_filters(client: TestClient) -> None:
    # Location filter
    res_loc = client.get("/api/v1/listings", params={"location": "Kyoto"})
    assert res_loc.status_code == 200
    assert [i["id"] for i in res_loc.json()["items"]] == [2]

    # Price filter
    res_price = client.get("/api/v1/listings", params={"min_price": 150, "max_price": 250})
    assert [i["id"] for i in res_price.json()["items"]] == [1]

    # Amenities filter (Pool is amenity_id=2, only on listing 1)
    res_am = client.get("/api/v1/listings", params={"amenities": "Pool"})
    assert [i["id"] for i in res_am.json()["items"]] == [1]


def test_host_ownership_403(client: TestClient) -> None:
    host2_headers = {"X-User-Id": "2"}
    guest2_headers = {"X-User-Id": "4"}

    # Non-owner cannot update or delete listing 1 (owned by host 1)
    assert (
        client.put(
            "/api/v1/listings/1",
            headers=host2_headers,
            json={"title": "Unauthorized Edit"},
        ).status_code
        == 403
    )
    assert client.delete("/api/v1/listings/1", headers=host2_headers).status_code == 403

    # Unrelated user cannot cancel guest1's booking (id=1)
    assert client.post("/api/v1/bookings/1/cancel", headers=guest2_headers).status_code == 403


def test_host_crud_and_dashboard_endpoints(client: TestClient) -> None:
    host1_headers = {"X-User-Id": "1"}
    host2_headers = {"X-User-Id": "2"}

    # Owner updates listing 1
    ok_put = client.put(
        "/api/v1/listings/1",
        headers=host1_headers,
        json={"title": "Updated Ocean View Villa", "price_per_night": 250.0},
    )
    assert ok_put.status_code == 200
    assert ok_put.json()["title"] == "Updated Ocean View Villa"

    # Host 2 creates a new listing
    create_res = client.post(
        "/api/v1/listings",
        headers=host2_headers,
        json={
            "title": "Alpine Timber Loft",
            "description": "Cozy timber loft with mountain views and wood burning stove.",
            "property_type": "Cabin",
            "place_type": "Entire home",
            "category": "Cabins",
            "price_per_night": 180.0,
            "cleaning_fee": 40.0,
            "city": "Aspen",
            "state": "Colorado",
            "country": "United States",
            "address": "42 Pine St",
            "latitude": 39.19,
            "longitude": -106.81,
            "max_guests": 4,
            "bedrooms": 2,
            "beds": 2,
            "bathrooms": 1.5,
            "amenity_ids": [1],
            "image_urls": ["https://example.com/cabin.jpg"],
        },
    )
    assert create_res.status_code == 201
    new_id = create_res.json()["id"]

    # Host 2 dashboard endpoints include the new listing & booking on listing 2
    host_listings = client.get("/api/v1/host/listings", headers=host2_headers)
    assert host_listings.status_code == 200
    assert {l["id"] for l in host_listings.json()} == {2, new_id}

    host_bookings = client.get("/api/v1/host/bookings", headers=host2_headers)
    assert host_bookings.status_code == 200
    assert len(host_bookings.json()) >= 1

    # Host 2 deletes the created listing
    del_res = client.delete(f"/api/v1/listings/{new_id}", headers=host2_headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/v1/listings/{new_id}").status_code == 404


def test_wishlist_toggle_persistence(client: TestClient) -> None:
    guest_headers = {"X-User-Id": "3"}

    # Add & verify idempotency
    add1 = client.post("/api/v1/wishlist/1", headers=guest_headers)
    add2 = client.post("/api/v1/wishlist/1", headers=guest_headers)
    assert add1.status_code == 200 and add1.json()["wishlisted"] is True
    assert add2.status_code == 200 and add2.json()["wishlisted"] is True

    wl = client.get("/api/v1/wishlist", headers=guest_headers)
    assert wl.status_code == 200
    assert [item["id"] for item in wl.json()] == [1]

    # Remove & verify empty
    rm = client.delete("/api/v1/wishlist/1", headers=guest_headers)
    assert rm.status_code == 200 and rm.json()["wishlisted"] is False
    assert client.get("/api/v1/wishlist", headers=guest_headers).json() == []

    # Nonexistent listing -> 404
    assert client.post("/api/v1/wishlist/9999", headers=guest_headers).status_code == 404


def test_review_only_after_completed_stay(client: TestClient) -> None:
    guest1_headers = {"X-User-Id": "3"}
    guest2_headers = {"X-User-Id": "4"}

    # User with no stay on listing 1 -> 403
    no_stay = client.post(
        "/api/v1/listings/1/reviews",
        headers=guest2_headers,
        json={"rating": 5, "comment": "Never stayed here!"},
    )
    assert no_stay.status_code == 403

    # User with only an upcoming confirmed stay on listing 2 -> 403
    upcoming_only = client.post(
        "/api/v1/listings/2/reviews",
        headers=guest2_headers,
        json={"rating": 5, "comment": "Stay hasn't happened yet!"},
    )
    assert upcoming_only.status_code == 403

    # Guest 1 has a completed stay on listing 1 -> 201 and updates listing rating
    ok_rev = client.post(
        "/api/v1/listings/1/reviews",
        headers=guest1_headers,
        json={"rating": 4, "comment": "Wonderful weekend stay by the ocean!"},
    )
    assert ok_rev.status_code == 201

    # Duplicate review for the same stay -> 409 Conflict
    dup_rev = client.post(
        "/api/v1/listings/1/reviews",
        headers=guest1_headers,
        json={"rating": 5, "comment": "Trying to review twice!"},
    )
    assert dup_rev.status_code == 409

    detail = client.get("/api/v1/listings/1").json()
    assert detail["review_count"] == 1
    assert detail["rating_avg"] == 4.0


def test_health_endpoint(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_cors_vercel_regex_allows_preview_origin(client: TestClient) -> None:
    res = client.options(
        "/api/v1/listings",
        headers={
            "Origin": "https://airbnb-clone-git-main-demo.vercel.app",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert (
        res.headers.get("access-control-allow-origin")
        == "https://airbnb-clone-git-main-demo.vercel.app"
    )
