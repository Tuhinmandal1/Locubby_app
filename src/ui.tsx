import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { daysText, daysUntil, level } from './logic';
import { buzz, spring } from './motion';
import { font, useTheme } from './theme';

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const t = useTheme();
  return <MaterialCommunityIcons name={name} size={size} color={color ?? t.ink} />;
}
export function Title({ children, size = 30 }: { children: React.ReactNode; size?: number }) {
  const t = useTheme();
  return <Text accessibilityRole="header" style={{ fontFamily: font.head, fontSize: size, lineHeight: size * 1.15, color: t.ink }}>{children}</Text>;
}
export function Body({ children, muted, bold, size = 15 }: { children: React.ReactNode; muted?: boolean; bold?: boolean; size?: number }) {
  const t = useTheme();
  return <Text style={{ fontFamily: bold ? font.bold : font.body, fontSize: size, lineHeight: size * 1.4, color: muted ? t.muted : t.ink }}>{children}</Text>;
}
export function Press({ children, onPress, label, style }: { children: React.ReactNode; onPress: () => void; label?: string; style?: StyleProp<ViewStyle> }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => spring(scale, v, { tension: 180 }).start();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onPressIn={() => { buzz(); to(0.96); }} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
export function Button({ title, onPress, kind = 'solid', icon }: { title: string; onPress: () => void; kind?: 'solid' | 'line' | 'danger'; icon?: IconName }) {
  const t = useTheme();
  const fg = kind === 'solid' ? t.bg : kind === 'danger' ? t.tomato : t.ink;
  return (
    <Press onPress={onPress} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48, paddingHorizontal: 18, borderRadius: 24, borderWidth: 2, borderColor: fg === t.bg ? t.ink : fg, backgroundColor: kind === 'solid' ? t.ink : 'transparent' }}>
      {icon && <Icon name={icon} size={19} color={fg} />}
      <Text style={{ fontFamily: font.bold, fontSize: 15, color: fg }}>{title}</Text>
    </Press>
  );
}
export function Chip({ title, on, onPress }: { title: string; on?: boolean; onPress: () => void }) {
  const t = useTheme();
  const pop = useRef(new Animated.Value(1)).current;
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current) { pop.setValue(0.82); spring(pop, 1, { friction: 3 }).start(); }
    was.current = on;
  }, [on, pop]);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={() => { buzz(); onPress(); }}>
      <Animated.View style={{ minHeight: 38, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, borderBottomWidth: 3, borderWidth: 1.5, borderColor: on ? '#38101b' : t.line, backgroundColor: on ? t.marigold : t.surface, transform: [{ scale: pop }] }}>
        <Text style={{ fontFamily: on ? font.bold : font.body, color: on ? '#38101b' : t.ink }}>{title}</Text>
      </Animated.View>
    </Pressable>
  );
}
export const Chips = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.surface, borderRadius: 16, padding: 14, gap: 8 }, style]}>{children}</View>;
}
export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Body bold size={14}>{label}</Body>
      <TextInput accessibilityLabel={label} placeholderTextColor={t.muted} {...props}
        style={{ fontFamily: font.body, fontSize: 16, color: t.ink, backgroundColor: t.surface, borderWidth: 1.5, borderColor: error ? t.tomato : t.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, minHeight: props.multiline ? 90 : 48, textAlignVertical: props.multiline ? 'top' : 'center' }} />
      {!!error && <Text style={{ color: t.tomato, fontFamily: font.bold }}>{error}</Text>}
    </View>
  );
}
export function DuePill({ due }: { due: string }) {
  const t = useTheme(); const n = daysUntil(due); const l = level(n);
  const bg = { green: t.olive, yellow: t.marigold, orange: t.tangerine, red: t.tomato }[l];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: font.bold, fontSize: 12.5, color: l === 'yellow' ? '#38101b' : t.onLevel }}>{daysText(n)}</Text>
    </View>
  );
}
export function Path({ parts }: { parts: string[] }) {
  return <Body muted size={13.5}>{parts.length ? parts.join('  ›  ') : 'No location yet'}</Body>;
}
export function Empty({ title, hint, action, onAction }: { title: string; hint: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ gap: 10, paddingVertical: 28, alignItems: 'flex-start' }}>
      <Title size={22}>{title}</Title>
      <Body muted>{hint}</Body>
      {action && onAction && <Button title={action} onPress={onAction} />}
    </View>
  );
}
export function Screen({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: footer ? 100 : 32 }}>{children}</ScrollView>
      {footer && <View style={{ position: 'absolute', right: 18, bottom: 14 }}>{footer}</View>}
    </View>
  );
}
/** Bottom sheet, used for pickers, prompts and confirmations. */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: '#00000066' }} onPress={onClose} />
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '78%' }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
          <Title size={21}>{title}</Title>
          {children}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
