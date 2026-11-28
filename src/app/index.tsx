import { router } from 'expo-router';
import { ChevronRight, Settings as Cog } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { courseLessons, courses, lessonCount, locate } from '../courses';
import { useProgress } from '../state/progress';
import { Thumb } from '../three/Viewer';
import { useContent } from '../content/store';
import { font, ink, radius, themeOf } from '../theme';

/** Four small tiles, one per course colour: the app's mark. */
function Mark() {
  const ids = ['algorithms', 'system-design', 'electronics', 'makers'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 18, gap: 2 }}>
      {ids.map((id) => (
        <View key={id} style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: themeOf(id).accent }} />
      ))}
    </View>
  );
}

export default function Home() {
  const { done, last } = useProgress();
  const content = useContent();
  const resume = useMemo(() => (last ? locate(last) : undefined), [last]);
  const upNext = resume && done.has(resume.lesson.id) && resume.next ? locate(resume.next.id) : resume;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.brand}>
          <Mark />
          <Text style={styles.wordmark}>Open Learning Courses</Text>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: ink.raised }]}>
            <Cog size={18} strokeWidth={1.5} color={ink.secondary} />
          </Pressable>
        </View>

        <Text style={styles.h1}>Learn by watching it work</Text>
        <Text style={styles.lede}>
          {courses.length} courses, {lessonCount} short lessons. Every lesson is a diagram you step through, and many have a circuit you can play with.
        </Text>

        {content.status === 'updated' && content.newLessons > 0 && (
          <View style={styles.news} accessibilityLiveRegion="polite">
            <View style={[styles.newsDot, { backgroundColor: ink.positive }]} />
            <Text style={styles.newsText}>
              {content.newLessons === 1 ? '1 new lesson arrived' : `${content.newLessons} new lessons arrived`}. No app update needed.
            </Text>
          </View>
        )}

        {upNext && (
          <Pressable
            onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: upNext.lesson.id } })}
            style={({ pressed }) => [styles.resume, { borderLeftColor: themeOf(upNext.course.id).accent }, pressed && { transform: [{ scale: 0.99 }] }]}
            accessibilityRole="button"
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.resumeMeta}>Continue in {upNext.course.title}</Text>
              <Text style={styles.resumeTitle}>{upNext.lesson.title}</Text>
            </View>
            <View style={styles.resumeBtn}>
              <Text style={styles.resumeBtnText}>Continue</Text>
            </View>
          </Pressable>
        )}

        <Text style={styles.h2}>Courses</Text>
        {courses.map((c) => {
          const all = courseLessons(c);
          const d = all.filter((l) => done.has(l.id)).length;
          const t = themeOf(c.id);
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/course/[id]', params: { id: c.id } })}
              style={({ pressed }) => [styles.card, pressed && { backgroundColor: ink.raised }]}
            >
              <View style={[styles.swatch, { backgroundColor: t.accentSoft, borderColor: t.accent }]}>
                <View style={[styles.swatchDot, { backgroundColor: t.accent }]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.area}>{c.area}</Text>
                <Text style={styles.cardTitle}>{c.title}</Text>
                <Text style={styles.cardSub}>{c.tagline}</Text>
                <View style={styles.meta}>
                  <View style={styles.bar}>
                    <View style={[styles.barFill, { width: `${(d / all.length) * 100}%`, backgroundColor: t.accent }]} />
                  </View>
                  <Text style={styles.count}>
                    {d ? `${d}/${all.length}` : `${c.chapters.length} chapters, ${all.length} lessons`}
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
            </Pressable>
          );
        })}

        <Text style={styles.h2}>Workbench</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/workbench')} style={({ pressed }) => [styles.bench, pressed && { backgroundColor: ink.raised }]}>
          <View style={styles.benchThumbs}>
            {['uno', 'pi5', 'breadboard'].map((k) => (
              <View key={k} style={styles.benchThumb}>
                <Thumb modelKey={k} size={92} />
              </View>
            ))}
          </View>
          <View style={styles.benchText}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>3D workbench</Text>
              <Text style={styles.cardSub}>Turn an Arduino, a Raspberry Pi 4 and 5, a breadboard and 25 parts around in 3D.</Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ink.bg },
  page: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40 },
  wordmark: { fontFamily: font.semibold, fontSize: 17, color: ink.text },
  iconBtn: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card },
  h1: { fontFamily: font.medium, fontSize: 30, lineHeight: 36, color: ink.text, marginTop: 32, letterSpacing: -0.3 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 12 },
  resume: { marginTop: 24, padding: 16, borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, borderLeftWidth: 3, flexDirection: 'row', alignItems: 'center', gap: 16 },
  resumeMeta: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  resumeTitle: { fontFamily: font.medium, fontSize: 17, lineHeight: 22, color: ink.text, marginTop: 4 },
  resumeBtn: { height: 40, paddingHorizontal: 16, borderRadius: radius.control, backgroundColor: ink.text, justifyContent: 'center' },
  resumeBtnText: { fontFamily: font.medium, fontSize: 14, color: '#fff' },
  h2: { fontFamily: font.medium, fontSize: 20, color: ink.text, marginTop: 36, marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, marginBottom: 10, borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline },
  swatch: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  swatchDot: { width: 12, height: 12, borderRadius: 6 },
  cardTitle: { fontFamily: font.medium, fontSize: 17, color: ink.text },
  cardSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: ink.raised, overflow: 'hidden' },
  barFill: { height: 3 },
  count: { fontFamily: font.mono, fontSize: 11, color: ink.muted },
  area: { fontFamily: font.regular, fontSize: 12, color: ink.muted, marginBottom: 2 },
  news: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, padding: 12, borderRadius: radius.control, backgroundColor: '#ecf7ef' },
  newsDot: { width: 8, height: 8, borderRadius: 4 },
  newsText: { flex: 1, fontFamily: font.regular, fontSize: 14, color: '#14532d' },
  bench: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  benchThumbs: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#fff', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  benchThumb: { alignItems: 'center' },
  benchText: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
});
