/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        mint: "#14b8a6",
        coral: "#f97316",
        paper: "#f8fafc"
      }
    }
  },
  plugins: []
};
