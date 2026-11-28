import { Stack } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { courses, lessonCount } from '../courses';
import { useContent } from '../content/store';
import { useProgress, type Settings } from '../state/progress';
import { font, ink, radius } from '../theme';

const ROWS: { key: keyof Settings; title: string; sub: string }[] = [
  { key: 'showCurrent', title: 'Show the current', sub: 'Moving dots along wires that carry current' },
  { key: 'reduceMotion', title: 'Reduce motion', sub: 'Changes happen instantly instead of animating' },
];

export default function SettingsScreen() {
  const { settings, setSetting, reset, done } = useProgress();
  const content = useContent();
  const statusText = { bundled: 'Using the lessons built into the app', cached: 'Using lessons downloaded earlier', checking: 'Checking for new lessons…', updated: content.newLessons ? `Updated: ${content.newLessons} new lessons` : 'Updated to the latest lessons', current: 'Up to date', offline: 'Could not reach the lesson server. Using the lessons on this phone.' }[content.status];
  const confirmReset = () => {
    if (Platform.OS === 'web') {
      reset();
      return;
    }
    Alert.alert('Reset progress', `This clears ${done.size} finished lessons. It cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: reset },
    ]);
  };
  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>Settings</Text>
        <View style={styles.list}>
          {ROWS.map((r, i) => (
            <View key={r.key} style={[styles.row, i > 0 && styles.rowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{r.title}</Text>
                <Text style={styles.sub}>{r.sub}</Text>
              </View>
              <Switch value={settings[r.key]} onValueChange={(v) => setSetting(r.key, v)} trackColor={{ true: ink.accent, false: ink.raised }} thumbColor="#fff" />
            </View>
          ))}
        </View>
        <Text style={styles.h2}>Lessons</Text>
        <View style={styles.list}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {courses.length} courses, {lessonCount} lessons
              </Text>
              <Text style={styles.sub}>{statusText}</Text>
              <Text style={styles.sub}>Content from {content.index.updated.slice(0, 10)}</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" disabled={content.status === 'checking'} onPress={content.refresh} style={({ pressed }) => [styles.row, styles.rowBorder, pressed && { backgroundColor: ink.raised }]}>
            <Text style={[styles.title, { color: ink.accent }]}>Check for new lessons</Text>
          </Pressable>
        </View>

        <Pressable accessibilityRole="button" onPress={confirmReset} style={({ pressed }) => [styles.reset, pressed && { backgroundColor: ink.raised }]}>
          <Text style={styles.resetText}>Reset progress</Text>
          <Text style={styles.sub}>{done.size} lessons marked done</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text, marginBottom: 16 },
  list: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  title: { fontFamily: font.medium, fontSize: 16, color: ink.text },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: ink.secondary, marginTop: 2 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginTop: 28, marginBottom: 10 },
  reset: { marginTop: 24, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card },
  resetText: { fontFamily: font.medium, fontSize: 16, color: '#b91c1c' },
});
