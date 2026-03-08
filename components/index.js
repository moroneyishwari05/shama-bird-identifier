// ─────────────────────────────────────────────────────────
// components/index.js  —  Shared UI Components
// ─────────────────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator,
  Animated, Easing, StyleSheet, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect, Line } from 'react-native-svg';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme';

// ── Animated Waveform ─────────────────────────────────────
export function Waveform({ isRecording, barCount = 48 }) {
  const anims = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(4))
  ).current;
  const loopsRef = useRef([]);

  useEffect(() => {
    loopsRef.current.forEach(l => l && l.stop && l.stop());
    loopsRef.current = [];

    if (isRecording) {
      anims.forEach((anim, i) => {
        const loop = Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: 8 + Math.random() * 52,
              duration: 120 + Math.random() * 200,
              useNativeDriver: false,
              easing: Easing.inOut(Easing.sin),
            }),
            Animated.timing(anim, {
              toValue: 4 + Math.random() * 12,
              duration: 120 + Math.random() * 200,
              useNativeDriver: false,
            }),
          ])
        );
        setTimeout(() => loop.start(), i * 12);
        loopsRef.current.push(loop);
      });
    } else {
      anims.forEach((anim, i) => {
        const loop = Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: 4 + Math.random() * 14,
              duration: 1200 + Math.random() * 1000,
              useNativeDriver: false,
              easing: Easing.inOut(Easing.sin),
            }),
            Animated.timing(anim, { toValue: 4, duration: 1200, useNativeDriver: false }),
          ])
        );
        setTimeout(() => loop.start(), i * 40);
        loopsRef.current.push(loop);
      });
    }

    return () => loopsRef.current.forEach(l => l && l.stop && l.stop());
  }, [isRecording]);

  return (
    <View style={waveStyles.container}>
      {anims.map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            waveStyles.bar,
            {
              height: anim,
              backgroundColor: isRecording
                ? Colors.primary
                : Colors.teal,
              opacity: isRecording ? 0.85 : 0.45,
            },
          ]}
        />
      ))}
    </View>
  );
}

const waveStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 72,
    gap: 2.5,
  },
  bar: {
    width: 3,
    borderRadius: 2,
    alignSelf: 'center',
  },
});

// ── Pulse Ring (for record button) ───────────────────────
export function PulseRing({ size, color, delay, duration = 2000 }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const run = () => {
      scale.setValue(1);
      opacity.setValue(0.6);
      Animated.parallel([
        Animated.timing(scale, { toValue: 1.75, duration, delay, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.timing(opacity, { toValue: 0, duration, delay, useNativeDriver: true }),
      ]).start(() => run());
    };
    run();
  }, []);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size, height: size,
        borderRadius: size / 2,
        borderWidth: 1.8,
        borderColor: color,
        opacity,
        transform: [{ scale }],
      }}
    />
  );
}

// ── Tag Chip ─────────────────────────────────────────────
export function TagChip({ label, type = 'default' }) {
  const styles = {
    primary:  { bg: Colors.primaryPale,  text: Colors.primary,  border: Colors.primary + '40' },
    teal:     { bg: Colors.tealPale,     text: Colors.teal,     border: Colors.teal + '40' },
    warm:     { bg: Colors.feather,      text: Colors.medBrown, border: Colors.cream },
    default:  { bg: Colors.feather,      text: Colors.stone,    border: Colors.cream },
  };
  const s = styles[type] || styles.default;

  return (
    <View style={[tagStyles.chip, { backgroundColor: s.bg, borderColor: s.border }]}>
      <Text style={[tagStyles.label, { color: s.text }]}>{label}</Text>
    </View>
  );
}

const tagStyles = StyleSheet.create({
  chip: {
    borderWidth: 1, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  label: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});

// ── Section Header ────────────────────────────────────────
export function SectionHeader({ title }) {
  return (
    <View style={secStyles.row}>
      <View style={secStyles.accent} />
      <Text style={secStyles.title}>{title}</Text>
    </View>
  );
}

const secStyles = StyleSheet.create({
  row:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10, marginTop: 20 },
  accent: { width: 3, height: 16, borderRadius: 2, backgroundColor: Colors.primary },
  title:  { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.medBrown, letterSpacing: 0.6, textTransform: 'uppercase' },
});

// ── Confidence Bar Row ────────────────────────────────────
export function ConfidenceRow({ rank, name, confidence, isTop, delay = 0 }) {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setTimeout(() => {
      Animated.timing(widthAnim, {
        toValue: confidence / 100,
        duration: 900,
        useNativeDriver: false,
        easing: Easing.out(Easing.cubic),
      }).start();
    }, delay);
  }, [confidence]);

  return (
    <View style={confStyles.row}>
      <Text style={[confStyles.rank, isTop && { color: Colors.primary }]}>#{rank}</Text>
      <View style={confStyles.content}>
        <View style={confStyles.nameRow}>
          <Text style={[confStyles.name, isTop && { color: Colors.charcoal, fontWeight: Typography.semibold }]}>
            {name}
          </Text>
          <Text style={[confStyles.pct, isTop && { color: Colors.primary }]}>
            {confidence.toFixed(1)}%
          </Text>
        </View>
        <View style={confStyles.barBg}>
          <Animated.View
            style={[
              confStyles.barFill,
              {
                width: widthAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                backgroundColor: isTop ? Colors.primary : Colors.pebble,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const confStyles = StyleSheet.create({
  row:     { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rank:    { fontSize: Typography.sm, fontWeight: Typography.bold, color: Colors.pebble, width: 24 },
  content: { flex: 1 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  name:    { fontSize: Typography.md, color: Colors.stone },
  pct:     { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.stone },
  barBg:   { height: 6, backgroundColor: Colors.feather, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
});

// ── Primary Button ─────────────────────────────────────────
export function PrimaryButton({ label, onPress, icon, loading, disabled }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn  = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, friction: 8 }).start();
  const handlePressOut = () => Animated.spring(scale, { toValue: 1,    useNativeDriver: true, friction: 5 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        activeOpacity={1}
      >
        <LinearGradient
          colors={disabled ? [Colors.pebble, Colors.stone] : [Colors.primaryLight, Colors.primary]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[btnStyles.btn, disabled && btnStyles.disabled, Shadow.button]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              {icon}
              <Text style={btnStyles.label}>{label}</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

const btnStyles = StyleSheet.create({
  btn: {
    height: 54, borderRadius: Radius.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingHorizontal: 24,
  },
  label:    { fontSize: Typography.md, fontWeight: Typography.bold, color: '#fff', letterSpacing: 0.3 },
  disabled: { opacity: 0.5 },
});

// ── Ghost Button ──────────────────────────────────────────
export function GhostButton({ label, onPress, icon }) {
  return (
    <TouchableOpacity onPress={onPress} style={ghostStyles.btn}>
      {icon}
      <Text style={ghostStyles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const ghostStyles = StyleSheet.create({
  btn: {
    height: 54, borderRadius: Radius.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingHorizontal: 24,
    borderWidth: 1.5, borderColor: Colors.cream,
    backgroundColor: Colors.bgCard,
  },
  label: { fontSize: Typography.md, fontWeight: Typography.medium, color: Colors.medBrown },
});

// ── Info Stat Cell ─────────────────────────────────────────
export function StatCell({ emoji, label, value }) {
  return (
    <View style={statStyles.cell}>
      <Text style={statStyles.emoji}>{emoji}</Text>
      <Text style={statStyles.label}>{label}</Text>
      <Text style={statStyles.value}>{value}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  cell:  { flex: 1, alignItems: 'center', gap: 3 },
  emoji: { fontSize: 18 },
  label: { fontSize: Typography.xs, color: Colors.stone, letterSpacing: 0.3, textTransform: 'uppercase' },
  value: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.darkBrown },
});