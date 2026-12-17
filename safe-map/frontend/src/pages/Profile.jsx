import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { User, Mail, Calendar, FileText, MapPin, AlertTriangle, LogOut } from 'lucide-react';

const Profile = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const [reports, setReports] = useState([]);
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReports = async () => {
            try {
                const res = await axios.get('/api/reports/user');
                setReports(res.data);
            } catch (err) {
                console.error('Error fetching reports', err);
            }
        };

        const fetchIncidents = async () => {
            try {
                const res = await axios.get('/api/incidents/user');
                setIncidents(res.data);
            } catch (err) {
                console.error('Error fetching incidents', err);
            }
        };

        const fetchData = async () => {
            setLoading(true);
            await Promise.all([fetchReports(), fetchIncidents()]);
            setLoading(false);
        };
        fetchData();
    }, []);

    const getScoreColor = (score) => {
        if (score >= 80) return '#10b981';
        if (score >= 60) return '#84cc16';
        if (score >= 40) return '#f59e0b';
        if (score >= 20) return '#f97316';
        return '#ef4444';
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-8 py-3 sm:py-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* User Info Card */}
            <div className="lg:col-span-1 glass p-5 sm:p-6 md:p-8 h-fit space-y-6">
                <div className="text-center space-y-3">
                    <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-primary/15 border-2 border-primary/30 mx-auto flex items-center justify-center shadow-lg shadow-primary/10">
                        <User size={38} className="text-bg-navy" />
                    </div>
                    <div>
                        <h2 className="text-xl md:text-2xl font-black text-bg-navy break-words">{user?.name || 'User'}</h2>
                        <span className="inline-block mt-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider border border-primary/20">
                            Safe Map Contributor
                        </span>
                    </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-glass">
                    <div className="flex items-center gap-3 text-text-dim hover:text-bg-navy transition-colors">
                        <div className="p-2 rounded-lg bg-black/5 shrink-0">
                            <Mail size={18} />
                        </div>
                        <span className="text-sm font-medium break-all">{user?.email || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-text-dim hover:text-bg-navy transition-colors">
                        <div className="p-2 rounded-lg bg-black/5 shrink-0">
                            <Calendar size={18} />
                        </div>
                        <span className="text-sm font-medium">Age: {user?.age || 'N/A'}</span>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-white/60 border border-black/5 text-center">
                        <span className="text-xl font-black text-bg-navy block">{incidents.length}</span>
                        <span className="text-[11px] font-bold text-text-dim uppercase">Incidents</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/60 border border-black/5 text-center">
                        <span className="text-xl font-black text-bg-navy block">{reports.length}</span>
                        <span className="text-[11px] font-bold text-text-dim uppercase">Reports</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="md:hidden w-full flex items-center justify-center gap-2 min-h-[44px] rounded-xl text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors"
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>

            {/* Content Area */}
            <div className="lg:col-span-2 space-y-5 sm:space-y-8">
                {/* Incidents List */}
                <div className="glass p-4 sm:p-6 md:p-8 space-y-5">
                    <h3 className="text-lg sm:text-xl font-bold text-bg-navy flex items-center gap-2.5">
                        <AlertTriangle size={22} className="text-red-500 shrink-0" /> My Incident Reports
                    </h3>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-12 space-y-3">
                            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            <p className="text-text-dim text-sm">Loading incidents...</p>
                        </div>
                    ) : incidents && incidents.length === 0 ? (
                        <div className="text-center py-10 sm:py-14 bg-white/40 rounded-2xl border border-dashed border-glass px-4">
                            <p className="text-text-dim text-sm">You haven&apos;t reported any incidents yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3.5 sm:gap-4">
                            {incidents.map((incident) => (
                                <div key={incident._id} className="p-4 sm:p-5 border border-glass rounded-2xl bg-white/60 hover:bg-white/80 transition-all space-y-3">
                                    <div className="flex flex-col sm:flex-row justify-between items-start gap-2 sm:gap-4">
                                        <div className="space-y-1 min-w-0">
                                            <h4 className="text-base sm:text-lg font-bold text-bg-navy flex items-center gap-2">
                                                <AlertTriangle size={16} className="text-red-500 shrink-0" />
                                                <span className="truncate">{incident.type || 'Incident'}</span>
                                            </h4>
                                            <p className="text-xs sm:text-sm text-text-dim line-clamp-2 break-words">
                                                {incident.description || 'No description provided.'}
                                            </p>
                                        </div>
                                        <span className="bg-red-500/10 text-red-600 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider border border-red-500/20 shrink-0">
                                            Incident
                                        </span>
                                    </div>

                                    <div className="pt-3 border-t border-glass grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                                        <div className="flex items-center gap-2 text-xs text-text-dim">
                                            <MapPin size={14} className="text-primary shrink-0" />
                                            <span className="truncate">{incident.city || 'Unknown City'}, {incident.state || 'Unknown State'}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-text-dim">
                                            <Calendar size={14} className="text-primary shrink-0" />
                                            <span>{incident.date ? new Date(incident.date).toLocaleDateString() : 'Unknown Date'} {incident.time ? `at ${incident.time}` : ''}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Reports List */}
                <div className="glass p-4 sm:p-6 md:p-8 space-y-5">
                    <h3 className="text-lg sm:text-xl font-bold text-bg-navy flex items-center gap-2.5">
                        <FileText size={22} className="text-primary shrink-0" /> My Safety Reports
                    </h3>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-12 space-y-3">
                            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            <p className="text-text-dim text-sm">Loading your contributions...</p>
                        </div>
                    ) : reports && reports.length === 0 ? (
                        <div className="text-center py-10 sm:py-14 bg-white/40 rounded-2xl border border-dashed border-glass px-4">
                            <p className="text-text-dim text-sm">You haven&apos;t submitted any safety reports yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3.5 sm:gap-4">
                            {reports.map((report) => (
                                <div key={report._id} className="flex items-center justify-between gap-4 p-4 sm:p-5 border border-glass rounded-2xl bg-white/60 hover:bg-white/80 transition-all group">
                                    <div className="space-y-1.5 min-w-0">
                                        <h4 className="text-base sm:text-lg font-bold text-bg-navy flex items-center gap-2">
                                            <MapPin size={16} className="text-primary shrink-0" />
                                            <span className="truncate">{report.areaName || 'Unknown Area'}</span>
                                        </h4>
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-text-dim font-medium">
                                            {report.pincode && (
                                                <span className="bg-black/5 px-2 py-0.5 rounded-md">Pincode: {report.pincode}</span>
                                            )}
                                            <span>{report.createdAt ? new Date(report.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'Date Unknown'}</span>
                                        </div>
                                    </div>
                                    <div className="text-center shrink-0">
                                        <div className="text-2xl sm:text-3xl font-black transition-transform group-hover:scale-105" style={{ color: getScoreColor(report.calculatedSafetyScore) }}>
                                            {report.calculatedSafetyScore || 0}
                                        </div>
                                        <p className="text-[10px] font-bold uppercase tracking-tighter text-text-dim">Score</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
