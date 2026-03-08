// ─────────────────────────────────────────────────────────
// screens/RecordScreen.js
// ─────────────────────────────────────────────────────────

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Easing, SafeAreaView, Alert,
  ScrollView, Platform, StatusBar,
} from 'react-native';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect, G, Defs, Stop, RadialGradient } from 'react-native-svg';

import { Colors, Typography, Spacing, Radius, Shadow } from '../theme';
import { Waveform, PulseRing, PrimaryButton, GhostButton } from '../components';
import { classifyAudio, checkBackendHealth } from '../services/api';

export default function RecordScreen({ navigation }) {
  const [isRecording, setIsRecording]         = useState(false);
  const [recordingObj, setRecordingObj]       = useState(null);
  const [seconds, setSeconds]                 = useState(0);
  const [isProcessing, setIsProcessing]       = useState(false);
  const [processingStep, setProcessingStep]   = useState(0); // 0=idle,1=upload,2=extract,3=classify
  const [backendOk, setBackendOk]             = useState(null); // null=checking, true/false

  // Animations
  const headerAnim    = useRef(new Animated.Value(0)).current;
  const cardAnim      = useRef(new Animated.Value(0)).current;
  const btnScale      = useRef(new Animated.Value(1)).current;
  const procOpacity   = useRef(new Animated.Value(0)).current;
  const stepAnims     = useRef([0,1,2].map(() => new Animated.Value(0))).current;

  const timerRef      = useRef(null);

  // ── Entrance animation ──────────────────────────────────
  useEffect(() => {
    Animated.stagger(120, [
      Animated.timing(headerAnim, { toValue: 1, duration: 700, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      Animated.timing(cardAnim,   { toValue: 1, duration: 600, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
    ]).start();

    // Check backend health on mount
    checkBackendHealth().then(ok => setBackendOk(ok));
  }, []);

  // ── Timer ────────────────────────────────────────────────
  const formatTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ── Button press animation ───────────────────────────────
  const animatePress = useCallback(() => {
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.90, duration: 100, useNativeDriver: true }),
      Animated.spring(btnScale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Processing overlay ───────────────────────────────────
  const showProcessing = () => {
    setIsProcessing(true);
    setProcessingStep(0);
    stepAnims.forEach(a => a.setValue(0));
    Animated.timing(procOpacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  };

  const hideProcessing = () => {
    Animated.timing(procOpacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
      setIsProcessing(false);
      setProcessingStep(0);
    });
  };

  const animateStep = step => {
    setProcessingStep(step);
    Animated.spring(stepAnims[step], { toValue: 1, friction: 6, useNativeDriver: true }).start();
  };

  // ── Send audio to backend ────────────────────────────────
  const sendToBackend = async (uri, mimeType) => {
    showProcessing();

    try {
      animateStep(0); // Preparing
      await new Promise(r => setTimeout(r, 400));

      animateStep(1); // Extracting features
      await new Promise(r => setTimeout(r, 500));

      animateStep(2); // Classifying
      const result = await classifyAudio(uri, mimeType);

      hideProcessing();
      navigation.navigate('Result', { result });

    } catch (err) {
      hideProcessing();
      Alert.alert(
        'Classification Failed',
        err.message || 'Could not connect to the Shama backend.\n\nMake sure:\n• backend_server.py is running\n• Your phone is on the same WiFi\n• IP address is correct in api.js',
        [{ text: 'OK', style: 'default' }]
      );
    }
  };

  // ── Start recording ──────────────────────────────────────
  const startRecording = async () => {
    animatePress();
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Microphone access is needed to record bird calls.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecordingObj(recording);
      setIsRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);

    } catch (err) {
      Alert.alert('Recording Error', err.message);
    }
  };

  // ── Stop recording ───────────────────────────────────────
  const stopRecording = async () => {
    console.log("Hii");
    animatePress();
    if (!recordingObj) return;

    clearInterval(timerRef.current);
    setIsRecording(false);

    try {
      await recordingObj.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = recordingObj.getURI();
      setRecordingObj(null);

      if (seconds < 2) {
        Alert.alert('Too Short', 'Please record at least 2 seconds of audio.');
        return;
      }

      await sendToBackend(uri, Platform.OS === 'ios' ? 'audio/mp4' : 'audio/mpeg');

    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  // ── Upload file ──────────────────────────────────────────
  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/flac', 'audio/x-flac'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const asset   = result.assets[0];
      const uri      = asset.uri;
      const mimeType = asset.mimeType || 'audio/mpeg';

      await sendToBackend(uri, mimeType);

    } catch (err) {
      Alert.alert('Upload Error', err.message);
    }
  };

  const handleRecordPress = () => {
    if (isRecording) stopRecording();
    else              startRecording();
  };

  const STEPS = ['Preparing audio', 'Extracting features', 'Classifying'];

  // ── RENDER ───────────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.bg} />

      {/* Warm ivory background with subtle texture */}
      <View style={styles.bg} />
      {/* Soft color wash top */}
      <LinearGradient
        colors={[Colors.primaryPale, Colors.bg]}
        style={styles.bgTopWash}
      />

      <SafeAreaView style={{ flex: 1 }}>

        {/* ── HEADER ── */}
        <Animated.View style={[styles.header, {
          opacity: headerAnim,
          transform: [{ translateY: headerAnim.interpolate({ inputRange: [0,1], outputRange: [-16, 0] }) }],
        }]}>
          <View style={styles.headerLeft}>
            {/* Shama bird icon SVG */}
            <View style={styles.logoWrap}>
              <Svg width={32} height={32} viewBox="0 0 32 32" fill="none">
                {/* Body */}
                <Path d="M16 6C12 6 9 9 9 12.5C9 16 11.5 18 14 19L12 26H16L17 21C18.2 21.6 19.5 22 21 22C24.5 22 28 19 28 15C28 10 23 6 16 6Z" fill={Colors.charcoal}/>
                {/* Breast — orange */}
                <Path d="M9 14C9 18 11 21 14 22L12 26H16L17 22C16 21 14 19 14 17C11.5 17 9 16 9 14Z" fill={Colors.primaryLight}/>
                {/* Tail */}
                <Path d="M12 26L9 32C11 31 14 30 17 30L16 26Z" fill={Colors.charcoal}/>
                <Path d="M16 26L15 32H18L17 26Z" fill="#E8E8E8"/>
                {/* Eye */}
                <Circle cx="20" cy="10" r="2" fill="#1C1C1E"/>
                <Circle cx="20.6" cy="9.4" r="0.7" fill="#fff"/>
              </Svg>
            </View>
            <View>
              <Text style={styles.appName}>Shama</Text>
              <Text style={styles.appTagline}>Bird Voice Classifier</Text>
            </View>
          </View>

          {/* Backend status indicator */}
          <View style={[styles.statusPill, { borderColor: backendOk === true ? Colors.teal + '60' : backendOk === false ? Colors.error + '60' : Colors.pebble }]}>
            <View style={[styles.statusDot, { backgroundColor: backendOk === true ? Colors.teal : backendOk === false ? Colors.error : Colors.pebble }]} />
            <Text style={[styles.statusText, { color: backendOk === true ? Colors.teal : backendOk === false ? Colors.error : Colors.stone }]}>
              {backendOk === null ? 'Connecting…' : backendOk ? 'Model Ready' : 'Offline'}
            </Text>
          </View>
        </Animated.View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >

          {/* ── WAVEFORM CARD ── */}
          <Animated.View style={[styles.waveCard, Shadow.card, {
            opacity: cardAnim,
            transform: [{ translateY: cardAnim.interpolate({ inputRange: [0,1], outputRange: [20, 0] }) }],
          }]}>
            <View style={styles.waveCardHeader}>
              <Text style={styles.waveCardTitle}>
                {isRecording ? '● Recording…' : 'Ready to capture'}
              </Text>
              <View style={[styles.timerBadge, isRecording && styles.timerBadgeActive]}>
                <Text style={[styles.timerText, isRecording && styles.timerTextActive]}>
                  {isRecording ? formatTime(seconds) : '0:00'}
                </Text>
              </View>
            </View>

            <Waveform isRecording={isRecording} barCount={48} />

            <Text style={styles.waveHint}>
              {isRecording
                ? 'Hold your device toward the bird sound'
                : 'Tap the button below to start recording'}
            </Text>
          </Animated.View>

          {/* ── RECORD BUTTON AREA ── */}
          <View style={styles.recordSection}>
            {/* Decorative feather-pattern ring */}
            <View style={styles.ringDecor}>
              {/* 24 short lines radiating outward */}
              <Svg width={200} height={200} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
                {Array.from({ length: 24 }).map((_, i) => {
                  const angle = (i / 24) * Math.PI * 2;
                  const maj = i % 6 === 0;
                  const r1 = 96, r2 = maj ? 84 : 90;
                  return (
                    <Path
                      key={i}
                      d={`M ${100 + r1 * Math.cos(angle)} ${100 + r1 * Math.sin(angle)} L ${100 + r2 * Math.cos(angle)} ${100 + r2 * Math.sin(angle)}`}
                      stroke={maj ? Colors.primary : Colors.cream}
                      strokeWidth={maj ? 1.5 : 0.8}
                      strokeLinecap="round"
                      opacity={maj ? 0.6 : 0.5}
                    />
                  );
                })}
                <Circle cx="100" cy="100" r="95" stroke={Colors.cream} strokeWidth="1" fill="none" opacity="0.6"/>
              </Svg>
            </View>

            {/* Pulse rings during recording */}
            {isRecording && (
              <View style={styles.pulseWrap} pointerEvents="none">
                <PulseRing size={148} color={Colors.primary} delay={0} />
                <PulseRing size={148} color={Colors.primaryLight} delay={750} />
              </View>
            )}

            {/* Main Record Button */}
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <TouchableOpacity onPress={handleRecordPress} activeOpacity={0.85} style={styles.recordOuter}>
                <LinearGradient
                  colors={isRecording
                    ? [Colors.primary, '#8B2E07']
                    : [Colors.bgCard, Colors.bgSoft]}
                  style={styles.recordInner}
                >
                  {/* Inner border ring */}
                  <View style={[styles.recordRing, {
                    borderColor: isRecording ? Colors.primaryLight + '80' : Colors.cream,
                    backgroundColor: isRecording ? 'transparent' : Colors.bgCard,
                  }]}>
                    {isRecording ? (
                      // Stop icon
                      <View style={styles.stopSquare} />
                    ) : (
                      // Mic icon
                      <Svg width={42} height={50} viewBox="0 0 42 50" fill="none">
                        <Rect x="11" y="2" width="20" height="28" rx="10" fill={Colors.primary} opacity="0.9"/>
                        <Rect x="15" y="8" width="4" height="3" rx="2" fill="#fff" opacity="0.3"/>
                        <Rect x="15" y="14" width="4" height="3" rx="2" fill="#fff" opacity="0.3"/>
                        <Path d="M5 26C5 36 13 44 21 44C29 44 37 36 37 26" stroke={Colors.primary} strokeWidth="3" strokeLinecap="round" fill="none"/>
                        <Path d="M21 44V50M15 50H27" stroke={Colors.primary} strokeWidth="2.5" strokeLinecap="round"/>
                      </Svg>
                    )}
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <Text style={[styles.recLabel, isRecording && { color: Colors.primary }]}>
              {isRecording ? 'Tap to stop' : 'Tap to record'}
            </Text>
          </View>

          {/* ── DIVIDER ── */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* ── UPLOAD CARD ── */}
          <TouchableOpacity onPress={handleUpload} activeOpacity={0.85} style={[styles.uploadCard, Shadow.soft]}>
            {/* Chestnut accent strip */}
            <LinearGradient
              colors={[Colors.primaryLight, Colors.primary]}
              style={styles.uploadStrip}
            />
            <View style={styles.uploadIconBox}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path d="M12 3L12 15M12 3L8 7M12 3L16 7" stroke={Colors.primary} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                <Path d="M3 17V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V17" stroke={Colors.primary} strokeWidth="2.2" strokeLinecap="round"/>
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.uploadTitle}>Upload Audio File</Text>
              <Text style={styles.uploadSub}>MP3 · WAV · M4A · OGG · FLAC</Text>
            </View>
            <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
              <Path d="M7 4L12 9L7 14" stroke={Colors.stone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </Svg>
          </TouchableOpacity>

          {/* ── TIPS ── */}
          <View style={styles.tipsRow}>
            {[['🎙', '3–30 sec'], ['🤫', 'Quiet area'], ['🌿', 'Near bird']].map(([icon, tip]) => (
              <View key={tip} style={styles.tipChip}>
                <Text style={styles.tipIcon}>{icon}</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
          

          {/* ── BACKEND STATUS CARD ── */}
          {backendOk === false && (
            <View style={[styles.alertCard, Shadow.soft]}>
              <Text style={styles.alertIcon}>⚠️</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle}>Backend Not Connected</Text>
                <Text style={styles.alertBody}>
                  Run <Text style={styles.alertCode}>python backend_server.py</Text> and update the IP in <Text style={styles.alertCode}>api.js</Text>
                </Text>
              </View>
            </View>
          )}

          <View style={{ height: 24 }} />
        </ScrollView>
      </SafeAreaView>

      {/* ── PROCESSING OVERLAY ── */}
      <Animated.View style={[styles.processingOverlay, { opacity: procOpacity }]}
        pointerEvents={isProcessing ? 'auto' : 'none'}>
        <LinearGradient
          colors={['rgba(253,248,242,0.97)', 'rgba(250,244,236,0.99)']}
          style={StyleSheet.absoluteFill}
        />

        {/* Spinner */}
        <ProcessingSpinner />

        <Text style={styles.procTitle}>Analysing Call</Text>
        <Text style={styles.procSub}>Shama CNN · Classifying…</Text>

        {/* Step indicators */}
        <View style={styles.stepsRow}>
          {STEPS.map((label, i) => (
            <Animated.View key={i} style={[styles.stepItem, {
              opacity: stepAnims[i],
              transform: [{ scale: stepAnims[i].interpolate({ inputRange: [0,1], outputRange: [0.7,1] }) }],
            }]}>
              <View style={[styles.stepDot, i <= processingStep && { backgroundColor: Colors.primary }]} />
              <Text style={[styles.stepLabel, i <= processingStep && { color: Colors.primary }]}>{label}</Text>
            </Animated.View>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

// ── Processing spinner ────────────────────────────────────
function ProcessingSpinner() {
  const r1 = useRef(new Animated.Value(0)).current;
  const r2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spin = (anim, dur) => Animated.loop(
      Animated.timing(anim, { toValue: 1, duration: dur, useNativeDriver: true, easing: Easing.linear })
    ).start();
    spin(r1, 1400);
    spin(r2, 2200);
  }, []);

  const rot1 = r1.interpolate({ inputRange: [0,1], outputRange: ['0deg','360deg'] });
  const rot2 = r2.interpolate({ inputRange: [0,1], outputRange: ['360deg','0deg'] });

  return (
    <View style={procStyles.wrap}>
      <Animated.View style={[procStyles.ring, procStyles.ring1, { transform: [{ rotate: rot1 }] }]} />
      <Animated.View style={[procStyles.ring, procStyles.ring2, { transform: [{ rotate: rot2 }] }]} />
      <View style={procStyles.core}>
        <Text style={{ fontSize: 24 }}>🐦</Text>
      </View>
    </View>
  );
}

const procStyles = StyleSheet.create({
  wrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  ring: { position: 'absolute', borderRadius: 50, borderWidth: 2.5 },
  ring1: { width: 90, height: 90, borderColor: Colors.primary,     borderTopColor: 'transparent' },
  ring2: { width: 66, height: 66, borderColor: Colors.teal,        borderBottomColor: 'transparent' },
  core:  { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.primaryPale, alignItems: 'center', justifyContent: 'center' },
});

// ── Styles ────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  bg:     { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.bg },
  bgTopWash: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 280,
  },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.cream,
    backgroundColor: Colors.bg,
  },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoWrap: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: Colors.primaryPale,
    borderWidth: 1.5, borderColor: Colors.cream,
    alignItems: 'center', justifyContent: 'center',
  },
  appName:    { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 22, fontWeight: '700', color: Colors.charcoal, letterSpacing: -0.4 },
  appTagline: { fontSize: 10, color: Colors.stone, letterSpacing: 0.3, marginTop: 1 },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: Colors.bgCard,
  },
  statusDot:  { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontWeight: '500', letterSpacing: 0.2 },

  scrollContent: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },

  waveCard: {
    backgroundColor: Colors.bgCard, borderRadius: Radius.xl,
    padding: Spacing.md, marginBottom: Spacing.lg,
    borderWidth: 1, borderColor: Colors.cream,
  },
  waveCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  waveCardTitle:  { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.medBrown, letterSpacing: 0.2 },
  timerBadge: {
    paddingHorizontal: 12, paddingVertical: 3,
    borderRadius: Radius.full, backgroundColor: Colors.feather,
    borderWidth: 1, borderColor: Colors.cream,
  },
  timerBadgeActive: { backgroundColor: Colors.primaryPale, borderColor: Colors.primary + '50' },
  timerText:        { fontSize: Typography.sm, fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace', color: Colors.stone },
  timerTextActive:  { color: Colors.primary, fontWeight: '700' },
  waveHint: { fontSize: Typography.xs, color: Colors.stone, textAlign: 'center', marginTop: 8, letterSpacing: 0.2 },

  recordSection: { alignItems: 'center', marginBottom: Spacing.lg, height: 240, justifyContent: 'center' },
  ringDecor:     { position: 'absolute', width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  pulseWrap:     { position: 'absolute', alignItems: 'center', justifyContent: 'center', width: 148, height: 148 },
  recordOuter: {
    width: 148, height: 148, borderRadius: 74,
    ...Shadow.button,
  },
  recordInner:   { flex: 1, borderRadius: 74, alignItems: 'center', justifyContent: 'center' },
  recordRing: {
    width: 128, height: 128, borderRadius: 64,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  stopSquare:  { width: 32, height: 32, borderRadius: 8, backgroundColor: '#fff' },
  recLabel: {
    marginTop: 14, fontSize: Typography.sm, fontWeight: Typography.medium,
    color: Colors.stone, letterSpacing: 0.3,
  },

  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: Spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.cream },
  dividerText: { fontSize: Typography.xs, color: Colors.pebble, letterSpacing: 0.3 },

  uploadCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.bgCard, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.cream,
    padding: 16, marginBottom: Spacing.md, overflow: 'hidden',
    position: 'relative',
  },
  uploadStrip:   { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  uploadIconBox: {
    width: 46, height: 46, borderRadius: 13,
    backgroundColor: Colors.primaryPale, borderWidth: 1, borderColor: Colors.primary + '30',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  uploadTitle: { fontSize: Typography.md, fontWeight: Typography.semibold, color: Colors.charcoal, marginBottom: 2 },
  uploadSub:   { fontSize: Typography.xs, color: Colors.stone, letterSpacing: 0.2 },

  tipsRow:  { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: Spacing.md },
  tipChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.feather, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, borderColor: Colors.cream,
  },
  tipIcon: { fontSize: 12 },
  tipText: { fontSize: Typography.xs, color: Colors.stone, letterSpacing: 0.2 },

  alertCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: '#FFF8F0', borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: Colors.warning + '50',
    padding: 14, marginBottom: Spacing.md,
  },
  alertIcon:  { fontSize: 18, marginTop: 1 },
  alertTitle: { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.darkBrown, marginBottom: 3 },
  alertBody:  { fontSize: Typography.xs, color: Colors.medBrown, lineHeight: 18 },
  alertCode:  { fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace', color: Colors.primary, fontSize: Typography.xs },

  processingOverlay: {
    ...StyleSheet.absoluteFillObject, zIndex: 100,
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  procTitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 22, fontWeight: '700', color: Colors.charcoal, marginTop: 8 },
  procSub:   { fontSize: 11, color: Colors.stone, letterSpacing: 0.3, marginBottom: 8 },
  stepsRow:  { flexDirection: 'row', gap: 20, marginTop: 12 },
  stepItem:  { alignItems: 'center', gap: 5 },
  stepDot:   { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.pebble },
  stepLabel: { fontSize: 9, color: Colors.stone, letterSpacing: 0.2, textAlign: 'center' },
});