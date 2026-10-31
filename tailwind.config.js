/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: "#FF6B00",      // Primary Brand/Action: Vibrant Orange
                surface: "#F9FAFB",    // Global Background: Off-White
                card: "#FFFFFF",       // Containers/Cards: Pure White
                ink: "#1F2937",        // Text Primary: Charcoal
                muted: "#6B7280",      // Text Secondary: Slate
            },
        },
    },
    plugins: [],
};