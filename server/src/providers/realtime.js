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
    'ACCURACY: for science and general-knowledge questions (e.g. distances between the Sun, Earth and Moon: Earth–Sun about 149.6 million km on average, Earth–Moon about 384,400 km on average, so Sun–Moon is roughly 149.2 to 150.0 million km depending on the Moon\'s position) give the precise figure with units and the typical range, then one short explanation.',
  ];
  if (WEATHER_RE.test(text)) {
    try {
      const places = pickPlaces(text);
      const results = (await Promise.all(places.map((p) => weatherFor(p).catch(() => null)))).filter(Boolean);
      if (results.length) {
        parts.push(
          'LIVE WEATHER DATA (from Open-Meteo, just fetched — use these exact numbers and say they are live):\n' +
            results.map((r) => '- ' + r).join('\n')
        );
      }
    } catch (e) {
      console.warn('[Nova Live] weather lookup failed:', e.message);
    }
  }
  return '\n\n' + parts.join('\n\n');
}
