/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#14213D",
          50: "#ECEEF3",
          100: "#D3D7E3",
          200: "#A2ACC4",
          300: "#7181A5",
          400: "#445882",
          500: "#1E3056",
          600: "#14213D",
          700: "#0F192E",
          800: "#0A111F",
          900: "#050810",
        },
        ivory: {
          DEFAULT: "#F4EDE0",
          50: "#FAF7F2",
          100: "#F4EDE0",
          200: "#EADDC6",
          300: "#DFCDAB",
          400: "#D4BC90",
          500: "#C9AC75",
          600: "#B89656",
          700: "#91763F",
          800: "#69552E",
          900: "#41351C",
        },
        coral: {
          DEFAULT: "#FF6B58",
          50: "#FFF2F0",
          100: "#FFE0DB",
          200: "#FFC2B8",
          300: "#FFA091",
          400: "#FF826F",
          500: "#FF6B58",
          600: "#FA442D",
          700: "#D6250E",
          800: "#A31C0B",
          900: "#701307",
        },
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(20, 33, 61, 0.08)",
        "glass-dark": "0 8px 32px 0 rgba(0, 0, 0, 0.35)",
        "coral-glow": "0 0 20px -3px rgba(255, 107, 88, 0.45)",
        "coral-glow-lg": "0 0 35px -5px rgba(255, 107, 88, 0.6)",
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "beacon": "beacon 2s cubic-bezier(0, 0, 0.2, 1) infinite",
      },
      keyframes: {
        beacon: {
          "0%": { transform: "scale(1)", opacity: "1" },
          "75%, 100%": { transform: "scale(2.2)", opacity: "0" },
        },
      },
    },
  },
  plugins: [],
};
