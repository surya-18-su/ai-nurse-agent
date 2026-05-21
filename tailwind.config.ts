import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        void: "var(--bg-void)",
        surface: "var(--bg-surface)",
        elevated: "var(--bg-elevated)",
        accent: {
          primary: "var(--accent-primary)",
          secondary: "var(--accent-secondary)",
        },
        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
        },
        border: "var(--border)",
      },
      fontFamily: {
        display: ["var(--font-syncopate)", "sans-serif"],
        body: ["var(--font-dm-mono)", "monospace"],
        data: ["var(--font-orbitron)", "sans-serif"],
      },
      backgroundImage: {
        'blueprint-grid': 'url("/grid.svg")',
      },
    },
  },
  plugins: [
    function ({ addUtilities }: any) {
      addUtilities({
        '.glow-orange': {
          boxShadow: 'var(--glow)',
        },
        '.surface-elevated': {
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--accent-primary)',
        },
        '.text-spec': {
          fontFamily: 'var(--font-orbitron)',
          color: 'var(--text-primary)',
          letterSpacing: '0.05em',
        },
      });
    },
  ],
};
export default config;
