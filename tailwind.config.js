/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{json}",
  ],
  theme: {
    extend: {
      colors: {
        brand: "#FF6B00",   // Primary Brand/Action: Vibrant Orange (CTAs & Active States Only)
        surface: "#F8FAFC", // Global Background: Cool Alabaster Slate
        card: "#FFFFFF",    // Containers/Cards: Pure White
        ink: "#0F172A",     // Text Primary: Deep Slate-900
        muted: "#475569",   // Text Secondary: WCAG AA Compliant Slate-600
        border: "#E2E8F0",  // Structural Border: Slate-200
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-mukta)', 'system-ui', 'sans-serif'],
        devanagari: ['var(--font-mukta)', 'sans-serif'],
      },
      screens: {
        xs: '360px', // Explicit breakpoint for compact Android viewports
      },
    },
  },
  plugins: [],
};