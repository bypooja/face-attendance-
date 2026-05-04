/**
 * Sidebar.jsx - Main Navigation Sidebar Component
 * 
 * Provides the main navigation using Tailwind CSS for styling.
 * Features: Logo, navigation links, theme toggle, system status.
 * 
 * @module components/Sidebar
 */

import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    Calendar,
    Camera,
    Bell,
    Settings,
    Activity,
    UserMinus,
    Sun,
    Moon
} from 'lucide-react';

// Navigation menu items
const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/employees', icon: Users, label: 'Employees' },
    { path: '/attendance', icon: Calendar, label: 'Attendance' },
    { path: '/cameras', icon: Camera, label: 'Cameras' },
    { path: '/unknown', icon: UserMinus, label: 'Unknown' },
    { path: '/alerts', icon: Bell, label: 'Alerts' },
    { path: '/settings', icon: Settings, label: 'Settings' },
];

function Sidebar() {
    const location = useLocation();

    // Theme state - initialized from localStorage
    const [isDarkMode, setIsDarkMode] = useState(() => {
        const savedTheme = localStorage.getItem('theme');
        return savedTheme ? savedTheme === 'dark' : true;
    });

    // Apply theme changes to document
    useEffect(() => {
        const theme = isDarkMode ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [isDarkMode]);

    const toggleTheme = () => setIsDarkMode(prev => !prev);

    return (
        <aside
            className="fixed left-0 top-0 bottom-0 w-[280px] flex flex-col z-100 transition-transform duration-300 lg:translate-x-0 max-lg:-translate-x-full"
            style={{
                background: 'var(--color-card)',
                borderRight: '1px solid var(--color-border)',
                backdropFilter: 'blur(20px)'
            }}
        >
            {/* Header - Logo Section */}
            <div className="p-6" style={{ borderBottom: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3">
                    {/* Logo Icon */}
                    <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg"
                        style={{ background: 'var(--color-primary)' }}
                    >
                        <img src="/favicon.svg" alt="FaceTrack" className="w-6 h-6" />
                    </div>
                    {/* Logo Text */}
                    <div className="flex flex-col">
                        <span className="text-xl font-bold tracking-tight" style={{ color: 'var(--color-text)' }}>
                            FaceTrack
                        </span>
                        <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                            Attendance System
                        </span>
                    </div>
                </div>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 py-4 overflow-y-auto">
                <ul className="space-y-1 px-3">
                    {navItems.map(({ path, icon: Icon, label }) => {
                        const isActive = location.pathname === path;

                        return (
                            <li key={path}>
                                <NavLink
                                    to={path}
                                    className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-150 cursor-pointer"
                                    style={{
                                        background: isActive ? 'var(--color-primary)' : 'transparent',
                                        color: isActive ? '#FFFFFF' : 'var(--color-text-muted)',
                                        boxShadow: isActive ? '0 4px 15px rgba(157, 23, 77, 0.3)' : 'none',
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isActive) {
                                            e.currentTarget.style.background = 'var(--color-card-hover)';
                                            e.currentTarget.style.color = 'var(--color-text)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isActive) {
                                            e.currentTarget.style.background = 'transparent';
                                            e.currentTarget.style.color = 'var(--color-text-muted)';
                                        }
                                    }}
                                >
                                    <Icon size={20} />
                                    <span className="text-[15px]">{label}</span>
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* Footer - Status & Theme Toggle */}
            <div className="p-4" style={{ borderTop: '1px solid var(--color-border)' }}>
                <div className="flex items-center justify-between mb-3">
                    {/* System Status */}
                    <div className="flex items-center gap-2 text-sm" style={{ color: '#10b981' }}>
                        <Activity size={16} className="animate-pulse" />
                        <span>System Active</span>
                    </div>

                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        className="w-9 h-9 flex items-center justify-center rounded-lg transition-all duration-150 cursor-pointer hover:opacity-80"
                        style={{
                            background: 'var(--color-bg)',
                            border: '1px solid var(--color-border)',
                            color: 'var(--color-text-muted)',
                        }}
                        title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        aria-label="Toggle theme"
                    >
                        {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                </div>

                {/* Version */}
                <div className="text-center text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    v2.1.0
                </div>
            </div>
        </aside>
    );
}

export default Sidebar;
