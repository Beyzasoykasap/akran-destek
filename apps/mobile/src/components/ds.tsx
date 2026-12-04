import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type TextInputProps, type ViewStyle } from "react-native";
import { AlertCircle, Check, Lock, type LucideIcon } from "lucide-react-native";
import { colors, font, radius, space, text } from "@/lib/theme";

// ---------- Buton ----------
export function Btn({
  title,
  variant = "primary",
  loading,
  icon: Icon,
  disabled,
  style,
  ...props
}: PressableProps & { title: string; variant?: "primary" | "secondary" | "ghost"; loading?: boolean; icon?: LucideIcon; style?: ViewStyle }) {
  const isDisabled = disabled || loading;
  const bg = variant === "primary" ? (isDisabled ? colors.line : loading ? colors.primaryDark : colors.primary) : variant === "secondary" ? colors.surface : "transparent";
  const fg = variant === "primary" ? (isDisabled && !loading ? colors.ink2 : "#fff") : isDisabled ? colors.ink2 : colors.primary;
  return (
    <Pressable
      disabled={isDisabled}
      style={({ pressed }) => [
        s.btn,
        variant === "secondary" && s.btnSecondary,
        variant === "ghost" && s.btnGhost,
        { backgroundColor: pressed && variant === "primary" && !isDisabled ? colors.primaryDark : bg, opacity: isDisabled && variant !== "primary" ? 0.5 : 1 },
        variant === "secondary" && isDisabled && { borderColor: colors.line },
        style,
      ]}
      {...props}
    >
      {loading ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={20} color={fg} strokeWidth={2} /> : null}
      <Text style={[text.bodyStrong, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

// ---------- Kart ----------
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function IconBox({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View style={s.iconBox}>
      <Icon size={24} color={colors.primary} strokeWidth={2} />
    </View>
  );
}

// ---------- İlerleme ----------
export function Progress({ value, total, label }: { value: number; total: number; label?: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <View style={[s.row, { gap: space[3] }]}>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={text.muted}>{label ?? `${value}/${total}`}</Text>
    </View>
  );
}

export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <View style={[s.row, { gap: space[3] }]}>
      <View style={{ flex: 1, flexDirection: "row", gap: space[2] }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[s.step, { backgroundColor: i < step ? colors.primary : colors.line }]} />
        ))}
      </View>
      <Text style={text.bodyStrong}>
        {step}/{total}
      </Text>
    </View>
  );
}

// ---------- Seçenek kartı ----------
export function OptionCard({ selected, title, description, onPress, disabled }: { selected: boolean; title: string; description?: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.option, selected ? s.optionSelected : pressed && { backgroundColor: colors.bg }, disabled && { opacity: 0.5 }]}
    >
      <View style={[s.radio, selected && s.radioSelected]}>{selected && <Check size={16} color="#fff" strokeWidth={3} />}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={text.bodyLg}>{title}</Text>
        {description ? <Text style={text.muted}>{description}</Text> : null}
      </View>
    </Pressable>
  );
}

/** Senaryo seçeneği: başlık + sağ ok */
export function ChoiceRow({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.choice, pressed && { backgroundColor: colors.bg }]}>
      <Text style={[text.bodyStrong, { flex: 1 }]}>{title}</Text>
      <Text style={[text.bodyStrong, { fontSize: 20 }]}>›</Text>
    </Pressable>
  );
}

// ---------- Input ----------
export function Input(props: TextInputProps & { error?: boolean }) {
  return <TextInput placeholderTextColor={colors.placeholder} {...props} style={[s.input, props.multiline && s.textarea, props.error && s.inputError, props.style]} />;
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space[2] }}>
      <Text style={text.bodyStrong}>{label}</Text>
      {children}
      {error ? (
        <View style={[s.row, { gap: 6 }]}>
          <AlertCircle size={16} color={colors.ink} />
          <Text style={text.body}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={text.muted}>{hint}</Text>
      ) : null}
    </View>
  );
}

// ---------- Bilgi şeridi / uyarı ----------
export function InfoStrip({ title, sub, icon: Icon = Lock }: { title: string; sub?: string; icon?: LucideIcon }) {
  return (
    <View style={s.info}>
      <Icon size={20} color={colors.primaryText} strokeWidth={2} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={text.onSoftStrong}>{title}</Text>
        {sub ? <Text style={text.onSoft}>{sub}</Text> : null}
      </View>
    </View>
  );
}

export function WarnPanel({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={s.warn}>
      <AlertCircle size={20} color={colors.ink} strokeWidth={2} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={text.bodyStrong}>{title}</Text>
        {sub ? <Text style={text.body}>{sub}</Text> : null}
      </View>
    </View>
  );
}

// ---------- Boş durum ----------
export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return (
    <View style={[s.card, { borderRadius: radius.lg, alignItems: "center", gap: space[4], paddingVertical: space[8] }]}>
      <View style={s.bigCircle}>
        <Icon size={36} color={colors.primary} strokeWidth={2} />
      </View>
      <View style={{ gap: 4, alignItems: "center" }}>
        <Text style={text.title}>{title}</Text>
        <Text style={[text.muted, { textAlign: "center" }]}>{description}</Text>
      </View>
      {action}
    </View>
  );
}

export function BigCircle({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View style={s.bigCircle}>
      <Icon size={36} color={colors.primary} strokeWidth={2.5} />
    </View>
  );
}

export function Skeleton({ height = 24, width = "100%", style }: { height?: number; width?: number | `${number}%`; style?: ViewStyle }) {
  return <View style={[{ height, width, backgroundColor: colors.line, borderRadius: radius.sm }, style]} />;
}

export function Chip({ children }: { children: string }) {
  return (
    <View style={s.chip}>
      <Text style={text.onSoftStrong}>{children}</Text>
    </View>
  );
}

export function Pill({ children, done }: { children: string; done?: boolean }) {
  return (
    <View style={[s.pill, done ? { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft } : { borderColor: colors.primary }]}>
      {done && <Check size={14} color={colors.primaryText} strokeWidth={2.5} />}
      <Text style={[{ fontFamily: font.regular, fontSize: 14, lineHeight: 18 }, { color: done ? colors.primaryText : colors.primary }]}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  btn: { height: 56, borderRadius: radius.md, paddingHorizontal: space[5], flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space[2] },
  btnSecondary: { borderWidth: 2, borderColor: colors.primary },
  btnGhost: { height: 48 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: space[4] },
  iconBox: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  track: { flex: 1, height: 8, borderRadius: radius.pill, backgroundColor: colors.line, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.primary },
  step: { flex: 1, height: 8, borderRadius: radius.pill },
  option: { minHeight: 88, flexDirection: "row", gap: space[3], alignItems: "flex-start", padding: space[4], borderRadius: radius.md, borderWidth: 2, borderColor: colors.fieldBorder, backgroundColor: colors.surface },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  radio: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.fieldBorder, alignItems: "center", justifyContent: "center", marginTop: 2 },
  radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  choice: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.md, borderWidth: 2, borderColor: colors.fieldBorder, backgroundColor: colors.surface },
  input: { height: 56, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.fieldBorder, backgroundColor: colors.surface, paddingHorizontal: space[4], fontFamily: font.regular, fontSize: 16, color: colors.ink },
  textarea: { height: undefined, minHeight: 140, paddingVertical: space[3], textAlignVertical: "top" },
  inputError: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  info: { flexDirection: "row", gap: space[3], padding: space[4], borderRadius: radius.md, backgroundColor: colors.primarySoft },
  warn: { flexDirection: "row", gap: space[3], padding: space[4], borderRadius: radius.md, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.accentSoft },
  bigCircle: { width: 80, height: 80, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  chip: { alignSelf: "flex-start", height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: colors.primarySoft, justifyContent: "center" },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1 },
});
