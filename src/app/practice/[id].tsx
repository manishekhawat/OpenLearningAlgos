import { Stack, useLocalSearchParams } from 'expo-router';
import { NotFound } from '../../components/NotFound';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Exercises, Quiz } from '../../components/Practice';
import { findChapter } from '../../courses';
import { useContent } from '../../content/store';
import { useProgress } from '../../state/progress';
import { applyCourse, font, ink } from '../../theme';

export default function PracticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useContent();
  const { saveQuiz, quiz } = useProgress();
  const found = findChapter(String(id));
  if (!found) return <NotFound what="Chapter" />;
  const { chapter, course } = found;
  applyCourse(course.id);
  return (
    <>
      <Stack.Screen options={{ title: chapter.title }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>Check what you learned</Text>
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
