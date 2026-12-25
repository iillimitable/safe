import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from 'react-leaflet';
import { Search, MapPin, Navigation, Loader2, X } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { searchLocations, reverseGeocode } from '../utils/locationSearch';

// Fix default Leaflet marker icon assets for bundled Vite builds
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const DEFAULT_CENTER = [20.5937, 78.9629]; // India center
const DEFAULT_ZOOM = 5;
const SELECTED_ZOOM = 16; // Ideal zoom to inspect a 250m radius circle
const RADIUS_METERS = 250;

function MapViewUpdater({ center, zoom, shouldFly }) {
    const map = useMap();

    useEffect(() => {
        if (!shouldFly || !center) return;
        const targetZoom = Math.max(map.getZoom(), zoom);
        map.flyTo(center, targetZoom, { duration: 0.8 });
    }, [center, zoom, shouldFly, map]);

    return null;
}

function MapClickHandler({ onMapClick }) {
    useMapEvents({
        click(e) {
            onMapClick(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
}

/**
 * Unified interactive location search + Leaflet map + 250-meter radius selector.
 * Shared across Report submission and Safety Levels analysis.
 */
const LocationPickerMap = ({
    selectedLocation,
    onLocationChange,
    title = 'Select Location on Map',
    subtitle = 'Search for an area, street, or landmark, or click anywhere on the map.',
    mapHeightClass = 'h-[270px] sm:h-[340px] lg:h-[440px]',
}) => {
    const [query, setQuery] = useState(selectedLocation?.display_name || '');
    const [suggestions, setSuggestions] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [searching, setSearching] = useState(false);
    const [resolvingAddress, setResolvingAddress] = useState(false);
    const [locatingGps, setLocatingGps] = useState(false);
    const [geoError, setGeoError] = useState('');

    const [mapCenter, setMapCenter] = useState(
        selectedLocation ? [selectedLocation.lat, selectedLocation.lon] : DEFAULT_CENTER
    );
    const [mapZoom, setMapZoom] = useState(selectedLocation ? SELECTED_ZOOM : DEFAULT_ZOOM);
    const [flyTrigger, setFlyTrigger] = useState(0);

    const containerRef = useRef(null);
    const searchAbortRef = useRef(null);
    const reverseAbortRef = useRef(null);
    const skipNextSearchRef = useRef(false);

    // Close autocomplete dropdown on outside click
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    // Debounced autocomplete search
    useEffect(() => {
        if (skipNextSearchRef.current) {
            skipNextSearchRef.current = false;
            return;
        }

        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setSuggestions([]);
            setSearching(false);
            return;
        }

        const timer = setTimeout(async () => {
            if (searchAbortRef.current) {
                searchAbortRef.current.abort();
            }
            const controller = new AbortController();
            searchAbortRef.current = controller;
            setSearching(true);
            setGeoError('');

            try {
                const results = await searchLocations(trimmed, controller.signal);
                setSuggestions(results);
                setShowDropdown(true);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('Location search failed:', err);
                    setSuggestions([]);
                }
            } finally {
                setSearching(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [query]);

    const handleSuggestionSelect = (item) => {
        skipNextSearchRef.current = true;
        setQuery(item.display_name);
        setShowDropdown(false);
        setSuggestions([]);
        setGeoError('');
        setMapCenter([item.lat, item.lon]);
        setMapZoom(SELECTED_ZOOM);
        setFlyTrigger((t) => t + 1);

        onLocationChange({
            lat: item.lat,
            lon: item.lon,
            areaName: item.areaName,
            display_name: item.display_name,
            place_id: item.place_id,
            pincode: item.pincode || '',
        });
    };

    const resolveCoordinates = async (lat, lon, flyToPoint = false) => {
        if (reverseAbortRef.current) {
            reverseAbortRef.current.abort();
        }
        const controller = new AbortController();
        reverseAbortRef.current = controller;

        setShowDropdown(false);
        setGeoError('');
        setResolvingAddress(true);

        if (flyToPoint) {
            setMapCenter([lat, lon]);
            setMapZoom(SELECTED_ZOOM);
            setFlyTrigger((t) => t + 1);
        }

        // Immediately place marker & circle while address resolves
        const interimName = `Pinned Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
        onLocationChange({
            lat,
            lon,
            areaName: interimName,
            display_name: interimName,
            pincode: '',
        });

        try {
            const resolved = await reverseGeocode(lat, lon, controller.signal);
            skipNextSearchRef.current = true;
            setQuery(resolved.display_name);
            onLocationChange({
                lat: resolved.lat,
                lon: resolved.lon,
                areaName: resolved.areaName,
                display_name: resolved.display_name,
                place_id: resolved.place_id,
                pincode: resolved.pincode || '',
            });
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('Reverse geocoding failed:', err);
            }
        } finally {
            setResolvingAddress(false);
        }
    };

    const handleUseMyLocation = () => {
        if (!navigator.geolocation) {
            setGeoError('Geolocation is not supported by your browser.');
            return;
        }

        setLocatingGps(true);
        setGeoError('');
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await resolveCoordinates(latitude, longitude, true);
                setLocatingGps(false);
            },
            () => {
                setGeoError('Unable to access your GPS location. Please search or click on the map.');
                setLocatingGps(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleClearSearch = () => {
        setQuery('');
        setSuggestions([]);
        setShowDropdown(false);
    };

    return (
        <div className="glass p-4 sm:p-6 space-y-3.5 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-base sm:text-lg md:text-xl font-bold text-bg-navy flex items-center gap-2">
                        <MapPin className="text-primary shrink-0" size={20} />
                        <span className="truncate">{title}</span>
                    </h2>
                    <p className="text-xs text-text-dim mt-0.5 leading-relaxed">{subtitle}</p>
                </div>
                <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={locatingGps}
                    className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] w-full sm:w-auto rounded-xl text-xs font-bold text-white bg-primary hover:bg-primary-dark active:scale-[0.99] transition-all shadow-md shadow-primary/20 disabled:opacity-60 shrink-0"
                >
                    {locatingGps ? <Loader2 size={15} className="animate-spin" /> : <Navigation size={15} />}
                    {locatingGps ? 'Locating...' : 'Use My Location'}
                </button>
            </div>

            {/* Autocomplete Location Search */}
            <div ref={containerRef} className="relative z-[1000]">
                <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim pointer-events-none" size={18} />
                    <input
                        type="search"
                        enterKeyHint="search"
                        className="input-field pl-10 pr-11 bg-white/85"
                        placeholder="Search area, street, or landmark..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onFocus={() => {
                            if (suggestions.length > 0) setShowDropdown(true);
                        }}
                    />
                    {searching ? (
                        <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary animate-spin" />
                    ) : query ? (
                        <button
                            type="button"
                            onClick={handleClearSearch}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-text-dim hover:text-bg-navy rounded-lg"
                            aria-label="Clear location search"
                        >
                            <X size={16} />
                        </button>
                    ) : null}
                </div>

                {showDropdown && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white border border-black/10 rounded-xl shadow-2xl max-h-[42vh] overflow-y-auto divide-y divide-black/5">
                        {suggestions.length > 0 ? (
                            suggestions.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleSuggestionSelect(item)}
                                    className="w-full text-left px-3.5 py-3 min-h-[48px] hover:bg-primary/5 active:bg-primary/10 transition-colors flex items-start gap-3"
                                >
                                    <MapPin size={16} className="text-primary shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-bg-navy truncate">{item.areaName}</p>
                                        <p className="text-xs text-text-dim line-clamp-2">{item.display_name}</p>
                                    </div>
                                </button>
                            ))
                        ) : !searching ? (
                            <div className="px-4 py-3 text-xs text-text-dim text-center">
                                No matching locations found. Try another search or tap directly on the map.
                            </div>
                        ) : null}
                    </div>
                )}
            </div>

            {geoError && (
                <div className="text-xs text-accent-danger bg-accent-danger/10 border border-accent-danger/20 px-3 py-2 rounded-lg">
                    {geoError}
                </div>
            )}

            {/* Interactive Leaflet Map */}
            <div className={`${mapHeightClass} w-full rounded-2xl overflow-hidden border-2 border-white/60 shadow-lg relative z-0`}>
                <MapContainer
                    center={mapCenter}
                    zoom={mapZoom}
                    scrollWheelZoom={true}
                    style={{ height: '100%', width: '100%' }}
                >
                    <MapViewUpdater center={mapCenter} zoom={mapZoom} shouldFly={flyTrigger > 0} />
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    <MapClickHandler onMapClick={(lat, lon) => resolveCoordinates(lat, lon, false)} />

                    {selectedLocation && (
                        <>
                            <Marker position={[selectedLocation.lat, selectedLocation.lon]} />
                            <Circle
                                center={[selectedLocation.lat, selectedLocation.lon]}
                                radius={RADIUS_METERS}
                                pathOptions={{
                                    color: '#f63049',
                                    fillColor: '#f63049',
                                    fillOpacity: 0.16,
                                    weight: 2,
                                }}
                            />
                        </>
                    )}
                </MapContainer>
            </div>

            {/* Selected Location Details */}
            {selectedLocation ? (
                <div className="p-3.5 rounded-xl bg-white/70 border border-black/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                            <span className="inline-block w-2 h-2 rounded-full bg-accent-safe shrink-0" />
                            <p className="text-sm font-bold text-bg-navy truncate">
                                {selectedLocation.areaName}
                            </p>
                            {resolvingAddress && (
                                <span className="text-[11px] text-primary font-medium">Updating address...</span>
                            )}
                        </div>
                        <p className="text-xs text-text-dim line-clamp-2">{selectedLocation.display_name}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono bg-black/5 text-bg-navy px-2.5 py-1 rounded-md">
                            {Number(selectedLocation.lat).toFixed(5)}, {Number(selectedLocation.lon).toFixed(5)}
                        </span>
                        <span className="text-[11px] font-bold bg-primary/10 text-primary px-2.5 py-1 rounded-md">
                            250m Radius
                        </span>
                    </div>
                </div>
            ) : (
                <div className="p-3 rounded-xl bg-primary/5 border border-primary/15 text-xs text-text-dim text-center">
                    Click anywhere on the map or pick a search suggestion to place a <strong>250-meter</strong> pin.
                </div>
            )}
        </div>
    );
};

export default LocationPickerMap;
