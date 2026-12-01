import { Stack, useLocalSearchParams } from 'expo-router';
import { NavCard } from '../../../components/Nav';
import { NotFound } from '../../../components/NotFound';
import { crumbs, Seo } from '../../../components/Seo';
import { chapterHref, courseHref, idOf, lessonHref, practiceHref } from '../../../nav';
import { Check, ChevronRight, ListChecks } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { courses, findChapter } from '../../../courses';
import { useContent } from '../../../content/store';
import { useProgress } from '../../../state/progress';
import { applyCourse, font, ink, radius, tones } from '../../../theme';

export function generateStaticParams() {
  return courses.flatMap((c) => c.chapters.map((ch) => ({ course: c.id, chapter: ch.id.slice(ch.id.indexOf('~') + 1) })));
}

export default function ChapterScreen() {
  const { course: cid, chapter: cslug } = useLocalSearchParams<{ course: string; chapter: string }>();
  useContent();
  const found = findChapter(idOf(String(cid), String(cslug)));
  const { done, quiz } = useProgress();
  if (!found) return <NotFound what="Chapter" />;
  const { chapter, course, index: ci } = found;
  applyCourse(course.id);
  const d = chapter.lessons.filter((l) => done.has(l.id)).length;

  return (
    <>
      <Stack.Screen options={{ title: course.title }} />
      <Seo
        title={`${chapter.title}: ${course.title}`}
        description={`${chapter.blurb} ${chapter.lessons.length} short interactive lessons: ${chapter.lessons.slice(0, 4).map((l) => l.title).join(', ')}.`}
        path={chapterHref(chapter.id)}
        jsonLd={[
          crumbs([
            ['Courses', '/'],
            [course.title, courseHref(course.id)],
            [chapter.title, chapterHref(chapter.id)],
          ]),
          { '@type': 'ItemList', name: chapter.title, itemListElement: chapter.lessons.map((l, i) => ({ '@type': 'ListItem', position: i + 1, name: l.title, url: lessonHref(l.id) })) },
        ]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.meta}>
          {course.title} · Chapter {ci + 1} of {course.chapters.length}
        </Text>
        <Text style={styles.h1} role="heading" aria-level={1}>
          {chapter.title}
        </Text>
        <Text style={styles.lede}>{chapter.blurb}</Text>
        <Text style={styles.count}>
          {d} of {chapter.lessons.length} done
        </Text>

        <View style={styles.list}>
          {chapter.lessons.map((l, i) => {
            const isDone = done.has(l.id);
            return (
              <NavCard key={l.id} href={lessonHref(l.id)} style={[styles.row, i > 0 && styles.rowBorder]} label={`${i + 1}. ${l.title}${isDone ? ', done' : ''}`}>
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
              </NavCard>
            );
          })}
        </View>

        {(chapter.doc.quiz?.length || chapter.doc.exercises?.length) ? (
          <NavCard href={practiceHref(chapter.id)} style={styles.practice}>
            <ListChecks size={20} strokeWidth={1.5} color={ink.accent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Practice: check what you learned</Text>
              <Text style={styles.rowSub}>
                {[quiz[chapter.id] ? `Best ${quiz[chapter.id].best}/${quiz[chapter.id].total}` : '', chapter.doc.quiz?.length ? `${chapter.doc.quiz.length} questions` : '', chapter.doc.exercises?.length ? `${chapter.doc.exercises.length} exercise${chapter.doc.exercises.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ')}
              </Text>
            </View>
            <ChevronRight size={18} strokeWidth={1.5} color={ink.muted} />
          </NavCard>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  practice: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16, padding: 16, borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline },
  meta: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginBottom: 4 },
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
