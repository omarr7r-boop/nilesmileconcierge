/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./ar/**/*.html",
    "./gulf-landing.html"
  ],
  theme: {
    extend: {
      colors: {
        "nile-blue": "#4F6070",
        "nile-blue-dark": "#3A4855",
        "nile-beige": "#F6F3EE",
        "nile-gold": {
          DEFAULT: "#AE9164",
          light: "#C9A96E",
          bright: "#E8C88A"
        },
        "nile-ink": "#1A202C",
        "nile-muted": "#5A6877"
      },
      fontFamily: {
        sans: ["Montserrat", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "Georgia", "serif"],
        arabic: ["IBM Plex Sans Arabic", "Almarai", "sans-serif"]
      }
    }
  },
  plugins: []
};
