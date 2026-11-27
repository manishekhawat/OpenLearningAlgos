import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProgress } from '../components/Progress';
import { lessons } from '../lessons/lessons';
import { colors, mono, radius } from '../theme';

export default function Home() {
  const { done } = useProgress();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.kicker}>ALGO BYTES</Text>
        <Text style={styles.title}>Algorithm patterns, one tap at a time</Text>
        <Text style={styles.sub}>
          Six patterns that solve a huge share of coding interview problems. Each lesson is a short idea and a live demo you can
          step through.
        </Text>

        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {done.size} of {lessons.length} watched
          </Text>
          <View style={styles.dots}>
            {lessons.map((l) => (
              <View key={l.id} style={[styles.dot, { backgroundColor: done.has(l.id) ? l.color : colors.border }]} />
            ))}
          </View>
        </View>

        {lessons.map((l) => (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id } })}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
          >
              <View style={[styles.badge, { backgroundColor: l.color + '22', borderColor: l.color }]}>
                <Text style={[styles.badgeText, { color: l.color }]}>{String(l.number).padStart(2, '0')}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{l.title}</Text>
                <Text style={styles.cardTag}>{l.tagline}</Text>
              </View>
              {done.has(l.id) ? (
                <Text style={[styles.check, { color: l.color }]}>✓ done</Text>
              ) : (
                <Text style={styles.chev}>›</Text>
              )}
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  kicker: { color: colors.pointerA, fontFamily: mono, fontSize: 12, letterSpacing: 2, marginTop: 12 },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', lineHeight: 36 },
  sub: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 6 },
  progressText: { color: colors.muted, fontSize: 13 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 18, height: 6, borderRadius: 3 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  badge: { width: 46, height: 46, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: mono, fontWeight: '800', fontSize: 15 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  cardTag: { color: colors.muted, fontSize: 13, marginTop: 2 },
  chev: { color: colors.faint, fontSize: 26, marginRight: 4 },
  check: { fontSize: 12, fontWeight: '700' },
});
