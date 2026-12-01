import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { Fragment } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { APP_NAME, privacy, PRIVACY_UPDATED } from '../legal/texts';
import { font, ink } from '../theme';

export default function Privacy() {
  return (
    <>
      <Stack.Screen options={{ title: 'Privacy' }} />
      <Head>
        <title>{`Privacy policy · ${APP_NAME}`}</title>
        <meta name="description" content={`${APP_NAME} has no accounts, no ads and no tracking. What the app stores, what it downloads and how the camera is used.`} />
      </Head>
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1} role="heading" aria-level={1}>
          Privacy policy
        </Text>
        <Text style={styles.meta}>Last updated {PRIVACY_UPDATED}</Text>
        {privacy.map((s) => (
          <Fragment key={s.h}>
            <Text style={styles.h2} role="heading" aria-level={2}>
              {s.h}
            </Text>
            {s.p.map((p, i) => (
              <Text key={s.h + i} style={styles.p}>
                {p}
              </Text>
            ))}
          </Fragment>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text },
  meta: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginTop: 4 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginTop: 24, marginBottom: 6 },
  p: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.text, marginBottom: 10 },
});
