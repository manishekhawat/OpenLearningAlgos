import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { NavCard } from '../../components/Nav';
import { NotFound } from '../../components/NotFound';
import { crumbs, Seo } from '../../components/Seo';
import { courses, getCourse } from '../../courses';
import { useContent } from '../../content/store';
import { cheatsheetHref, courseHref, lessonHref } from '../../nav';
import { applyCourse, font, ink, radius } from '../../theme';

export function generateStaticParams() {
  return courses.map((c) => ({ course: c.id }));
}

/** One page per course: the formulas, complexities and snippets from every lesson, for quick review. */
export default function Cheatsheet() {
  const { course: id } = useLocalSearchParams<{ course: string }>();
  useContent();
  const course = getCourse(String(id));
  if (!course) return <NotFound what="Course" />;
  applyCourse(course.id);
  const isAlgo = course.chapters.some((ch) => ch.lessons.some((l) => l.time));
  return (
    <>
      <Stack.Screen options={{ title: `${course.title} cheatsheet` }} />
      <Seo
        title={`${course.title} cheatsheet`}
        description={`Every key ${isAlgo ? 'time and space complexity' : course.codeStyle === 'maths' ? 'formula' : 'code snippet'} from the ${course.title} course on one page.`}
        path={cheatsheetHref(course.id)}
        jsonLd={[crumbs([['Courses', '/'], [course.title, courseHref(course.id)], ['Cheatsheet', cheatsheetHref(course.id)]])]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1} role="heading" aria-level={1}>
          {course.title} cheatsheet
        </Text>
        <Text style={styles.lede}>{isAlgo ? 'Time and extra space for every algorithm.' : course.codeStyle === 'maths' ? 'The formulas from every lesson.' : 'The key code from every lesson.'} Tap a row to open its lesson.</Text>
        {course.chapters.map((ch) => {
          const rows = ch.lessons.filter((l) => l.code || l.time || l.space);
          if (!rows.length) return null;
          return (
            <View key={ch.id}>
              <Text style={styles.h2} role="heading" aria-level={2}>
                {ch.title}
              </Text>
              <View style={styles.table}>
                {rows.map((l, i) => (
                  <NavCard key={l.id} href={lessonHref(l.id)} style={[styles.row, i > 0 && styles.rowBorder]}>
                    <Text style={styles.name}>{l.title}</Text>
                    {isAlgo ? (
                      <Text style={styles.mono}>
                        {l.time ? `time ${l.time}` : ''}
                        {l.time && l.space ? '   ' : ''}
                        {l.space ? `space ${l.space}` : ''}
                      </Text>
                    ) : (
                      <Text style={styles.mono}>{(l.code ?? '').split('\n').slice(0, 6).join('\n').replace(/^ +/gm, (m) => ' '.repeat(m.length))}</Text>
                    )}
                  </NavCard>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 8 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginTop: 28, marginBottom: 8 },
  table: { borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card, overflow: 'hidden' },
  row: { paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  name: { fontFamily: font.medium, fontSize: 15, color: ink.text },
  mono: { fontFamily: font.mono, fontSize: 13, lineHeight: 20, color: ink.secondary, marginTop: 4 },
});
