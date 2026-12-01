import { Link, Stack } from 'expo-router';
import Head from 'expo-router/head';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { courses, lessonCount } from '../courses';
import { useContent } from '../content/store';
import { about, APP_NAME, ISSUES_URL, REPO_URL } from '../legal/texts';
import { font, ink, radius } from '../theme';

export default function About() {
  const content = useContent();
  const rows: [string, string][] = [
    ['What it is', about.what],
    ['Who makes it', about.who],
    ['Licences', about.licence],
    ['Accuracy', about.accuracy],
    ['Credits', about.credits],
    ['Trademarks', about.trademarks],
  ];
  return (
    <>
      <Stack.Screen options={{ title: 'About' }} />
      <Head>
        <title>{`About · ${APP_NAME}`}</title>
        <meta name="description" content={about.what} />
        <script type="application/ld+json">{JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: APP_NAME, url: REPO_URL, sameAs: [REPO_URL], description: about.what })}</script>
      </Head>
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1} role="heading" aria-level={1}>
          About {APP_NAME}
        </Text>
        <Text style={styles.meta}>
          {courses.length} courses, {lessonCount} lessons · content from {content.index.updated.slice(0, 10)}
        </Text>
        {rows.map(([h, p]) => (
          <View key={h} style={styles.block}>
            <Text style={styles.h2} role="heading" aria-level={2}>
              {h}
            </Text>
            <Text style={styles.p}>{p}</Text>
          </View>
        ))}
        <View style={styles.links}>
          <Link href="/privacy" style={styles.link}>
            Privacy policy
          </Link>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(REPO_URL)} style={styles.btn}>
            <Text style={styles.link}>Source code and lessons on GitHub</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(ISSUES_URL)} style={styles.btn}>
            <Text style={styles.link}>Report a mistake or suggest a lesson</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text },
  meta: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginTop: 4 },
  block: { marginTop: 18 },
  h2: { fontFamily: font.medium, fontSize: 16, color: ink.text, marginBottom: 4 },
  p: { fontFamily: font.regular, fontSize: 15, lineHeight: 23, color: ink.secondary },
  links: { marginTop: 28, gap: 4, borderRadius: radius.card, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card, padding: 8 },
  btn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  link: { fontFamily: font.medium, fontSize: 15, color: ink.accent, minHeight: 44, paddingHorizontal: 8, paddingVertical: 12 },
});
