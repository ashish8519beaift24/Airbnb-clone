import argparse
from datetime import date, datetime, timedelta, timezone
import random
from typing import Dict, List

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import Amenity, Booking, Listing, ListingImage, Review, User, Wishlist

PHOTO_IDS: List[str] = [
    "1600596542815-ffad4c1539a9",
    "1600585154340-be6161a56a0c",
    "1512917774080-9991f1c4c750",
    "1600607687939-ce8a6c25118c",
    "1600566753376-12c8ab7fb75b",
    "1600585154526-990dced4db0d",
    "1564013799919-ab600027ffc6",
    "1580587771525-78b9dba3b914",
    "1576013551627-0cc20b96c2a7",
    "1518780664697-55e3ad937233",
    "1449158743715-0a90ebb6d2d8",
    "1542718610-a1d656d1884c",
    "1502672260266-1c1ef2d93688",
    "1522708323590-d24dbb6b0267",
    "1493809842364-78817add7ffb",
    "1560448204-e02f11c3d0e2",
    "1505693416388-ac5ce068fe85",
    "1513694203232-719a280e022f",
    "1484154218962-a197022b5858",
    "1560185007-cde436f6a4d0",
    "1507089947368-19c1da9775ae",
    "1510798831971-661eb04b3739",
    "1499793983690-e29da59ef1c2",
    "1470770841072-f978cf4d019e",
    "1501785888041-af3ef285b470",
    "1520250497591-112f2f40a3f4",
    "1540541338287-41700207dee6",
    "1571896349842-33c89424de2d",
    "1566073771259-6a8506099945",
    "1582719478250-c89cae4dc85b",
    "1596394516093-501ba68a0ba6",
    "1584132967334-10e028bd69f7",
    "1578683010236-d716f9a3f461",
    "1613490493576-7fde63acd811",
    "1613977257363-707ba9348227",
    "1598928506311-c55ded91a20c",
    "1600210492486-724fe5c67fb0",
    "1600585153490-76fb20a32601",
    "1600047509807-ba8f99d2cdde",
    "1505873242700-f289a29e1e0f",
    "1523217582562-09d0def993a6",
    "1587061949409-02df41d5e562",
    "1533090161767-e6ffed986c88",
    "1595526114035-0d45ed16cfbf",
    "1568605114967-8130f3a36994",
    "1570129477492-45c003edd2be",
    "1605276374104-dee2a0ed3cd6",
    "1600585152220-90363fe7e115",
    "1600573472550-8090b5e0745e",
    "1599427303058-f04cbcf4756f",
    "1572120360610-d971b9d7767c",
    "1554995207-c18c203602cb",
    "1512915922686-57c11dde9b6b",
    "1464822759023-fed622ff2c3b",
    "1506744038136-46273834b3fb",
]

AVATAR_IDS: List[str] = [
    "1534528741775-53994a69daeb",
    "1507003211169-0a1dd7228f2d",
    "1494790108377-be9c29b29330",
    "1500648767791-00dcc994a43e",
    "1438761681033-6461ffad8d80",
    "1539571696357-5a69c17a67c6",
    "1517841905240-472988babdf9",
    "1524504388940-b1c1722653e1",
]


def u_img(photo_id: str, w: int = 1200) -> str:
    return f"https://images.unsplash.com/photo-{photo_id}?auto=format&fit=crop&w={w}&q=80"


AMENITIES_DATA = [
    ("Wifi", "wifi", "Essentials"),
    ("Kitchen", "utensils", "Essentials"),
    ("Washer", "shirt", "Essentials"),
    ("Dryer", "wind", "Essentials"),
    ("Air conditioning", "snowflake", "Essentials"),
    ("Heating", "flame", "Essentials"),
    ("Dedicated workspace", "laptop", "Essentials"),
    ("TV", "tv", "Essentials"),
    ("Pool", "waves", "Features"),
    ("Hot tub", "bath", "Features"),
    ("Free parking on premises", "car", "Features"),
    ("EV charger", "zap", "Features"),
    ("Gym", "dumbbell", "Features"),
    ("BBQ grill", "flame", "Features"),
    ("Indoor fireplace", "flame", "Features"),
    ("Patio or balcony", "sun", "Features"),
    ("Beachfront", "umbrella", "Location"),
    ("Waterfront", "anchor", "Location"),
    ("Mountain view", "mountain", "Location"),
    ("Self check-in", "key", "Safety"),
    ("Smoke alarm", "shield", "Safety"),
    ("Pets allowed", "paw", "Essentials"),
]


USERS_DATA = [
    {
        "name": "Alex Rivera",
        "email": "alex.rivera@example.com",
        "avatar_url": u_img(AVATAR_IDS[1], 400),
        "is_host": False,
        "bio": "Design-focused traveler always hunting for sunlit architecture, coastal trails, and specialty coffee.",
    },
    {
        "name": "Sofia Alvarez",
        "email": "sofia.alvarez@example.com",
        "avatar_url": u_img(AVATAR_IDS[0], 400),
        "is_host": False,
        "bio": "Food photographer exploring mountain towns and quiet seaside villages around the world.",
    },
    {
        "name": "Liam Chen",
        "email": "liam.chen@example.com",
        "avatar_url": u_img(AVATAR_IDS[3], 400),
        "is_host": False,
        "bio": "Remote software architect who loves working from cabins with fast wifi and forest views.",
    },
    {
        "name": "Nadia Patel",
        "email": "nadia.patel@example.com",
        "avatar_url": u_img(AVATAR_IDS[2], 400),
        "is_host": False,
        "bio": "Weekend hiker, ceramicist, and lover of historic neighborhoods.",
    },
    {
        "name": "Maya Lin",
        "email": "maya.lin@example.com",
        "avatar_url": u_img(AVATAR_IDS[4], 400),
        "is_host": True,
        "bio": "Superhost & interior architect curating peaceful, design-forward retreats across California and Japan.",
    },
    {
        "name": "Mateo Rossi",
        "email": "mateo.rossi@example.com",
        "avatar_url": u_img(AVATAR_IDS[5], 400),
        "is_host": True,
        "bio": "Hospitality lover hosting coastal villas and countryside farmhouses across Italy and Greece.",
    },
    {
        "name": "Clara Lindqvist",
        "email": "clara.lindqvist@example.com",
        "avatar_url": u_img(AVATAR_IDS[6], 400),
        "is_host": True,
        "bio": "Nordic designer sharing eco-cabins, lakehouses, and alpine hideaways.",
    },
    {
        "name": "Julian Brooks",
        "email": "julian.brooks@example.com",
        "avatar_url": u_img(AVATAR_IDS[7], 400),
        "is_host": True,
        "bio": "Restorer of historic estates, treehouses, and one-of-a-kind architectural stays.",
    },
]


# 48 curated listings across all 16 categories (3 per category)
LISTINGS_DATA = [
    # 1. Amazing views
    ("Cliffside Glass Horizon Villa", "House", "Entire home", "Amazing views", 460, 85, "Big Sur", "California", "United States", "48200 Highway 1", 36.2704, -121.8081, 6, 3, 3, 2.5, True, 4),
    ("Caldera Sunset Cave Suite", "Villa", "Entire home", "Amazing views", 520, 75, "Oia", "South Aegean", "Greece", "14 Nomikos Promenade", 36.4618, 25.3753, 4, 2, 2, 2.0, True, 5),
    ("Matterhorn Ridge Chalet", "Cabin", "Entire home", "Amazing views", 410, 90, "Zermatt", "Valais", "Switzerland", "88 Winkelmattenweg", 46.0147, 7.7486, 6, 3, 4, 2.5, True, 6),

    # 2. Beachfront
    ("Malibu Carbon Beach Glass House", "Beachfront", "Entire home", "Beachfront", 780, 140, "Malibu", "California", "United States", "22140 Pacific Coast Hwy", 34.0365, -118.6788, 6, 3, 3, 3.0, True, 4),
    ("Tulum Dune & Palm Bungalow", "Beachfront", "Entire home", "Beachfront", 295, 55, "Tulum", "Quintana Roo", "Mexico", "Km 7.5 Carretera Boca Paila", 20.1518, -87.4601, 4, 2, 2, 2.0, True, 5),
    ("Byron Bay Saltwater Pavilion", "Beachfront", "Entire home", "Beachfront", 385, 70, "Byron Bay", "New South Wales", "Australia", "18 Marine Parade", -28.6474, 153.6020, 6, 3, 4, 2.5, False, 7),

    # 3. Cabins
    ("Redwood Mist A-Frame Cabin", "Cabin", "Entire home", "Cabins", 245, 50, "Guerneville", "California", "United States", "14200 Canyon Rd", 38.5019, -122.9961, 4, 2, 2, 1.5, True, 4),
    ("Banff Timber Creek Lodge", "Cabin", "Entire home", "Cabins", 315, 65, "Banff", "Alberta", "Canada", "412 Spray Ave", 51.1784, -115.5708, 6, 3, 4, 2.0, True, 6),
    ("Lofoten Fjord Cedar Cabin", "Cabin", "Entire home", "Cabins", 275, 55, "Reine", "Nordland", "Norway", "23 Hamnoyveien", 67.9325, 13.0886, 4, 2, 2, 1.0, True, 6),

    # 4. Countryside
    ("Tuscan Cypress Stone Farmhouse", "House", "Entire home", "Countryside", 340, 80, "Val d'Orcia", "Tuscany", "Italy", "Strada Comunale di Pienza 9", 43.0766, 11.6786, 8, 4, 5, 3.5, True, 5),
    ("Cotswolds Honey-Stone Cottage", "House", "Entire home", "Countryside", 265, 60, "Bibury", "Gloucestershire", "United Kingdom", "11 Arlington Row", 51.7582, -1.8322, 4, 2, 2, 1.5, True, 7),
    ("Provence Lavender Orchard House", "Villa", "Entire home", "Countryside", 390, 75, "Gordes", "Provence", "France", "Chemin des Oliviers 42", 43.9117, 5.2003, 6, 3, 4, 2.5, False, 5),

    # 5. Tiny homes
    ("Joshua Tree Desert Mirror Pod", "Tiny home", "Entire home", "Tiny homes", 195, 35, "Joshua Tree", "California", "United States", "61840 Quail Springs Rd", 34.1347, -116.3131, 2, 1, 1, 1.0, True, 4),
    ("Kyoto Cedar Machiya Micro-Stay", "Tiny home", "Entire home", "Tiny homes", 155, 30, "Kyoto", "Kyoto Prefecture", "Japan", "32 Higashiyama-ku", 35.0037, 135.7785, 2, 1, 1, 1.0, True, 4),
    ("Reykjavik Lava Field Glass Hut", "Tiny home", "Entire home", "Tiny homes", 210, 40, "Selfoss", "Southern Region", "Iceland", "7 Hraunvegur", 63.9331, -21.0023, 2, 1, 1, 1.0, False, 6),

    # 6. Treehouses
    ("Olympic Canopy Cedar Treehouse", "Treehouse", "Entire home", "Treehouses", 285, 50, "Port Townsend", "Washington", "United States", "940 Mossy Ridge Trail", 48.1170, -122.7604, 2, 1, 1, 1.0, True, 7),
    ("Ubud Bamboo Canopy Sanctuary", "Treehouse", "Entire home", "Treehouses", 230, 40, "Ubud", "Bali", "Indonesia", "Jalan Raya Sayan 88", -8.5069, 115.2625, 4, 2, 2, 2.0, True, 4),
    ("Monteverde Cloud Forest Nest", "Treehouse", "Entire home", "Treehouses", 190, 35, "Monteverde", "Puntarenas", "Costa Rica", "Calle Bosques Nubosos", 10.3009, -84.8255, 2, 1, 1, 1.0, False, 7),

    # 7. Islands
    ("Bora Bora Lagoon Overwater Deck", "Villa", "Entire home", "Islands", 890, 150, "Bora Bora", "Leeward Islands", "French Polynesia", "Motu Piti Aau", -16.5004, -151.7415, 4, 2, 2, 2.0, True, 5),
    ("Milford Sound Private Cove Home", "House", "Entire home", "Islands", 360, 70, "Waiheke Island", "Auckland", "New Zealand", "44 Palm Beach Rd", -36.7985, 175.0853, 6, 3, 3, 2.0, True, 7),
    ("Menorca Limestone Cove Villa", "Villa", "Entire home", "Islands", 440, 85, "Ciutadella", "Balearic Islands", "Spain", "Camí de Cala Morell 19", 40.0011, 3.8414, 6, 3, 4, 3.0, False, 5),

    # 8. Design
    ("Palm Springs Mid-Century Courtyard", "House", "Entire home", "Design", 425, 80, "Palm Springs", "California", "United States", "712 Vista Chino", 33.8303, -116.5453, 6, 3, 3, 2.5, True, 4),
    ("Copenhagen Harbour Loft Studio", "Apartment", "Entire home", "Design", 240, 45, "Copenhagen", "Capital Region", "Denmark", "19 Bredgade", 55.6836, 12.5897, 3, 1, 2, 1.0, True, 6),
    ("Tokyo Brutalist Concrete Loft", "Apartment", "Entire home", "Design", 280, 50, "Tokyo", "Tokyo", "Japan", "4-12 Minami-Aoyama", 35.6646, 139.7186, 4, 2, 2, 1.5, True, 4),

    # 9. Amazing pools
    ("Marrakech Courtyard Riad & Pool", "Villa", "Entire home", "Amazing pools", 355, 65, "Marrakech", "Marrakesh-Safi", "Morocco", "Derb Sidi Ahmed 12", 31.6295, -7.9811, 8, 4, 5, 4.0, True, 5),
    ("Amalfi Terraced Infinity Villa", "Villa", "Entire home", "Amazing pools", 690, 120, "Positano", "Campania", "Italy", "Via Laurito 54", 40.6281, 14.4850, 8, 4, 4, 4.0, True, 5),
    ("Sedona Red Rock Plunge Residence", "House", "Entire home", "Amazing pools", 450, 85, "Sedona", "Arizona", "United States", "310 Cathedral Rock Dr", 34.8697, -111.7610, 6, 3, 3, 3.0, False, 4),

    # 10. Camping
    ("Moab Canyon Stargazer Geodome", "Dome", "Entire home", "Camping", 175, 30, "Moab", "Utah", "United States", "1900 Sand Flats Rd", 38.5733, -109.5498, 2, 1, 1, 1.0, True, 7),
    ("Patagonia Torres Safari Tent", "Dome", "Entire home", "Camping", 220, 40, "Puerto Natales", "Magallanes", "Chile", "Ruta Y-150 Km 18", -51.7263, -72.5060, 4, 1, 2, 1.0, True, 6),
    ("Wadi Rum Desert Canvas Camp", "Dome", "Room", "Camping", 145, 25, "Wadi Rum", "Aqaba", "Jordan", "Protected Area Trail 4", 29.5765, 35.4194, 2, 1, 1, 1.0, False, 5),

    # 11. Farms
    ("Napa Vineyard Barn & Orchard", "Farm", "Entire home", "Farms", 370, 75, "St. Helena", "California", "United States", "2450 Silverado Trail", 38.5052, -122.4703, 6, 3, 3, 2.5, True, 4),
    ("Stellenbosch Cape Dutch Homestead", "Farm", "Entire home", "Farms", 290, 55, "Stellenbosch", "Western Cape", "South Africa", "Jonkershoek Rd 15", -33.9321, 18.8602, 6, 3, 4, 2.5, True, 7),
    ("Hudson Valley Apple Cider Barn", "Farm", "Entire home", "Farms", 260, 50, "Rhinebeck", "New York", "United States", "89 Orchard Lane", 41.9270, -73.9126, 5, 2, 3, 2.0, False, 7),

    # 12. Lakefront
    ("Lake Como Bellagio Boathouse", "House", "Entire home", "Lakefront", 510, 95, "Bellagio", "Lombardy", "Italy", "Lungolago Europa 27", 45.9869, 9.2611, 6, 3, 3, 2.5, True, 5),
    ("Lake Tahoe Pine Pier Chalet", "Cabin", "Entire home", "Lakefront", 435, 85, "Tahoe City", "California", "United States", "3300 West Lake Blvd", 39.1721, -120.1388, 8, 4, 5, 3.0, True, 4),
    ("Queenstown Alpine Shore House", "House", "Entire home", "Lakefront", 395, 70, "Queenstown", "Otago", "New Zealand", "74 Peninsula Rd", -45.0312, 168.6626, 6, 3, 3, 2.0, True, 6),

    # 13. Mansions
    ("Beverly Hills Modern Estate", "Mansion", "Entire home", "Mansions", 1450, 250, "Beverly Hills", "California", "United States", "904 Loma Vista Dr", 34.0901, -118.4065, 12, 6, 7, 6.5, True, 4),
    ("Cannes Riviera Limestone Mansion", "Mansion", "Entire home", "Mansions", 1680, 280, "Cannes", "Provence-Alpes-Côte d'Azur", "France", "12 Avenue de la Californie", 43.5528, 7.0174, 12, 6, 8, 6.0, True, 5),
    ("Aspen Snowmass Timber Mansion", "Mansion", "Entire home", "Mansions", 1890, 300, "Aspen", "Colorado", "United States", "401 Red Mountain Rd", 39.1911, -106.8175, 14, 7, 9, 7.5, True, 7),

    # 14. Castles
    ("Sintra Moorish Turret Castle", "Castle", "Entire home", "Castles", 640, 120, "Sintra", "Lisbon", "Portugal", "Estrada da Pena 8", 38.7979, -9.3906, 8, 4, 5, 4.0, True, 5),
    ("Scottish Highlands Loch Keep", "Castle", "Entire home", "Castles", 720, 140, "Inverness", "Scotland", "United Kingdom", "Loch Ness South Rd", 57.3229, -4.4244, 10, 5, 6, 4.5, True, 7),
    ("Loire Valley Renaissance Chateau", "Castle", "Entire home", "Castles", 850, 160, "Amboise", "Centre-Val de Loire", "France", "22 Rue du Château", 47.4126, 0.9854, 10, 5, 6, 5.0, False, 7),

    # 15. Trending
    ("Lisbon Alfama Rooftop Terrace", "Apartment", "Entire home", "Trending", 185, 35, "Lisbon", "Lisbon", "Portugal", "Escadinhas de São Miguel 14", 38.7117, -9.1303, 4, 2, 2, 1.5, True, 5),
    ("Paris Marais Skylight Atelier", "Apartment", "Entire home", "Trending", 270, 50, "Paris", "Île-de-France", "France", "28 Rue des Francs-Bourgeois", 48.8575, 2.3622, 4, 2, 2, 1.5, True, 5),
    ("Barcelona Eixample Sunlit Flat", "Apartment", "Entire home", "Trending", 215, 40, "Barcelona", "Catalonia", "Spain", "Carrer de Mallorca 214", 41.3917, 2.1649, 4, 2, 2, 1.5, False, 5),

    # 16. OMG!
    ("Amsterdam Historic Canal Houseboat", "Houseboat", "Entire home", "OMG!", 255, 45, "Amsterdam", "North Holland", "Netherlands", "Prinsengracht 412", 52.3676, 4.8842, 4, 2, 2, 1.0, True, 6),
    ("Cape Town Cliffside Glass Pod", "Villa", "Entire home", "OMG!", 580, 100, "Cape Town", "Western Cape", "South Africa", "88 Victoria Rd, Clifton", -33.9403, 18.3775, 4, 2, 2, 2.0, True, 7),
    ("Vancouver Floating Cedar Retreat", "Houseboat", "Entire home", "OMG!", 295, 55, "Vancouver", "British Columbia", "Canada", "1520 Coal Harbour Quay", 49.2896, -123.1286, 4, 2, 2, 1.5, False, 6),
]

REVIEW_COMMENTS = [
    "Absolutely breathtaking stay! Every detail was thoughtfully curated and the views were unforgettable.",
    "Spotlessly clean, super comfortable beds, and the host gave us wonderful local restaurant recommendations.",
    "The photos don't even do it justice. Waking up to that view with morning coffee was pure magic.",
    "Seamless check-in, fast wifi for remote work, and an unbeatable location close to everything.",
    "A true architectural gem. Quiet, peaceful, and stocked with everything we needed for a relaxing week.",
    "Our favorite Airbnb stay yet! Would happily return next year with family.",
    "Great communication from the host and very responsive throughout our stay. Highly recommend.",
    "Lovely space with tons of natural light. A bit of a walk to town, which kept things wonderfully serene.",
    "Exceeded expectations in every way—from the plush linens to the sunset deck.",
    "Cozy, stylish, and immaculate. Check-out was effortless.",
]


def build_description(title: str, city: str, country: str, prop_type: str, category: str) -> str:
    return (
        f"Welcome to {title}, an unforgettable {prop_type.lower()} tucked into the heart of {city}, {country}. "
        f"Designed for travelers seeking {category.lower()} experiences without sacrificing modern comfort, "
        f"this space pairs warm architectural finishes with expansive natural light and indoor-outdoor living.\n\n"
        f"Enjoy a fully equipped chef's kitchen, ultra-fast fiber Wi-Fi, curated local guidebooks, and hotel-grade "
        f"linens. Whether you're unwinding after exploring {city} or working remotely with a view, every corner "
        f"is crafted to feel like home."
    )


def seed_database(reset: bool = False) -> None:
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        existing_listing = db.scalar(select(Listing.id).limit(1))
        if existing_listing and not reset:
            print("Database already seeded")
            return

        if reset:
            db.query(Wishlist).delete()
            db.query(Review).delete()
            db.query(Booking).delete()
            db.query(ListingImage).delete()
            db.query(Listing).delete()
            db.query(Amenity).delete()
            db.query(User).delete()
            db.commit()

        rng = random.Random(42)

        # 1. Users
        users: List[User] = []
        for u in USERS_DATA:
            user = User(**u)
            db.add(user)
            users.append(user)
        db.flush()

        # 2. Amenities
        amenities: List[Amenity] = []
        for name, icon_key, cat in AMENITIES_DATA:
            am = Amenity(name=name, icon_key=icon_key, category=cat)
            db.add(am)
            amenities.append(am)
        db.flush()

        # 3. Listings + Images + Amenities
        listings: List[Listing] = []
        # ~15% of listings are Superhost (7 of 48 = 14.6%)
        superhost_indices = {1, 7, 13, 21, 28, 35, 43}
        for idx, row in enumerate(LISTINGS_DATA):
            (
                title,
                prop_type,
                place_type,
                category,
                price,
                cleaning,
                city,
                state,
                country,
                address,
                lat,
                lng,
                max_guests,
                bedrooms,
                beds,
                bathrooms,
                _is_superhost_flag,
                host_idx,
            ) = row
            listing = Listing(
                host_id=users[host_idx].id,
                title=title,
                description=build_description(title, city, country, prop_type, category),
                property_type=prop_type,
                place_type=place_type,
                category=category,
                price_per_night=float(price),
                cleaning_fee=float(cleaning),
                service_fee_pct=0.14,
                city=city,
                state=state,
                country=country,
                address=address,
                latitude=lat,
                longitude=lng,
                max_guests=max_guests,
                bedrooms=bedrooms,
                beds=beds,
                bathrooms=bathrooms,
                rating_avg=0.0,
                review_count=0,
                is_superhost=(idx in superhost_indices),
            )

            # 5-6 distinct photos starting with a unique cover per listing
            start = (idx * 3) % len(PHOTO_IDS)
            chosen_photos = [
                PHOTO_IDS[(start + offset) % len(PHOTO_IDS)] for offset in range(6)
            ]
            for pos, pid in enumerate(chosen_photos):
                listing.images.append(ListingImage(url=u_img(pid, 1200), position=pos))

            # 9-14 amenities per listing
            essential_amenities = amenities[:5]
            extra_pool = amenities[5:]
            extras = rng.sample(extra_pool, rng.randint(4, 9))
            listing.amenities = essential_amenities + extras

            db.add(listing)
            listings.append(listing)
        db.flush()

        # 4. Bookings (past, current, upcoming, cancelled)
        today = date.today()
        guests = [u for u in users if not u.is_host]
        demo_guest = users[0]  # Alex Rivera

        bookings_created: List[Booking] = []
        booking_specs = [
            # Past completed stays for demo_guest (allows immediate review testing!)
            (0, demo_guest, today - timedelta(days=45), today - timedelta(days=41), 2, "completed", "HMSEED1001"),
            (4, demo_guest, today - timedelta(days=24), today - timedelta(days=20), 2, "completed", "HMSEED1002"),
            # Upcoming stays for demo_guest
            (1, demo_guest, today + timedelta(days=12), today + timedelta(days=16), 2, "confirmed", "HMSEED1003"),
            (12, demo_guest, today + timedelta(days=34), today + timedelta(days=38), 2, "confirmed", "HMSEED1004"),
            # Cancelled stay for demo_guest
            (7, demo_guest, today + timedelta(days=50), today + timedelta(days=53), 2, "cancelled", "HMSEED1005"),
        ]

        # Additional confirmed bookings across listings so availability calendars show blocked ranges
        code_counter = 2000
        for l_idx in range(0, 24):
            if l_idx in (0, 1):
                # Already has an upcoming or past booking; add another upcoming window on listing 0
                if l_idx == 0:
                    booking_specs.append(
                        (
                            0,
                            guests[1],
                            today + timedelta(days=5),
                            today + timedelta(days=9),
                            2,
                            "confirmed",
                            f"HMSEED{code_counter}",
                        )
                    )
                    code_counter += 1
                continue
            g = guests[l_idx % len(guests)]
            offset_start = 3 + (l_idx % 7) * 3
            nights = 3 + (l_idx % 3)
            status_val = "confirmed" if l_idx % 6 != 0 else "completed"
            if status_val == "completed":
                ci = today - timedelta(days=15 + l_idx)
                co = ci + timedelta(days=nights)
            else:
                ci = today + timedelta(days=offset_start)
                co = ci + timedelta(days=nights)
            booking_specs.append(
                (l_idx, g, ci, co, min(2, listings[l_idx].max_guests), status_val, f"HMSEED{code_counter}")
            )
            code_counter += 1

        for l_idx, guest, ci, co, guest_count, b_status, code in booking_specs:
            lst = listings[l_idx]
            nights = (co - ci).days
            subtotal = round(lst.price_per_night * nights, 2)
            service_fee = round(subtotal * lst.service_fee_pct, 2)
            total = round(subtotal + lst.cleaning_fee + service_fee, 2)
            bk = Booking(
                listing_id=lst.id,
                guest_id=guest.id,
                check_in=ci,
                check_out=co,
                guests=guest_count,
                nightly_rate=lst.price_per_night,
                nights=nights,
                cleaning_fee=lst.cleaning_fee,
                service_fee=service_fee,
                total_price=total,
                status=b_status,
                confirmation_code=code,
                guest_message="Looking forward to staying at your lovely place!",
            )
            db.add(bk)
            bookings_created.append(bk)
        db.flush()

        # 5. Reviews: realistic counts (4-26) and real averages (3.80-5.00).
        # Exactly 8 listings (~16.7%) get >= 20 reviews and avg >= 4.90 -> "Guest favourite".
        guest_favorite_indices = {0, 3, 9, 16, 22, 27, 34, 41}
        non_gf_profiles: List[List[int]] = [
            [4, 4, 4, 4, 3, 4, 4, 4, 4, 3, 4, 4],           # 3.83 (12)
            [5, 4, 4, 3, 4, 4, 4, 4, 3, 4, 4],              # 3.91 (11)
            [5, 4, 4, 4, 3, 4, 4, 5, 4, 4],                 # 4.10 (10)
            [5, 4, 4, 4, 5, 4, 3, 5, 4],                    # 4.22 (9)
            [5, 4, 5, 4, 4, 4, 5, 4],                       # 4.38 (8)
            [5, 5, 4, 4, 5, 4, 4, 5, 4, 5],                 # 4.50 (10)
            [5, 4, 5, 5, 4, 5, 4, 5, 4, 5, 5],              # 4.64 (11)
            [5, 5, 4, 5, 5, 4, 5, 5, 4, 5, 5],              # 4.73 (11)
            [5, 5, 5, 4, 5, 5, 4, 5, 5, 5, 5, 4, 5],        # 4.85 (13) - under 20 reviews
            [4, 5, 4, 4, 5, 4, 4, 3, 5, 4, 4],              # 4.18 (11)
            [5, 5, 4, 5, 4, 5, 4],                          # 4.57 (7)
            [4, 4, 5, 3, 4, 4, 4, 5, 4, 4, 4, 4],           # 4.08 (12)
            [5, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 5, 4, 5],     # 4.79 (14)
            [4, 4, 3, 4, 5, 4, 3, 4, 4, 5],                 # 4.00 (10)
            [5, 4, 5, 5, 4, 5, 5, 4, 5, 5, 5, 4, 5],        # 4.69 (13)
            [5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5],  # 4.87 (15)
        ]
        gf_profiles: List[List[int]] = [
            [5] * 21 + [4],                                 # 4.95 (22)
            [5] * 20 + [4, 4],                              # 4.91 (22)
            [5] * 24,                                       # 5.00 (24)
            [5] * 22 + [4],                                 # 4.96 (23)
            [5] * 19 + [4, 4],                              # 4.90 (21)
            [5] * 23 + [4],                                 # 4.96 (24)
            [5] * 20 + [4],                                 # 4.95 (21)
            [5] * 24 + [4, 4],                              # 4.92 (26)
        ]
        total_reviews = 0
        gf_counter = 0
        for l_idx, lst in enumerate(listings):
            if l_idx in guest_favorite_indices:
                ratings = list(gf_profiles[gf_counter % len(gf_profiles)])
                gf_counter += 1
            else:
                ratings = list(non_gf_profiles[l_idx % len(non_gf_profiles)])
                # Vary length slightly so review counts aren't uniform
                if l_idx % 3 == 0 and len(ratings) > 6:
                    ratings = ratings[:-1]

            for r_idx, rating in enumerate(ratings):
                reviewer = guests[(l_idx + r_idx + 1) % len(guests)]
                sub_base = float(rating)
                rev = Review(
                    listing_id=lst.id,
                    user_id=reviewer.id,
                    booking_id=None,
                    rating=rating,
                    cleanliness=min(5.0, sub_base + (0.0 if rating == 5 else 0.3)),
                    accuracy=min(5.0, sub_base + (0.0 if rating == 5 else 0.2)),
                    checkin=5.0 if rating >= 4 else 4.0,
                    communication=5.0 if rating >= 4 else 4.5,
                    location=min(5.0, sub_base + (0.0 if rating == 5 else 0.4)),
                    value=sub_base,
                    comment=REVIEW_COMMENTS[(l_idx + r_idx) % len(REVIEW_COMMENTS)],
                    created_at=datetime.now(timezone.utc) - timedelta(days=5 + r_idx * 9 + l_idx),
                )
                db.add(rev)
                total_reviews += 1

            lst.review_count = len(ratings)
            lst.rating_avg = round(sum(ratings) / len(ratings), 2)
            db.add(lst)

        # 6. Wishlists for demo_guest (Alex Rivera) and Sofia
        for l_idx in [0, 1, 3, 6, 12, 21]:
            db.add(Wishlist(user_id=demo_guest.id, listing_id=listings[l_idx].id))
        for l_idx in [2, 5, 9, 15]:
            db.add(Wishlist(user_id=users[1].id, listing_id=listings[l_idx].id))

        db.commit()
        print(
            f"Seeded successfully: {len(users)} users, {len(amenities)} amenities, "
            f"{len(listings)} listings, {len(bookings_created)} bookings, {total_reviews} reviews."
        )
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed Airbnb clone SQLite database")
    parser.add_argument("--reset", action="store_true", help="Clear existing data before seeding")
    args = parser.parse_args()
    seed_database(reset=args.reset)
