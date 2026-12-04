import { StyleSheet, type TextStyle } from "react-native";
import { colors, radius, space } from "@akran/shared";

export { colors, radius, space };

export const font = {
  regular: "Inter_400Regular",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

/** Tipografi — stil rehberi ile birebir */
export const text = StyleSheet.create({
  display: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, color: colors.ink },
  title: { fontFamily: font.semibold, fontSize: 20, lineHeight: 26, color: colors.ink },
  bodyLg: { fontFamily: font.semibold, fontSize: 18, lineHeight: 26, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: colors.ink },
  bodyStrong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.ink },
  muted: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: colors.ink2 },
  mutedStrong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.ink2 },
  primary: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.primary },
  onSoft: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: colors.primaryText },
  onSoftStrong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24, color: colors.primaryText },
});

export const tStyle = (...s: (TextStyle | false | undefined)[]) => s.filter(Boolean) as TextStyle[];

export const layout = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space[5], paddingTop: space[5], paddingBottom: space[8] },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: space[4] },
  row: { flexDirection: "row", alignItems: "center" },
  gap2: { gap: space[2] },
  gap3: { gap: space[3] },
  gap4: { gap: space[4] },
  gap6: { gap: space[6] },
});
