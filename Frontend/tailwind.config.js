/**
 * Tailwind CSS Configuration
 * 
 * This file configures Tailwind CSS for the Face Attendance System.
 * Includes custom colors, fonts, and theme extensions.
 */

/** @type {import('tailwindcss').Config} */
export default {
    // Files to scan for Tailwind classes
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],

    // Enable dark mode via class strategy (data-theme attribute)
    darkMode: ['class', '[data-theme="dark"]'],

    theme: {
        extend: {
            // Custom Colors - Brand Palette
            colors: {
                // Primary - Deep Pink/Magenta
                primary: {
                    50: '#FDF2F8',
                    100: '#FCE7F3',
                    200: '#FBCFE8',
                    300: '#F9A8D4',
                    400: '#F472B6',
                    500: '#9D174D',  // Main brand color
                    600: '#831843',  // Hover
                    700: '#500724',  // Active
                    800: '#3D0518',
                    900: '#2A0410',
                },

                // Rose - Light pink tones
                rose: {
                    50: '#FFF1F2',
                    100: '#FFE4E6',
                    200: '#FECDD3',
                    300: '#FDA4AF',
                    400: '#FB7185',
                    500: '#F43F5E',
                },

                // Status Colors
                success: '#059669',
                warning: '#D97706',
                danger: '#DC2626',
                info: '#0891B2',

                // Background Colors
                dark: {
                    DEFAULT: '#0F0F1A',
                    card: 'rgba(30, 30, 50, 0.8)',
                    hover: 'rgba(40, 40, 65, 0.9)',
                },
            },

            // Custom Font Family
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
            },

            // Custom Border Radius
            borderRadius: {
                'xl': '1rem',
                '2xl': '1.5rem',
            },

            // Custom Shadows
            boxShadow: {
                'glow': '0 0 20px rgba(157, 23, 77, 0.2)',
                'glow-lg': '0 0 30px rgba(157, 23, 77, 0.3)',
                'card': '0 4px 6px rgba(131, 24, 67, 0.1)',
                'card-hover': '0 10px 15px rgba(131, 24, 67, 0.15)',
            },

            // Custom Animations
            animation: {
                'fade-in': 'fadeIn 0.3s ease-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'pulse-slow': 'pulse 2s ease-in-out infinite',
                'spin-slow': 'spin 2s linear infinite',
            },

            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                slideUp: {
                    '0%': { opacity: '0', transform: 'translateY(20px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
            },

            // Custom Spacing
            spacing: {
                '18': '4.5rem',
                '88': '22rem',
                '128': '32rem',
            },

            // Custom Z-Index
            zIndex: {
                '60': '60',
                '70': '70',
                '80': '80',
                '90': '90',
                '100': '100',
            },
        },
    },

    plugins: [],
}
