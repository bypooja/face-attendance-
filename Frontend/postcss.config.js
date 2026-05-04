/**
 * PostCSS Configuration
 * 
 * Configures PostCSS plugins for processing CSS files.
 * Required for Tailwind CSS to work properly.
 */

export default {
    plugins: {
        '@tailwindcss/postcss': {},
        autoprefixer: {},
    },
}
