import React, { useState, useEffect, useCallback, useMemo, useContext } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
    MapPin,
    Filter,
    AlertTriangle,
    Plus,
    Calendar,
    Clock,
    Info,
    Search,
    X,
    ThumbsUp,
    ThumbsDown,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { indiaData, cityCoordinates } from '../utils/indiaData';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Red Icon for Incidents
const redIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

function ChangeView({ center, zoom }) {
    const map = useMap();
    useEffect(() => {
        map.setView(center, zoom);
    }, [center, zoom, map]);
    return null;
}

const applyOptimisticVote = (incident, voteType) => {
    const currentVote = incident.userVote || null;
    let supportCount = incident.supportCount || 0;
    let disputeCount = incident.disputeCount || 0;
    let nextVote = voteType;

    if (currentVote === voteType) {
        nextVote = null;
        if (voteType === 'support') supportCount = Math.max(0, supportCount - 1);
        else disputeCount = Math.max(0, disputeCount - 1);
    } else if (voteType === 'support') {
        supportCount += 1;
        if (currentVote === 'dispute') disputeCount = Math.max(0, disputeCount - 1);
    } else {
        disputeCount += 1;
        if (currentVote === 'support') supportCount = Math.max(0, supportCount - 1);
    }

    return {
        ...incident,
        supportCount,
        disputeCount,
        userVote: nextVote,
    };
};

const VoteButtons = ({ incident, onVote, disabled, compact = false }) => {
    const isSupported = incident.userVote === 'support';
    const isDisputed = incident.userVote === 'dispute';
    const sizeClass = compact ? 'px-2.5 py-1.5 text-xs min-h-[34px]' : 'px-3.5 py-2 text-xs sm:text-sm min-h-[42px]';
    const iconSize = compact ? 13 : 15;

    return (
        <div
            className="flex items-center gap-2 flex-wrap"
            onClick={(e) => e.stopPropagation()}
        >
            <button
                type="button"
                disabled={disabled}
                onClick={() => onVote(incident._id, 'support')}
                aria-pressed={isSupported}
                className={`inline-flex items-center gap-1.5 rounded-xl border font-bold transition-all active:scale-95 disabled:opacity-60 ${sizeClass} ${
                    isSupported
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                        : 'bg-white/80 border-black/10 text-bg-navy hover:border-emerald-500/50 hover:bg-emerald-50/70'
                }`}
            >
                <ThumbsUp size={iconSize} className={isSupported ? 'fill-current' : ''} />
                <span>Support</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-black ${isSupported ? 'bg-white/20 text-white' : 'bg-black/5 text-text-dim'}`}>
                    {incident.supportCount || 0}
                </span>
            </button>

            <button
                type="button"
                disabled={disabled}
                onClick={() => onVote(incident._id, 'dispute')}
                aria-pressed={isDisputed}
                className={`inline-flex items-center gap-1.5 rounded-xl border font-bold transition-all active:scale-95 disabled:opacity-60 ${sizeClass} ${
                    isDisputed
                        ? 'bg-red-600 border-red-600 text-white shadow-sm'
                        : 'bg-white/80 border-black/10 text-bg-navy hover:border-red-500/50 hover:bg-red-50/70'
                }`}
            >
                <ThumbsDown size={iconSize} className={isDisputed ? 'fill-current' : ''} />
                <span>Dispute</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-black ${isDisputed ? 'bg-white/20 text-white' : 'bg-black/5 text-text-dim'}`}>
                    {incident.disputeCount || 0}
                </span>
            </button>
        </div>
    );
};

const Incidents = () => {
    const { token } = useContext(AuthContext);
    const [state, setState] = useState('');
    const [city, setCity] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [incidents, setIncidents] = useState([]);
    const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]);
    const [mapZoom, setMapZoom] = useState(5);
    const [loading, setLoading] = useState(false);
    const [isNearby, setIsNearby] = useState(false);
    const [geoError, setGeoError] = useState('');
    const [voteError, setVoteError] = useState('');
    const [votingMap, setVotingMap] = useState({});

    const fetchIncidents = useCallback(async () => {
        try {
            setLoading(true);
            setGeoError('');
            const res = await axios.get('/api/incidents', { params: { state, city } });
            setIncidents(res.data);
            setIsNearby(false);
        } catch (err) {
            console.error('Error fetching incidents', err);
        } finally {
            setLoading(false);
        }
    }, [state, city]);

    const fetchNearbyIncidents = () => {
        if (!navigator.geolocation) {
            setGeoError('Geolocation is not supported by your browser.');
            return;
        }

        setLoading(true);
        setGeoError('');
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const res = await axios.get('/api/incidents', {
                        params: { lat: latitude, lon: longitude, radius: 10000 },
                    });
                    setIncidents(res.data);
                    setMapCenter([latitude, longitude]);
                    setMapZoom(13);
                    setIsNearby(true);
                    setState('');
                    setCity('');
                } catch (err) {
                    console.error('Error fetching nearby incidents', err);
                    setGeoError('Unable to load nearby incidents. Please try again.');
                } finally {
                    setLoading(false);
                }
            },
            () => {
                setGeoError('Unable to retrieve your location. Please check browser permissions.');
                setLoading(false);
            }
        );
    };

    useEffect(() => {
        if (!isNearby) {
            fetchIncidents();
        }
    }, [fetchIncidents, isNearby]);

    const handleStateChange = (e) => {
        setIsNearby(false);
        setState(e.target.value);
        setCity('');
    };

    const handleCityChange = (e) => {
        const selectedCity = e.target.value;
        setIsNearby(false);
        setCity(selectedCity);
        if (selectedCity && cityCoordinates[selectedCity]) {
            setMapCenter(cityCoordinates[selectedCity]);
            setMapZoom(12);
        }
    };

    const handleResetFilters = () => {
        setIsNearby(false);
        setState('');
        setCity('');
        setSearchQuery('');
        setMapCenter([20.5937, 78.9629]);
        setMapZoom(5);
    };

    const handleVote = async (incidentId, voteType) => {
        setVoteError('');
        if (!token) {
            setVoteError('Please log in to support or dispute an incident report.');
            return;
        }

        if (votingMap[incidentId]) return;

        let previousIncident = null;
        setIncidents((prev) =>
            prev.map((inc) => {
                if (inc._id !== incidentId) return inc;
                previousIncident = inc;
                return applyOptimisticVote(inc, voteType);
            })
        );

        setVotingMap((prev) => ({ ...prev, [incidentId]: true }));
        try {
            const res = await axios.post(`/api/incidents/${incidentId}/vote`, { voteType });
            setIncidents((prev) =>
                prev.map((inc) => (inc._id === incidentId ? { ...inc, ...res.data } : inc))
            );
        } catch (err) {
            if (previousIncident) {
                setIncidents((prev) =>
                    prev.map((inc) => (inc._id === incidentId ? previousIncident : inc))
                );
            }
            setVoteError(err.response?.data?.message || 'Unable to update your vote. Please try again.');
        } finally {
            setVotingMap((prev) => {
                const next = { ...prev };
                delete next[incidentId];
                return next;
            });
        }
    };

    const filteredIncidents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return incidents;
        return incidents.filter(
            (inc) =>
                inc.type?.toLowerCase().includes(q) ||
                inc.description?.toLowerCase().includes(q) ||
                inc.city?.toLowerCase().includes(q) ||
                inc.state?.toLowerCase().includes(q)
        );
    }, [incidents, searchQuery]);

    const criticalCount = useMemo(
        () =>
            filteredIncidents.filter((i) =>
                ['Murder / serious violence', 'Assault', 'Kidnapping'].includes(i.type)
            ).length,
        [filteredIncidents]
    );

    return (
        <div className="py-2 md:py-4 space-y-5 md:space-y-6 animate-in fade-in duration-700">
            {/* Header & Primary Actions */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/50 p-4 sm:p-6 rounded-3xl glass">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight flex items-center gap-2.5">
                        <AlertTriangle className="text-red-500 shrink-0" /> Recent Incidents
                    </h1>
                    <p className="text-xs sm:text-sm text-text-dim font-medium mt-1">
                        Real-time reports from across the country
                    </p>
                </div>
                <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full md:w-auto">
                    <button
                        type="button"
                        onClick={fetchNearbyIncidents}
                        disabled={loading}
                        className={`flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                            isNearby
                                ? 'bg-primary text-white shadow-lg'
                                : 'bg-white/75 text-text-main border border-black/10 hover:bg-white'
                        }`}
                    >
                        <MapPin size={18} className={loading && isNearby ? 'animate-bounce' : ''} />
                        <span>{loading && isNearby ? 'Finding...' : isNearby ? 'Nearby Active' : 'Find Nearby'}</span>
                    </button>
                    <Link to="/post-incident" className="btn-primary px-4 sm:px-6 text-xs sm:text-sm">
                        <span className="flex items-center gap-1.5">
                            <Plus size={18} /> Report
                        </span>
                    </Link>
                </div>
            </div>

            {(geoError || voteError) && (
                <div className="glass p-3.5 text-xs sm:text-sm text-accent-danger bg-accent-danger/10 border border-accent-danger/20 text-center">
                    {voteError || geoError}
                </div>
            )}

            {/* Mobile-Friendly Search & Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div className="glass px-4 py-2 flex items-center gap-3 sm:col-span-2 lg:col-span-1">
                    <Search className="text-primary shrink-0" size={18} />
                    <input
                        type="search"
                        placeholder="Search type, city, or keyword..."
                        className="bg-transparent border-none focus:outline-none text-base sm:text-sm text-text-main font-medium w-full min-h-[36px]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="p-1.5 text-text-dim hover:text-bg-navy"
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <div className={`glass px-4 py-2 flex items-center gap-3 transition-opacity ${isNearby ? 'opacity-50 pointer-events-none' : ''}`}>
                    <Filter className="text-primary shrink-0" size={18} />
                    <select
                        className="bg-transparent border-none focus:outline-none text-base sm:text-sm text-text-main font-bold w-full min-h-[36px] cursor-pointer"
                        value={state}
                        onChange={handleStateChange}
                    >
                        <option value="">All States</option>
                        {Object.keys(indiaData).map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>

                <div className={`glass px-4 py-2 flex items-center gap-3 transition-opacity ${isNearby ? 'opacity-50 pointer-events-none' : ''}`}>
                    <MapPin className="text-primary shrink-0" size={18} />
                    <select
                        className="bg-transparent border-none focus:outline-none text-base sm:text-sm text-text-main font-bold w-full min-h-[36px] cursor-pointer"
                        value={city}
                        onChange={handleCityChange}
                        disabled={!state}
                    >
                        <option value="">All Cities</option>
                        {state && indiaData[state].map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </div>
            </div>

            {(isNearby || state || city || searchQuery) && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-xs font-bold text-primary hover:text-primary-dark px-3 py-1.5 rounded-lg bg-primary/10"
                    >
                        Reset Filters
                    </button>
                </div>
            )}

            {/* Map */}
            <div className="h-[300px] sm:h-[420px] md:h-[520px] rounded-3xl overflow-hidden glass border-2 sm:border-4 border-white/60 relative shadow-xl z-0">
                <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '100%', width: '100%' }}>
                    <ChangeView center={mapCenter} zoom={mapZoom} />
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    {filteredIncidents.map((incident) => (
                        <Marker
                            key={incident._id}
                            position={[incident.location.coordinates[1], incident.location.coordinates[0]]}
                            icon={redIcon}
                        >
                            <Popup className="custom-popup" maxWidth={250}>
                                <div className="p-0.5 space-y-2 max-w-[230px]">
                                    <div className="flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                                        <AlertTriangle size={14} className="text-red-500 shrink-0" />
                                        <span className="font-black text-black uppercase tracking-wider text-xs break-words">
                                            {incident.type}
                                        </span>
                                    </div>
                                    <p className="text-xs text-text-main leading-relaxed italic break-words">
                                        &ldquo;{incident.description}&rdquo;
                                    </p>
                                    <div className="flex items-center justify-between pt-1 gap-3">
                                        <span className="flex items-center gap-1 text-[10px] text-text-dim">
                                            <Calendar size={10} /> {new Date(incident.date).toLocaleDateString()}
                                        </span>
                                        <span className="flex items-center gap-1 text-[10px] text-text-dim">
                                            <Clock size={10} /> {incident.time}
                                        </span>
                                    </div>
                                    <div className="pt-0.5 text-[10px] font-bold text-primary flex items-center gap-1">
                                        <MapPin size={10} className="shrink-0" /> {incident.city}, {incident.state}
                                    </div>
                                    <div className="pt-1.5 border-t border-gray-100">
                                        <VoteButtons
                                            incident={incident}
                                            onVote={handleVote}
                                            disabled={Boolean(votingMap[incident._id])}
                                            compact
                                        />
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>
            </div>

            {/* Statistics Summary */}
            <div className="glass p-4 sm:p-6">
                <h3 className="text-base sm:text-lg font-bold text-black flex items-center gap-2 mb-3.5">
                    <Info size={18} className="text-primary" /> Incident Summary
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white/60 border border-black/5">
                        <span className="text-[11px] font-bold text-text-dim uppercase tracking-widest block mb-1">
                            Total Active
                        </span>
                        <span className="text-2xl font-black text-black">{filteredIncidents.length}</span>
                    </div>
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-red-50/70 border border-red-100">
                        <span className="text-[11px] font-bold text-red-500 uppercase tracking-widest block mb-1">
                            Critical
                        </span>
                        <span className="text-2xl font-black text-red-600">{criticalCount}</span>
                    </div>
                </div>
            </div>

            {/* Incident Cards with Support & Dispute Voting */}
            <div className="glass p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-black">
                        Reported Incidents ({filteredIncidents.length})
                    </h3>
                </div>

                {loading ? (
                    <div className="py-10 flex justify-center">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : filteredIncidents.length === 0 ? (
                    <div className="text-center py-10 rounded-2xl bg-white/40 border border-dashed border-black/10 text-sm text-text-dim">
                        No incidents found for the selected filters.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                        {filteredIncidents.slice(0, 20).map((incident) => (
                            <div
                                key={incident._id}
                                className="p-4 rounded-2xl bg-white/65 hover:bg-white border border-black/5 transition-all space-y-3 flex flex-col justify-between"
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (incident.location?.coordinates?.length === 2) {
                                            setMapCenter([incident.location.coordinates[1], incident.location.coordinates[0]]);
                                            setMapZoom(15);
                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                        }
                                    }}
                                    className="text-left space-y-2.5 w-full cursor-pointer"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold">
                                            <AlertTriangle size={12} /> {incident.type}
                                        </span>
                                        <span className="text-[11px] font-medium text-text-dim shrink-0">
                                            {new Date(incident.date).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="text-sm text-bg-navy line-clamp-2 break-words">{incident.description}</p>
                                    <div className="flex items-center justify-between text-xs text-text-dim pt-1 border-t border-black/5">
                                        <span className="flex items-center gap-1 font-semibold text-primary truncate">
                                            <MapPin size={12} className="shrink-0" />
                                            {incident.city}, {incident.state}
                                        </span>
                                        {incident.time && (
                                            <span className="flex items-center gap-1 shrink-0">
                                                <Clock size={12} /> {incident.time}
                                            </span>
                                        )}
                                    </div>
                                </button>

                                <div className="pt-2 border-t border-black/5">
                                    <VoteButtons
                                        incident={incident}
                                        onVote={handleVote}
                                        disabled={Boolean(votingMap[incident._id])}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Incidents;
