import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        arabic: ["var(--font-ibm-arabic)", "Tahoma", "Arial", "sans-serif"],
        display: ["var(--font-amiri)", "Georgia", "serif"],
      },
      colors: {
        // Crisp white & soft teal-mist neutral surfaces harmonizing with the white ribbon logo
        sand: {
          50: "#F4FBFB",
          100: "#E8F4F5",
          200: "#D2E7E9",
          300: "#B1D4D8",
          400: "#85B7BD",
          500: "#5A939B",
        },
        // Official Rafeeqi teal scale sampled directly from the uploaded logo (#80CCCC -> #63B2B6 -> #267F8D)
        emeraldBrand: {
          50: "#EBF8F8",
          100: "#CDECEC",
          200: "#9ED9DA",
          300: "#80CCCC",
          500: "#3C99A4",
          600: "#267F8D",
          700: "#1D6976",
          800: "#14505B",
          900: "#0B353D",
        },
        // Luminous aqua highlight scale matched to the top-left glow of the logo
        gold: {
          100: "#E6F7F7",
          200: "#BCE6E6",
          300: "#80CCCC",
          400: "#63B2B6",
          500: "#267F8D",
          600: "#1B6673",
        },
        ink: {
          900: "#0D272C",
          700: "#24474E",
          600: "#395F66",
          500: "#52787F",
          400: "#799BA1",
        },
      },
      boxShadow: {
        soft: "0 8px 30px -12px rgba(38, 127, 141, 0.16)",
        orb: "0 16px 46px -10px rgba(38, 127, 141, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.42)",
        card: "0 2px 12px -2px rgba(13, 39, 44, 0.06)",
      },
      keyframes: {
        "orb-breathe": {
          "0%, 100%": { transform: "scale(1)", opacity: "0.85" },
          "50%": { transform: "scale(1.06)", opacity: "1" },
        },
        "ripple-out": {
          "0%": { transform: "scale(0.92)", opacity: "0.55" },
          "100%": { transform: "scale(1.55)", opacity: "0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "orb-breathe": "orb-breathe 3.4s ease-in-out infinite",
        "ripple-out": "ripple-out 2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
        "fade-up": "fade-up 0.26s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
