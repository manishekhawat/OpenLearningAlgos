import { router, Stack } from 'expo-router';
import { Box } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Symbol } from '../components/Symbol';
import { components } from '../courses/electronics/components';
import { componentModel } from '../three/catalog';
import { applyCourse, font, ink, radius } from '../theme';

export default function Components() {
  applyCourse('electronics');
  return (
    <>
      <Stack.Screen options={{ title: 'Components' }} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1}>Components</Text>
        <Text style={styles.lede}>Every part used in the course: what it is for, how it behaves and how it is drawn in a circuit diagram.</Text>
        <View style={styles.list}>
          {components.map((c, i) => (
            <View key={c.key} style={[styles.row, i > 0 && styles.rowBorder]}>
              <View style={styles.symbol}>
                <Symbol parts={c.symbol} width={92} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{c.name}</Text>
                <Text style={styles.what}>{c.what}</Text>
                <Text style={styles.how}>{c.how}</Text>
                <Text style={styles.tip}>Tip: {c.tip}</Text>
                {componentModel[c.key] && (
                  <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/model/[key]', params: { key: componentModel[c.key] } })} style={({ pressed }) => [styles.view3d, pressed && { backgroundColor: ink.raised }]}>
                    <Box size={14} strokeWidth={1.75} color={ink.text} />
                    <Text style={styles.view3dText}>View in 3D</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: font.medium, fontSize: 28, lineHeight: 34, color: ink.text },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 8, marginBottom: 16 },
  list: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 12, padding: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: ink.hairline },
  symbol: { width: 92, height: 56, borderRadius: 8, backgroundColor: ink.paper, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: font.medium, fontSize: 16, color: ink.text },
  what: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.text, marginTop: 2 },
  how: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 6 },
  view3d: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: 10, height: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: ink.hairline },
  view3dText: { fontFamily: font.medium, fontSize: 13, color: ink.text },
  tip: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: ink.muted, marginTop: 6 },
});
