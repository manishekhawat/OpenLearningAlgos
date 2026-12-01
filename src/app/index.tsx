import { router } from 'expo-router';
import { ChevronRight, Download, Search, Settings as Cog } from 'lucide-react-native';
import { useMemo } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Mark } from '../components/Mark';
import { NavCard } from '../components/Nav';
import { Seo } from '../components/Seo';
import { courseLessons, courses, lessonCount, locate } from '../courses';
import { useContent } from '../content/store';
import { courseHref, lessonHref } from '../nav';
import { APK_URL, SITE_NAME, SITE_URL } from '../site';
import { useProgress } from '../state/progress';
import { Thumb } from '../three/Viewer';
import { font, ink, radius, themeOf } from '../theme';

export default function Home() {
  const { done, last } = useProgress();
  const content = useContent();
  const resume = useMemo(() => (last ? locate(last) : undefined), [last]);
  const upNext = resume && done.has(resume.lesson.id) && resume.next ? locate(resume.next.id) : resume;
  const areas = content.index.areas ?? [];
  const grouped = areas.length
    ? areas.map((a) => ({ ...a, courses: courses.filter((c) => c.area === a.id) })).filter((a) => a.courses.length)
    : [{ id: 'all', title: 'Courses', blurb: '', courses }];
  const ungrouped = courses.filter((c) => !areas.some((a) => a.id === c.area));
  if (areas.length && ungrouped.length) grouped.push({ id: 'more', title: 'More', blurb: '', courses: ungrouped });
  const paths = content.index.paths ?? [];
  const started = courses.filter((c) => courseLessons(c).some((l) => done.has(l.id)));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Seo
        title={SITE_NAME}
        description={`Free visual lessons in algorithms, system design, networking, electronics, Arduino, Raspberry Pi and robotics. ${lessonCount} short lessons you step through, build in 3D and try out.`}
        path="/"
        jsonLd={[
          { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search?q={query}`, 'query-input': 'required name=query' } },
          { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/og/logo.png` },
        ]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.brand}>
          <Mark size={22} />
          <Text style={styles.wordmark}>{SITE_NAME}</Text>
          <View style={{ flex: 1 }} />
          <NavCard href="/search" label="Search lessons" style={styles.iconBtn}>
            <Search size={18} strokeWidth={1.5} color={ink.secondary} />
          </NavCard>
          <NavCard href="/settings" label="Settings" style={styles.iconBtn}>
            <Cog size={18} strokeWidth={1.5} color={ink.secondary} />
          </NavCard>
        </View>

        <Text style={styles.h1} role="heading" aria-level={1}>
          Learn how things work, one step at a time
        </Text>
        <Text style={styles.lede}>
          Free, visual lessons for students and makers: algorithms, system design, networking, electronics, Arduino, Raspberry Pi and robotics. Step through each idea as a diagram, build the circuit on a 3D breadboard, try it in a live lab, then check yourself with a quiz.
        </Text>
        <Text style={styles.stats}>
          {courses.length} courses · {lessonCount} lessons · no ads, no account
        </Text>
        {Platform.OS === 'web' && (
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(APK_URL)} style={styles.getApp}>
            <Download size={16} color={ink.onText} />
            <Text style={styles.getAppText}>Get the Android app</Text>
          </Pressable>
        )}

        {content.status === 'updated' && content.newLessons > 0 && (
          <View style={styles.news} accessibilityLiveRegion="polite">
            <View style={[styles.newsDot, { backgroundColor: ink.positive }]} />
            <Text style={styles.newsText}>
              {content.newLessons === 1 ? '1 new lesson arrived' : `${content.newLessons} new lessons arrived`}. No app update needed.
            </Text>
          </View>
        )}

        {upNext && (
          <NavCard href={lessonHref(upNext.lesson.id)} style={[styles.resume, { borderLeftColor: themeOf(upNext.course.id).accent }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.resumeMeta}>Continue in {upNext.course.title}</Text>
              <Text style={styles.resumeTitle}>{upNext.lesson.title}</Text>
            </View>
            <View style={styles.resumeBtn}>
              <Text style={styles.resumeBtnText}>Continue</Text>
            </View>
          </NavCard>
        )}

        {started.length === 0 && paths.length > 0 && (
          <>
            <Text style={styles.h2} role="heading" aria-level={2}>
              Not sure where to start?
            </Text>
            {paths.map((p) => (
              <NavCard key={p.id} href={lessonHref(p.steps[0].lesson)} style={styles.path}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{p.title}</Text>
                  <Text style={styles.cardSub}>{p.blurb}</Text>
                  <Text style={styles.pathSteps}>{p.steps.map((x) => x.label).join('  →  ')}</Text>
                </View>
                <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
              </NavCard>
            ))}
          </>
        )}

        {grouped.map((g) => (
          <View key={g.id}>
            <Text style={styles.h2} role="heading" aria-level={2}>
              {g.title}
            </Text>
            {g.courses.map((c) => {
              const all = courseLessons(c);
              const d = all.filter((l) => done.has(l.id)).length;
              const t = themeOf(c.id);
              return (
                <NavCard key={c.id} href={courseHref(c.id)} style={styles.card}>
                  <View style={[styles.swatch, { backgroundColor: t.accentSoft, borderColor: t.accent }]}>
                    <View style={[styles.swatchDot, { backgroundColor: t.accent }]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{c.title}</Text>
                    <Text style={styles.cardSub}>{c.tagline}</Text>
                    <View style={styles.meta}>
                      <View style={styles.bar}>
                        <View style={[styles.barFill, { width: `${(d / all.length) * 100}%`, backgroundColor: t.accent }]} />
                      </View>
                      <Text style={styles.count}>{d ? `${d}/${all.length}` : `${c.chapters.length} chapters, ${all.length} lessons`}</Text>
                    </View>
                  </View>
                  <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
                </NavCard>
              );
            })}
          </View>
        ))}

        <Text style={styles.h2} role="heading" aria-level={2}>
          Workbench
        </Text>
        <NavCard href="/workbench" style={styles.bench}>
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
        </NavCard>

        <View style={styles.footer}>
          <NavCard href="/about" style={styles.footLink}>
            <Text style={styles.footText}>About</Text>
          </NavCard>
          <NavCard href="/privacy" style={styles.footLink}>
            <Text style={styles.footText}>Privacy</Text>
          </NavCard>
          <NavCard href="/components" style={styles.footLink}>
            <Text style={styles.footText}>Components</Text>
          </NavCard>
        </View>
        <Text style={styles.licence}>Lessons are free to reuse under CC BY 4.0. Code under the MIT licence.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ink.bg },
  page: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  wordmark: { fontFamily: font.semibold, fontSize: 17, color: ink.text },
  iconBtn: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card },
  h1: { fontFamily: font.medium, fontSize: 30, lineHeight: 36, color: ink.text, marginTop: 32, letterSpacing: -0.3 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 12 },
  resume: { marginTop: 24, padding: 16, borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, borderLeftWidth: 3, flexDirection: 'row', alignItems: 'center', gap: 16 },
  resumeMeta: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  resumeTitle: { fontFamily: font.medium, fontSize: 17, lineHeight: 22, color: ink.text, marginTop: 4 },
  resumeBtn: { minHeight: 44, paddingHorizontal: 16, borderRadius: radius.control, backgroundColor: ink.text, justifyContent: 'center' },
  resumeBtnText: { fontFamily: font.medium, fontSize: 14, color: ink.onText },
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
  news: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, padding: 12, borderRadius: radius.control, backgroundColor: ink.raised },
  newsDot: { width: 8, height: 8, borderRadius: 4 },
  newsText: { flex: 1, fontFamily: font.regular, fontSize: 14, color: ink.text },
  bench: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  benchThumbs: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: ink.card, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  benchThumb: { alignItems: 'center' },
  benchText: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  stats: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginTop: 12 },
  getApp: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16, borderRadius: radius.control, backgroundColor: ink.text, marginTop: 16 },
  getAppText: { fontFamily: font.medium, fontSize: 15, color: ink.onText },
  path: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, marginBottom: 10, borderRadius: radius.card, backgroundColor: ink.accentSoft },
  pathSteps: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: ink.secondary, marginTop: 8 },
  footer: { flexDirection: 'row', gap: 4, marginTop: 36, flexWrap: 'wrap' },
  footLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  footText: { fontFamily: font.medium, fontSize: 14, color: ink.secondary },
  licence: { fontFamily: font.regular, fontSize: 12, color: ink.muted, marginTop: 4, paddingHorizontal: 10 },
});
