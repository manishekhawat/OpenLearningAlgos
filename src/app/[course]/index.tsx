import { Stack, useLocalSearchParams } from 'expo-router';
import { Box, Check, ChevronRight, Cpu, FileText, Search } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { NavCard } from '../../components/Nav';
import { NotFound } from '../../components/NotFound';
import { crumbs, Seo } from '../../components/Seo';
import { courseLessons, courses, getCourse } from '../../courses';
import { chapterHref, cheatsheetHref, courseHref, lessonHref } from '../../nav';
import { SITE_URL } from '../../site';
import { useProgress } from '../../state/progress';
import { useContent } from '../../content/store';
import { applyCourse, font, ink, radius, themeOf, tones } from '../../theme';

export function generateStaticParams() {
  return courses.map((c) => ({ course: c.id }));
}

export default function CourseScreen() {
  const { course: id } = useLocalSearchParams<{ course: string }>();
  useContent();
  const course = getCourse(String(id));
  const { done, quiz } = useProgress();
  if (!course) return <NotFound what="Course" />;
  applyCourse(course.id);
  const t = themeOf(course.id);
  const all = courseLessons(course);
  const next = all.find((l) => !done.has(l.id)) ?? all[0];
  const hasParts = all.some((l) => l.parts?.length);
  const hasModels = all.some((l) => (l as { doc?: { views: { model?: unknown } } }).doc?.views.model);

  return (
    <>
      <Stack.Screen options={{ title: course.title }} />
      <Seo
        title={`${course.title}: free interactive course`}
        description={`${course.tagline}. ${course.blurb} ${all.length} short lessons you step through, free.`}
        path={courseHref(course.id)}
        image={`${SITE_URL}/og/${course.id}.png`}
        jsonLd={[
          {
            '@type': 'Course',
            name: course.title,
            description: course.blurb,
            url: SITE_URL + courseHref(course.id),
            provider: { '@type': 'Organization', name: 'Stepwise Lab', url: SITE_URL },
            isAccessibleForFree: true,
            inLanguage: 'en',
            license: 'https://creativecommons.org/licenses/by/4.0/',
            hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: `PT${Math.round(all.reduce((a, l) => a + ((l as { doc?: { minutes?: number } }).doc?.minutes ?? 4), 0) / 60)}H` },
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', category: 'Free' },
          },
          crumbs([
            ['Courses', '/'],
            [course.title, courseHref(course.id)],
          ]),
        ]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.area}>{course.area}</Text>
        <Text style={styles.h1} role="heading" aria-level={1}>
          {course.title}
        </Text>
        <Text style={styles.tagline}>{course.tagline}</Text>
        <Text style={styles.lede}>{course.blurb}</Text>

        <NavCard href={lessonHref(next.id)} style={[styles.resume, { backgroundColor: t.paper }]}>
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
        </NavCard>

        <View style={styles.links}>
          <NavCard href={cheatsheetHref(course.id)} style={styles.link}>
            <FileText size={18} strokeWidth={1.5} color={ink.secondary} />
            <Text style={styles.linkText}>Cheatsheet</Text>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </NavCard>
          {hasParts && (
            <NavCard href="/components" style={styles.link}>
              <Cpu size={18} strokeWidth={1.5} color={ink.secondary} />
              <Text style={styles.linkText}>Components library</Text>
              <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
            </NavCard>
          )}
          {hasModels && (
            <NavCard href="/workbench" style={styles.link}>
              <Box size={18} strokeWidth={1.5} color={ink.secondary} />
              <Text style={styles.linkText}>3D workbench</Text>
              <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
            </NavCard>
          )}
          <NavCard href="/search" style={styles.link}>
            <Search size={18} strokeWidth={1.5} color={ink.secondary} />
            <Text style={styles.linkText}>Search lessons</Text>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </NavCard>
        </View>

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
              <NavCard key={c.id} href={chapterHref(c.id)} style={[styles.row, i > 0 && styles.rowBorder]}>
                <Text style={styles.num}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{c.title}</Text>
                  <View style={styles.rowMeta}>
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${(d / n) * 100}%`, backgroundColor: d === n ? tones.done.edge : t.accent }]} />
                    </View>
                    <Text style={styles.rowCount}>{d ? `${d}/${n}` : `${n} lessons`}</Text>
                  </View>
                  {quiz[c.id] && (
                    <View style={styles.checked}>
                      <Check size={12} color={ink.positive} strokeWidth={2.5} />
                      <Text style={styles.checkedText}>
                        Practice {quiz[c.id].best}/{quiz[c.id].total}
                      </Text>
                    </View>
                  )}
                </View>
                <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
              </NavCard>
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
  area: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginBottom: 4 },
  tagline: { fontFamily: font.medium, fontSize: 17, lineHeight: 24, color: ink.text, marginTop: 6 },
  links: { marginTop: 12, gap: 8 },
  checked: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  checkedText: { fontFamily: font.regular, fontSize: 12, color: ink.secondary },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 8 },
  resume: { marginTop: 24, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, flexDirection: 'row', alignItems: 'center', gap: 16 },
  resumeMeta: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  resumeTitle: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: ink.text, marginTop: 4 },
  resumeSub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 4 },
  resumeBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: radius.control, justifyContent: 'center' },
  resumeBtnText: { fontFamily: font.medium, fontSize: 14, color: ink.onText },
  link: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card },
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
