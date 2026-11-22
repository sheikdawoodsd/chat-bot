// Live facts (exact time, weather) that the language model cannot know on its own.
// They are fetched fast and put into the system prompt of the turn.

const WEATHER_RE = /weather|temperature|forecast|rain|humid|climate|hot outside|வானிலை|வெதர்|வெயில்|மழை|வெப்பநிலை|வெப்பம்|காலநிலை|मौसम|बारिश|तापमान|गर्मी/i;

const TAMIL_CITIES = {
  'சென்னை': 'Chennai', 'மதுரை': 'Madurai', 'கோவை': 'Coimbatore', 'கோயம்புத்தூர்': 'Coimbatore',
  'திருச்சி': 'Tiruchirappalli', 'சேலம்': 'Salem', 'திருநெல்வேலி': 'Tirunelveli', 'வேலூர்': 'Vellore',
  'ஈரோடு': 'Erode', 'தஞ்சாவூர்': 'Thanjavur', 'டெல்லி': 'New Delhi', 'மும்பை': 'Mumbai',
  'பெங்களூர்': 'Bengaluru', 'பெங்களூரு': 'Bengaluru', 'ஹைதராபாத்': 'Hyderabad', 'கொல்கத்தா': 'Kolkata',
  'புதுச்சேரி': 'Puducherry', 'கன்னியாகுமரி': 'Kanyakumari', 'ராமநாதபுரம்': 'Ramanathapuram',
  'दिल्ली': 'New Delhi', 'मुंबई': 'Mumbai', 'चेन्नई': 'Chennai', 'बेंगलुरु': 'Bengaluru', 'कोलकाता': 'Kolkata',
};
Object.assign(TAMIL_CITIES, {
  'கோவா': 'Goa', 'கொச்சி': 'Kochi', 'திருவனந்தபுரம்': 'Thiruvananthapuram', 'ஊட்டி': 'Ooty',
  'கொடைக்கானல்': 'Kodaikanal', 'ராமேஸ்வரம்': 'Rameswaram', 'திருப்பதி': 'Tirupati', 'மைசூர்': 'Mysuru',
  'புனே': 'Pune', 'ஜெய்ப்பூர்': 'Jaipur', 'சிம்லா': 'Shimla', 'மணாலி': 'Manali', 'கேரளா': 'Kochi',
  'கோவை': 'Coimbatore', 'நாகர்கோவில்': 'Nagercoil', 'திண்டுக்கல்': 'Dindigul', 'கடலூர்': 'Cuddalore',
  'गोवा': 'Goa', 'पुणे': 'Pune', 'जयपुर': 'Jaipur',
});
const INDIA_CITIES = ['Chennai', 'New Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Hyderabad'];

const WMO = {
  0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'rime fog',
  51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain',
  71: 'light snow', 73: 'snow', 75: 'heavy snow', 80: 'light rain showers', 81: 'rain showers',
  82: 'violent rain showers', 95: 'thunderstorm', 96: 'thunderstorm with hail', 99: 'thunderstorm with heavy hail',
};

const cache = new Map(); // key -> { at, value }

function pickPlaces(text) {
  if (/\bindia\b|இந்தியா|भारत/i.test(text)) return INDIA_CITIES;
  for (const [ta, en] of Object.entries(TAMIL_CITIES)) {
    if (text.includes(ta)) return [en];
  }
  const m = text.match(/\b(?:in|at|for|of|near)\s+([A-Za-z][A-Za-z .'-]{2,30}?)(?=\s+(?:today|now|tomorrow|right|this|please|weather|temperature)\b|[?.!,]|$)/i);
  if (m) {
    const c = m[1].trim();
    if (!/^(the|my|your|this|that|india)$/i.test(c)) return [c];
  }
  const m2 = text.match(/\b([A-Za-z][A-Za-z.'-]{2,25})\s+(?:weather|temperature|forecast)\b/i);
  if (m2 && !/^(the|today|current|what|how|todays|tomorrow|india)$/i.test(m2[1])) return [m2[1]];
  return ['Chennai'];
}

async function getJson(url, ms = 4000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

async function weatherFor(place) {
  const key = place.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.value;
  const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=en`);
  const loc = g.results?.[0];
  if (!loc) return null;
  const f = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=2`
  );
  const c = f.current;
  const d = f.daily;
  const value =
    `${loc.name}, ${loc.admin1 ? loc.admin1 + ', ' : ''}${loc.country}: now ${Math.round(c.temperature_2m)}°C ` +
    `(feels like ${Math.round(c.apparent_temperature)}°C), ${WMO[c.weather_code] || 'unknown conditions'}, ` +
    `humidity ${c.relative_humidity_2m}%, wind ${Math.round(c.wind_speed_10m)} km/h, rain now ${c.precipitation} mm. ` +
    `Today: ${Math.round(d.temperature_2m_min[0])}–${Math.round(d.temperature_2m_max[0])}°C, rain chance ${d.precipitation_probability_max[0]}%. ` +
    `Tomorrow: ${Math.round(d.temperature_2m_min[1])}–${Math.round(d.temperature_2m_max[1])}°C, ${WMO[d.weather_code[1]] || ''}, rain chance ${d.precipitation_probability_max[1]}%.`;
  cache.set(key, { at: Date.now(), value });
  return value;
}


// ---------------- Route / distance ----------------
const ROUTE_WORDS = /distance|how far|\bkm\b|kilomet|route|travel|trip|drive|driving|road|journey|how long|hours|reach|தூரம்|பயணம்|எவ்வளவு நேரம்|எத்தனை கிலோ|கிலோமீட்டர்|दूरी|यात्रा|कितने किलो/i;

function cleanPlace(p) {
  let t = String(p || '').replace(/\b(what|is|the|distance|how|far|from|between|and|travel|trip|route|drive|journey|km|kilometers?|hours?|time|take|takes|long|by|road|car|bus|train|flight|tell|me|please|calculate|find|show|give|go|going)\b/gi, ' ');
  t = t.replace(/[?.!,]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const [ta, en] of Object.entries(TAMIL_CITIES)) if (t.includes(ta)) return en;
  t = t.replace(/[\u0B80-\u0BFF\u0900-\u097F]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t;
}

export function parseRoute(text) {
  const t = String(text || '').trim();
  let a = null, b = null;
  // Tamil: "சென்னை இருந்து கோவா வரை"
  let m = t.match(/([^\s?.!,]+(?:\s[^\s?.!,]+)?)\s*(?:இருந்து|லிருந்து)\s*([^\s?.!,]+(?:\s[^\s?.!,]+)?)/);
  if (m) { a = m[1]; b = m[2]; }
  if (!a) {
    m = t.match(/(?:from\s+)?([A-Za-z][A-Za-z .'-]{1,30}?)\s+(?:to|2|->|→|-)\s+([A-Za-z][A-Za-z .'-]{1,30}?)(?=\s+(?:by|via|distance|how|in|km|hours?|time|trip|route|travel|drive|journey)\b|[?.!,]|$)/i);
    if (m) { a = m[1]; b = m[2]; }
  }
  if (!a) {
    m = t.match(/between\s+([A-Za-z][A-Za-z .'-]{1,30}?)\s+and\s+([A-Za-z][A-Za-z .'-]{1,30}?)(?=[?.!,]|$)/i);
    if (m) { a = m[1]; b = m[2]; }
  }
  if (!a) return null;
  const words = t.split(/\s+/).length;
  if (!ROUTE_WORDS.test(t) && words > 5) return null;
  a = cleanPlace(a); b = cleanPlace(b);
  if (!a || !b || a.toLowerCase() === b.toLowerCase()) return null;
  return { from: a, to: b };
}

async function geocode(name) {
  const key = 'geo:' + name.toLowerCase();
  const hit = cache.get(key);
  if (hit) return hit.value;
  const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en`);
  const list = g.results || [];
  const r = list.find((x) => x.country_code === 'IN') || list[0];
  if (!r) return null;
  const value = { name: r.name, admin1: r.admin1, country: r.country, lat: r.latitude, lon: r.longitude };
  cache.set(key, { at: Date.now(), value });
  return value;
}

function haversineKm(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const fmtH = (h) => `${Math.floor(h)} h ${Math.round((h - Math.floor(h)) * 60)} min`;

async function routeBlock(rt) {
  const [A, B] = await Promise.all([geocode(rt.from), geocode(rt.to)]);
  if (!A || !B) return null;
  const straight = haversineKm(A, B);
  let roadKm = null, driveH = null, source = 'estimated (straight-line x 1.3)';
  try {
    const j = await getJson(`https://router.project-osrm.org/route/v1/driving/${A.lon},${A.lat};${B.lon},${B.lat}?overview=false`, 5000);
    const r = j.routes?.[0];
    if (r) { roadKm = r.distance / 1000; driveH = r.duration / 3600; source = 'OSRM road routing'; }
  } catch (e) {
    console.warn('[Nova Live] OSRM failed:', e.message);
  }
  if (roadKm == null) { roadKm = straight * 1.3; driveH = roadKm / 55; }
  const busH = roadKm / 45, trainH = roadKm / 55, flightH = straight / 750 + 2;
  let destWeather = '';
  try { destWeather = await weatherFor(B.name); } catch {}
  return (
    `LIVE ROUTE DATA (just computed; use these exact numbers):\n` +
    `- From: ${A.name}${A.admin1 ? ', ' + A.admin1 : ''} To: ${B.name}${B.admin1 ? ', ' + B.admin1 : ''}\n` +
    `- Road distance: ${Math.round(roadKm)} km (${source}); straight-line: ${Math.round(straight)} km\n` +
    `- Driving time (car, no long breaks): about ${fmtH(driveH)}; by bus about ${fmtH(busH)}; by train about ${fmtH(trainH)} (estimate); by flight about ${fmtH(flightH)} including airport time (estimate)\n` +
    (destWeather ? `- Weather at destination now: ${destWeather}\n` : '') +
    `ANSWER FORMAT for this trip: give (1) distance in km, (2) travel time by car/bus/train/flight, (3) a basic requirements checklist: ID proof; for driving: driving licence, RC book, insurance, PUC, FASTag, fuel and toll estimate, a car service check; tickets and booking tips for train/bus/flight; money and UPI; phone and power bank; water and medicines; clothes for the destination weather; best time to travel; safety tips. Keep it short, clear, with simple headings. Do NOT write program code.`
  );
}

export function exactTimeBlock(userTimezone) {
  const tz = !userTimezone || userTimezone === 'UTC' ? 'Asia/Kolkata' : userTimezone;
  const now = new Date();
  let full;
  try {
    full = now.toLocaleString('en-GB', {
      timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    });
  } catch {
    full = now.toUTCString();
  }
  return (
    `EXACT TIME RIGHT NOW (${tz}): ${full}.\n` +
    `If the user asks the time or date, answer with exactly this time including the seconds, in the user's language, and nothing outdated.`
  );
}

/**
 * Returns extra system-prompt text with live data for this user message ('' when none is needed).
 */
export async function getLiveContext(userText, userTimezone) {
  const text = String(userText || '');
  const parts = [
    exactTimeBlock(userTimezone),
    'ACCURACY: for science and general-knowledge questions (e.g. distances between the Sun, Earth and Moon: Earth-Sun about 149.6 million km on average, Earth-Moon about 384,400 km on average, so Sun-Moon is roughly 149.2 to 150.0 million km depending on the Moon\'s position) give the precise figure with units and the typical range, then one short explanation.',
    'RULE: for weather, time, date, distance and travel questions, answer directly in plain language using the live data given here. Never reply with program code for these unless the user explicitly asks for code.',
  ];
  let needsSearch = false;
  if (WEATHER_RE.test(text)) {
    let got = false;
    try {
      const places = pickPlaces(text);
      const results = (await Promise.all(places.map((p) => weatherFor(p).catch((e) => { console.warn('[Nova Live] weather failed for', p, e.message); return null; })))).filter(Boolean);
      if (results.length) {
        got = true;
        parts.push(
          'LIVE WEATHER DATA (from Open-Meteo, just fetched; use these exact numbers and say they are live):\n' +
            results.map((r) => '- ' + r).join('\n')
        );
      }
    } catch (e) {
      console.warn('[Nova Live] weather lookup failed:', e.message);
    }
    if (!got) needsSearch = true;
  }
  try {
    const rt = parseRoute(text);
    if (rt) {
      const blk = await routeBlock(rt);
      if (blk) parts.push(blk);
      else if (ROUTE_WORDS.test(text)) needsSearch = true;
    }
  } catch (e) {
    console.warn('[Nova Live] route failed:', e.message);
    needsSearch = true;
  }
  return { text: '\n\n' + parts.join('\n\n'), needsSearch };
}
