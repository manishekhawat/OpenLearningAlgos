import { Check, ChevronDown, ChevronUp, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Exercise, Question } from '../content/schema';
import { font, ink, radius, tones } from '../theme';

/** Multiple choice, one question at a time, with the reason shown after each answer. */
/** A stable shuffle per question, so the right answer is not always in the same place. */
function shuffled(q: Question) {
  let h = 2166136261;
  for (const ch of q.q) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { q: q.q, explain: q.explain, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

export function Quiz({ questions: raw, onDone }: { questions: Question[]; onDone?: (score: number, total: number) => void }) {
  const questions = useMemo(() => raw.map(shuffled), [raw]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const finished = at >= questions.length;

  if (finished)
    return (
      <View style={styles.card}>
        <Text style={styles.result}>
          {score} of {questions.length} right
        </Text>
        <Text style={styles.explain}>{score === questions.length ? 'All correct.' : 'Read the explanations again, then have another go.'}</Text>
        <Pressable accessibilityRole="button" onPress={() => { setAt(0); setScore(0); setPicked(null); }} style={styles.secondary}>
          <Text style={styles.secondaryText}>Try again</Text>
        </Pressable>
      </View>
    );

  const q = questions[at];
  const answered = picked !== null;
  const choose = (i: number) => {
    if (answered) return;
    setPicked(i);
    if (i === q.answer) setScore((s) => s + 1);
  };
  const next = () => {
    const last = at + 1 >= questions.length;
    if (last) onDone?.(score, questions.length);
    setAt((a) => a + 1);
    setPicked(null);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.meta}>
        Question {at + 1} of {questions.length}
      </Text>
      <Text style={styles.q}>{q.q}</Text>
      {q.options.map((o, i) => {
        const right = answered && i === q.answer;
        const wrong = answered && i === picked && i !== q.answer;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: picked === i, disabled: answered }}
            onPress={() => choose(i)}
            style={({ pressed }) => [styles.option, right && { backgroundColor: tones.done.bg, borderColor: tones.done.edge }, wrong && { backgroundColor: tones.swap.bg, borderColor: tones.swap.edge }, pressed && !answered && { backgroundColor: ink.raised }]}
          >
            <Text style={[styles.optionText, answered && !right && !wrong && { color: ink.muted }]}>{o}</Text>
            {right && <Check size={16} strokeWidth={2} color={tones.done.text} />}
            {wrong && <X size={16} strokeWidth={2} color={tones.swap.text} />}
          </Pressable>
        );
      })}
      {answered && (
        <>
          <Text style={styles.explain}>
            <Text style={{ fontFamily: font.medium, color: ink.text }}>{picked === q.answer ? 'Right. ' : 'Not quite. '}</Text>
            {q.explain}
          </Text>
          <Pressable accessibilityRole="button" onPress={next} style={styles.primary}>
            <Text style={styles.primaryText}>{at + 1 >= questions.length ? 'See score' : 'Next question'}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const KIND: Record<Exercise['kind'], string> = { build: 'Build', predict: 'Predict', code: 'Code', measure: 'Measure', think: 'Think' };

/** Exercises with a hint and a solution kept hidden until asked for. */
export function Exercises({ items }: { items: Exercise[] }) {
  return (
    <View style={{ gap: 10 }}>
      {items.map((e, i) => (
        <ExerciseCard key={i} e={e} />
      ))}
    </View>
  );
}

function ExerciseCard({ e }: { e: Exercise }) {
  const [hint, setHint] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.card}>
      <Text style={styles.meta}>{KIND[e.kind]}</Text>
      <Text style={styles.prompt}>{e.prompt}</Text>
      <View style={styles.row}>
        {e.hint && (
          <Pressable accessibilityRole="button" onPress={() => setHint((h) => !h)} style={styles.secondary}>
            <Text style={styles.secondaryText}>{hint ? 'Hide hint' : 'Hint'}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={() => setOpen((o) => !o)} style={styles.secondary}>
          <Text style={styles.secondaryText}>{open ? 'Hide answer' : 'Show answer'}</Text>
          {open ? <ChevronUp size={14} color={ink.secondary} /> : <ChevronDown size={14} color={ink.secondary} />}
        </Pressable>
      </View>
      {hint && e.hint && <Text style={styles.explain}>{e.hint}</Text>}
      {open && <Text style={[styles.explain, styles.solution]}>{e.solution}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, padding: 16 },
  meta: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  q: { fontFamily: font.medium, fontSize: 17, lineHeight: 24, color: ink.text, marginTop: 6, marginBottom: 12 },
  prompt: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.text, marginTop: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.control, borderWidth: 1, borderColor: ink.hairlineStrong, marginBottom: 8 },
  optionText: { flex: 1, fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: ink.text },
  explain: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: ink.secondary, marginTop: 10 },
  solution: { padding: 12, borderRadius: radius.control, backgroundColor: ink.paper, color: ink.text },
  primary: { marginTop: 14, height: 44, borderRadius: radius.control, backgroundColor: ink.text, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: font.medium, fontSize: 15, color: '#fff' },
  secondary: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: ink.hairlineStrong, marginTop: 12 },
  secondaryText: { fontFamily: font.medium, fontSize: 14, color: ink.text },
  result: { fontFamily: font.medium, fontSize: 22, color: ink.text },
  row: { flexDirection: 'row', gap: 8 },
});
