import { Stack } from 'expo-router';
import { Box } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { NavCard } from '../components/Nav';
import { crumbs, Seo } from '../components/Seo';
import { courses, type RichLesson } from '../courses';
import { lessonHref } from '../nav';

import { Symbol } from '../components/Symbol';
import { components } from '../courses/electronics/components';
import { componentModel } from '../three/catalog';
import { applyCourse, font, ink, radius } from '../theme';

/** Lessons that use each part, so a part's card can link back to where it is taught. */
function usedIn(): Map<string, RichLesson[]> {
  const m = new Map<string, RichLesson[]>();
  for (const c of courses) for (const ch of c.chapters) for (const l of ch.lessons) for (const p of l.parts ?? []) m.set(p, [...(m.get(p) ?? []), l as RichLesson]);
  return m;
}

export default function Components() {
  applyCourse('electronics');
  const uses = usedIn();
  return (
    <>
      <Stack.Screen options={{ title: 'Components' }} />
      <Seo
        title="Electronic components and their circuit symbols"
        description="Resistors, LEDs, capacitors, diodes, transistors and more: what each part does, how it behaves, its circuit symbol and the lessons that use it."
        path="/components"
        jsonLd={[crumbs([['Home', '/'], ['Components', '/components']])]}
      />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.h1} role="heading" aria-level={1}>
          Components
        </Text>
        <Text style={styles.lede}>Every part used in the course: what it is for, how it behaves and how it is drawn in a circuit diagram.</Text>
        <View style={styles.list}>
          {components.map((c, i) => (
            <View key={c.key} style={[styles.row, i > 0 && styles.rowBorder]}>
              <View style={styles.symbol}>
                <Symbol parts={c.symbol} width={92} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} role="heading" aria-level={2}>
                  {c.name}
                </Text>
                <Text style={styles.what}>{c.what}</Text>
                <Text style={styles.how}>{c.how}</Text>
                <Text style={styles.tip}>Tip: {c.tip}</Text>
                {componentModel[c.key] && (
                  <NavCard href={`/model/${componentModel[c.key]}`} label={`View the ${c.name.toLowerCase()} in 3D`} style={styles.view3d}>
                    <Box size={14} strokeWidth={1.75} color={ink.text} />
                    <Text style={styles.view3dText}>View in 3D</Text>
                  </NavCard>
                )}
                {(uses.get(c.key)?.length ?? 0) > 0 && (
                  <View style={styles.uses}>
                    <Text style={styles.usesLabel}>Used in</Text>
                    {uses
                      .get(c.key)!
                      .slice(0, 4)
                      .map((l) => (
                        <NavCard key={l.id} href={lessonHref(l.id)} style={styles.useLink}>
                          <Text style={styles.useText}>{l.title}</Text>
                        </NavCard>
                      ))}
                    {uses.get(c.key)!.length > 4 && <Text style={styles.more}>and {uses.get(c.key)!.length - 4} more</Text>}
                  </View>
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
  uses: { marginTop: 10, gap: 2 },
  usesLabel: { fontFamily: font.medium, fontSize: 13, color: ink.secondary },
  useLink: { minHeight: 32, justifyContent: 'center' },
  useText: { fontFamily: font.regular, fontSize: 14, color: ink.accent, textDecorationLine: 'underline' },
  more: { fontFamily: font.regular, fontSize: 13, color: ink.muted },
  view3d: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: 10, height: 40, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: ink.hairline },
  view3dText: { fontFamily: font.medium, fontSize: 13, color: ink.text },
  tip: { fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: ink.muted, marginTop: 6 },
});
