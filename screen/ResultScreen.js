// ─────────────────────────────────────────────────────────
// screens/ResultScreen.js
// ─────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Animated, Easing,
  TouchableOpacity, Share, SafeAreaView, StatusBar,
  Platform, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Line, Rect, G } from 'react-native-svg';

import { Colors, Typography, Spacing, Radius, Shadow } from '../theme';
import { TagChip, SectionHeader, ConfidenceRow, StatCell, GhostButton } from '../components';

const { width: W } = Dimensions.get('window');

// ── Bird emoji map ────────────────────────────────────────
const BIRD_EMOJI = {
  'Acridotheres tristis':   '🐦',
  'Alcedo atthis':          '🦋',
  'Corvus splendens':       '🐧',
  'Halcyon smyrnensis':     '🦜',
  'Passer domesticus':      '🐣',
  'Prinia socialis':        '🐤',
  'Pycnonotus cafer':       '🦉',
  'Spilopelia senegalensis':'🕊️',
  'Copsychus malabaricus':  '🐦',
  'default':                '🐦',
};

const BIRD_FACTS = {
  'Copsychus malabaricus':
    'The Shama Thrush is one of India\'s most gifted singers, capable of mimicking other birds. Its varied song fills dense forest undergrowth from dawn to dusk.',
  'Acridotheres tristis':
    'The Common Mynah is an intelligent, adaptable bird that thrives in human settlements. It forms lifelong pair bonds and communicates through a wide range of calls.',
  'Alcedo atthis':
    'The Common Kingfisher dives at speeds up to 40km/h into water to catch fish. Its brilliant plumage glimmers like a jewel in sunlight near rivers and streams.',
  'Corvus splendens':
    'The House Crow is among the most intelligent birds — it uses tools, recognises human faces, and forms complex social hierarchies within its flock.',
  'Pycnonotus cafer':
    'The Red-vented Bulbul is a cheerful garden bird whose chatty calls are a familiar backdrop of Indian mornings. It plays a key role in seed dispersal.',
  'default':
    'This bird is part of India\'s incredibly diverse avifauna — home to over 1,300 species, one of the richest bird habitats on Earth.',
};

export default function ResultScreen({ navigation, route }) {
  const { result } = route.params || {};

  // Fallback demo data if no result passed
  const data = result || {
    species:    'Red-vented Bulbul',
    latin:      'Pycnonotus cafer',
    confidence: 84.2,
    family:     'Pycnonotidae',
    habitat:    'Gardens / Forest Edge',
    rarity:     'Very Common',
    predictions: [
      { name: 'Red-vented Bulbul',    confidence: 84.2 },
      { name: 'Ashy Prinia',           confidence: 9.1  },
      { name: 'Common Mynah',          confidence: 6.7  },
    ],
  };

  const emoji    = BIRD_EMOJI[data.latin] || BIRD_EMOJI['default'];
  const birdFact = BIRD_FACTS[data.latin] || BIRD_FACTS['default'];

  // ── Entrance animations ──────────────────────────────────
  const heroAnim   = useRef(new Animated.Value(0)).current;
  const bodyAnim   = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.timing(heroAnim, { toValue: 1, duration: 650, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      Animated.parallel([
        Animated.timing(bodyAnim, { toValue: 1, duration: 550, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
        Animated.spring(badgeScale, { toValue: 1, friction: 5, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  // ── Confidence color ─────────────────────────────────────
  const confColor = data.confidence >= 80 ? Colors.teal
                  : data.confidence >= 60 ? Colors.warning
                  : Colors.stone;

  // ── Share result ─────────────────────────────────────────
  const handleShare = async () => {
    try {
      await Share.share({
        message: `🐦 Shama identified: ${data.species} (${data.latin})\nConfidence: ${data.confidence.toFixed(1)}%\n\nRecorded using Shama — Indian Bird Voice Classifier`,
        title: 'Bird Identification Result',
      });
    } catch {}
  };

  // ── RENDER ───────────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.bg} />

      {/* Warm background with teal tint wash at top */}
      <LinearGradient
        colors={[Colors.tealPale, Colors.bg, Colors.bg]}
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={{ flex: 1 }}>

        {/* ── HEADER ── */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Path d="M13 4L7 10L13 16" stroke={Colors.charcoal} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Identification</Text>
          <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Circle cx="15" cy="4" r="2" stroke={Colors.charcoal} strokeWidth="1.8"/>
              <Circle cx="15" cy="16" r="2" stroke={Colors.charcoal} strokeWidth="1.8"/>
              <Circle cx="5"  cy="10" r="2" stroke={Colors.charcoal} strokeWidth="1.8"/>
              <Line x1="13" y1="5.2" x2="7"  y2="8.8" stroke={Colors.charcoal} strokeWidth="1.6" strokeLinecap="round"/>
              <Line x1="7"  y1="11.2" x2="13" y2="14.8" stroke={Colors.charcoal} strokeWidth="1.6" strokeLinecap="round"/>
            </Svg>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >

          {/* ── HERO BIRD CARD ── */}
          <Animated.View style={[styles.heroCard, Shadow.card, {
            opacity: heroAnim,
            transform: [{ translateY: heroAnim.interpolate({ inputRange: [0,1], outputRange: [30, 0] }) }],
          }]}>
            {/* Top gradient wash */}
            <LinearGradient
              colors={[Colors.tealPale, Colors.bgCard]}
              style={styles.heroTopGrad}
            />

            {/* Confidence badge */}
            <Animated.View style={[styles.confBadge, { transform: [{ scale: badgeScale }], borderColor: confColor + '40' }]}>
              <View style={[styles.confDot, { backgroundColor: confColor }]} />
              <Text style={[styles.confText, { color: confColor }]}>
                {data.confidence.toFixed(1)}% Confident
              </Text>
            </Animated.View>

            {/* Bird main info */}
            <View style={styles.heroBody}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.commonName}>{data.species}</Text>
                <Text style={styles.latinName}>{data.latin}</Text>

                <View style={styles.tagsRow}>
                  <TagChip label={data.family}  type="teal" />
                  <TagChip label={data.rarity}  type="primary" />
                </View>
              </View>

              {/* Bird illustration box */}
              <View style={styles.birdBox}>
                <LinearGradient
                  colors={[Colors.tealPale, Colors.primaryPale]}
                  style={styles.birdBoxGrad}
                >
                  <Text style={styles.birdEmoji}>{emoji}</Text>
                  <LinearGradient
                    colors={['transparent', Colors.primaryPale + 'AA']}
                    style={styles.birdBoxBottom}
                  />
                </LinearGradient>
              </View>
            </View>

            {/* Habitat strip */}
            <View style={styles.habitatStrip}>
              <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
                <Path d="M7 1L9 5H13L10 8L11 13L7 10.5L3 13L4 8L1 5H5L7 1Z" fill={Colors.primary} opacity="0.7"/>
              </Svg>
              <Text style={styles.habitatText}>{data.habitat}</Text>
            </View>

            {/* Quick stats */}
            <View style={styles.statsRow}>
              <StatCell emoji="🎵" label="Call" value="Melodic" />
              <View style={styles.statDivider} />
              <StatCell emoji="📍" label="Region" value="South Asia" />
              <View style={styles.statDivider} />
              <StatCell emoji="🌡" label="Season" value="Year-round" />
            </View>
          </Animated.View>

          {/* ── BODY CONTENT ── */}
          <Animated.View style={{
            opacity: bodyAnim,
            transform: [{ translateY: bodyAnim.interpolate({ inputRange: [0,1], outputRange: [30, 0] }) }],
          }}>

            {/* ── TOP PREDICTIONS ── */}
            <SectionHeader title="Top Predictions" />
            <View style={[styles.card, Shadow.soft]}>
              {data.predictions.map((p, i) => (
                <View key={i}>
                  <ConfidenceRow
                    rank={i + 1}
                    name={p.name}
                    confidence={p.confidence}
                    isTop={i === 0}
                    delay={i * 200}
                  />
                  {i < data.predictions.length - 1 && <View style={styles.confDivider} />}
                </View>
              ))}
            </View>

            {/* ── SPECTROGRAM MINI ── */}
            <SectionHeader title="Mel Spectrogram" />
            <View style={[styles.card, styles.spectroCard, Shadow.soft]}>
              <SpectrogramView />
              <View style={styles.spectroAxis}>
                <Text style={styles.spectroAxisLabel}>0s</Text>
                <Text style={styles.spectroAxisLabel}>1s</Text>
                <Text style={styles.spectroAxisLabel}>2s</Text>
                <Text style={styles.spectroAxisLabel}>3s</Text>
                <Text style={styles.spectroAxisLabel}>4s</Text>
              </View>
            </View>

            {/* ── BIRD FACT ── */}
            <SectionHeader title="Did You Know?" />
            <View style={[styles.factCard, Shadow.soft]}>
              <LinearGradient
                colors={[Colors.primaryPale, Colors.bgCard]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.factGrad}
              />
              <View style={styles.factAccent} />
              <Text style={styles.factEmoji}>💡</Text>
              <Text style={styles.factText}>{birdFact}</Text>
            </View>

            {/* ── ACCURACY NOTE ── */}
            <View style={styles.accuracyNote}>
              <Text style={styles.accuracyText}>
                Results are generated by the Shama CNN model trained on Indian bird audio from Xeno-Canto.
                Accuracy improves with higher quality recordings.
              </Text>
            </View>

          </Animated.View>

          <View style={{ height: 24 }} />
        </ScrollView>

        {/* ── ACTION BUTTONS ── */}
        <View style={styles.actionBar}>
          <GhostButton
            label="Record Again"
            onPress={() => navigation.goBack()}
            icon={
              <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
                <Circle cx="9" cy="9" r="6" stroke={Colors.medBrown} strokeWidth="1.8"/>
                <Circle cx="9" cy="9" r="2.5" fill={Colors.primary}/>
              </Svg>
            }
          />
          <TouchableOpacity onPress={handleShare} style={[styles.shareFullBtn, Shadow.button]}>
            <LinearGradient
              colors={[Colors.tealLight, Colors.teal]}
              style={styles.shareFullGrad}
            >
              <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
                <Circle cx="15" cy="4" r="2" stroke="#fff" strokeWidth="1.8"/>
                <Circle cx="15" cy="14" r="2" stroke="#fff" strokeWidth="1.8"/>
                <Circle cx="3"  cy="9"  r="2" stroke="#fff" strokeWidth="1.8"/>
                <Line x1="13" y1="5.2" x2="5"  y2="8"   stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
                <Line x1="5"  y1="10" x2="13" y2="12.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
              </Svg>
              <Text style={styles.shareFullText}>Share Result</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

      </SafeAreaView>
    </View>
  );
}

// ── Spectrogram component ─────────────────────────────────
function SpectrogramView() {
  const [ready, setReady] = useState(false);
  const pixelData = useRef(null);

  // Generate on mount (not every render)
  useEffect(() => {
    const COLS = 90, ROWS = 44;
    const data = [];
    for (let x = 0; x < COLS; x++) {
      const col = [];
      for (let y = 0; y < ROWS; y++) {
        const freq = 1 - y / ROWS;
        let intensity = Math.random() * 0.04;

        // Simulated call blobs matching Shama call structure
        if (x > 7 && x < 22 && freq > 0.28 && freq < 0.58) {
          const cx = (x-14)/7, cy = (freq-0.43)/0.15;
          intensity += Math.exp(-(cx*cx + cy*cy*1.5)) * 0.92;
        }
        if (x > 9 && x < 22 && freq > 0.6 && freq < 0.75) {
          const cx = (x-15)/6, cy = (freq-0.68)/0.08;
          intensity += Math.exp(-(cx*cx + cy*cy*2)) * 0.5;
        }
        if (x > 36 && x < 60) {
          const ty = 0.40 + Math.sin((x-36)*0.52)*0.055;
          if (Math.abs(freq-ty) < 0.09)
            intensity += 0.80 * Math.exp(-Math.pow((x-48)/11, 2));
        }
        if (x > 70 && x < 86 && freq > 0.22 && freq < 0.52) {
          const cx = (x-78)/7, cy = (freq-0.37)/0.15;
          intensity += Math.exp(-(cx*cx*0.8 + cy*cy*1.8)) * 0.78;
        }

        intensity = Math.min(intensity, 1);

        // Color: warm ivory bg → teal mid → chestnut peak
        let r, g, b;
        if (intensity < 0.15) {
          r = 250; g = 244; b = 236;   // bg color
        } else if (intensity < 0.55) {
          const t = (intensity - 0.15) / 0.4;
          r = Math.floor(250 - t * 208); g = Math.floor(244 - t * 121); b = Math.floor(236 - t * 112);
        } else {
          const t = (intensity - 0.55) / 0.45;
          r = Math.floor(42 + t * 162); g = Math.floor(123 - t * 60); b = Math.floor(124 - t * 110);
        }
        col.push(`rgb(${r},${g},${b})`);
      }
      data.push(col);
    }
    pixelData.current = { data, cols: COLS, rows: ROWS };
    setReady(true);
  }, []);

  if (!ready || !pixelData.current) return null;

  const { data, cols, rows } = pixelData.current;
  const colW = (W - 40 - 32) / cols;
  const rowH = 72 / rows;

  return (
    <View style={{ height: 72, flexDirection: 'row', borderRadius: 10, overflow: 'hidden' }}>
      {data.map((col, x) => (
        <View key={x} style={{ width: colW, flexDirection: 'column' }}>
          {col.map((color, y) => (
            <View key={y} style={{ flex: 1, backgroundColor: color }} />
          ))}
        </View>
      ))}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.cream,
    backgroundColor: Colors.bg,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.cream,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 18, fontWeight: '700', color: Colors.charcoal,
  },
  shareBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.cream,
    alignItems: 'center', justifyContent: 'center',
  },

  scrollContent: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },

  heroCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.cream,
    overflow: 'hidden', marginBottom: 4,
  },
  heroTopGrad: { position: 'absolute', top: 0, left: 0, right: 0, height: 100 },
  confBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'flex-start',
    margin: Spacing.md,
    borderWidth: 1, borderRadius: Radius.full,
    paddingHorizontal: 12, paddingVertical: 5,
    backgroundColor: Colors.bgCard,
  },
  confDot:  { width: 7, height: 7, borderRadius: 4 },
  confText: { fontSize: Typography.sm, fontWeight: Typography.semibold, letterSpacing: 0.2 },

  heroBody:    { flexDirection: 'row', paddingHorizontal: Spacing.md, paddingBottom: 12 },
  commonName: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 28, fontWeight: '700',
    color: Colors.charcoal, lineHeight: 32, marginBottom: 4,
  },
  latinName: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontStyle: 'italic', fontSize: 14,
    color: Colors.stone, marginBottom: 12,
  },
  tagsRow:    { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  birdBox:    { width: 96, height: 96, borderRadius: 20, overflow: 'hidden', flexShrink: 0 },
  birdBoxGrad:{ flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  birdEmoji:  { fontSize: 52 },
  birdBoxBottom:{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 24 },

  habitatStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    backgroundColor: Colors.primaryPale,
    borderTopWidth: 1, borderColor: Colors.primary + '20',
  },
  habitatText: { fontSize: Typography.xs, color: Colors.medBrown, letterSpacing: 0.3, fontWeight: '500' },

  statsRow:   {
    flexDirection: 'row', padding: Spacing.md,
    borderTopWidth: 1, borderTopColor: Colors.cream,
  },
  statDivider:{ width: 1, backgroundColor: Colors.cream, marginVertical: 4 },

  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.cream,
    padding: Spacing.md,
  },
  confDivider: { height: 1, backgroundColor: Colors.feather, marginHorizontal: 4 },

  spectroCard: { padding: 16 },
  spectroAxis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  spectroAxisLabel: { fontSize: 9, color: Colors.pebble, letterSpacing: 0.2 },

  factCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.cream,
    padding: Spacing.md, flexDirection: 'row', gap: 10,
    overflow: 'hidden', position: 'relative',
  },
  factGrad:   { position: 'absolute', inset: 0 },
  factAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3.5, backgroundColor: Colors.primary },
  factEmoji:  { fontSize: 18, marginTop: 1 },
  factText:   {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 13.5, color: Colors.medBrown, lineHeight: 22, flex: 1,
  },

  accuracyNote: { marginTop: 16, padding: 12 },
  accuracyText: { fontSize: 10, color: Colors.pebble, textAlign: 'center', lineHeight: 16, letterSpacing: 0.2 },

  actionBar: {
    flexDirection: 'row', gap: 12,
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    borderTopWidth: 1, borderTopColor: Colors.cream,
    backgroundColor: Colors.bg,
  },
  shareFullBtn:  { flex: 1, borderRadius: Radius.lg, overflow: 'hidden' },
  shareFullGrad: {
    flex: 1, height: 54, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  shareFullText: { fontSize: Typography.md, fontWeight: Typography.bold, color: '#fff', letterSpacing: 0.3 },
});