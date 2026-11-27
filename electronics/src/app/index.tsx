import { router } from 'expo-router';
import { ChevronRight, Cpu, Settings as Cog } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { chapters, lessonCount, locate } from '../course';
import { useProgress } from '../state/progress';
import { font, ink, radius, tones } from '../theme';

/** A copper loop with a lit LED on it: the app's mark. */
function Mark() {
  return (
    <View style={{ width: 22, height: 20, justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 1, right: 1, top: 3, bottom: 3, borderWidth: 2, borderColor: ink.copper, borderRadius: 4 }} />
      <View style={{ position: 'absolute', right: -2, top: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: '#f59e0b' }} />
    </View>
  );
}

export default function Home() {
  const { done, last } = useProgress();

  const resume = useMemo(() => {
    if (last) {
      const at = locate(last);
      if (at && !done.has(at.lesson.id)) return at;
      if (at?.next) return locate(at.next.id);
    }
    for (const c of chapters) for (const l of c.lessons) if (!done.has(l.id)) return locate(l.id);
    return locate(chapters[0].lessons[0].id);
  }, [last, done]);

  const started = done.size > 0 || !!last;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.brand}>
          <Mark />
          <Text style={styles.wordmark}>Volt Bytes</Text>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Components" onPress={() => router.push('/components')} style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: ink.raised }]}>
            <Cpu size={18} strokeWidth={1.5} color={ink.secondary} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: ink.raised }]}>
            <Cog size={18} strokeWidth={1.5} color={ink.secondary} />
          </Pressable>
        </View>

        <Text style={styles.h1}>Electronics from the first circuit to logic chips</Text>
        <Text style={styles.lede}>
          {lessonCount} short lessons in {chapters.length} chapters. Build each circuit one step at a time and watch the current flow.
        </Text>

        {resume && (
          <Pressable
            onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: resume.lesson.id } })}
            style={({ pressed }) => [styles.resume, pressed && { transform: [{ scale: 0.99 }] }]}
            accessibilityRole="button"
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.resumeMeta}>
                {started ? 'Up next' : 'Start here'} in chapter {resume.chapterIndex + 1}
              </Text>
              <Text style={styles.resumeTitle}>{resume.lesson.title}</Text>
              <Text style={styles.resumeSub} numberOfLines={2}>
                {resume.lesson.summary}
              </Text>
            </View>
            <View style={styles.resumeBtn}>
              <Text style={styles.resumeBtnText}>{started ? 'Continue' : 'Start'}</Text>
            </View>
          </Pressable>
        )}

        <View style={styles.sectionHead}>
          <Text style={styles.h2}>Chapters</Text>
          <Text style={styles.count}>
            {done.size} of {lessonCount} done
          </Text>
        </View>

        <View style={styles.list}>
          {chapters.map((c, i) => {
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
                      <View style={[styles.barFill, { width: `${(d / n) * 100}%`, backgroundColor: d === n ? tones.done.edge : ink.accent }]} />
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ink.bg },
  page: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40 },
  iconBtn: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card, marginLeft: 8 },
  wordmark: { fontFamily: font.semibold, fontSize: 17, color: ink.text },
  h1: { fontFamily: font.medium, fontSize: 30, lineHeight: 36, color: ink.text, marginTop: 32, letterSpacing: -0.3 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 12 },
  resume: {
    marginTop: 24,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: ink.paper,
    borderWidth: 1,
    borderColor: ink.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  resumeMeta: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  resumeTitle: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: ink.text, marginTop: 4 },
  resumeSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 4 },
  resumeBtn: { height: 40, paddingHorizontal: 16, borderRadius: radius.control, backgroundColor: ink.text, justifyContent: 'center' },
  resumeBtnText: { fontFamily: font.medium, fontSize: 14, color: '#fff' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 40, marginBottom: 8 },
  h2: { fontFamily: font.medium, fontSize: 20, color: ink.text },
  count: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  list: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  num: { width: 22, fontFamily: font.mono, fontSize: 13, color: ink.muted, fontVariant: ['tabular-nums'] },
  rowTitle: { fontFamily: font.medium, fontSize: 16, color: ink.text },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: ink.raised, overflow: 'hidden' },
  barFill: { height: 3 },
  rowCount: { fontFamily: font.mono, fontSize: 12, color: ink.muted, minWidth: 64, textAlign: 'right' },
});
