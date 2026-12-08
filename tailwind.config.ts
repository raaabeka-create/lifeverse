import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: { ink: "#17211d", moss: "#315c45", paper: "#f5f4ef", line: "#e4e5dc" },
    boxShadow: { soft: "0 12px 40px rgba(20,35,26,.07)" }
  } },
  plugins: []
};
export default config;
