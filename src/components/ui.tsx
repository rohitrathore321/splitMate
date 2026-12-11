import React, { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

export const palette = {
  canvas: '#F5F6EF',
  white: '#FFFFFF',
  ink: '#182820',
  muted: '#54655C',
  dark: '#183B2C',
  accent: '#225C43',
  lime: '#D6EE9B',
  line: '#DDE5DA',
  red: '#9A372F',
  soft: '#E8EFE5',
};

export function Page({ children }: React.PropsWithChildren) {
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  );
}

export function Heading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Section({ children }: React.PropsWithChildren) {
  return (
    <Text accessibilityRole="header" style={styles.section}>
      {children}
    </Text>
  );
}

export function Note({ children }: React.PropsWithChildren) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

export function Card({ children }: React.PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export function Row({
  title,
  detail,
  value,
  onPress,
}: {
  title: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
}) {
  const content = (
    <>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail ? <Text style={styles.subtitle}>{detail}</Text> : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {onPress ? <Text style={styles.chevron}>›</Text> : null}
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.row}>{content}</View>
  );
}

export function Button({
  label,
  onPress,
  secondary,
  disabled,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function Choices<T extends string | number>({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: { value: T; label: string }[];
  selected: T[];
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {values.map(item => {
          const active = selected.includes(item.value);
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(item.value)}
              style={[styles.choice, active && styles.choiceActive]}
            >
              <Text style={styles.choiceText}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function FormActions({
  label = 'Save',
  onSubmit,
}: {
  label?: string;
  onSubmit: () => Promise<void>;
}) {
  const active = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    if (active.current) return;
    active.current = true;
    setPending(true);
    setError('');
    try {
      await onSubmit();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to save. Try again.',
      );
    } finally {
      active.current = false;
      setPending(false);
    }
  }
  return (
    <View style={styles.field}>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Button
        label={pending ? 'Saving…' : label}
        disabled={pending}
        onPress={submit}
      />
    </View>
  );
}

export function required(value: string, label: string) {
  if (!value.trim()) throw new Error('Enter ' + label + '.');
  return value.trim();
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.canvas },
  content: { padding: 20, paddingBottom: 36, gap: 16 },
  heading: { gap: 5, marginBottom: 4 },
  title: {
    color: palette.ink,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1.4,
  },
  subtitle: { color: palette.muted, fontSize: 14, lineHeight: 20 },
  section: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 5,
  },
  card: {
    backgroundColor: palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 14,
    gap: 9,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
    minHeight: 45,
  },
  rowBody: { flex: 1, gap: 3 },
  rowTitle: { color: palette.ink, fontSize: 16, fontWeight: '700' },
  rowValue: {
    color: palette.accent,
    fontSize: 15,
    fontWeight: '800',
    maxWidth: '43%',
    textAlign: 'right',
  },
  chevron: { color: palette.muted, fontSize: 23 },
  button: {
    backgroundColor: palette.dark,
    borderRadius: 15,
    minHeight: 48,
    paddingHorizontal: 15,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: palette.white,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  secondary: {
    backgroundColor: palette.soft,
    borderWidth: 1,
    borderColor: palette.line,
  },
  secondaryText: { color: palette.dark },
  dimmed: { opacity: 0.65 },
  field: { gap: 7 },
  label: { color: palette.ink, fontSize: 14, fontWeight: '700' },
  input: {
    backgroundColor: palette.white,
    color: palette.ink,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 13,
    padding: 13,
    minHeight: 48,
    fontSize: 16,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
  },
  choiceActive: { backgroundColor: palette.lime, borderColor: palette.accent },
  choiceText: { color: palette.ink, fontWeight: '700' },
  error: { color: palette.red, fontSize: 14 },
});
