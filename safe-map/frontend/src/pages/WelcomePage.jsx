import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Shield, MapPin, AlertTriangle } from 'lucide-react';

const greetings = [
  'Welcome',        // English
  'स्वागत है',      // Hindi
  'স্বাগতম',        // Bengali
  'સ્વાગત',         // Gujarati
  'ಸ್ವಾಗತ',         // Kannada
  'സ്വാഗതം',        // Malayalam
  'வரவேற்கிறோம்',   // Tamil
  'స్వాగతం',        // Telugu
  'ਸਵਾਗਤ',          // Punjabi
  'ସ୍ୱାଗତ',         // Odia
  'خوش آمدید',      // Urdu
  'ꯈꯨꯔꯨꯝꯖꯔꯤ',     // Manipuri
  'ڀلي ڪري آيا',    // Sindhi
  'ᱥᱟᱜᱩᱱ',         // Santali
  'Namaste',        // Indian greeting
];

const WelcomePage = () => {
  const { user } = useContext(AuthContext);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % greetings.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center py-4 sm:py-8 md:py-14">
      <div className="glass max-w-5xl w-full p-5 sm:p-8 md:p-14 text-center space-y-8 md:space-y-12 shadow-2xl">
        {/* Greeting Section */}
        <div className="space-y-4 sm:space-y-6">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold leading-tight tracking-tight">
            <span className="bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent transition-all duration-500">
              {greetings[index]}
            </span>
            <span className="block text-bg-navy mt-2 sm:mt-3 break-words">
              {user?.name || 'Friend'}
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-text-dim max-w-2xl mx-auto leading-relaxed">
            Your contribution strengthens our community’s safety network.
            Together, we create awareness, transparency, and protection.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8 pt-2">
          <Link
            to="/report"
            className="group glass p-5 sm:p-7 rounded-2xl transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.99] hover:shadow-xl text-center block"
          >
            <div className="mx-auto w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-xl bg-accent-safe/10 border border-accent-safe/20 mb-4">
              <Shield size={28} className="text-accent-safe" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-bg-navy mb-1.5">
              Report Safety
            </h3>
            <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
              Submit structured reports to help assess real-time area safety.
            </p>
          </Link>

          <Link
            to="/data"
            className="group glass p-5 sm:p-7 rounded-2xl transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.99] hover:shadow-xl text-center block"
          >
            <div className="mx-auto w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-xl bg-primary/10 border border-primary/20 mb-4">
              <MapPin size={28} className="text-primary" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-bg-navy mb-1.5">
              View Area Data
            </h3>
            <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
              Explore area-based safety analytics and community ratings.
            </p>
          </Link>

          <Link
            to="/incidents"
            className="group glass p-5 sm:p-7 rounded-2xl transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.99] hover:shadow-xl text-center block"
          >
            <div className="mx-auto w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-xl bg-accent-warning/10 border border-accent-warning/20 mb-4">
              <AlertTriangle size={28} className="text-accent-warning" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-bg-navy mb-1.5">
              Incident Alerts
            </h3>
            <p className="text-xs sm:text-sm text-text-dim leading-relaxed">
              Track nearby safety incidents and view live community reports.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default WelcomePage;
