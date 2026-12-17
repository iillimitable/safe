import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    MapPin,
    Shield,
    Lightbulb,
    Users,
    Clock,
    AlertTriangle,
    Send,
    ChevronLeft,
    ChevronRight,
    Hash,
    CheckCircle2,
} from 'lucide-react';
import LocationPickerMap from '../components/LocationPickerMap';

const isValidCoordinatePair = (loc) => {
    if (!loc) return false;
    const lat = Number(loc.lat);
    const lon = Number(loc.lon);
    return (
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        lat >= -90 &&
        lat <= 90 &&
        lon >= -180 &&
        lon <= 180 &&
        !(lat === 0 && lon === 0)
    );
};

const ReportForm = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        location: null, // { lat, lon, place_id, display_name }
        areaName: '',
        pincode: '',
        responses: {},
        comments: '',
    });
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const totalSteps = 6;
    const progress = (step / totalSteps) * 100;
    const hasValidLocation = isValidCoordinatePair(formData.location);

    const handleMapLocationChange = (loc) => {
        setSubmitError('');
        setFormData((prev) => ({
            ...prev,
            areaName: loc.areaName || prev.areaName,
            pincode: loc.pincode !== undefined ? loc.pincode : prev.pincode,
            location: {
                lat: loc.lat,
                lon: loc.lon,
                place_id: loc.place_id,
                display_name: loc.display_name || loc.areaName,
            },
        }));
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setSubmitError('');
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleOptionSelect = (qId, value) => {
        setSubmitError('');
        if (qId === 'q14') {
            const currentSelected = formData.responses[qId] || [];
            const selectedArray = Array.isArray(currentSelected)
                ? currentSelected
                : (currentSelected ? [currentSelected] : []);

            let newSelected;
            if (value === 'No major issues') {
                newSelected = ['No major issues'];
            } else {
                const filtered = selectedArray.filter((v) => v !== 'No major issues');
                if (filtered.includes(value)) {
                    newSelected = filtered.filter((v) => v !== value);
                } else {
                    newSelected = [...filtered, value];
                }
                if (newSelected.length === 0) newSelected = [];
            }

            setFormData((prev) => ({
                ...prev,
                responses: { ...prev.responses, [qId]: newSelected },
            }));
        } else {
            setFormData((prev) => ({
                ...prev,
                responses: { ...prev.responses, [qId]: value },
            }));
        }
    };

    const nextStep = () => setStep((s) => Math.min(totalSteps, s + 1));
    const prevStep = () => setStep((s) => Math.max(1, s - 1));

    const isStepValid = () => {
        switch (step) {
            case 1:
                return hasValidLocation && formData.areaName.trim() !== '';
            case 2:
                return formData.responses.q1 && formData.responses.q2 && formData.responses.q3;
            case 3:
                return formData.responses.q4 && formData.responses.q5 && formData.responses.q6 && formData.responses.q7;
            case 4:
                return formData.responses.q8 && formData.responses.q9;
            case 5:
                return formData.responses.q10 && formData.responses.q11 && formData.responses.q12 && formData.responses.q13;
            case 6: {
                const q14Response = formData.responses.q14;
                const hasQ14 = Array.isArray(q14Response) ? q14Response.length > 0 : !!q14Response;
                return hasValidLocation && formData.areaName.trim() !== '' && hasQ14 && formData.comments.trim() !== '';
            }
            default:
                return true;
        }
    };

    const handleSubmit = async () => {
        if (!hasValidLocation || !formData.areaName.trim()) {
            setSubmitError('Please select a valid location on the map before submitting.');
            setStep(1);
            return;
        }

        setLoading(true);
        setSubmitError('');
        try {
            const submissionData = {
                areaName: formData.areaName.trim(),
                pincode: formData.pincode.trim(),
                latitude: formData.location.lat,
                longitude: formData.location.lon,
                location: formData.location,
                responses: formData.responses,
                comments: formData.comments.trim(),
            };
            await axios.post('/api/reports', submissionData);
            navigate('/profile');
        } catch (err) {
            console.error('Error submitting report', err);
            setSubmitError(err.response?.data?.message || 'Failed to submit report. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const renderOption = (qId, value, label) => {
        const isSelected = qId === 'q14'
            ? (Array.isArray(formData.responses[qId]) && formData.responses[qId].includes(value))
            : formData.responses[qId] === value;

        return (
            <button
                type="button"
                className={`px-3 sm:px-4 py-3 min-h-[44px] rounded-xl border transition-all text-xs sm:text-sm font-medium text-center break-words ${isSelected
                    ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20'
                    : 'bg-background-glass border-glass text-text-dim hover:border-primary/50 hover:text-text-main'
                    }`}
                onClick={() => handleOptionSelect(qId, value)}
            >
                {label}
            </button>
        );
    };

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <div className="p-5 md:p-7 glass animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-2xl font-bold flex items-center gap-3 mb-2 text-black">
                            <MapPin className="text-primary" /> Location Information
                        </h2>
                        <p className="text-xs text-text-dim mb-6">
                            Search for a place or click on the map on the left to lock your 100-meter review location.
                        </p>

                        <div className="space-y-5">
                            <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${hasValidLocation
                                ? 'bg-accent-safe/10 border-accent-safe/30 text-accent-safe font-semibold'
                                : 'bg-amber-50 border-amber-200 text-amber-800 font-medium'
                                }`}>
                                <CheckCircle2 size={16} className="shrink-0" />
                                {hasValidLocation ? (
                                    <span>
                                        Location pinned at {Number(formData.location.lat).toFixed(5)}, {Number(formData.location.lon).toFixed(5)} (100m radius)
                                    </span>
                                ) : (
                                    <span>Select a location via search or map click to continue.</span>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-text-main ml-1">Selected Area Name</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                                    <input
                                        type="text"
                                        name="areaName"
                                        className="input-field pl-12"
                                        placeholder="Select from search or click on map"
                                        value={formData.areaName}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-text-main ml-1">Pincode (Optional)</label>
                                <div className="relative">
                                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim" size={18} />
                                    <input
                                        type="text"
                                        name="pincode"
                                        className="input-field pl-12"
                                        placeholder="Auto-filled when available"
                                        value={formData.pincode}
                                        onChange={handleInputChange}
                                        maxLength={6}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 2:
                return (
                    <div className="p-4 sm:p-6 md:p-7 glass animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2.5 mb-6 text-black">
                            <Shield className="text-primary shrink-0" /> Overall Safety
                        </h2>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">1. How would you rate the overall safety of this area?</span>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {[1, 2, 3, 4, 5].map((v) => renderOption('q1', v.toString(), v === 1 ? '1 · Unsafe' : v === 5 ? '5 · Safe' : v.toString()))}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">2. Do you feel safe walking alone here?</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {renderOption('q2', '4', 'Yes (Day & Night)')}
                                    {renderOption('q2', '3', 'Only Day')}
                                    {renderOption('q2', '2', 'Not at Night')}
                                    {renderOption('q2', '1', 'Not at All')}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">3. Have you ever experienced or witnessed crime here?</span>
                                <div className="grid grid-cols-2 gap-3">
                                    {renderOption('q3', 'Yes', 'Yes')}
                                    {renderOption('q3', 'No', 'No')}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 3:
                return (
                    <div className="p-4 sm:p-6 md:p-7 glass animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2.5 mb-6 text-black">
                            <Lightbulb className="text-primary shrink-0" /> Infrastructure
                        </h2>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">4. How is the street lighting at night?</span>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {[5, 4, 3, 2, 1].map((v) => renderOption('q4', v.toString(), v === 5 ? '5 · Very Good' : v === 1 ? '1 · Very Poor' : v.toString()))}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">5. Is the area crowded during most hours?</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {renderOption('q5', '4', 'Always Crowded')}
                                    {renderOption('q5', '3', 'Sometimes')}
                                    {renderOption('q5', '2', 'Rarely')}
                                    {renderOption('q5', '1', 'Almost Empty')}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">6. Are CCTV cameras visible in the area?</span>
                                <div className="grid grid-cols-3 gap-2">
                                    {renderOption('q6', '3', 'Many')}
                                    {renderOption('q6', '2', 'Few')}
                                    {renderOption('q6', '1', 'None')}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">7. How clean and maintained is the area?</span>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {renderOption('q7', '4', 'Very Clean')}
                                    {renderOption('q7', '3', 'Clean')}
                                    {renderOption('q7', '2', 'Average')}
                                    {renderOption('q7', '1', 'Dirty')}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 4:
                return (
                    <div className="p-4 sm:p-6 md:p-7 glass animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2.5 mb-6 text-black">
                            <Users className="text-primary shrink-0" /> Law &amp; Order
                        </h2>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">8. How often do you see police patrol here?</span>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {renderOption('q8', '4', 'Frequently')}
                                    {renderOption('q8', '3', 'Sometimes')}
                                    {renderOption('q8', '2', 'Rarely')}
                                    {renderOption('q8', '1', 'Never')}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">9. Is emergency help easily available here?</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {renderOption('q9', '4', 'Very Easy')}
                                    {renderOption('q9', '3', 'Manageable')}
                                    {renderOption('q9', '2', 'Difficult')}
                                    {renderOption('q9', '1', 'Not Available')}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 5:
                return (
                    <div className="p-4 sm:p-6 md:p-7 glass animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2.5 mb-6 text-black">
                            <Clock className="text-primary shrink-0" /> Time &amp; Gender Safety
                        </h2>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">10. How safe is the area during daytime? (1-5)</span>
                                <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
                                    {[1, 2, 3, 4, 5].map((v) => renderOption('q10', v.toString(), v.toString()))}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">11. How safe is the area during nighttime? (1-5)</span>
                                <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
                                    {[1, 2, 3, 4, 5].map((v) => renderOption('q11', v.toString(), v.toString()))}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">12. Do you think this area is safe for women?</span>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                    {[5, 4, 3, 2, 1].map((v) => renderOption('q12', v.toString(), v === 5 ? '5 · Very Safe' : v === 1 ? '1 · Unsafe' : v.toString()))}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">13. Have you observed harassment or suspicious behavior?</span>
                                <div className="grid grid-cols-2 gap-3">
                                    {renderOption('q13', 'Yes', 'Yes')}
                                    {renderOption('q13', 'No', 'No')}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 6:
                return (
                    <div className="p-4 sm:p-6 md:p-7 glass animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2.5 mb-6 text-black">
                            <AlertTriangle className="text-primary shrink-0" /> Incident &amp; Comments
                        </h2>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <span className="text-sm font-medium text-text-main block">14. What type of issues are common here? (Select all that apply)</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {renderOption('q14', 'Theft', 'Theft')}
                                    {renderOption('q14', 'Burglary', 'Burglary')}
                                    {renderOption('q14', 'Robbery', 'Robbery')}
                                    {renderOption('q14', 'Assault', 'Assault')}
                                    {renderOption('q14', 'Harassment / Crimes against women', 'Harassment / Crimes against women')}
                                    {renderOption('q14', 'Drug activity', 'Drug activity')}
                                    {renderOption('q14', 'Cyber fraud', 'Cyber fraud')}
                                    {renderOption('q14', 'Kidnapping', 'Kidnapping')}
                                    {renderOption('q14', 'Property damage', 'Property damage')}
                                    {renderOption('q14', 'Murder / serious violence', 'Murder / serious violence')}
                                    {renderOption('q14', 'No major issues', 'None / No issues')}
                                </div>
                            </div>
                            <div className="space-y-2.5">
                                <label className="text-sm font-medium text-text-main block ml-1">15. Additional comments</label>
                                <textarea
                                    rows="4"
                                    placeholder="Tell us more about your experience..."
                                    className="input-field resize-none"
                                    value={formData.comments}
                                    onChange={(e) => {
                                        setSubmitError('');
                                        setFormData({ ...formData, comments: e.target.value });
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="py-3 md:py-8 space-y-5 md:space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">Submit Area Safety Report</h1>
                <p className="text-text-dim text-xs sm:text-sm mt-1">
                    Pin the exact 100-meter area on the map and complete the 15-question safety review.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
                {/* Left / Top on Mobile: Unified Interactive Map & Autocomplete */}
                <div className="lg:col-span-6 lg:sticky lg:top-24">
                    <LocationPickerMap
                        selectedLocation={formData.location}
                        onLocationChange={handleMapLocationChange}
                        title="Pin Review Location"
                        subtitle="Search an area, street, or landmark, or tap anywhere on the map."
                        mapHeightClass="h-[260px] sm:h-[340px] lg:h-[440px]"
                    />
                </div>

                {/* Right / Bottom on Mobile: 15-Question Safety Questionnaire */}
                <div className="lg:col-span-6 space-y-5">
                    <div className="space-y-2 glass p-3.5 sm:p-4">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-text-dim uppercase tracking-wider">
                            <span>Step {step} of {totalSteps} ({Math.round(progress)}%)</span>
                            {formData.areaName && (
                                <span className="text-primary truncate max-w-[160px] sm:max-w-[220px]">{formData.areaName}</span>
                            )}
                        </div>
                        <div className="h-2 w-full bg-black/10 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-primary to-purple-500 transition-all duration-500 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>

                    {submitError && (
                        <div className="bg-accent-danger/10 border border-accent-danger text-accent-danger px-4 py-3 rounded-xl text-sm text-center">
                            {submitError}
                        </div>
                    )}

                    {renderStep()}

                    <div className="flex items-center gap-3 pt-1">
                        {step > 1 ? (
                            <button
                                type="button"
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl border border-glass bg-white/60 text-text-main font-semibold hover:bg-white transition-all"
                                onClick={prevStep}
                            >
                                <ChevronLeft size={20} /> Previous
                            </button>
                        ) : <div className="hidden sm:block" />}

                        {step < totalSteps ? (
                            <button
                                type="button"
                                className="btn-primary flex-1 sm:flex-none sm:ml-auto min-h-[48px] px-7 disabled:opacity-50 disabled:cursor-not-allowed"
                                onClick={nextStep}
                                disabled={!isStepValid()}
                            >
                                <span className="flex items-center gap-2">
                                    Next <ChevronRight size={20} />
                                </span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="btn-primary flex-1 sm:flex-none sm:ml-auto min-h-[48px] px-7 disabled:opacity-50 disabled:cursor-not-allowed"
                                onClick={handleSubmit}
                                disabled={loading || !isStepValid()}
                            >
                                <span className="flex items-center gap-2">
                                    {loading ? 'Submitting...' : 'Submit Report'} <Send size={18} />
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportForm;
