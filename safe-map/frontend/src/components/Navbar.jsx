import React, { useContext, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
    LogOut,
    User as UserIcon,
    Shield,
    Menu,
    X,
    Home,
    FilePlus2,
    AlertTriangle,
    BarChart3,
    Info,
    MessageSquare,
    LogIn,
    UserPlus,
} from 'lucide-react';

const Navbar = () => {
    const { token, user, logout } = useContext(AuthContext);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const isActive = (path) => location.pathname === path;

    const toggleMenu = () => setIsMenuOpen((prev) => !prev);
    const closeMenu = () => setIsMenuOpen(false);

    const handleLogout = () => {
        logout();
        closeMenu();
        navigate('/login');
    };

    const mobileTabs = token
        ? [
              { to: '/welcome', label: 'Home', icon: Home, active: isActive('/welcome') || isActive('/') },
              { to: '/report', label: 'Report', icon: FilePlus2, active: isActive('/report') },
              {
                  to: '/incidents',
                  label: 'Incidents',
                  icon: AlertTriangle,
                  active: isActive('/incidents') || isActive('/post-incident'),
              },
              { to: '/data', label: 'Safety', icon: BarChart3, active: isActive('/data') },
              { to: '/profile', label: 'Profile', icon: UserIcon, active: isActive('/profile') },
          ]
        : [
              { to: '/about', label: 'About', icon: Info, active: isActive('/about') },
              { to: '/feedback', label: 'Feedback', icon: MessageSquare, active: isActive('/feedback') },
              { to: '/login', label: 'Login', icon: LogIn, active: isActive('/login') },
              { to: '/register', label: 'Register', icon: UserPlus, active: isActive('/register') },
          ];

    return (
        <>
            <nav className="sticky top-2 md:top-4 z-50 mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
                <div
                    className={`glass px-3 sm:px-6 py-2 md:py-3 flex justify-between items-center gap-2 bg-white/70 backdrop-blur-xl border-black/5 shadow-lg transition-all duration-300 ${
                        isMenuOpen ? 'rounded-b-none' : ''
                    }`}
                >
                    <Link to="/" className="flex items-center gap-1.5 sm:gap-2 group min-h-[40px] shrink-0" onClick={closeMenu}>
                        <div className="w-8 h-8 md:w-10 md:h-10 aspect-square rounded-xl bg-gradient-to-tr from-primary to-primary-burgundy flex items-center justify-center shadow-lg shadow-primary/20 transition-transform group-hover:scale-105">
                            <Shield className="text-white" size={18} />
                        </div>
                        <span className="text-base sm:text-lg md:text-xl font-black text-bg-navy tracking-tighter">
                            SAFE<span className="text-primary">MAP</span>
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center gap-1">
                        <NavLink to="/about" active={isActive('/about')}>About</NavLink>
                        <NavLink to="/feedback" active={isActive('/feedback')}>Feedback</NavLink>
                        {token && (
                            <>
                                <NavLink to="/report" active={isActive('/report')}>Report</NavLink>
                                <NavLink to="/incidents" active={isActive('/incidents')}>Incidents</NavLink>
                                <NavLink to="/data" active={isActive('/data')}>Safety Levels</NavLink>
                                <NavLink to="/profile" active={isActive('/profile')}>Profile</NavLink>
                                {user && user.role === 'admin' && (
                                    <NavLink to="/admin" active={location.pathname.startsWith('/admin')}>
                                        Admin Panel
                                    </NavLink>
                                )}
                            </>
                        )}
                    </div>

                    {/* Mobile Top Links (About & Feedback directly visible, never hidden in menu) */}
                    <div className="flex md:hidden items-center gap-1 shrink-0">
                        <Link
                            to="/about"
                            onClick={closeMenu}
                            className={`px-2.5 sm:px-3 min-h-[40px] inline-flex items-center rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                                isActive('/about')
                                    ? 'text-primary bg-primary/10'
                                    : 'text-text-dim hover:text-bg-navy hover:bg-black/5'
                            }`}
                        >
                            About
                        </Link>
                        <Link
                            to="/feedback"
                            onClick={closeMenu}
                            className={`px-2.5 sm:px-3 min-h-[40px] inline-flex items-center rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                                isActive('/feedback')
                                    ? 'text-primary bg-primary/10'
                                    : 'text-text-dim hover:text-bg-navy hover:bg-black/5'
                            }`}
                        >
                            Feedback
                        </Link>

                        {token && user && user.role === 'admin' ? (
                            <button
                                onClick={toggleMenu}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-text-dim hover:text-primary hover:bg-primary/10 transition-all"
                                aria-label="Toggle Admin Menu"
                                aria-expanded={isMenuOpen}
                            >
                                {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
                            </button>
                        ) : token ? (
                            <button
                                onClick={handleLogout}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-text-dim hover:text-red-600 hover:bg-red-50 transition-all"
                                title="Logout"
                                aria-label="Logout"
                            >
                                <LogOut size={18} />
                            </button>
                        ) : null}
                    </div>

                    {/* Desktop Auth Button */}
                    <div className="hidden md:flex items-center gap-3">
                        {token ? (
                            <button
                                onClick={handleLogout}
                                className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-text-dim hover:text-primary hover:bg-primary/10 transition-all group"
                                title="Logout"
                                aria-label="Logout"
                            >
                                <LogOut size={20} className="group-hover:translate-x-0.5 transition-transform" />
                            </button>
                        ) : (
                            <Link to="/login" className="btn-primary py-2 px-6 text-sm rounded-xl font-bold">
                                <span>Login</span>
                            </Link>
                        )}
                    </div>
                </div>

                {/* Mobile Admin/Logout Drawer */}
                {isMenuOpen && token && user && user.role === 'admin' && (
                    <div className="md:hidden glass mt-0.5 px-3 py-3 flex flex-col gap-1.5 bg-white/95 backdrop-blur-2xl border-black/5 shadow-2xl animate-in slide-in-from-top-2 duration-200 rounded-t-none">
                        <MobileNavLink
                            to="/admin"
                            active={location.pathname.startsWith('/admin')}
                            onClick={closeMenu}
                        >
                            Admin Panel
                        </MobileNavLink>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 px-4 min-h-[44px] rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-all mt-1 border border-red-100"
                        >
                            <LogOut size={18} />
                            Logout
                        </button>
                    </div>
                )}
            </nav>

            {/* Fixed One-Handed Bottom Navigation Bar on Mobile */}
            <nav
                aria-label="Mobile Navigation"
                className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/90 backdrop-blur-xl border-t border-black/10 shadow-[0_-8px_24px_rgba(17,31,53,0.08)] safe-bottom"
            >
                <div
                    className={`grid ${
                        mobileTabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
                    } max-w-lg mx-auto px-1 pt-1.5`}
                >
                    {mobileTabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <Link
                                key={tab.to}
                                to={tab.to}
                                onClick={closeMenu}
                                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-xl transition-colors ${
                                    tab.active
                                        ? 'text-primary bg-primary/10 font-bold'
                                        : 'text-text-dim hover:text-bg-navy font-medium'
                                }`}
                            >
                                <Icon size={19} strokeWidth={tab.active ? 2.4 : 2} />
                                <span className="text-[10px] leading-tight truncate max-w-full">{tab.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
};

const NavLink = ({ to, children, active }) => (
    <Link
        to={to}
        className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
            active ? 'text-primary bg-primary/10 shadow-inner' : 'text-text-dim hover:text-bg-navy hover:bg-black/5'
        }`}
    >
        {children}
    </Link>
);

const MobileNavLink = ({ to, children, active, onClick }) => (
    <Link
        to={to}
        onClick={onClick}
        className={`flex items-center px-4 min-h-[44px] rounded-xl text-sm font-bold transition-all duration-200 ${
            active ? 'text-primary bg-primary/10' : 'text-text-dim hover:text-bg-navy hover:bg-black/5'
        }`}
    >
        {children}
    </Link>
);

export default Navbar;
