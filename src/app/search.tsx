import { Stack, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Search as SearchIcon, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { NavCard } from '../components/Nav';
import { Seo } from '../components/Seo';
import { courses } from '../courses';
import { components } from '../courses/electronics/components';
import { useContent } from '../content/store';
import { chapterHref, lessonHref } from '../nav';
import { models } from '../three/catalog';
import { font, ink, radius } from '../theme';

type Hit = { key: string; kind: 'Lesson' | 'Chapter' | 'Component' | '3D model'; title: string; sub: string; href: string; score: number };

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

function buildIndex() {
  const items: { kind: Hit['kind']; title: string; sub: string; href: string; fields: [string, number][] }[] = [];
  for (const c of courses)
    for (const ch of c.chapters) {
      items.push({ kind: 'Chapter', title: ch.title, sub: c.title, href: chapterHref(ch.id), fields: [[ch.title, 3], [ch.blurb, 1]] });
      for (const l of ch.lessons) {
        const d = (l as { doc?: { question?: string } }).doc;
        items.push({ kind: 'Lesson', title: l.title, sub: `${c.title} · ${ch.title}`, href: lessonHref(l.id), fields: [[l.title, 4], [d?.question ?? '', 3], [l.summary, 2], [l.points.join(' '), 1], [(l.parts ?? []).join(' '), 1]] });
      }
    }
  for (const p of components) items.push({ kind: 'Component', title: p.name, sub: p.what, href: '/components', fields: [[p.name, 4], [p.what, 2], [p.how, 1]] });
  for (const m of models) items.push({ kind: '3D model', title: m.name, sub: m.blurb, href: `/model/${m.key}`, fields: [[m.name, 3], [m.blurb, 1]] });
  return items.map((i) => ({ ...i, fields: i.fields.map(([t, w]) => [norm(t), w] as [string, number]) }));
}

export default function SearchScreen() {
  const { q: initial } = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(String(initial ?? ''));
  const content = useContent();
  const index = useMemo(buildIndex, [content.version]);
  const hits = useMemo<Hit[]>(() => {
    const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
    if (!words.length) return [];
    const out: Hit[] = [];
    for (const it of index) {
      let score = 0;
      let all = true;
      for (const w of words) {
        let best = 0;
        for (const [t, wt] of it.fields) if (t.includes(w)) best = Math.max(best, wt * (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t) ? 2 : 1));
        if (!best) all = false;
        score += best;
      }
      if (all) out.push({ key: it.kind + it.href + it.title, kind: it.kind, title: it.title, sub: it.sub, href: it.href, score });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 40);
  }, [q, index]);

  return (
    <>
      <Stack.Screen options={{ title: 'Search' }} />
      <Seo title="Search lessons" description="Search every Stepwise Lab lesson, chapter, component and 3D model." path="/search" noindex />
      <View style={styles.bar}>
        <SearchIcon size={18} color={ink.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus
          placeholder="Try “binary search”, “LED resistor” or “DNS”"
          placeholderTextColor={ink.muted}
          style={styles.input}
          accessibilityLabel="Search lessons"
          returnKeyType="search"
          autoCorrect={false}
        />
        {!!q && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQ('')} style={styles.clear}>
            <X size={18} color={ink.secondary} />
          </Pressable>
        )}
      </View>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        {q.trim().length > 1 && (
          <Text style={styles.count} accessibilityLiveRegion="polite">
            {hits.length ? `${hits.length}${hits.length === 40 ? '+' : ''} results` : `Nothing matches “${q.trim()}”. Try a shorter word, or a part name like “resistor”.`}
          </Text>
        )}
        {!q.trim() && <Text style={styles.count}>Search {index.filter((i) => i.kind === 'Lesson').length} lessons, plus chapters, components and 3D models.</Text>}
        {hits.map((h) => (
          <NavCard key={h.key} href={h.href as never} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kind}>{h.kind}</Text>
              <Text style={styles.title}>{h.title}</Text>
              <Text style={styles.sub} numberOfLines={2}>
                {h.sub}
              </Text>
            </View>
            <ChevronRight size={18} color={ink.muted} />
          </NavCard>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginTop: 8, paddingHorizontal: 14, minHeight: 48, borderRadius: radius.control, borderWidth: 1, borderColor: ink.hairlineStrong, backgroundColor: ink.card, maxWidth: 600, alignSelf: 'stretch' },
  input: { flex: 1, fontFamily: font.regular, fontSize: 16, color: ink.text, paddingVertical: 10 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  page: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  count: { fontFamily: font.regular, fontSize: 14, color: ink.secondary, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  kind: { fontFamily: font.regular, fontSize: 12, color: ink.muted },
  title: { fontFamily: font.medium, fontSize: 16, color: ink.text, marginTop: 1 },
  sub: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 2 },
});
