// postcss.config.mjs
const config = {
  plugins: {
    // v4 uses @tailwindcss/postcss, NOT the old "tailwindcss" plugin
    "@tailwindcss/postcss": {},
  },
};

export default config;