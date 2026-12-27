// Labels, dates and form options shared by the pages

// Cargo types are saved under the same names as their translation keys
export const CARGO_TYPES = [
  'householdGoods', 'constructionMaterial', 'agriculturalProduce', 'industrialEquipment', 'fmcgGoods',
  'automobileParts', 'textiles', 'electronics', 'perishableGoods', 'chemicals', 'other'
];

const VEHICLE_LABELS = {
  'mini-truck': 'miniTruck',
  pickup: 'pickupTruck',
  truck: 'truck',
  container: 'container',
  trailer: 'trailer',
  tempo: 'tempo'
};

export const VEHICLE_TYPES = Object.keys(VEHICLE_LABELS);

export const vehicleLabel = (t, type) => t(VEHICLE_LABELS[type] || type || 'truck');

// What people choose in the forms, and the vehicle type that is saved for it
export const TRUCK_OPTIONS = [
  { value: 'tata-ace', vehicleType: 'mini-truck', en: 'Tata Ace / Chota Hathi (750 kg - 1 ton)', hi: 'टाटा ऐस / छोटा हाथी (750 किग्रा - 1 टन)' },
  { value: 'pickup', vehicleType: 'pickup', en: 'Pickup / Chhota Truck (1-2 ton)', hi: 'पिकअप / छोटा ट्रक (1-2 टन)' },
  { value: 'mini-truck', vehicleType: 'mini-truck', en: 'Mini Truck (2-3 ton)', hi: 'मिनी ट्रक (2-3 टन)' },
  { value: 'truck', vehicleType: 'truck', en: 'Truck / LCV (3-7 ton)', hi: 'ट्रक / एलसीवी (3-7 टन)' },
  { value: 'container', vehicleType: 'container', en: 'Container / Closed Body (7-10 ton)', hi: 'कंटेनर / बंद बॉडी (7-10 टन)' },
  { value: 'trailer', vehicleType: 'trailer', en: 'Trailer / Heavy Vehicle (10-20 ton)', hi: 'ट्रेलर / भारी वाहन (10-20 टन)' },
  { value: 'multi-axle', vehicleType: 'trailer', en: 'Multi-Axle / ODC (20+ ton)', hi: 'मल्टी-एक्सल / ओडीसी (20+ टन)' },
  { value: 'tanker', vehicleType: 'trailer', en: 'Tanker (Liquid Transport)', hi: 'टैंकर (तरल परिवहन)' },
  { value: 'refrigerated', vehicleType: 'container', en: 'Refrigerated / Cold Storage', hi: 'रेफ्रिजरेटेड / कोल्ड स्टोरेज' },
  { value: 'tempo', vehicleType: 'tempo', en: 'Tempo / Auto Rickshaw (Small loads)', hi: 'टेम्पो / ऑटो रिक्शा (छोटा सामान)' }
];

// Booked and delivered listings stay as they were agreed
export const isOpen = (listing) => ['available', 'posted'].includes(listing.status);
export const canChange = (listing) => isOpen(listing) || ['maintenance', 'paused'].includes(listing.status);

// "Surat" or "Surat, Gujarat". The forms save "India" when no state is typed.
export const placeLabel = (place) =>
  [place?.city, place?.state].filter((part) => part && part !== 'India' && part !== 'Unknown').join(', ');

const locale = (language) => (language === 'hi' ? 'hi-IN' : 'en-IN');

// The API sends days as "2027-01-15"; UTC keeps them on that day in every time zone
export const formatDate = (day, language) =>
  day
    ? new Date(day).toLocaleDateString(locale(language), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    : '';

export const formatDateTime = (time, language) =>
  time ? new Date(time).toLocaleString(locale(language), { dateStyle: 'medium', timeStyle: 'short' }) : '';

export const formatNumber = (number) => Number(number || 0).toLocaleString('en-IN');

// Today in the user's own time zone, for the date fields
export const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
};

export const parseLocation = (text) => {
  const [city, state, pincode] = text.split(',').map((part) => part.trim());
  return { address: text.trim(), city, state: state || 'India', pincode: pincode || '000000' };
};

// Cities that appear in the listings, for the location filter
export const cityOptions = (cities, selected) => {
  const names = new Map();
  [...cities, selected === 'all' ? '' : selected].forEach((city) => {
    if (city && !names.has(city.toLowerCase())) names.set(city.toLowerCase(), city);
  });
  return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
};
