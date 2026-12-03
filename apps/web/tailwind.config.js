/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Hind Siliguri", "Poppins", "Inter", "system-ui", "sans-serif"],
        sans: ["Hind Siliguri", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        navy: {
          950: "#070B14",
          925: "#090E1A",
          900: "#0B1120",
          850: "#0E1628",
          800: "#131F38",
          700: "#1C2C4E",
          600: "#27395F",
        },
        accent: {
          300: "rgb(var(--acc-300) / <alpha-value>)",
          400: "rgb(var(--acc-400) / <alpha-value>)",
          500: "rgb(var(--acc-500) / <alpha-value>)",
          600: "rgb(var(--acc-600) / <alpha-value>)",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(6,11,26,.06), 0 16px 40px -16px rgba(6,11,26,.22)",
        "card-dark": "0 1px 0 0 rgba(255,255,255,.04) inset, 0 20px 45px -18px rgba(0,0,0,.55)",
        glow: "0 0 0 1px rgba(99,102,241,.35), 0 12px 40px -8px rgba(99,102,241,.45)",
        "glow-lg": "0 0 60px -10px rgba(99,102,241,.55), 0 0 120px -20px rgba(139,92,246,.4)",
        lift: "0 12px 32px -12px rgba(6,11,26,.28)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(99,102,241,.45)" },
          "70%": { boxShadow: "0 0 0 14px rgba(99,102,241,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(99,102,241,0)" },
        },
        drift: {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(30px, -20px) scale(1.08)" },
        },
      },
      animation: {
        "fade-up": "fade-up .6s cubic-bezier(.22,.68,0,1) both",
        "fade-in": "fade-in .4s ease both",
        float: "float 6s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2.4s ease-out infinite",
        drift: "drift 14s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
