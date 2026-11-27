import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useProgress } from '../../components/Progress';
import { Visualizer } from '../../components/Visualizer';
import { getLesson, lessons } from '../../lessons/lessons';
import { colors, mono, radius } from '../../theme';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = getLesson(String(id));
  const { markDone } = useProgress();
  const onFinish = useCallback(() => {
    if (lesson) markDone(lesson.id);
  }, [lesson, markDone]);

  if (!lesson) {
    return (
      <View style={styles.missing}>
        <Text style={styles.body}>Lesson not found.</Text>
      </View>
    );
  }

  const next = lessons[lesson.number] as (typeof lessons)[number] | undefined;

  return (
    <>
      <Stack.Screen options={{ title: lesson.title }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.kicker, { color: lesson.color }]}>PATTERN {String(lesson.number).padStart(2, '0')}</Text>
        <Text style={styles.title}>{lesson.title}</Text>
        <Text style={styles.tagline}>{lesson.tagline}</Text>
        <View style={styles.chips}>
          <Chip label="time" value={lesson.time} />
          <Chip label="space" value={lesson.space} />
        </View>

        <Section title="The idea" />
        {lesson.idea.map((line, i) => (
          <View key={i} style={styles.ideaRow}>
            <View style={[styles.ideaNum, { borderColor: lesson.color }]}>
              <Text style={[styles.ideaNumText, { color: lesson.color }]}>{i + 1}</Text>
            </View>
            <Text style={[styles.body, { flex: 1 }]}>{line}</Text>
          </View>
        ))}

        <Section title="Watch it work" hint="Tap Next, or Play to animate. New gives you fresh numbers." />
        <Visualizer key={lesson.id} lesson={lesson} onFinish={onFinish} />

        <Section title="The code" />
        <ScrollView horizontal style={styles.codeBox} contentContainerStyle={{ padding: 14 }}>
          <Text style={styles.code}>{lesson.code}</Text>
        </ScrollView>

        <Section title="Reach for it when" />
        <View style={styles.card}>
          {lesson.whenToUse.map((w, i) => (
            <Text key={i} style={[styles.body, i > 0 && { marginTop: 8 }]}>
              <Text style={{ color: lesson.color }}>→ </Text>
              {w}
            </Text>
          ))}
        </View>

        {next && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: next.id } })}
            style={({ pressed }) => [styles.next, { borderColor: next.color }, pressed && { opacity: 0.8 }]}>
              <Text style={styles.nextLabel}>Next pattern</Text>
              <Text style={[styles.nextTitle, { color: next.color }]}>{next.title} →</Text>
          </Pressable>
        )}
      </ScrollView>
    </>
  );
}

function Section({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={{ marginTop: 22, marginBottom: 10 }}>
      <Text style={styles.section}>{title}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipLabel}>{label}</Text>
      <Text style={styles.chipValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, maxWidth: 560, width: '100%', alignSelf: 'center' },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  kicker: { fontFamily: mono, fontSize: 12, letterSpacing: 2 },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', marginTop: 4 },
  tagline: { color: colors.muted, fontSize: 16, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipLabel: { color: colors.muted, fontSize: 12, fontFamily: mono },
  chipValue: { color: colors.text, fontSize: 12, fontWeight: '700', fontFamily: mono },
  section: { color: colors.text, fontSize: 19, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 13, marginTop: 3 },
  ideaRow: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'flex-start' },
  ideaNum: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  ideaNumText: { fontWeight: '800', fontSize: 13 },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  codeBox: { backgroundColor: '#0A0D12', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  code: { color: '#C9D4E5', fontFamily: mono, fontSize: 13, lineHeight: 20 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  next: {
    marginTop: 28,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 16,
    backgroundColor: colors.card,
  },
  nextLabel: { color: colors.muted, fontSize: 12, fontFamily: mono },
  nextTitle: { fontSize: 18, fontWeight: '800', marginTop: 4 },
});
