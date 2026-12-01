import { Check, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Course } from '../courses';
import { lessonHref, practiceHref } from '../nav';
import { useProgress } from '../state/progress';
import { font, ink, radius } from '../theme';
import { NavCard } from './Nav';

/** The chapter's lessons in a sheet, so learners can see where they are and jump anywhere. */
export function ChapterSheet({ open, onClose, chapter, current }: { open: boolean; onClose: () => void; chapter: Course['chapters'][number]; current: string }) {
  const { done, quiz } = useProgress();
  const finished = chapter.lessons.filter((l) => done.has(l.id)).length;
  return (
    <Modal visible={open} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close lesson list" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} role="heading">
              {chapter.title}
            </Text>
            <Text style={styles.meta}>
              {finished} of {chapter.lessons.length} done
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close} hitSlop={6}>
            <X size={20} color={ink.text} />
          </Pressable>
        </View>
        <ScrollView>
          {chapter.lessons.map((l, i) => {
            const on = l.id === current;
            return (
              <NavCard key={l.id} href={lessonHref(l.id)} replace style={[styles.row, on && { backgroundColor: ink.accentSoft }]} label={`${i + 1}. ${l.title}${done.has(l.id) ? ', done' : ''}`}>
                <View style={[styles.num, done.has(l.id) && { backgroundColor: ink.positive, borderColor: ink.positive }]}>
                  {done.has(l.id) ? <Check size={14} color="#fff" strokeWidth={2.5} /> : <Text style={styles.numText}>{i + 1}</Text>}
                </View>
                <Text style={[styles.rowText, on && { fontFamily: font.medium }]} numberOfLines={2}>
                  {l.title}
                </Text>
              </NavCard>
            );
          })}
          {!!chapter.doc.quiz?.length && (
            <NavCard href={practiceHref(chapter.id)} style={styles.row}>
              <View style={[styles.num, quiz[chapter.id] && { backgroundColor: ink.positive, borderColor: ink.positive }]}>
                {quiz[chapter.id] ? <Check size={14} color="#fff" strokeWidth={2.5} /> : <Text style={styles.numText}>?</Text>}
              </View>
              <Text style={styles.rowText}>Practice: check what you learned</Text>
            </NavCard>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { maxHeight: '75%', backgroundColor: ink.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingBottom: 12 },
  title: { fontFamily: font.medium, fontSize: 18, color: ink.text },
  meta: { fontFamily: font.regular, fontSize: 13, color: ink.secondary, marginTop: 2 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 20, paddingVertical: 8 },
  num: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: ink.hairlineStrong, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: font.mono, fontSize: 12, color: ink.secondary },
  rowText: { flex: 1, fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: ink.text },
});
