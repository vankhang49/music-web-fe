/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  corePlugins: {
    preflight: false, // Disable default CSS
  },
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        card: "var(--card)",
        soft: "var(--soft)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        acc: "var(--acc)",
        "on-acc": "var(--on-acc)",
        "acc-text": "var(--acc-text)",
        up: "#14A86B",
        down: "#E0574A",
      },
      fontFamily: { sans: ['"Be Vietnam Pro"', "Segoe UI", "sans-serif"] },
      borderRadius: { card: "30px", frame: "36px" },
    },
  },
  plugins: [],
}
