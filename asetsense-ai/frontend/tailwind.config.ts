import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff6ff",
          600: "#1e4e79",
          700: "#163b5c",
          800: "#0f2940",
        },
      },
    },
  },
  plugins: [],
};
export default config;
