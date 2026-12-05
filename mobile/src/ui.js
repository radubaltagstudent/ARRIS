import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R, CONTROL_H } from './theme';
import { F } from './fonts';

// Stiluri de text (design system FillTrack). În React Native grosimea se alege prin font, nu prin fontWeight.
export const TS = {
  titleXl: { fontFamily: F.semibold, fontSize: 32, lineHeight: 38, letterSpacing: -0.5, color: C.text },
  titleLg: { fontFamily: F.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3, color: C.text },
  titleMd: { fontFamily: F.bold, fontSize: 20, lineHeight: 26, color: C.text },
  titleSm: { fontFamily: F.semibold, fontSize: 17, lineHeight: 22, color: C.text },
  subtitle: { fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: C.muted },
  input: { fontFamily: F.regular, fontSize: 17, color: C.text },
  body: { fontFamily: F.regular, fontSize: 15, lineHeight: 22, color: C.text },
  label: { fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: C.muted },
  small: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: C.muted },
  chip: { fontFamily: F.semibold, fontSize: 12, lineHeight: 16 },
  micro: { fontFamily: F.medium, fontSize: 10, lineHeight: 14, color: C.muted },
  button: { fontFamily: F.semibold, fontSize: 17, lineHeight: 22 },
  link: { fontFamily: F.semibold, fontSize: 15, lineHeight: 22, color: C.accent },
};

const BTN = {
  primary: { bg: C.btn, fg: C.btnText },
  accent: { bg: C.accent, fg: C.onAccent },
  danger: { bg: C.danger, fg: C.onSignal },
  ghost: { bg: 'transparent', fg: C.text, border: C.muted },
};

export function Btn({ title, onPress, kind = 'primary', disabled, loading, style, icon }) {
  const k = BTN[kind] || BTN.primary;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      style={[
        {
          minHeight: CONTROL_H, borderRadius: R.lg, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center',
          flexDirection: 'row', paddingHorizontal: 16, marginBottom: 10, opacity: disabled ? 0.4 : 1,
          borderWidth: k.border ? 1.5 : 0, borderColor: k.border || 'transparent',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={k.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={k.fg} style={{ marginRight: 8 }} /> : null}
          <Text style={[TS.button, { color: k.fg, textAlign: 'center' }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// Acțiune text: „← Înapoi”, „Sincronizează”, „Deconectare”
export function Link({ title, onPress, muted, disabled, style, icon }) {
  const color = muted ? C.muted : C.accent;
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={[{ flexDirection: 'row', alignItems: 'center', opacity: disabled ? 0.4 : 1 }, style]}>
      {icon ? <Ionicons name={icon} size={18} color={color} style={{ marginRight: 4 }} /> : null}
      <Text style={[TS.link, { color }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export const BackLink = ({ title, onPress }) => <Link title={title} icon="chevron-back" onPress={onPress} style={{ marginBottom: 12, alignSelf: 'flex-start' }} />;

export function Card({ children, style }) {
  return (
    <View style={[{ backgroundColor: C.surface, borderRadius: R.xl, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.line }, style]}>
      {children}
    </View>
  );
}

// Chip plin = status (fundal în culoarea statusului, text închis). Chip contur = atribut.
export function Chip({ text, color = C.muted, filled, dot }) {
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill,
        borderWidth: 1, borderColor: filled ? color : color, backgroundColor: filled ? color : 'transparent', marginRight: 6, marginBottom: 6,
      }}
    >
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color, marginRight: 6 }} /> : null}
      <Text style={[TS.chip, { color: filled ? C.onSignal : color }]}>{text}</Text>
    </View>
  );
}

// Mesaj de stare în pagină (înlocuiește cardurile cu fundal pastel)
const NOTICE_ICON = { ok: 'checkmark-circle-outline', warn: 'warning-outline', danger: 'alert-circle-outline', info: 'sync-outline' };
export function Notice({ kind = 'ok', title, text, children, style }) {
  const color = C[kind] || C.ok;
  return (
    <Card style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Ionicons name={NOTICE_ICON[kind] || NOTICE_ICON.ok} size={20} color={color} style={{ marginRight: 10, marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Text style={[TS.titleSm, { fontSize: 15, color }]}>{title}</Text>
          {text ? <Text style={[TS.small, { marginTop: 2 }]}>{text}</Text> : null}
        </View>
      </View>
      {children ? <View style={{ marginTop: 12 }}>{children}</View> : null}
    </Card>
  );
}

// Câmp în stilul login-ului: etichetă, apoi o linie (nu cutie). Albastru (accent) la focus.
export function Field({ label, icon, right, error, style, inputStyle, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ marginBottom: 22 }, style]}>
      {label ? <Text style={[TS.label, { marginBottom: 6, color: focus ? C.accent : C.muted }]}>{label}</Text> : null}
      <View
        style={{
          flexDirection: 'row', alignItems: 'center',
          borderBottomWidth: focus ? 2 : 1, borderBottomColor: error ? C.danger : focus ? C.accent : C.line,
          paddingBottom: focus ? 0 : 1,
        }}
      >
        {icon ? <Ionicons name={icon} size={18} color={focus ? C.accent : C.hint} style={{ marginRight: 10 }} /> : null}
        <TextInput
          placeholderTextColor={C.hint}
          selectionColor={C.accent}
          cursorColor={C.accent}
          {...props}
          onFocus={(e) => { setFocus(true); props.onFocus && props.onFocus(e); }}
          onBlur={(e) => { setFocus(false); props.onBlur && props.onBlur(e); }}
          style={[TS.input, { flex: 1, paddingVertical: 10 }, inputStyle]}
        />
        {right}
      </View>
      {error ? <Text style={[TS.small, { color: C.danger, fontSize: 14, marginTop: 6 }]}>{error}</Text> : null}
    </View>
  );
}

// Zonă de text pe mai multe rânduri (notițe, dictare)
export function Area({ style, minHeight = 70, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      multiline
      placeholderTextColor={C.hint}
      selectionColor={C.accent}
      cursorColor={C.accent}
      textAlignVertical="top"
      {...props}
      onFocus={(e) => { setFocus(true); props.onFocus && props.onFocus(e); }}
      onBlur={(e) => { setFocus(false); props.onBlur && props.onBlur(e); }}
      style={[
        TS.input,
        {
          fontSize: 16, backgroundColor: C.surface, borderRadius: R.md, minHeight, marginBottom: 12,
          borderWidth: focus ? 2 : 1, borderColor: focus ? C.accent : C.line, padding: focus ? 11 : 12,
        },
        style,
      ]}
    />
  );
}

export const H = ({ children, style }) => <Text style={[TS.titleMd, { marginBottom: 10 }, style]}>{children}</Text>;
export const P = ({ children, style }) => <Text style={[TS.body, { marginBottom: 4 }, style]}>{children}</Text>;
export const Small = ({ children, style }) => <Text style={[TS.small, style]}>{children}</Text>;
