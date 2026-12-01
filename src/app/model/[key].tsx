import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { NavCard } from '../../components/Nav';
import { NotFound } from '../../components/NotFound';
import { crumbs, Seo } from '../../components/Seo';
import { courses } from '../../courses';
import { lessonHref } from '../../nav';
import { modelFor, models } from '../../three/catalog';
import { ModelViewer } from '../../three/Viewer';
import { applyCourse, font, ink } from '../../theme';

export function generateStaticParams() {
  return models.map((m) => ({ key: m.key }));
}

/** Lessons that show this model, so the page leads back into the courses. */
function lessonsWith(key: string) {
  const out: { id: string; title: string }[] = [];
  for (const c of courses) for (const ch of c.chapters) for (const l of ch.lessons) if (l.models?.includes(key)) out.push({ id: l.id, title: l.title });
  return out;
}

export default function ModelScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const def = modelFor(String(key));
  const { width } = useWindowDimensions();
  applyCourse('makers');
  if (!def) return <NotFound what="Model" />;
  const w = Math.min(width || 390, 640) - 40;
  const used = lessonsWith(def.key);
  return (
    <>
      <Stack.Screen options={{ title: def.kind }} />
      <Seo
        title={`${def.name} in 3D`}
        description={def.blurb}
        path={`/model/${def.key}`}
        jsonLd={[crumbs([['Home', '/'], ['3D workbench', '/workbench'], [def.name, `/model/${def.key}`]])]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1} role="heading" aria-level={1}>
          {def.name}
        </Text>
        <Text style={styles.lede}>{def.blurb}</Text>
        <ModelViewer key={def.key} modelKey={def.key} width={w} height={Math.round(Math.min(w * 0.95, 460))} onAR={() => router.push({ pathname: '/ar/[id]', params: { id: `model:${def.key}` } })} />
        {used.length > 0 && (
          <View style={styles.uses}>
            <Text style={styles.h2} role="heading" aria-level={2}>
              Lessons that use it
            </Text>
            {used.slice(0, 8).map((l) => (
              <NavCard key={l.id} href={lessonHref(l.id)} style={styles.useLink}>
                <Text style={styles.useText}>{l.title}</Text>
              </NavCard>
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 26, lineHeight: 32, color: ink.text },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 6, marginBottom: 16 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginBottom: 6 },
  uses: { marginTop: 24 },
  useLink: { minHeight: 44, justifyContent: 'center' },
  useText: { fontFamily: font.regular, fontSize: 15, color: ink.accent, textDecorationLine: 'underline' },
});
