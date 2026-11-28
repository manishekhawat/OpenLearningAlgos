import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { models, type ModelDef } from '../three/catalog';
import { Thumb } from '../three/Viewer';
import { applyCourse, font, ink, radius } from '../theme';

const KINDS: ModelDef['kind'][] = ['Boards', 'Circuits', 'Breadboard and power', 'Components'];

export default function Workbench() {
  applyCourse('makers');
  const { width } = useWindowDimensions();
  const inner = Math.min(width, 640) - 40;
  const cols = inner > 480 ? 3 : 2;
  const tile = Math.floor((inner - (cols - 1) * 10) / cols);
  return (
    <>
      <Stack.Screen options={{ title: '3D workbench' }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>3D workbench</Text>
        <Text style={styles.lede}>Pick up the boards and parts used in the courses. Turn them over, zoom in and tap a number to learn what each bit does.</Text>
        {KINDS.map((k) => (
          <View key={k}>
            <Text style={styles.h2}>{k}</Text>
            <View style={styles.grid}>
              {models
                .filter((m) => m.kind === k)
                .map((m) => (
                  <Pressable
                    key={m.key}
                    accessibilityRole="button"
                    accessibilityLabel={`${m.name} in 3D`}
                    onPress={() => router.push({ pathname: '/model/[key]', params: { key: m.key } })}
                    style={({ pressed }) => [styles.tile, { width: tile }, pressed && { backgroundColor: ink.raised }]}
                  >
                    <View style={styles.thumb}>
                      <Thumb modelKey={m.key} size={tile - 16} />
                    </View>
                    <Text style={styles.name} numberOfLines={2}>
                      {m.name}
                    </Text>
                  </Pressable>
                ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 8 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginTop: 28, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { padding: 8, borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline },
  thumb: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderRadius: 10 },
  name: { fontFamily: font.medium, fontSize: 14, lineHeight: 19, color: ink.text, marginTop: 8, marginHorizontal: 4, marginBottom: 2 },
});
