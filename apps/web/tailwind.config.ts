import type { Config } from "tailwindcss";
import { colors, radius } from "@akran/shared";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: colors.primary, dark: colors.primaryDark, soft: colors.primarySoft, text: colors.primaryText },
        accent: { DEFAULT: colors.accent, soft: colors.accentSoft },
        ink: { DEFAULT: colors.ink, 2: colors.ink2 },
        bg: colors.bg,
        surface: colors.surface,
        line: colors.line,
        field: colors.fieldBorder,
        placeholder: colors.placeholder,
      },
      borderRadius: { sm: `${radius.sm}px`, md: `${radius.md}px`, lg: `${radius.lg}px`, pill: `${radius.pill}px` },
      fontFamily: { sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"] },
      fontSize: {
        display: ["28px", { lineHeight: "34px", fontWeight: "700" }],
        title: ["20px", { lineHeight: "26px", fontWeight: "600" }],
        "body-lg": ["18px", { lineHeight: "26px", fontWeight: "600" }],
        body: ["16px", { lineHeight: "24px" }],
      },
      boxShadow: { fab: "0 6px 16px rgba(27,43,47,0.18)" },
    },
  },
  plugins: [],
} satisfies Config;
