import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        ink: {
          900: "#111827",
          800: "#1F2937",
          700: "#374151",
          600: "#4B5563",
          500: "#6B7280",
          400: "#9CA3AF",
          300: "#D1D5DB",
          200: "#E5E7EB",
          100: "#F3F4F6",
          50: "#F9FAFB",
        },
        brand: {
          green: "#16A34A",
          red: "#EF4444",
          gold: "#F59E0B",
          blue: "#2563EB",
          purple: "#7C3AED",
        },
        border: "#E5E7EB",
        background: "#FFFFFF",
        foreground: "#111827",
        muted: "#F3F4F6",
        "muted-foreground": "#6B7280",
      },
      borderRadius: {
        card: "14px",
        button: "10px",
        container: "20px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(17,24,39,0.04), 0 1px 3px rgba(17,24,39,0.06)",
        card: "0 2px 8px rgba(17,24,39,0.06)",
      },
    },
  },
  plugins: [],
};
export default config;
