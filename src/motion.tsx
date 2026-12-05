// The app's movement: everything borrows from a real storeroom (drawers, tags, boxes, stamps).
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, Platform, StyleProp, Text, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { font, useTheme } from './theme';

const native = Platform.OS !== 'web';
let reduced = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduced = v; });
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduced = v; });

export const buzz = (strong = false) => {
  if (native) Haptics.impactAsync(strong ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
export const spring = (v: Animated.Value, toValue: number, extra: Partial<Animated.SpringAnimationConfig> = {}) =>
  reduced ? Animated.timing(v, { toValue, duration: 0, useNativeDriver: native })
    : Animated.spring(v, { toValue, friction: 7, tension: 70, useNativeDriver: native, ...extra });
export const timing = (v: Animated.Value, toValue: number, duration: number, delay = 0) =>
  Animated.timing(v, { toValue, duration: reduced ? 0 : duration, delay: reduced ? 0 : delay, easing: Easing.out(Easing.cubic), useNativeDriver: native });

/** A value that springs from 0 to 1 when the component appears. */
export function useArrive(delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.sequence([Animated.delay(reduced ? 0 : delay), spring(v, 1)]).start(); }, [v, delay]);
  return v;
}

/** Slides content into place. Used for screen changes and for lists that fill one row at a time. */
export function Enter({ children, index = 0, x = 0, y = 18, style }: { children: React.ReactNode; index?: number; x?: number; y?: number; style?: StyleProp<ViewStyle> }) {
  const v = useArrive(Math.min(index, 8) * 55);
  return (
    <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
      transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [x, 0] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** A luggage tag on a string. It swings when it appears and whenever `nudge` changes. */
export function Hang({ children, color, index = 0, nudge }: { children: React.ReactNode; color: string; index?: number; nudge?: unknown }) {
  const t = useTheme();
  const swing = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    swing.setValue(index % 2 ? -1 : 1);
    spring(swing, 0, { friction: 2.2, tension: 40, delay: Math.min(index, 8) * 60 }).start();
  }, [swing, index, nudge]);
  return (
    <Animated.View style={{ transformOrigin: 'top left', transform: [{ rotate: swing.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) }] }}>
      <View style={{ width: 2, height: 10, marginLeft: 21, backgroundColor: t.muted }} />
      <View style={{ flexDirection: 'row', backgroundColor: t.surface, borderTopLeftRadius: 26, borderBottomLeftRadius: 26, borderTopRightRadius: 8, borderBottomRightRadius: 8, overflow: 'hidden', borderWidth: 1.5, borderColor: t.line }}>
        <View style={{ width: 42, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: t.bg, borderWidth: 2, borderColor: '#38101b' }} />
        </View>
        <View style={{ flex: 1, padding: 12, gap: 4 }}>{children}</View>
      </View>
    </Animated.View>
  );
}

/** The storage box. `closed` swings the lid; `fill` stacks that many slips inside. */
export function Box({ closed, fill = 0, size = 1 }: { closed: boolean; fill?: number; size?: number }) {
  const t = useTheme();
  const lid = useRef(new Animated.Value(0)).current;
  useEffect(() => { spring(lid, closed ? 1 : 0, { friction: 5 }).start(); }, [closed, lid]);
  return (
    <View style={{ width: 180 * size, height: 150 * size, alignSelf: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', bottom: 80 * size, left: 24 * size, right: 24 * size, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 * size }}>
        {Array.from({ length: fill }, (_, i) => <Slip key={i} i={i} size={size} />)}
      </View>
      <Animated.View style={{ height: 24 * size, borderRadius: 7, backgroundColor: t.marigold, zIndex: 2, transformOrigin: 'left bottom',
        transform: [{ translateY: lid.interpolate({ inputRange: [0, 1], outputRange: [-34 * size, 0] }) }, { rotate: lid.interpolate({ inputRange: [0, 1], outputRange: ['-17deg', '0deg'] }) }] }} />
      <View style={{ height: 86 * size, marginHorizontal: 7 * size, backgroundColor: '#9d2b2f', borderBottomLeftRadius: 12, borderBottomRightRadius: 12, alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
        <View style={{ width: 70 * size, height: 28 * size, borderRadius: 4, backgroundColor: '#fffaf0', borderWidth: 2, borderColor: '#38101b' }} />
      </View>
    </View>
  );
}
function Slip({ i, size }: { i: number; size: number }) {
  const v = useArrive();
  return <Animated.View style={{ width: 10 * size, height: (26 + ((i * 7) % 18)) * size, borderRadius: 3, backgroundColor: ['#a9c25a', '#f0876c', '#e9d9a6', '#46561a'][i % 4],
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-70, 0] }) }] }} />;
}

/** A drawer front. Pulling it (pressing) slides it out before it opens. */
export function useDrawer(onOpen: () => void) {
  const pull = useRef(new Animated.Value(0)).current;
  return {
    onPressIn: () => { buzz(); spring(pull, 1, { tension: 160 }).start(); },
    onPressOut: () => spring(pull, 0, { friction: 4 }).start(),
    onPress: onOpen,
    style: { transform: [{ scale: pull.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }, { translateY: pull.interpolate({ inputRange: [0, 1], outputRange: [0, 5] }) }] },
  };
}

export function CountUp({ to, style }: { to: number; style: object }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const v = new Animated.Value(0);
    const id = v.addListener(({ value }) => setShown(Math.round(value)));
    Animated.timing(v, { toValue: to, duration: reduced ? 0 : 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => setShown(to));
    return () => v.removeListener(id);
  }, [to]);
  return <Text style={style}>{shown}</Text>;
}

/** Swipe a row sideways to act on it. */
export function Swipe({ children, left, right }: { children: React.ReactNode; left: { label: string; color: string; run: () => void }; right: { label: string; color: string; run: () => void } }) {
  const x = useRef(new Animated.Value(0)).current;
  const actions = useRef({ left, right }); actions.current = { left, right };
  const armed = useRef(false);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => {
      x.setValue(Math.max(-140, Math.min(140, g.dx)));
      const now = Math.abs(g.dx) > 90;
      if (now && !armed.current) buzz(true);
      armed.current = now;
    },
    onPanResponderRelease: (_, g) => {
      spring(x, 0).start();
      armed.current = false;
      if (g.dx > 90) actions.current.right.run(); else if (g.dx < -90) actions.current.left.run();
    },
    onPanResponderTerminate: () => { spring(x, 0).start(); },
  })).current;
  const side = (a: { label: string; color: string }, align: 'flex-start' | 'flex-end', range: number[]) => (
    <Animated.View style={{ position: 'absolute', top: 10, bottom: 0, left: 0, right: 0, borderRadius: 20, backgroundColor: a.color, justifyContent: 'center', alignItems: align, paddingHorizontal: 20,
      opacity: x.interpolate({ inputRange: range, outputRange: [0, 1], extrapolate: 'clamp' }) }}>
      <Text style={{ fontFamily: font.bold, color: '#fff8ea' }}>{a.label}</Text>
    </Animated.View>
  );
  return (
    <View>
      {side(right, 'flex-start', [0, 20])}
      <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: x.interpolate({ inputRange: [-20, 0], outputRange: [1, 0], extrapolate: 'clamp' }) }}>{side(left, 'flex-end', [-1, 0])}</Animated.View>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}

/** An ink stamp that thumps down. */
export function Stamp({ text }: { text: string }) {
  const t = useTheme();
  const v = useArrive();
  useEffect(() => { buzz(true); }, []);
  return (
    <Animated.View style={{ alignSelf: 'flex-start', borderWidth: 3, borderColor: t.olive, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 3,
      opacity: v, transform: [{ rotate: '-8deg' }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }] }}>
      <Text style={{ fontFamily: font.head, fontSize: 20, color: t.olive }}>{text}</Text>
    </Animated.View>
  );
}

/** Thirty notches, one per day: the lit ones are the days you have left. */
export function DayNotches({ days, color }: { days: number; color: string }) {
  const t = useTheme();
  const lit = Math.max(0, Math.min(30, days));
  return (
    <View accessibilityLabel={`${days} days left`} style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: 30 }, (_, i) => <Enter key={i} y={-10} index={i / 4} style={{ flex: 1 }}><View style={{ height: 16, borderRadius: 2, backgroundColor: i < lit ? color : t.line }} /></Enter>)}
    </View>
  );
}

/** Plays after saving: the item drops into the box and the lid shuts. */
export function Stow({ name, onDone }: { name: string; onDone: () => void }) {
  const t = useTheme();
  const drop = useRef(new Animated.Value(0)).current;
  const [closed, setClosed] = useState(false);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    timing(drop, 1, 550, 150).start(() => { setClosed(true); buzz(true); });
    const id = setTimeout(() => done.current(), reduced ? 150 : 1350);
    return () => clearTimeout(id);
  }, [drop]);
  return (
    <View accessibilityLiveRegion="polite" style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
      <Animated.View style={{ backgroundColor: t.surface, paddingHorizontal: 22, paddingVertical: 10, borderRadius: 8, borderWidth: 1.5, borderColor: t.line,
        opacity: drop.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
        transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [0, 130] }) }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) }] }}>
        <Text style={{ fontFamily: font.head, fontSize: 20, color: t.ink }}>{name}</Text>
      </Animated.View>
      <Box closed={closed} />
      <Text style={{ fontFamily: font.bold, color: t.ink }}>{closed ? 'Saved' : 'Putting it away'}</Text>
    </View>
  );
}
