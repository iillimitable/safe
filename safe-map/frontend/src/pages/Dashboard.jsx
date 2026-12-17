import React, { useState, useRef } from 'react';
import axios from 'axios';
import {
    TrendingUp,
    AlertCircle,
    Clock,
    ShieldCheck,
    MapPin,
    Loader2,
} from 'lucide-react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    RadialLinearScale,
} from 'chart.js';
import { Bar, Pie, Radar } from 'react-chartjs-2';
import LocationPickerMap from '../components/LocationPickerMap';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    RadialLinearScale
);

const getScoreCategory = (score) => {
    if (score >= 80) return { label: 'Very Safe', color: '#10b981', bg: 'bg-accent-safe/10' };
    if (score >= 60) return { label: 'Safe', color: '#84cc16', bg: 'bg-lime-500/10' };
    if (score >= 40) return { label: 'Moderate', color: '#f59e0b', bg: 'bg-accent-warning/10' };
    if (score >= 20) return { label: 'Risky', color: '#f97316', bg: 'bg-orange-500/10' };
    return { label: 'Very Unsafe', color: '#ef4444', bg: 'bg-accent-danger/10' };
};

const Dashboard = () => {
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [emptyMessage, setEmptyMessage] = useState('');
    const [error, setError] = useState('');

    const lastQueriedCoordsRef = useRef('');
    const requestCounterRef = useRef(0);

    const handleLocationChange = async (loc) => {
        setSelectedLocation(loc);

        // Deduplicate reverse-geocoding update for the same map coordinates
        const coordKey = `${Number(loc.lat).toFixed(6)},${Number(loc.lon).toFixed(6)}`;
        if (lastQueriedCoordsRef.current === coordKey) {
            return;
        }
        lastQueriedCoordsRef.current = coordKey;

        const requestId = ++requestCounterRef.current;
        setLoading(true);
        setError('');
        setEmptyMessage('');

        try {
            const res = await axios.get('/api/reports/nearby', {
                params: {
                    lat: loc.lat,
                    lon: loc.lon,
                    radius: 100,
                },
            });

            if (requestId !== requestCounterRef.current) return;

            if (!res.data || res.data.totalReviews === 0) {
                setData(null);
                setEmptyMessage(
                    res.data?.message ||
                    'No community safety reviews are available within this 100-meter radius yet.'
                );
            } else {
                setData(res.data);
            }
        } catch (err) {
            if (requestId !== requestCounterRef.current) return;
            console.error('Dashboard Nearby Search Error:', err);
            setData(null);
            setError(err.response?.data?.message || 'Unable to fetch area data. Please try again.');
        } finally {
            if (requestId === requestCounterRef.current) {
                setLoading(false);
            }
        }
    };

    const scoreCategory = data && data.overallSafetyScore !== null
        ? (data.safetyLevel || getScoreCategory(data.overallSafetyScore))
        : null;

    const radarData = data?.categories ? {
        labels: Object.keys(data.categories),
        datasets: [{
            label: 'Safety Factors (Avg 1-5)',
            data: Object.values(data.categories),
            backgroundColor: 'rgba(99, 102, 241, 0.2)',
            borderColor: '#6366f1',
            borderWidth: 2,
            pointBackgroundColor: '#6366f1',
        }],
    } : null;

    const pieData = data?.issues ? {
        labels: Object.keys(data.issues),
        datasets: [{
            data: Object.values(data.issues),
            backgroundColor: [
                '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6',
                '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
                '#14b8a6', '#94a3b8',
            ],
            borderWidth: 0,
        }],
    } : null;

    const barData = data ? {
        labels: ['Daytime Safety', 'Nighttime Safety'],
        datasets: [{
            label: 'Avg Rating (1-5)',
            data: [data.daySafety || 0, data.nightSafety || 0],
            backgroundColor: ['#6366f1', '#1e1b4b'],
            borderRadius: 8,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.1)',
        }],
    } : null;

    return (
        <div className="py-3 md:py-8 space-y-5 md:space-y-8 animate-in fade-in duration-700">
            {/* Header */}
            <div className="glass p-5 sm:p-6 md:p-8 text-center space-y-2">
                <h1 className="text-2xl sm:text-3xl font-black text-black">Area Safety Analysis</h1>
                <p className="text-xs sm:text-sm md:text-base text-text-dim max-w-2xl mx-auto">
                    Search any place or tap on the map to analyze community safety reviews within a 100-meter radius.
                </p>
            </div>

            {/* Unified Map & Search Selector */}
            <LocationPickerMap
                selectedLocation={selectedLocation}
                onLocationChange={handleLocationChange}
                title="Search or Pin Location"
                subtitle="Every tap updates the 100-meter search zone and recalculates safety metrics."
                mapHeightClass="h-[260px] sm:h-[340px] md:h-[400px]"
            />

            {/* Loading State */}
            {loading && (
                <div className="glass p-8 sm:p-10 flex flex-col items-center justify-center gap-3 text-center">
                    <Loader2 size={28} className="text-primary animate-spin" />
                    <p className="text-sm font-semibold text-bg-navy">
                        Aggregating safety reviews within 100 meters...
                    </p>
                </div>
            )}

            {/* Error Banner */}
            {!loading && error && (
                <div className="glass p-5 border border-accent-danger/30 bg-accent-danger/10 text-accent-danger text-center text-sm font-medium">
                    {error}
                </div>
            )}

            {/* Empty Radius State */}
            {!loading && !error && emptyMessage && (
                <div className="glass p-7 sm:p-10 text-center space-y-3 border border-dashed border-black/15">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
                        <MapPin className="text-primary" size={24} />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-bg-navy">{emptyMessage}</h3>
                    <p className="text-xs text-text-dim max-w-md mx-auto">
                        Try selecting another point on the map or be the first to submit a safety review for this 100-meter zone in the Report section.
                    </p>
                </div>
            )}

            {/* Aggregated Results */}
            {!loading && data && scoreCategory && (
                <>
                    {/* Top Row: Overall Score + Existing Charts */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6">
                        <div className="sm:col-span-2 lg:col-span-1 glass p-5 sm:p-6 md:p-8 flex flex-row sm:flex-col items-center justify-between sm:justify-center text-left sm:text-center gap-4">
                            <div className="sm:hidden space-y-1">
                                <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wider">
                                    Overall Safety Score
                                </h3>
                                <span className="text-xl font-bold block" style={{ color: scoreCategory.color }}>
                                    {scoreCategory.label}
                                </span>
                                <p className="text-xs font-semibold text-bg-navy">
                                    Total Reviews: {data.totalReviews}
                                </p>
                                <p className="text-[11px] text-text-dim">Within 100m radius</p>
                            </div>
                            <h3 className="hidden sm:block text-sm font-semibold text-text-dim uppercase tracking-wider">
                                Overall Safety Score
                            </h3>
                            <div
                                className={`w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 shrink-0 rounded-full border-4 flex items-center justify-center relative ${scoreCategory.bg}`}
                                style={{ borderColor: scoreCategory.color }}
                            >
                                <span className="text-3xl sm:text-4xl md:text-5xl font-black" style={{ color: scoreCategory.color }}>
                                    {data.overallSafetyScore}
                                </span>
                            </div>
                            <div className="hidden sm:block space-y-1">
                                <span className="text-xl font-bold block" style={{ color: scoreCategory.color }}>
                                    {scoreCategory.label}
                                </span>
                                <p className="text-xs font-semibold text-bg-navy">
                                    Total Reviews: {data.totalReviews}
                                </p>
                                <p className="text-[11px] text-text-dim">Within 100-meter radius</p>
                            </div>
                        </div>

                        {/* Radar Chart */}
                        <div className="glass p-5 sm:p-6 space-y-3 sm:space-y-4">
                            <h3 className="text-sm sm:text-md font-bold text-black flex items-center gap-2">
                                <TrendingUp size={18} className="text-primary shrink-0" strokeWidth={2.5} /> Safety Factors
                            </h3>
                            <div className="h-[220px] sm:h-[250px] flex items-center justify-center">
                                <Radar
                                    data={radarData}
                                    options={{
                                        scales: {
                                            r: {
                                                beginAtZero: true,
                                                max: 5,
                                                grid: { color: 'rgba(17,31,53,0.08)' },
                                                angleLines: { color: 'rgba(17,31,53,0.08)' },
                                                ticks: { display: false },
                                                pointLabels: { color: '#475569', font: { size: 10, weight: '600' } },
                                            },
                                        },
                                        plugins: { legend: { display: false } },
                                        maintainAspectRatio: false,
                                    }}
                                />
                            </div>
                        </div>

                        {/* Bar Chart */}
                        <div className="glass p-5 sm:p-6 space-y-3 sm:space-y-4">
                            <h3 className="text-sm sm:text-md font-bold text-black flex items-center gap-2">
                                <Clock size={18} className="text-primary shrink-0" strokeWidth={2.5} /> Time Comparison
                            </h3>
                            <div className="h-[220px] sm:h-[250px]">
                                <Bar
                                    data={barData}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: { legend: { display: false } },
                                        scales: {
                                            y: { beginAtZero: true, max: 5, grid: { color: 'rgba(17,31,53,0.08)' }, ticks: { color: '#475569' } },
                                            x: { grid: { display: false }, ticks: { color: '#475569' } },
                                        },
                                    }}
                                />
                            </div>
                        </div>

                        {/* Incident Type Pie Chart */}
                        <div className="sm:col-span-2 lg:col-span-1 glass p-5 sm:p-6 space-y-3 sm:space-y-4">
                            <h3 className="text-sm sm:text-md font-bold text-black flex items-center gap-2">
                                <AlertCircle size={18} className="text-primary shrink-0" strokeWidth={2.5} /> Common Issues
                            </h3>
                            <div className="h-[240px] sm:h-[250px] flex items-center justify-center">
                                <Pie
                                    data={pieData}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: {
                                                position: 'bottom',
                                                labels: {
                                                    color: '#475569',
                                                    font: { size: 10 },
                                                    usePointStyle: true,
                                                    boxWidth: 8,
                                                    padding: 10,
                                                },
                                            },
                                        },
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Demographics & User Descriptions */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-8">
                        <div className="glass p-5 sm:p-6 md:p-8 space-y-5">
                            <h3 className="text-lg sm:text-xl font-bold text-black border-b border-gray-100 pb-3 flex items-center gap-2">
                                <ShieldCheck size={20} className="text-primary shrink-0" /> Reporter Demographics
                            </h3>
                            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                                <div className="text-center p-3 sm:p-4 rounded-2xl bg-blue-50">
                                    <span className="text-lg sm:text-2xl font-black text-blue-600 block">{data.genderPercentages.Male}%</span>
                                    <span className="text-[10px] sm:text-xs font-semibold text-blue-400 uppercase tracking-wider">Male</span>
                                </div>
                                <div className="text-center p-3 sm:p-4 rounded-2xl bg-pink-50">
                                    <span className="text-lg sm:text-2xl font-black text-pink-600 block">{data.genderPercentages.Female}%</span>
                                    <span className="text-[10px] sm:text-xs font-semibold text-pink-400 uppercase tracking-wider">Female</span>
                                </div>
                                <div className="text-center p-3 sm:p-4 rounded-2xl bg-purple-50">
                                    <span className="text-lg sm:text-2xl font-black text-purple-600 block">{data.genderPercentages.Other}%</span>
                                    <span className="text-[10px] sm:text-xs font-semibold text-purple-400 uppercase tracking-wider">Other</span>
                                </div>
                            </div>
                            <div className="flex items-center justify-between pt-3 text-sm font-medium text-text-dim border-t border-gray-100">
                                <span>Total Reporters</span>
                                <span className="text-black font-bold">{data.totalReviews}</span>
                            </div>
                        </div>

                        <div className="glass p-5 sm:p-6 md:p-8 space-y-5">
                            <h3 className="text-lg sm:text-xl font-bold text-black border-b border-gray-100 pb-3">User Descriptions</h3>
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {data.descriptions.length > 0 ? (
                                    data.descriptions.map((desc, idx) => (
                                        <div key={idx} className="p-4 rounded-xl bg-gray-50 border border-gray-100 relative text-text-main text-sm">
                                            <p className="italic mb-2 text-gray-700 break-words">&ldquo;{desc.text}&rdquo;</p>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] text-text-dim truncate">{desc.areaName}</span>
                                                <span className={`text-[10px] font-bold uppercase tracking-tighter px-2 py-0.5 rounded-full shrink-0 ${
                                                    desc.gender === 'Female' ? 'bg-pink-100 text-pink-600' :
                                                    desc.gender === 'Male' ? 'bg-blue-100 text-blue-600' :
                                                    'bg-purple-100 text-purple-600'
                                                }`}>
                                                    {desc.gender}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-text-dim text-center py-8 text-sm">No descriptions provided for this location.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Dashboard;
