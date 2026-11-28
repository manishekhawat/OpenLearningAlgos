import { router, Stack, useLocalSearchParams } from 'expo-router';
import { NotFound } from '../../components/NotFound';
import { Box, ChevronRight, Cpu } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { courseLessons, getCourse } from '../../courses';
import { useProgress } from '../../state/progress';
import { useContent } from '../../content/store';
import { applyCourse, font, ink, radius, themeOf, tones } from '../../theme';

export default function CourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useContent();
  const course = getCourse(String(id));
  const { done } = useProgress();
  if (!course) return <NotFound what="Course" />;
  applyCourse(course.id);
  const t = themeOf(course.id);
  const all = courseLessons(course);
  const next = all.find((l) => !done.has(l.id)) ?? all[0];

  return (
    <>
      <Stack.Screen options={{ title: course.title }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>{course.tagline}</Text>
        <Text style={styles.lede}>{course.blurb}</Text>

        <Pressable
          onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: next.id } })}
          style={({ pressed }) => [styles.resume, { backgroundColor: t.paper }, pressed && { transform: [{ scale: 0.99 }] }]}
          accessibilityRole="button"
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.resumeMeta}>{done.size && all.some((l) => done.has(l.id)) ? 'Up next' : 'Start here'}</Text>
            <Text style={styles.resumeTitle}>{next.title}</Text>
            <Text style={styles.resumeSub} numberOfLines={2}>
              {next.summary}
            </Text>
          </View>
          <View style={[styles.resumeBtn, { backgroundColor: t.accent }]}>
            <Text style={styles.resumeBtnText}>Go</Text>
          </View>
        </Pressable>

        {course.hasComponents && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/components')} style={({ pressed }) => [styles.link, pressed && { backgroundColor: ink.raised }]}>
            <Cpu size={18} strokeWidth={1.5} color={ink.secondary} />
            <Text style={styles.linkText}>Components library</Text>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </Pressable>
        )}

        {(course.id === 'makers' || course.id === 'electronics') && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/workbench')} style={({ pressed }) => [styles.link, pressed && { backgroundColor: ink.raised }]}>
            <Box size={18} strokeWidth={1.5} color={ink.secondary} />
            <Text style={styles.linkText}>3D workbench</Text>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </Pressable>
        )}

        <View style={styles.sectionHead}>
          <Text style={styles.h2}>Chapters</Text>
          <Text style={styles.count}>
            {all.filter((l) => done.has(l.id)).length} of {all.length} done
          </Text>
        </View>
        <View style={styles.list}>
          {course.chapters.map((c, i) => {
            const n = c.lessons.length;
            const d = c.lessons.filter((l) => done.has(l.id)).length;
            return (
              <Pressable
                key={c.id}
                onPress={() => router.push({ pathname: '/chapter/[id]', params: { id: c.id } })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, i > 0 && styles.rowBorder, pressed && { backgroundColor: ink.raised }]}
              >
                <Text style={styles.num}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{c.title}</Text>
                  <View style={styles.rowMeta}>
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${(d / n) * 100}%`, backgroundColor: d === n ? tones.done.edge : t.accent }]} />
                    </View>
                    <Text style={styles.rowCount}>{d ? `${d}/${n}` : `${n} lessons`}</Text>
                  </View>
                </View>
                <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text, letterSpacing: -0.2 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 8 },
  resume: { marginTop: 24, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, flexDirection: 'row', alignItems: 'center', gap: 16 },
  resumeMeta: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  resumeTitle: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: ink.text, marginTop: 4 },
  resumeSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 4 },
  resumeBtn: { height: 40, paddingHorizontal: 18, borderRadius: radius.control, justifyContent: 'center' },
  resumeBtnText: { fontFamily: font.medium, fontSize: 14, color: '#fff' },
  link: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card },
  linkText: { flex: 1, fontFamily: font.medium, fontSize: 15, color: ink.text },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 36, marginBottom: 8 },
  h2: { fontFamily: font.medium, fontSize: 20, color: ink.text },
  count: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  list: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  num: { width: 22, fontFamily: font.mono, fontSize: 13, color: ink.muted },
  rowTitle: { fontFamily: font.medium, fontSize: 16, color: ink.text },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: ink.raised, overflow: 'hidden' },
  barFill: { height: 3 },
  rowCount: { fontFamily: font.mono, fontSize: 12, color: ink.muted, minWidth: 64, textAlign: 'right' },
});
