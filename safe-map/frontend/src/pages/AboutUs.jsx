import React, { useState, useEffect, useCallback } from 'react';
import {
    Info,
    Target,
    HelpCircle,
    Shield,
    TrendingUp,
    Users,
    AlertTriangle,
    BarChart3,
    ThumbsUp,
    ShieldCheck,
    GraduationCap,
    MapPin,
    Mail,
    Linkedin,
    Github,
    Instagram,
    Sparkles,
    ArrowUpRight,
    Expand,
    X,
    PlayCircle,
} from 'lucide-react';

const DEVELOPER_LINKS = [
    {
        name: 'LinkedIn',
        href: 'https://www.linkedin.com/in/avinash-singh-kushwah-393679207/',
        icon: Linkedin,
        external: true,
        style: 'hover:border-[#0A66C2]/40 hover:bg-[#0A66C2]/10 hover:text-[#0A66C2]',
    },
    {
        name: 'GitHub',
        href: 'https://github.com/iillimitable',
        icon: Github,
        external: true,
        style: 'hover:border-bg-navy/40 hover:bg-bg-navy/10 hover:text-bg-navy',
    },
    {
        name: 'Instagram',
        href: 'https://www.instagram.com/avinash.essence/',
        icon: Instagram,
        external: true,
        style: 'hover:border-[#E1306C]/40 hover:bg-[#E1306C]/10 hover:text-[#E1306C]',
    },
    {
        name: 'Email',
        href: 'mailto:avinashsinghkushwaha76@gmail.com',
        icon: Mail,
        external: false,
        style: 'hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
    },
];

const AboutUs = () => {
    const [photoUnavailable, setPhotoUnavailable] = useState(false);
    const [videoUnavailable, setVideoUnavailable] = useState(false);
    const [lightboxMounted, setLightboxMounted] = useState(false);
    const [lightboxVisible, setLightboxVisible] = useState(false);

    const openLightbox = () => {
        if (photoUnavailable) return;
        setLightboxMounted(true);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                setLightboxVisible(true);
            });
        });
    };

    const closeLightbox = useCallback(() => {
        setLightboxVisible(false);
    }, []);

    useEffect(() => {
        if (!lightboxMounted) return undefined;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                closeLightbox();
            }
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [lightboxMounted, closeLightbox]);

    useEffect(() => {
        if (!lightboxMounted || lightboxVisible) return undefined;
        const timer = setTimeout(() => setLightboxMounted(false), 300);
        return () => clearTimeout(timer);
    }, [lightboxMounted, lightboxVisible]);

    return (
        <div className="max-w-4xl mx-auto py-4 md:py-10 space-y-6 sm:space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="glass p-6 sm:p-8 md:p-12 text-center space-y-4 sm:space-y-6">
                <div className="inline-flex p-3.5 sm:p-4 rounded-3xl bg-primary/10 border border-primary/20 mb-2">
                    <Info size={40} className="text-primary" />
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-black leading-tight">About Safe Map</h1>
                <p className="text-base sm:text-lg md:text-xl text-text-dim max-w-2xl mx-auto leading-relaxed">
                    Safe Map is a community-driven area safety rating and real-time incident reporting platform that helps citizens evaluate neighborhood safety before they travel, rent, or commute.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
                <div className="glass p-5 sm:p-8 space-y-4">
                    <div className="flex items-center gap-3 text-black mb-1">
                        <Target className="text-primary shrink-0" />
                        <h2 className="text-xl sm:text-2xl font-bold">What Safe Map Does</h2>
                    </div>
                    <p className="text-sm sm:text-base text-text-dim leading-relaxed">
                        Safe Map combines hyper-local safety reviews with live incident mapping. Anyone can pin an exact spot on the map to review street lighting, crowd density, CCTV coverage, police visibility, and women&apos;s safety—or inspect aggregated scores within a <strong>250-meter radius</strong>.
                    </p>
                </div>

                <div className="glass p-5 sm:p-8 space-y-5">
                    <div className="flex items-center gap-3 text-black mb-1">
                        <HelpCircle className="text-primary shrink-0" />
                        <h2 className="text-xl sm:text-2xl font-bold">How It Works</h2>
                    </div>
                    <ul className="space-y-4">
                        <li className="flex gap-3.5 items-start">
                            <div className="mt-0.5 p-1.5 rounded-full bg-primary/20 text-primary shrink-0">
                                <Users size={16} />
                            </div>
                            <span className="text-text-dim text-sm leading-relaxed">
                                <strong>Pin &amp; Review (250m Zone):</strong> Search any area or tap the Leaflet map to submit a structured 15-question safety audit.
                            </span>
                        </li>
                        <li className="flex gap-3.5 items-start">
                            <div className="mt-0.5 p-1.5 rounded-full bg-primary/20 text-primary shrink-0">
                                <Shield size={16} />
                            </div>
                            <span className="text-text-dim text-sm leading-relaxed">
                                <strong>Weighted Safety Score (0–100):</strong> Our scoring engine evaluates infrastructure, law &amp; order, daytime vs. nighttime safety, and harassment risks.
                            </span>
                        </li>
                        <li className="flex gap-3.5 items-start">
                            <div className="mt-0.5 p-1.5 rounded-full bg-primary/20 text-primary shrink-0">
                                <TrendingUp size={16} />
                            </div>
                            <span className="text-text-dim text-sm leading-relaxed">
                                <strong>Live Analytics &amp; Incident Feed:</strong> Explore 250-meter radius charts, filter real-time incident pins, and vote Support or Dispute on reports.
                            </span>
                        </li>
                    </ul>
                </div>
            </div>

            {/* Core Platform Capabilities */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="glass p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center gap-2.5 text-bg-navy font-bold text-base sm:text-lg">
                        <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                            <MapPin size={18} />
                        </div>
                        <span>250-Meter Location Aggregation</span>
                    </div>
                    <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
                        Safety Levels aggregates only verified community reviews located within 250 meters of your chosen pin—preventing distant neighborhoods from skewing local scores.
                    </p>
                </div>

                <div className="glass p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center gap-2.5 text-bg-navy font-bold text-base sm:text-lg">
                        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 shrink-0">
                            <BarChart3 size={18} />
                        </div>
                        <span>Visual Safety Insights</span>
                    </div>
                    <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
                        View interactive Radar charts (lighting, CCTV, police, women&apos;s safety), Day vs. Night safety bar charts, common issue breakdowns, and first-hand resident comments.
                    </p>
                </div>

                <div className="glass p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center gap-2.5 text-bg-navy font-bold text-base sm:text-lg">
                        <div className="p-2 rounded-xl bg-red-500/10 text-red-600 shrink-0">
                            <AlertTriangle size={18} />
                        </div>
                        <span>Real-Time Incident Mapping</span>
                    </div>
                    <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
                        Post and browse live incident pins by state, city, keyword, or GPS proximity (10 km), complete with community <ThumbsUp className="inline mx-0.5 text-emerald-600" size={13} /> Support &amp; Dispute credibility voting.
                    </p>
                </div>

                <div className="glass p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center gap-2.5 text-bg-navy font-bold text-base sm:text-lg">
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 shrink-0">
                            <ShieldCheck size={18} />
                        </div>
                        <span>Verified &amp; Moderated Community</span>
                    </div>
                    <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
                        Accounts are protected by email OTP verification and JWT security, while an Admin moderation panel monitors spam patterns to keep community data trustworthy.
                    </p>
                </div>
            </div>

            {/* Safe Map Intro Video Section */}
            <section
                aria-labelledby="intro-video-heading"
                className="glass p-5 sm:p-8 space-y-4 sm:space-y-5 border border-white/60 shadow-xl"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-extrabold uppercase tracking-wider">
                            <PlayCircle size={14} className="shrink-0" />
                            Project Walkthrough
                        </span>
                        <h2 id="intro-video-heading" className="text-xl sm:text-2xl font-black text-bg-navy pt-1">
                            See Safe Map in Action
                        </h2>
                    </div>
                    <p className="text-xs sm:text-sm text-text-dim max-w-md">
                        A quick visual tour of location pinning, 250-meter safety scores, and live incident reporting.
                    </p>
                </div>

                {!videoUnavailable ? (
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-bg-navy border border-black/10 shadow-lg">
                        <video
                            src="/intro-video.mp4"
                            controls
                            playsInline
                            preload="metadata"
                            onError={() => setVideoUnavailable(true)}
                            className="w-full h-full object-contain bg-black"
                        >
                            Your browser does not support HTML5 video playback.
                        </video>
                    </div>
                ) : (
                    <div className="aspect-video rounded-2xl bg-white/50 border-2 border-dashed border-black/10 flex flex-col items-center justify-center p-6 text-center space-y-2">
                        <PlayCircle size={40} className="text-primary/70" />
                        <p className="text-sm font-bold text-bg-navy">Intro video coming soon</p>
                        <p className="text-xs text-text-dim max-w-sm">
                            Place your MP4 file at <code className="px-1.5 py-0.5 rounded bg-black/5">frontend/public/intro-video.mp4</code> to display it here.
                        </p>
                    </div>
                )}
            </section>

            {/* Meet the Developer Section */}
            <section
                aria-labelledby="meet-the-developer-heading"
                className="relative overflow-hidden glass p-5 sm:p-8 md:p-10 animate-dev-fade-up border border-white/60 shadow-xl"
            >
                {/* Ambient decorative glow */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-primary/10 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-20 -left-20 w-56 h-56 rounded-full bg-primary-burgundy/10 blur-3xl"
                />

                <div className="relative z-10 space-y-6 sm:space-y-8">
                    {/* Section Label */}
                    <div className="flex items-center justify-center md:justify-start">
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-extrabold uppercase tracking-widest">
                            <Sparkles size={14} className="shrink-0" />
                            Meet the Developer
                        </span>
                    </div>

                    <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8 md:gap-10">
                        {/* Framed Floating Interactive Profile Photo */}
                        <div className="relative shrink-0 animate-dev-float">
                            <div
                                aria-hidden="true"
                                className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-primary via-primary-dark to-primary-burgundy opacity-75 blur-sm animate-dev-gradient"
                            />
                            <button
                                type="button"
                                onClick={openLightbox}
                                disabled={photoUnavailable}
                                aria-label="View Avinash Singh Kushwah's profile photo"
                                className={`group relative block w-32 h-32 sm:w-40 sm:h-40 rounded-full p-1 bg-gradient-to-tr from-primary via-primary-dark to-primary-burgundy animate-dev-gradient shadow-2xl transition-transform duration-300 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${
                                    photoUnavailable
                                        ? 'cursor-default'
                                        : 'cursor-zoom-in hover:scale-[1.04] active:scale-95'
                                }`}
                            >
                                <div className="w-full h-full rounded-full overflow-hidden bg-bg-navy flex items-center justify-center ring-2 ring-white/80">
                                    {!photoUnavailable ? (
                                        <img
                                            src="/developer-photo.jpg"
                                            alt="Avinash Singh Kushwah"
                                            onError={() => setPhotoUnavailable(true)}
                                            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-bg-navy to-primary-burgundy text-white select-none">
                                            <span className="text-2xl sm:text-3xl font-black tracking-tight">ASK</span>
                                            <span className="text-[10px] uppercase tracking-widest text-white/70 mt-0.5">
                                                Creator
                                            </span>
                                        </div>
                                    )}
                                </div>
                                {!photoUnavailable && (
                                    <span
                                        aria-hidden="true"
                                        className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-white text-bg-navy shadow-lg border border-black/10 flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-white"
                                    >
                                        <Expand size={14} />
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* Developer Details & Social Links */}
                        <div className="flex-1 text-center md:text-left space-y-4 min-w-0">
                            <div className="space-y-1.5">
                                <h2
                                    id="meet-the-developer-heading"
                                    className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight bg-gradient-to-r from-bg-navy via-primary to-primary-burgundy bg-clip-text text-transparent animate-dev-gradient break-words"
                                >
                                    Avinash Singh Kushwah
                                </h2>
                                <p className="text-sm sm:text-base font-bold text-bg-navy">
                                    MCA Student – Data Analytics
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center md:justify-start gap-2.5 sm:gap-4 text-xs sm:text-sm text-text-dim font-medium">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/70 border border-black/5">
                                    <GraduationCap size={16} className="text-primary shrink-0" />
                                    MITS Gwalior (2025–2027)
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/70 border border-black/5">
                                    <MapPin size={16} className="text-primary shrink-0" />
                                    Gwalior, Madhya Pradesh, India
                                </span>
                            </div>

                            <div className="pt-1">
                                <a
                                    href="mailto:avinashsinghkushwaha76@gmail.com"
                                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-dim hover:text-primary transition-colors break-all"
                                >
                                    <Mail size={15} className="text-primary shrink-0" />
                                    <span>avinashsinghkushwaha76@gmail.com</span>
                                </a>
                            </div>

                            {/* Social & Contact Buttons */}
                            <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-2.5 sm:gap-3">
                                {DEVELOPER_LINKS.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <a
                                            key={item.name}
                                            href={item.href}
                                            target={item.external ? '_blank' : undefined}
                                            rel={item.external ? 'noopener noreferrer' : undefined}
                                            aria-label={`${item.name} - Avinash Singh Kushwah`}
                                            className={`group inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-white/80 border border-black/10 text-text-main text-xs sm:text-sm font-bold shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${item.style}`}
                                        >
                                            <Icon size={17} className="shrink-0 transition-transform duration-300 group-hover:scale-110" />
                                            <span>{item.name}</span>
                                            {item.external && (
                                                <ArrowUpRight
                                                    size={14}
                                                    className="opacity-50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                                                />
                                            )}
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Smooth Lightbox Transition Modal on Profile Photo Click */}
            {lightboxMounted && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Avinash Singh Kushwah profile photo"
                    onClick={closeLightbox}
                    className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-bg-navy/75 backdrop-blur-md transition-opacity duration-300 ease-out ${
                        lightboxVisible ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className={`relative w-full max-w-sm sm:max-w-md rounded-3xl bg-white/95 p-3 sm:p-4 shadow-2xl border border-white/60 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            lightboxVisible
                                ? 'opacity-100 scale-100 translate-y-0'
                                : 'opacity-0 scale-90 translate-y-4'
                        }`}
                    >
                        <button
                            type="button"
                            onClick={closeLightbox}
                            aria-label="Close photo preview"
                            className="absolute top-5 right-5 z-10 min-h-[44px] min-w-[44px] rounded-full bg-bg-navy/80 text-white hover:bg-primary transition-colors flex items-center justify-center shadow-lg"
                        >
                            <X size={20} />
                        </button>

                        <div className="overflow-hidden rounded-2xl bg-bg-navy aspect-square">
                            <img
                                src="/developer-photo.jpg"
                                alt="Avinash Singh Kushwah"
                                className="w-full h-full object-cover object-top"
                            />
                        </div>

                        <div className="pt-3.5 pb-1.5 px-2 text-center space-y-0.5">
                            <h3 className="text-lg sm:text-xl font-black text-bg-navy">
                                Avinash Singh Kushwah
                            </h3>
                            <p className="text-xs sm:text-sm font-medium text-text-dim">
                                MCA Student – Data Analytics · MITS Gwalior
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AboutUs;
