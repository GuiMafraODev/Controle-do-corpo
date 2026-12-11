import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const C = {
  bg: '#FFF8F0',
  card: '#FFFFFF',
  ink: '#2B2238',
  muted: '#7A6F86',
  line: '#EFE6DA',
  primary: '#6C4BD8',
  primarySoft: '#ECE6FF',
  green: '#2FA36B',
  greenSoft: '#DFF5E9',
  orange: '#F08A24',
  orangeSoft: '#FFEBD6',
  red: '#D64545',
  redSoft: '#FDE4E4',
  blue: '#2D8CDB',
  blueSoft: '#DDEFFF',
  protein: '#E0567A',
  carbs: '#F0A928',
  fat: '#4BA3C7',
};

export const R = 18;

export function Screen({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  const inner = [{ padding: 16, paddingBottom: 32 + insets.bottom, gap: 14, maxWidth: 720, width: '100%' as const, alignSelf: 'center' as const }, style];
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: C.bg }, inner]}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={inner} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'primary' | 'green' | 'orange' | 'red' | 'blue' }) {
  const bg = tone ? { primary: C.primarySoft, green: C.greenSoft, orange: C.orangeSoft, red: C.redSoft, blue: C.blueSoft }[tone] : C.card;
  return <View style={[s.card, { backgroundColor: bg }, style]}>{children}</View>;
}

export const H1 = ({ children }: { children: ReactNode }) => <Text style={s.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const P = ({ children, muted, small, style }: { children: ReactNode; muted?: boolean; small?: boolean; style?: object }) => (
  <Text style={[s.p, muted && { color: C.muted }, small && { fontSize: 13 }, style]}>{children}</Text>
);

export function Row({ children, gap = 8, wrap, style }: { children: ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger' | 'soft';
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: C.primary, ghost: 'transparent', danger: C.red, soft: C.primarySoft }[kind];
  const fg = kind === 'primary' || kind === 'danger' ? '#fff' : C.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && { paddingVertical: 8, paddingHorizontal: 12 },
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1, borderWidth: kind === 'ghost' ? 1.5 : 0, borderColor: C.primary },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }, small && { fontSize: 14 }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  hint,
  suffix,
  ...props
}: TextInputProps & { label: string; error?: string; hint?: string; suffix?: string }) {
  return (
    <View style={{ gap: 4, flex: 1, minWidth: 130 }}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.inputWrap, error ? { borderColor: C.red } : null]}>
        <TextInput placeholderTextColor="#B3A9BE" style={s.input} {...props} />
        {suffix ? <Text style={{ color: C.muted, paddingRight: 10 }}>{suffix}</Text> : null}
      </View>
      {error ? <Text style={s.err}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.seg}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, on && s.segOn]} accessibilityState={{ selected: on }}>
            <Text style={[s.segText, on && { color: '#fff' }]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, on, onPress, tone }: { label: string; on?: boolean; onPress?: () => void; tone?: 'red' }) {
  const onBg = tone === 'red' ? C.red : C.primary;
  return (
    <Pressable onPress={onPress} style={[s.chip, on && { backgroundColor: onBg, borderColor: onBg }]}>
      <Text style={{ color: on ? '#fff' : C.ink, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Bar({ value, max, color, label, right }: { value: number; max: number; color: string; label?: string; right?: string }) {
  const p = max > 0 ? Math.min(1, value / max) : 0;
  const over = max > 0 && value > max * 1.05;
  return (
    <View style={{ gap: 4 }}>
      {label ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.label}>{label}</Text>
          <Text style={[s.hint, over && { color: C.red }]}>{right}</Text>
        </Row>
      ) : null}
      <View style={s.barBg}>
        <View style={[s.barFg, { width: `${p * 100}%`, backgroundColor: over ? C.red : color }]} />
      </View>
    </View>
  );
}

export const ErrorBox = ({ message }: { message?: string }) =>
  message ? (
    <Card tone="red">
      <Text style={{ color: C.red, fontWeight: '600' }}>⚠️ {message}</Text>
    </Card>
  ) : null;

export const Loading = ({ label }: { label?: string }) => (
  <View style={{ padding: 24, alignItems: 'center', gap: 10 }}>
    <ActivityIndicator color={C.primary} size="large" />
    {label ? <P muted>{label}</P> : null}
  </View>
);

export const Empty = ({ emoji, text }: { emoji: string; text: string }) => (
  <View style={{ alignItems: 'center', padding: 24, gap: 8 }}>
    <Text style={{ fontSize: 40 }}>{emoji}</Text>
    <P muted style={{ textAlign: 'center' }}>
      {text}
    </P>
  </View>
);

export const MacroLine = ({ kcal, p, c, f }: { kcal: number; p: number; c: number; f: number }) => (
  <Text style={{ color: C.muted, fontSize: 13 }}>
    <Text style={{ color: C.ink, fontWeight: '700' }}>{Math.round(kcal)} kcal</Text>
    {'  ·  '}
    <Text style={{ color: C.protein }}>P {Math.round(p)} g</Text>
    {'  ·  '}
    <Text style={{ color: C.carbs }}>C {Math.round(c)} g</Text>
    {'  ·  '}
    <Text style={{ color: C.fat }}>G {Math.round(f)} g</Text>
  </Text>
);

const s = StyleSheet.create({
  card: { borderRadius: R, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line },
  h1: { fontSize: 26, fontWeight: '800', color: C.ink },
  h2: { fontSize: 18, fontWeight: '700', color: C.ink },
  p: { fontSize: 15, color: C.ink, lineHeight: 21 },
  btn: { borderRadius: 14, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: C.muted },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.line, borderRadius: 12 },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: C.ink, minWidth: 0 },
  err: { color: C.red, fontSize: 12 },
  hint: { color: C.muted, fontSize: 12 },
  seg: { flexDirection: 'row', backgroundColor: C.primarySoft, borderRadius: 12, padding: 3 },
  segItem: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10, paddingHorizontal: 4 },
  segOn: { backgroundColor: C.primary },
  segText: { color: C.primary, fontWeight: '600', fontSize: 13 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff' },
  barBg: { height: 10, backgroundColor: '#F1EBE3', borderRadius: 99, overflow: 'hidden' },
  barFg: { height: '100%', borderRadius: 99 },
});
