"""Egyptian demo dataset constants for VoltWay seeding.

All businesses, people and contact details are FICTIONAL demo data.
Coordinates are approximate real city/area locations inside Egypt.
"""

DEMO_EMAIL_DOMAIN = "@demo.voltway.eg"
DEMO_PASSWORD = "Demo123!"

# ---------------------------------------------------------------- owners ----
OWNERS = [
    {"first": "Tarek", "last": "El Sayed", "handle": "tarek elsayed",
     "business": "Nile Charge", "type": "LLC", "city": "Cairo",
     "address": "12 El Nasr St, Nasr City", "reg": "GIZ-EC-104582"},
    {"first": "Heba", "last": "Abdel Rahman", "handle": "heba abdelrahman",
     "business": "Cairo EV Network", "type": "S.A.E", "city": "Cairo",
     "address": "45 Road 9, Maadi", "reg": "CAI-EC-208741"},
    {"first": "Mostafa", "last": "Kamal", "handle": "mostafa kamal",
     "business": "Delta Energy Mobility", "type": "LLC", "city": "Mansoura",
     "address": "8 Gehan St, Mansoura", "reg": "DKA-EC-330156"},
    {"first": "Yasmin", "last": "Farouk", "handle": "yasmin farouk",
     "business": "Egypt Green Charge", "type": "LLC", "city": "Alexandria",
     "address": "217 El Geish Rd, Smouha", "reg": "ALX-EC-411209"},
    {"first": "Hossam", "last": "Zaki", "handle": "hossam zaki",
     "business": "Capital EV Solutions", "type": "S.A.E", "city": "New Capital",
     "address": "GO4 Business District, New Administrative Capital", "reg": "NAC-EC-500347"},
    {"first": "Dalia", "last": "Nabil", "handle": "dalia nabil",
     "business": "Alexandria Charge Hub", "type": "LLC", "city": "Alexandria",
     "address": "16 Corniche El Nil, Miami", "reg": "ALX-EC-477610"},
    {"first": "Sherif", "last": "Reda", "handle": "sherif reda",
     "business": "Red Sea Mobility", "type": "LLC", "city": "Hurghada",
     "address": "Sheraton Road, Hurghada", "reg": "RDs-EC-622093"},
    {"first": "Amira", "last": "Selim", "handle": "amira selim",
     "business": "Canal Gateway Energy", "type": "LLC", "city": "Ismailia",
     "address": "Sultan Hussein St, Ismailia", "reg": "ISM-EC-708455"},
]

# --------------------------------------------------------------- stations ---
# (name_suffix, area_label, city, lat, lng, owner_index)
STATIONS = [
    # Greater Cairo
    ("VoltWay New Cairo Hub", "90th Street, New Cairo", "New Cairo", 30.0309, 31.4685, 4),
    ("VoltWay Waterway Plaza", "Waterway, New Cairo", "New Cairo", 30.0461, 31.4952, 4),
    ("VoltWay Cairo Festival Point", "Cairo Festival City, New Cairo", "New Cairo", 30.0384, 31.4002, 1),
    ("VoltWay Maadi Central", "Road 9, Maadi", "Maadi", 29.9602, 31.2569, 1),
    ("VoltWay Maadi Corniche", "Corniche El Nil, Maadi", "Maadi", 29.9489, 31.2641, 1),
    ("VoltWay Nasr City Mall Stop", "City Stars, Nasr City", "Nasr City", 30.0728, 31.3460, 0),
    ("VoltWay Abbasia Mobility", "Abbaseya Square", "Cairo", 30.0765, 31.3188, 0),
    ("VoltWay Heliopolis Hub", "Baghdad Street, Heliopolis", "Heliopolis", 30.0908, 31.3225, 0),
    ("VoltWay Korba Point", "El Korba, Heliopolis", "Heliopolis", 30.0812, 31.3330, 0),
    ("VoltWay Downtown Station", "Talaat Harb Sq, Downtown", "Cairo", 30.0478, 31.2360, 1),
    ("VoltWay Mokattam Heights", "Mokattam Plateau", "Mokattam", 29.9782, 31.2655, 1),
    ("VoltWay New Capital GO4", "Government District, New Capital", "New Capital", 30.0330, 31.6950, 4),
    ("VoltWay Capital Downtown Arts", "Arts District, New Capital", "New Capital", 30.0560, 31.6820, 4),
    ("VoltWay Zayed Mobility Center", "Arkan Plaza, Sheikh Zayed", "Sheikh Zayed", 30.0231, 30.9854, 1),
    ("VoltWay Beverly Hills Stop", "Beverly Hills, Sheikh Zayed", "Sheikh Zayed", 29.9988, 30.9742, 1),
    ("VoltWay October Mall Hub", "Mall of Arabia, 6th of October", "6th of October", 29.9709, 30.9393, 1),
    ("VoltWay Industrial October", "Industrial Zone, 6th of October", "6th of October", 29.9285, 30.9080, 4),
    ("VoltWay Smart Village Hub", "Smart Village, Cairo-Alex Rd", "Smart Village", 30.0070, 31.0830, 1),
    ("VoltWay Giza Pyramids Gate", "Al Haram St, Giza", "Giza", 29.9929, 31.2108, 1),
    # Alexandria
    ("VoltWay Alexandria Corniche", "Eastern Harbour Corniche", "Alexandria", 31.2389, 29.9720, 5),
    ("VoltWay Smouha Central", "Victor Emanuel Sq, Smouha", "Alexandria", 31.2110, 29.9432, 3),
    ("VoltWay Miami Seaside", "Miami Corniche", "Alexandria", 31.2652, 30.0210, 5),
    ("VoltWay Borg El Arab Hub", "New Borg El Arab City", "Borg El Arab", 30.8610, 29.5670, 3),
    # Delta
    ("VoltWay Mansoura Central", "El Gomhouria St, Mansoura", "Mansoura", 31.0409, 31.3785, 2),
    ("VoltWay Talkha River Point", "Talkha Bridge Rd", "Talkha", 31.0520, 31.3820, 2),
    ("VoltWay Tanta University Stop", "University St, Tanta", "Tanta", 30.7862, 30.9982, 2),
    ("VoltWay Tanta Corniche", "El Bahr St, Tanta", "Tanta", 30.7925, 30.9901, 2),
    # Canal & Sinai
    ("VoltWay Ismailia Mobility Hub", "El Sultan Hussein St", "Ismailia", 30.5965, 32.2657, 7),
    ("VoltWay Fayed Gardens", "Fayed, Ismailia", "Ismailia", 30.3405, 32.3105, 7),
    ("VoltWay Port Said Gateway", "El Shohada Sq, Port Fouad", "Port Said", 31.2653, 32.3019, 7),
    ("VoltWay Suez Desert Gate", "Ein Sokhna Rd, Suez", "Suez", 29.9668, 32.5498, 7),
    ("VoltWay Ain Sokhna Marina", "Porto Sokhna, Ain Sokhna", "Ain Sokhna", 29.6730, 32.3560, 7),
    # Red Sea & Sinai resorts
    ("VoltWay Hurghada EV Point", "Sheraton Road, Hurghada", "Hurghada", 27.2579, 33.8120, 6),
    ("VoltWay Hurghada Marina Stop", "New Marina, Hurghada", "Hurghada", 27.2320, 33.8330, 6),
    ("VoltWay Sahl Hasheesh Hub", "Sahl Hasheesh, Red Sea", "Hurghada", 27.1280, 33.8870, 6),
    ("VoltWay Sharm Naama Bay", "Naama Bay, Sharm El Sheikh", "Sharm El Sheikh", 27.9158, 34.3299, 6),
    ("VoltWay Sharm Hadaba Point", "Hadaba, Sharm El Sheikh", "Sharm El Sheikh", 27.8630, 34.3050, 6),
]

# --------------------------------------------------------------- chargers ---
# (connector_type, power_kw, price_per_kwh EGP, session_fee EGP, idle_fee/min)
DC_SPECS = [
    ("ccs", "120", "9.0000", "12.00", "0.50"),
    ("ccs", "150", "9.5000", "15.00", "0.75"),
    ("ccs", "60", "8.2500", "10.00", "0.50"),
    ("chademo", "50", "8.0000", "10.00", "0.50"),
]
AC_SPECS = [
    ("type2", "22", "4.0000", "5.00", "0.00"),
    ("type2", "11", "3.7500", "5.00", "0.00"),
    ("type2", "7.4", "3.2500", "0.00", "0.00"),
]

# ---------------------------------------------------------------- drivers ---
DRIVERS = [
    ("Ahmed", "Hassan"), ("Omar", "Mohamed"), ("Youssef", "Ali"),
    ("Mahmoud", "Adel"), ("Karim", "Mostafa"), ("Amr", "Khaled"),
    ("Mohamed", "Tarek"), ("Seif", "Ashour"), ("Nour", "Eldin Hassan"),
    ("Abdelrahman", "Samir"), ("Mina", "George"), ("Mariam", "Adly"),
    ("Salma", "Ibrahim"), ("Nada", "Sherif"), ("Hazem", "Ezzat"),
    ("Ramy", "Sabry"), ("Tamer", "Habib"), ("Dina", "Fahmy"),
    ("Hana", "Gaber"), ("Khaled", "Mansour"), ("Sherine", "Lotfy"),
    ("Wael", "Gomaa"), ("Passant", "Hany"), ("Bassem", "Naguib"),
    ("Yara", "Selim"), ("Islam", "Fathy"), ("Marwan", "Attia"),
    ("Farida", "Osman"), ("Ziad", "Bahgat"), ("Reem", "Moussa"),
    ("Ali", "Zohdy"), ("Mahy", "Tawfik"), ("Ola", " Rashad"),
    ("Peter", "Nagy"),
]

FLEET_MANAGERS = [
    ("Magued", "Boulos", "Cairo Delivery Fleet", "Last-mile delivery vans across Greater Cairo"),
    ("Nevine", "Mattar", "Corporate Mobility Fleet", "Corporate employee shuttle EVs"),
    ("Red Sea Hospitality Fleet", None, None, None),  # placeholder replaced below
]
# Real fleet definitions (owner index into FLEET_MANAGERS above minus placeholder):
FLEETS = [
    {"mgr": 0, "name": "Cairo Delivery Fleet", "desc": "Last-mile delivery vans across Greater Cairo"},
    {"mgr": 0, "name": "Giza Logistics Fleet", "desc": "Warehouse-to-retail EV logistics"},
    {"mgr": 1, "name": "Corporate Mobility Fleet", "desc": "Employee shuttle EVs for New Cairo offices"},
    {"mgr": 1, "name": "Delta Delivery Fleet", "desc": "Distribution EVs in the Delta"},
    {"mgr": 0, "name": "Red Sea Hospitality Fleet", "desc": "Resort guest shuttles in Hurghada"},
]

VEHICLE_MODELS = [
    ("Tesla", "Model 3", "Long Range", 60, "ccs"),
    ("Tesla", "Model Y", "RWD", 57, "ccs"),
    ("BYD", "Atto 3", "Extended", 60, "ccs"),
    ("BYD", "Seal", "RWD", 61, "ccs"),
    ("MG", "MG4 EV", "Comfort", 51, "ccs"),
    ("Hyundai", "Ioniq 5", "Smart", 58, "ccs"),
    ("Kia", "EV6", "GT-Line", 58, "chademo"),
    ("BMW", "i4", "eDrive35", 57, "ccs"),
    ("Mercedes", "EQB", "250+", 66, "ccs"),
    ("Nissan", "Leaf", "e+ 3ZERO", 59, "chademo"),
    ("Opel", "Rocks-e", "Base", 8, "type2"),
    ("BYD", "Dolphin", "Active", 30, "ccs"),
]

ARABIC_LETTERS = ["ABJ", "SDS", "GHZ", "LMM", "NOH", "SQW"]

REVIEW_TEXTS_GOOD = [
    ("Fast charger and easy access", "Charged from 20% to 80% in about half an hour. Staff were helpful."),
    ("Station was clean and available", "Plenty of parking, the charger started right away."),
    ("Great location for shopping", "Charged while we had coffee. Very convenient."),
    ("Reliable DC charging", "My third time here, never had an issue with the CCS unit."),
    ("Smooth experience", "The app showed availability correctly before I arrived."),
    ("Perfect road-trip stop", "On our way to Ain Sokhna this hub saved us."),
]
REVIEW_TEXTS_MID = [
    ("Good speed but crowded parking", "Charger worked well but a car was blocking the bay."),
    ("Decent AC charging", "Slow overnight-style charge, fine if you plan to stay long."),
    ("Works, could be cleaner", "Screen was sticky and the area needs a sweep."),
]
REVIEW_TEXTS_BAD = [
    ("Unit was down again", "Second visit with the fast charger offline. Please fix it."),
    ("Card terminal issues", "Ended up paying through support. Frustrating."),
]
ARABIC_REVIEWS = [
    ("شاحن سريع ومكان مريح", "الشحن كان ممتاز والانتظار قليل، شكرًا فولت واي."),
    ("تم إكمال جلسة الشحن بسهولة", "المكان نظيف والحجز من التطبيق وفّر وقتي كتير."),
]

DISPUTE_SUBJECTS = [
    ("payment", "Charged twice for one session"),
    ("charging", "Session stopped unexpectedly mid-charge"),
    ("booking", "Arrived and my booked connector was occupied"),
    ("payment", "Wallet debited but session not started"),
    ("station", "Station entrance gate was closed"),
    ("charging", "Charging speed much lower than advertised"),
    ("other", "App shows wrong station status"),
    ("payment", "Refund not received after cancellation"),
    ("charging", "Connector unlocked before session finished"),
    ("payment", "Unexpected idle fee on my invoice"),
    ("booking", "Could not cancel booking from the app"),
    ("other", "Receipt email never arrived"),
    ("charging", "Screen froze while starting the session"),
    ("payment", "Bank statement shows duplicate hold"),
]

MAINTENANCE_TITLES = [
    ("CCS cable locking mechanism loose", "hardware", "high"),
    ("Touchscreen unresponsive", "software", "medium"),
    ("Wi-Fi connectivity drops", "connectivity", "low"),
    ("Payment terminal card read errors", "payment_terminal", "high"),
    ("Scheduled preventive inspection", "preventive", "low"),
    ("Breaker tripped during peak load", "electrical", "critical"),
    ("Connector holster broken", "hardware", "medium"),
    ("Firmware update required", "software", "medium"),
]

NOTIF_DRIVER = [
    ("general", "Welcome to VoltWay", "Your Egyptian charging journey starts here."),
    ("payment_successful", "Payment successful", "Your payment was completed successfully."),
    ("booking_confirmed", "Booking confirmed", "Your booking has been confirmed by the station owner."),
    ("charging_completed", "Charging complete", "Your charging session has finished."),
]
