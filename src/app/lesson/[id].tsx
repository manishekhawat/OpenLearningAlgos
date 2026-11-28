import { router, Stack, useLocalSearchParams } from 'expo-router';
import { NotFound } from '../../components/NotFound';
import { Box, ChevronRight, PenLine } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { locate } from '../../courses';
import { Symbol } from '../../components/Symbol';
import { component } from '../../courses/electronics/components';
import { LabView } from '../../engine/LabView';
import { Player } from '../../engine/Player';
import { useProgress } from '../../state/progress';
import { Exercises, Quiz } from '../../components/Practice';
import { useContent } from '../../content/store';
import { sources3d } from '../../three/sources';
import { ModelViewer } from '../../three/Viewer';
import { applyCourse, font, ink, radius } from '../../theme';

const PAD = 20;

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const at = locate(String(id));
  const { markDone, visit, saveQuiz } = useProgress();
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 640) - PAD * 2;
  const [tab, setTab] = useState<'overview' | 'parts' | 'lab' | 'maths' | 'practice'>('overview');
  const [view, setView] = useState<'2d' | '3d'>('2d');
  const [pick3d, setPick3d] = useState(0);
  useContent();

  const lessonId = at?.lesson.id;
  useEffect(() => {
    if (lessonId) visit(lessonId);
  }, [lessonId, visit]);

  const onFinish = useCallback(() => {
    if (lessonId) markDone(lessonId);
  }, [lessonId, markDone]);

  if (!at) return <NotFound what="Lesson" />;
  const { lesson, chapter, chapterIndex, index, next, course } = at;
  applyCourse(course.id);
  const src3d = sources3d(lesson);
  const pick = Math.min(pick3d, Math.max(0, src3d.length - 1));
  const practice = (lesson.doc.quiz?.length ?? 0) + (lesson.doc.exercises?.length ?? 0) > 0;

  return (
    <>
      <Stack.Screen options={{ title: chapter.title }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.meta}>
          Lesson {chapterIndex + 1}.{index + 1}
        </Text>
        <Text style={styles.h1}>{lesson.title}</Text>
        <Text style={styles.lede}>{lesson.summary}</Text>

        {src3d.length > 0 && (
          <View style={styles.seg} accessibilityRole="tablist">
            {(
              [
                ['2d', '2D diagram', PenLine],
                ['3d', '3D model', Box],
              ] as const
            ).map(([k, label, Icon]) => (
              <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: view === k }} onPress={() => setView(k)} style={[styles.segBtn, view === k && styles.segOn]}>
                <Icon size={15} strokeWidth={1.75} color={view === k ? ink.text : ink.muted} />
                <Text style={[styles.segText, view === k && { color: ink.text }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={{ marginTop: src3d.length ? 12 : 20 }}>
          {view === '2d' || !src3d.length ? (
            <Player key={lesson.id} lesson={lesson} width={contentW} onFinish={onFinish} />
          ) : (
            <View>
              {src3d.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  {src3d.map((s, i) => (
                    <Pressable key={s.def.key} accessibilityRole="tab" accessibilityState={{ selected: i === pick }} onPress={() => setPick3d(i)} style={[styles.chip, i === pick && styles.chipOn]}>
                      <Text style={[styles.chipText, i === pick && { color: '#fff' }]}>{s.label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              {lesson.doc.views.model?.caption && pick === 0 && <Text style={styles.caption}>{lesson.doc.views.model.caption}</Text>}
              <ModelViewer
                key={src3d[pick].def.key}
                def={src3d[pick].def}
                width={contentW}
                onAR={() => router.push({ pathname: '/ar/[id]', params: { id: lesson.id, src: String(pick) } })}
              />
            </View>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={{ paddingRight: 8 }} accessibilityRole="tablist">
          {(
            [
              ['overview', 'Overview'],
              ['parts', 'Components'],
              ['lab', 'Try it'],
              ['maths', course.codeLabel],
              ['practice', 'Practice'],
            ] as const
          )
            .filter(([k]) => (k === 'lab' ? !!lesson.lab : k === 'maths' ? !!lesson.code : k === 'parts' ? !!lesson.parts?.length : k === 'practice' ? practice : true))
            .map(([k, label]) => (
              <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
                <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{label}</Text>
              </Pressable>
            ))}
        </ScrollView>

        {tab === 'overview' &&
          lesson.points.map((p, i) => (
            <Text key={i} style={styles.body}>
              {p}
            </Text>
          ))}

        {tab === 'overview' && (lesson.time || lesson.space) && (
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

        {tab === 'parts' &&
          (lesson.parts ?? []).map((key) => {
            const c = component(key);
            if (!c) return null;
            return (
              <View key={key} style={styles.partRow}>
                <View style={styles.partSym}>
                  <Symbol parts={c.symbol} width={84} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.partName}>{c.name}</Text>
                  <Text style={styles.partWhat}>{c.what}</Text>
                </View>
              </View>
            );
          })}

        {tab === 'practice' && (
          <View style={{ gap: 16 }}>
            {!!lesson.doc.quiz?.length && <Quiz key={lesson.id} questions={lesson.doc.quiz} onDone={(s, t) => saveQuiz(lesson.id, s, t)} />}
            {!!lesson.doc.exercises?.length && <Exercises items={lesson.doc.exercises} />}
          </View>
        )}

        {tab === 'lab' && lesson.lab && <LabView key={lesson.id} lab={lesson.lab} width={contentW} />}

        {tab === 'maths' && lesson.code && (
          course.codeStyle === 'maths' ? (
            <View style={styles.maths}>
              <Text style={styles.mathsText}>{lesson.code}</Text>
            </View>
          ) : (
            <ScrollView horizontal style={styles.codeBox} contentContainerStyle={{ padding: 16 }} showsHorizontalScrollIndicator={false}>
              <Text style={styles.code}>{lesson.code.replace(/^ +/gm, (m) => '\u00a0'.repeat(m.length))}</Text>
            </ScrollView>
          )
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
  tabs: { flexGrow: 0, marginTop: 32, marginBottom: 16, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  tab: { paddingVertical: 12, marginRight: 18, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabOn: { borderBottomColor: ink.text },
  tabText: { fontFamily: font.medium, fontSize: 15, color: ink.muted },
  tabTextOn: { color: ink.text },
  chips: { gap: 8, paddingBottom: 12 },
  seg: { flexDirection: 'row', marginTop: 20, padding: 3, borderRadius: 12, backgroundColor: ink.raised, alignSelf: 'flex-start' },
  segBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 14, borderRadius: 9 },
  segOn: { backgroundColor: ink.card, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontFamily: font.medium, fontSize: 14, color: ink.muted },
  caption: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginBottom: 10 },
  chip: { height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card, justifyContent: 'center' },
  chipOn: { backgroundColor: ink.text, borderColor: ink.text },
  chipText: { fontFamily: font.medium, fontSize: 13, color: ink.text },
  partRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  partSym: { width: 84, height: 52, borderRadius: 8, backgroundColor: ink.paper, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  partName: { fontFamily: font.medium, fontSize: 15, color: ink.text },
  partWhat: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 2 },
  maths: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, padding: 16 },
  mathsText: { fontFamily: font.mono, fontSize: 14, lineHeight: 24, color: ink.text },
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
