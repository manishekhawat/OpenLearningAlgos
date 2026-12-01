import { Stack, useLocalSearchParams } from 'expo-router';
import { NotFound } from '../../../components/NotFound';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Exercises, Quiz } from '../../../components/Practice';
import { courses, findChapter } from '../../../courses';
import { crumbs, Seo } from '../../../components/Seo';
import { chapterHref, courseHref, idOf, practiceHref } from '../../../nav';
import { useContent } from '../../../content/store';
import { useProgress } from '../../../state/progress';
import { applyCourse, font, ink } from '../../../theme';

export function generateStaticParams() {
  return courses.flatMap((c) => c.chapters.filter((ch) => ch.doc.quiz?.length || ch.doc.exercises?.length).map((ch) => ({ course: c.id, chapter: ch.id.slice(ch.id.indexOf('~') + 1) })));
}

export default function PracticeScreen() {
  const { course: cid, chapter: cslug } = useLocalSearchParams<{ course: string; chapter: string }>();
  useContent();
  const { saveQuiz, quiz } = useProgress();
  const found = findChapter(idOf(String(cid), String(cslug)));
  if (!found) return <NotFound what="Chapter" />;
  const { chapter, course } = found;
  applyCourse(course.id);
  return (
    <>
      <Stack.Screen options={{ title: 'Practice' }} />
      <Seo
        title={`${chapter.title} quiz: ${course.title}`}
        description={`Test yourself on ${chapter.title.toLowerCase()}: ${chapter.doc.quiz?.length ?? 0} questions with explanations${chapter.doc.exercises?.length ? ' and hands-on exercises' : ''}.`}
        path={practiceHref(chapter.id)}
        jsonLd={[
          crumbs([
            ['Courses', '/'],
            [course.title, courseHref(course.id)],
            [chapter.title, chapterHref(chapter.id)],
            ['Practice', practiceHref(chapter.id)],
          ]),
          ...(chapter.doc.quiz?.length
            ? [
                {
                  '@type': 'Quiz',
                  name: `${chapter.title} quiz`,
                  about: chapter.title,
                  hasPart: chapter.doc.quiz.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.kind === 'number' ? `${q.value} ${q.unit ?? ''}`.trim() : q.options[q.answer] }, comment: { '@type': 'Comment', text: q.explain } })),
                },
              ]
            : []),
        ]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1} role="heading" aria-level={1}>
          Practice: check what you learned
        </Text>
        <Text style={styles.lede}>{chapter.title}, in {course.title}.</Text>
        {quiz[chapter.id] && <Text style={styles.best}>Your best so far: {quiz[chapter.id].best} of {quiz[chapter.id].total}</Text>}
        {!!chapter.doc.quiz?.length && <Quiz questions={chapter.doc.quiz} onDone={(s, t) => saveQuiz(chapter.id, s, t)} />}
        {!!chapter.doc.exercises?.length && (
          <View style={{ marginTop: 28 }}>
            <Text style={styles.h2}>Exercises</Text>
            <Exercises items={chapter.doc.exercises} />
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 26, lineHeight: 32, color: ink.text },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 6, marginBottom: 16 },
  best: { fontFamily: font.medium, fontSize: 14, color: ink.secondary, marginBottom: 10 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginBottom: 10 },
});
