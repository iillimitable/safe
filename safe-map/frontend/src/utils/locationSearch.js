// Shared location autocomplete & reverse-geocoding helper for Report and Safety Levels.
// Uses native fetch() so global Axios auth headers (x-auth-token) are never sent to third-party APIs.

const getLocationIqKey = () => {
    const raw = import.meta.env.VITE_LOCATIONIQ_API_KEY;
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed.includes('your_')) return '';
    return trimmed;
};

const extractAreaName = (item = {}) => {
    const addr = item.address || {};
    const primary =
        item.display_place ||
        item.name ||
        addr.neighbourhood ||
        addr.suburb ||
        addr.road ||
        addr.village ||
        addr.town ||
        addr.city_district ||
        addr.city;

    const secondary =
        addr.city ||
        addr.town ||
        addr.state_district ||
        addr.state;

    if (primary && secondary && primary !== secondary) {
        return `${primary}, ${secondary}`;
    }
    if (primary) return primary;
    if (item.display_name) {
        return item.display_name.split(',').slice(0, 2).map((s) => s.trim()).filter(Boolean).join(', ');
    }
    return '';
};

const extractPincode = (address = {}) => {
    const raw = address.postcode || '';
    const match = String(raw).match(/\d{6}/);
    return match ? match[0] : String(raw).trim();
};

const normalizeSuggestion = (item) => {
    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

    const areaName = extractAreaName(item) || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    return {
        id: String(item.place_id || `${lat}-${lon}`),
        place_id: Number(item.place_id) || undefined,
        areaName,
        display_name: item.display_name || areaName,
        display_place: item.display_place || areaName.split(',')[0],
        display_address: item.display_address || item.display_name || '',
        pincode: extractPincode(item.address),
        lat,
        lon,
    };
};

/**
 * Search places, streets, landmarks, and areas with autocomplete suggestions.
 */
export async function searchLocations(query, signal) {
    const trimmed = String(query || '').trim();
    if (trimmed.length < 2) return [];

    const apiKey = getLocationIqKey();

    if (apiKey) {
        try {
            const url = `https://api.locationiq.com/v1/autocomplete?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(trimmed)}&limit=6&dedupe=1`;
            const res = await fetch(url, { signal });
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    return data.map(normalizeSuggestion).filter(Boolean);
                }
            }
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            // Fall through to Nominatim
        }
    }

    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(nominatimUrl, {
        signal,
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data.map(normalizeSuggestion).filter(Boolean) : [];
}

/**
 * Reverse geocode exact map coordinates to a readable area name, address, and pincode.
 */
export async function reverseGeocode(lat, lon, signal) {
    const apiKey = getLocationIqKey();

    if (apiKey) {
        try {
            const url = `https://us1.locationiq.com/v1/reverse?key=${encodeURIComponent(apiKey)}&lat=${lat}&lon=${lon}&format=json`;
            const res = await fetch(url, { signal });
            if (res.ok) {
                const data = await res.json();
                const normalized = normalizeSuggestion({ ...data, lat, lon });
                if (normalized) return normalized;
            }
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            // Fall through to Nominatim
        }
    }

    try {
        const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&addressdetails=1`;
        const res = await fetch(nominatimUrl, {
            signal,
            headers: { Accept: 'application/json' },
        });
        if (res.ok) {
            const data = await res.json();
            const normalized = normalizeSuggestion({ ...data, lat, lon });
            if (normalized) return normalized;
        }
    } catch (err) {
        if (err.name === 'AbortError') throw err;
    }

    const fallbackName = `Pinned Location (${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)})`;
    return {
        id: `${lat}-${lon}`,
        areaName: fallbackName,
        display_name: fallbackName,
        pincode: '',
        lat: Number(lat),
        lon: Number(lon),
    };
}
