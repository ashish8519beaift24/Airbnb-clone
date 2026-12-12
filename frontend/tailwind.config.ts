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
      colors: {
        airbnb: {
          primary: "#FF385C",
          "primary-dark": "#E31C5F",
          "primary-deep": "#BD1E59",
          ink: "#222222",
          muted: "#717171",
          border: "#DDDDDD",
          "border-light": "#EBEBEB",
          surface: "#F7F7F7",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-jakarta)",
          "var(--font-inter)",
          "-apple-system",
          "BlinkMacSystemFont",
          "Roboto",
          "Helvetica Neue",
          "sans-serif",
        ],
      },
      boxShadow: {
        "airbnb-pill": "0 1px 2px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.05)",
        "airbnb-card": "0 6px 16px rgba(0,0,0,0.12)",
        "airbnb-floating": "0 2px 4px rgba(0,0,0,0.18)",
        "airbnb-modal": "0 8px 28px rgba(0,0,0,0.28)",
      },
      maxWidth: {
        airbnb: "1760px",
      },
    },
  },
  plugins: [],
};

export default config;
