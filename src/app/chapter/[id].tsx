import { router, Stack, useLocalSearchParams } from 'expo-router';
import { NotFound } from '../../components/NotFound';
import { Check, ChevronRight, ListChecks } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { findChapter } from '../../courses';
import { useContent } from '../../content/store';
import { useProgress } from '../../state/progress';
import { applyCourse, font, ink, radius, tones } from '../../theme';

export default function ChapterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useContent();
  const found = findChapter(String(id));
  const { done, quiz } = useProgress();
  if (!found) return <NotFound what="Chapter" />;
  const { chapter, course, index: ci } = found;
  applyCourse(course.id);
  const d = chapter.lessons.filter((l) => done.has(l.id)).length;

  return (
    <>
      <Stack.Screen options={{ title: course.title }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>{chapter.title}</Text>
        <Text style={styles.lede}>{chapter.blurb}</Text>
        <Text style={styles.count}>
          {d} of {chapter.lessons.length} done
        </Text>

        <View style={styles.list}>
          {chapter.lessons.map((l, i) => {
            const isDone = done.has(l.id);
            return (
              <Pressable
                key={l.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: l.id } })}
                style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { backgroundColor: ink.raised }]}
              >
                <View style={[styles.badge, isDone && { backgroundColor: tones.done.bg, borderColor: tones.done.edge }]}>
                  {isDone ? (
                    <Check size={14} strokeWidth={2} color={tones.done.text} />
                  ) : (
                    <Text style={styles.badgeText}>{i + 1}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{l.title}</Text>
                  <Text style={styles.rowSub} numberOfLines={2}>
                    {l.summary}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {(chapter.doc.quiz?.length || chapter.doc.exercises?.length) ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/practice/[id]', params: { id: chapter.id } })} style={({ pressed }) => [styles.practice, pressed && { backgroundColor: ink.raised }]}>
            <ListChecks size={20} strokeWidth={1.5} color={ink.accent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Check what you learned</Text>
              <Text style={styles.rowSub}>
                {[quiz[chapter.id] ? `Best ${quiz[chapter.id].best}/${quiz[chapter.id].total}` : '', chapter.doc.quiz?.length ? `${chapter.doc.quiz.length} questions` : '', chapter.doc.exercises?.length ? `${chapter.doc.exercises.length} exercise${chapter.doc.exercises.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ')}
              </Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </Pressable>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  practice: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16, padding: 16, borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline },
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text, letterSpacing: -0.2 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 8 },
  count: { fontFamily: font.mono, fontSize: 12, color: ink.muted, marginTop: 16, marginBottom: 8 },
  list: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14, alignItems: 'flex-start' },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: ink.hairlineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  badgeText: { fontFamily: font.mono, fontSize: 12, color: ink.secondary },
  rowTitle: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, color: ink.text },
  rowSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 2 },
});
