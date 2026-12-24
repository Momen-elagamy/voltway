/* Seeded data for the demo build. Nothing here is live network data: the
   stations are invented for the demo and the UI says so on every screen. */

export const DEMO_USER = {
  id: 1,
  email: 'driver@voltway.demo',
  first_name: 'Demo',
  last_name: 'Driver',
  role: 'customer',
  phone_number: '01000000000',
  is_verified: true,
};

export const DEMO_OWNER = {
  id: 2,
  email: 'owner@voltway.demo',
  first_name: 'Nour',
  last_name: 'El-Sayed',
  role: 'station_owner',
  phone_number: '01000000001',
  is_verified: true,
  /* approved, so the owner workspace opens instead of the onboarding form */
  n_status: 'approved',
  onboarding_status: 'approved',
  business_name: 'Nile Charge Partners',
  business_type: 'llc',
  tax_id: 'EG-2019-4471',
  payout_method: 'bank_transfer',
  payout_details: 'CIB **** 4471',
};

export const DEMO_ADMIN = {
  id: 3,
  email: 'admin@voltway.demo',
  first_name: 'Mariam',
  last_name: 'Fahmy',
  role: 'admin',
  phone_number: '01000000002',
  is_verified: true,
};

const PHOTO = (n) => `https://images.pexels.com/photos/${n}/pexels-photo-${n}.jpeg?auto=compress&cs=tinysrgb&w=1200`;

const raw = [
  ['VoltWay Korba Point', 'Cairo', 'Heliopolis', 31.3, 30.09, 4.6, 128, 9800029, 'active', '08:00', '23:00', 150, 6.5],
  ['VoltWay Maadi Hub', 'Cairo', 'Maadi', 29.96, 31.26, 4.3, 74, 9800009, 'active', '00:00', '23:59', 120, 6.2],
  ['Nile Tower Garage', 'Cairo', 'Downtown', 30.04, 31.24, 4.1, 56, 110844, 'active', '07:00', '22:00', 60, 5.9],
  ['Alex Corniche Charger', 'Alexandria', 'Corniche', 31.21, 29.92, 4.5, 91, 9800029, 'active', '00:00', '23:59', 150, 6.8],
  ['Smouha Park & Charge', 'Alexandria', 'Smouha', 31.22, 29.95, 4.0, 33, 9800009, 'maintenance', '08:00', '20:00', 22, 5.5],
  ['New Cairo Business Bay', 'Cairo', 'New Cairo', 30.01, 31.44, 4.7, 210, 110844, 'active', '00:00', '23:59', 180, 7.1],
  ['Giza Pyramids Stop', 'Giza', 'Haram', 29.98, 31.13, 3.9, 41, 9800029, 'active', '09:00', '21:00', 50, 5.8],
  ['Mansoura University Gate', 'Mansoura', 'University', 31.04, 31.38, 4.2, 27, 9800009, 'active', '07:00', '23:00', 60, 5.6],
];

export const DEMO_STATIONS = raw.map((r, i) => {
  const [name, city, area, lat, lng, rating, reviews, photo, status, open, close, power, price] = r;
  return {
    id: i + 1,
    name,
    city,
    area,
    address: `${area}, ${city}`,
    latitude: lat,
    longitude: lng,
    avg_rating: rating,
    review_count: reviews,
    image: PHOTO(photo),
    status,
    opening_time: open,
    closing_time: close,
    description: `Charging point in ${area}. Reserve a slot, plug in on arrival, pay from the app.`,
    description_ar: 'نقطة شحن في هذه المنطقة. احجز موعدك، واشحن عند الوصول، وادفع من التطبيق.',
    amenities: ['Cafe nearby', 'Restrooms', 'Covered parking'],
    chargers: [
      { id: (i + 1) * 10 + 1, connector_type: 'CCS2', power_kw: power, price_per_kwh: price, status: status === 'active' ? 'available' : 'offline', label: 'Charger A' },
      { id: (i + 1) * 10 + 2, connector_type: 'Type 2', power_kw: Math.round(power / 3), price_per_kwh: Number((price - 0.7).toFixed(2)), status: status === 'active' ? 'available' : 'offline', label: 'Charger B' },
    ],
  };
});

/* Street-level addresses and owner names, so the detail page reads like a real
   place rather than a placeholder. */
const STREETS = [
  '12 Baghdad St',
  '5 Road 9, Zahraa El Maadi',
  '3 Abdel Khalek Tharwat St',
  '44 El Geish Rd',
  '18 Victor Emanuel Sq',
  '7 90th St, Fifth Settlement',
  '21 Mansouria Rd',
  '2 El Gomhoria St',
];
const OWNERS = [
  'Korba Charge Co.',
  'Maadi Parking Group',
  'Nile Tower Facilities',
  'Corniche Mobility',
  'Smouha Retail Park',
  'Business Bay Operators',
  'Haram Auto Services',
  'Delta Charge Partners',
];

DEMO_STATIONS.forEach((station, i) => {
  station.connectors = station.chargers;
  station.street = STREETS[i];
  station.address = `${STREETS[i]}, ${station.area}, ${station.city}`;
  station.owner_name = OWNERS[i];
});

export const DEMO_CITIES = Object.entries(
  DEMO_STATIONS.reduce((acc, s) => { acc[s.city] = (acc[s.city] || 0) + 1; return acc; }, {})
).map(([city, station_count]) => ({ city, station_count }));

export const DEMO_VEHICLES = [
  { id: 1, make: 'Tesla', model: 'Model 3', year: 2023, connector_type: 'CCS2', battery_kwh: 60, plate_number: 'DEMO-001', is_default: true },
  { id: 2, make: 'Nissan', model: 'Leaf', year: 2021, connector_type: 'Type 2', battery_kwh: 40, plate_number: 'DEMO-002', is_default: false },
];

export const DEMO_BOOKINGS = [
  {
    id: 1,
    station: { id: 1, name: 'VoltWay Korba Point', city: 'Cairo', address: 'Heliopolis, Cairo', image: DEMO_STATIONS[0].image },
    charger: { id: 11, label: 'Charger A', connector_type: 'CCS2', power_kw: 150 },
    vehicle: { id: 1, make: 'Tesla', model: 'Model 3', plate_number: 'DEMO-001' },
    start_time: new Date(new Date().setHours(10, 0, 0, 0) + 86400000).toISOString(),
    end_time: new Date(new Date().setHours(11, 0, 0, 0) + 86400000).toISOString(),
    status: 'confirmed',
    total_price: 19.5,
    created_at: new Date().toISOString(),
  },
];
