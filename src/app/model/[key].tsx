import { router, Stack, useLocalSearchParams } from 'expo-router';
import { NotFound } from '../../components/NotFound';
import { ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { modelFor } from '../../three/catalog';
import { ModelViewer } from '../../three/Viewer';
import { applyCourse, font, ink } from '../../theme';

export default function ModelScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const def = modelFor(String(key));
  const { width } = useWindowDimensions();
  applyCourse('makers');
  if (!def) return <NotFound what="Model" />;
  const w = Math.min(width, 640) - 40;
  return (
    <>
      <Stack.Screen options={{ title: def.kind }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>{def.name}</Text>
        <Text style={styles.lede}>{def.blurb}</Text>
        <ModelViewer key={def.key} modelKey={def.key} width={w} height={Math.round(Math.min(w * 0.95, 460))} onAR={() => router.push({ pathname: '/ar/[id]', params: { id: `model:${def.key}` } })} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 26, lineHeight: 32, color: ink.text },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 6, marginBottom: 16 },
});
