import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useCallback, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { locate } from '../../course';
import { Player } from '../../engine/Player';
import { useProgress } from '../../state/progress';
import { font, ink, radius } from '../../theme';

const PAD = 20;

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const at = locate(String(id));
  const { markDone, visit } = useProgress();
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 640) - PAD * 2;

  const lessonId = at?.lesson.id;
  useEffect(() => {
    if (lessonId) visit(lessonId);
  }, [lessonId, visit]);

  const onFinish = useCallback(() => {
    if (lessonId) markDone(lessonId);
  }, [lessonId, markDone]);

  if (!at) return <Text style={{ padding: 20 }}>Lesson not found</Text>;
  const { lesson, chapter, chapterIndex, index, next } = at;

  return (
    <>
      <Stack.Screen options={{ title: chapter.title }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.meta}>
          Lesson {chapterIndex + 1}.{index + 1}
        </Text>
        <Text style={styles.h1}>{lesson.title}</Text>
        <Text style={styles.lede}>{lesson.summary}</Text>

        <View style={{ marginTop: 20 }}>
          <Player key={lesson.id} lesson={lesson} width={contentW} onFinish={onFinish} />
        </View>

        <Text style={styles.h2}>How it works</Text>
        {lesson.points.map((p, i) => (
          <Text key={i} style={styles.body}>
            {p}
          </Text>
        ))}

        {(lesson.time || lesson.space) && (
          <View style={styles.cost}>
            {lesson.time && (
              <View style={styles.costCell}>
                <Text style={styles.costLabel}>Time</Text>
                <Text style={styles.costValue}>{lesson.time}</Text>
              </View>
            )}
            {lesson.space && (
              <View style={[styles.costCell, lesson.time ? styles.costDivider : null]}>
                <Text style={styles.costLabel}>Extra space</Text>
                <Text style={styles.costValue}>{lesson.space}</Text>
              </View>
            )}
          </View>
        )}

        {lesson.code && (
          <>
            <Text style={styles.h2}>In code</Text>
            <ScrollView horizontal style={styles.codeBox} contentContainerStyle={{ padding: 16 }} showsHorizontalScrollIndicator={false}>
              <Text style={styles.code}>{lesson.code.replace(/^ +/gm, (m) => '\u00a0'.repeat(m.length))}</Text>
            </ScrollView>
          </>
        )}

        {next && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: next.id } })}
            style={({ pressed }) => [styles.next, pressed && { backgroundColor: ink.raised }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.nextLabel}>Next lesson</Text>
              <Text style={styles.nextTitle}>{next.title}</Text>
            </View>
            <ChevronRight size={20} strokeWidth={1.5} color={ink.secondary} />
          </Pressable>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: PAD, paddingTop: 4, paddingBottom: 56, maxWidth: 640, width: '100%', alignSelf: 'center' },
  meta: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  h1: { fontFamily: font.medium, fontSize: 26, lineHeight: 32, color: ink.text, marginTop: 4, letterSpacing: -0.2 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 6 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginTop: 36, marginBottom: 8 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 25, color: ink.text, marginBottom: 12 },
  cost: {
    flexDirection: 'row',
    marginTop: 8,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: ink.hairline,
    backgroundColor: ink.card,
  },
  costCell: { flex: 1, paddingVertical: 12, paddingHorizontal: 16 },
  costDivider: { borderLeftWidth: 1, borderLeftColor: ink.hairline },
  costLabel: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  costValue: { fontFamily: font.monoMedium, fontSize: 15, color: ink.text, marginTop: 2 },
  codeBox: { borderRadius: radius.card, backgroundColor: '#18181b' },
  code: { fontFamily: font.mono, fontSize: 13, lineHeight: 20, color: '#e4e4e7' },
  next: {
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: ink.hairline,
    backgroundColor: ink.card,
  },
  nextLabel: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  nextTitle: { fontFamily: font.medium, fontSize: 17, color: ink.text, marginTop: 2 },
});
