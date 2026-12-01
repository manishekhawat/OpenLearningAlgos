import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Box, Check, ChevronDown, ChevronLeft, ChevronRight, ListChecks, PenLine, Share2 } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { ChapterSheet } from '../../components/ChapterSheet';
import { NavCard } from '../../components/Nav';
import { NotFound } from '../../components/NotFound';
import { crumbs, Seo } from '../../components/Seo';
import { courses, locate } from '../../courses';
import { chapterHref, courseHref, idOf, lessonHref, practiceHref } from '../../nav';
import { SITE_URL } from '../../site';
import { Symbol } from '../../components/Symbol';
import { component } from '../../courses/electronics/components';
import { LabView } from '../../engine/LabView';
import { Player } from '../../engine/Player';
import { useProgress } from '../../state/progress';
import { Exercises, Quiz } from '../../components/Practice';
import { useContent } from '../../content/store';
import { sources3d } from '../../three/sources';
import { ModelViewer } from '../../three/Viewer';
import { applyCourse, font, ink, radius } from '../../theme';

const PAD = 20;

/** Every lesson page is rendered ahead of time for the website. */
export function generateStaticParams() {
  return courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons.map((l) => ({ course: c.id, slug: l.id.slice(l.id.indexOf('~') + 1) }))));
}

/** True when there is a screen to go back to. Asking too early (a page opened from a link) throws, which means no. */
function canGoBack() {
  try {
    return router.canGoBack();
  } catch {
    return false;
  }
}

export default function LessonScreen() {
  const { course: cid, slug } = useLocalSearchParams<{ course: string; slug: string }>();
  const at = locate(idOf(String(cid), String(slug)));
  const { markDone, visit, saveQuiz, done, quiz } = useProgress();
  const { width: w } = useWindowDimensions();
  const contentW = Math.min(w || 390, 640) - PAD * 2;
  const [tab, setTab] = useState<'overview' | 'parts' | 'lab' | 'maths' | 'practice'>('overview');
  const [sheet, setSheet] = useState(false);
  const [asText, setAsText] = useState(false);
  const [view, setView] = useState<'2d' | '3d'>('2d');
  const [pick3d, setPick3d] = useState(0);
  useContent();

  const lessonId = at?.lesson.id;
  useEffect(() => {
    if (lessonId) visit(lessonId);
  }, [lessonId, visit]);

  const onFinish = useCallback(() => {
    if (lessonId) markDone(lessonId);
  }, [lessonId, markDone]);

  if (!at) return <NotFound what="Lesson" />;
  const { lesson, chapter, chapterIndex, index, next, prev, course } = at;
  applyCourse(course.id);
  const doc = lesson.doc;
  const isDone = done.has(lesson.id);
  const chapterEnds = !next || !chapter.lessons.some((l) => l.id === next.id);
  const path = lessonHref(lesson.id);
  const allLessons = courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons));
  const byId = (id: string) => allLessons.find((l) => l.id === id);
  const related = (doc.related ?? []).map(byId).filter((l): l is NonNullable<typeof l> => !!l);
  const requires = (doc.requires ?? []).map(byId).filter((l): l is NonNullable<typeof l> => !!l);
  const steps = doc.views.diagram.steps;
  const description = [doc.summary, doc.points[0]].join('. ').replace(/\.\./g, '.');
  const share = () => Share.share({ message: `${lesson.title}: ${doc.summary}. ${SITE_URL}${path}`, url: SITE_URL + path, title: lesson.title }).catch(() => {});
  const jsonLd: object[] = [
    {
      '@type': 'LearningResource',
      name: lesson.title,
      description: doc.summary,
      url: SITE_URL + path,
      learningResourceType: 'Interactive lesson',
      educationalLevel: doc.level,
      timeRequired: doc.minutes ? `PT${doc.minutes}M` : undefined,
      teaches: doc.question ?? lesson.title,
      isAccessibleForFree: true,
      inLanguage: 'en',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      dateModified: doc.updated,
      isPartOf: { '@type': 'Course', name: course.title, url: SITE_URL + courseHref(course.id) },
    },
    crumbs([
      ['Courses', '/'],
      [course.title, courseHref(course.id)],
      [chapter.title, chapterHref(chapter.id)],
      [lesson.title, path],
    ]),
  ];
  if (doc.quiz?.length)
    jsonLd.push({
      '@type': 'Quiz',
      name: `${lesson.title}: quiz`,
      educationalAlignment: { '@type': 'AlignmentObject', alignmentType: 'teaches', targetName: lesson.title },
      hasPart: doc.quiz.map((q) => ({ '@type': 'Question', name: q.q, eduQuestionType: 'Multiple choice', acceptedAnswer: { '@type': 'Answer', text: q.kind === 'number' ? `${q.value} ${q.unit ?? ''}`.trim() : q.options[q.answer] }, suggestedAnswer: q.options.filter((_, i) => i !== q.answer).map((t) => ({ '@type': 'Answer', text: t })) })),
    });
  const src3d = sources3d(lesson);
  const pick = Math.min(pick3d, Math.max(0, src3d.length - 1));
  const practice = (lesson.doc.quiz?.length ?? 0) + (lesson.doc.exercises?.length ?? 0) > 0;

  return (
    <>
      <Stack.Screen
        options={{
          title: course.title,
          headerLeft: canGoBack()
            ? undefined
            : () => (
                <Pressable accessibilityRole="button" accessibilityLabel={`Back to ${chapter.title}`} onPress={() => router.replace(chapterHref(chapter.id) as never)} style={styles.back}>
                  <ChevronLeft size={24} color={ink.text} />
                </Pressable>
              ),
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Share this lesson" onPress={share} style={styles.back}>
              <Share2 size={20} strokeWidth={1.75} color={ink.text} />
            </Pressable>
          ),
        }}
      />
      <Seo title={`${lesson.title}: ${course.title}`} description={description} path={path} image={`${SITE_URL}/og/${course.id}.png`} jsonLd={jsonLd} />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.crumbs}>
          <NavCard href={courseHref(course.id)} style={styles.crumb}>
            <Text style={styles.crumbText}>{course.title}</Text>
          </NavCard>
          <Text style={styles.crumbSep}>›</Text>
          <NavCard href={chapterHref(chapter.id)} style={styles.crumb}>
            <Text style={styles.crumbText} numberOfLines={1}>
              {chapter.title}
            </Text>
          </NavCard>
        </View>

        <View style={styles.wayRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Lesson ${index + 1} of ${chapter.lessons.length}. Show all lessons in this chapter`} onPress={() => setSheet(true)} style={styles.pill}>
            <Text style={styles.pillText}>
              Lesson {index + 1} of {chapter.lessons.length}
            </Text>
            <ChevronDown size={14} color={ink.secondary} />
          </Pressable>
          <View style={{ flex: 1 }} />
          {prev && (
            <NavCard href={lessonHref(prev.id)} replace style={styles.arrow} label={`Previous lesson: ${prev.title}`}>
              <ChevronLeft size={20} color={ink.text} />
            </NavCard>
          )}
          {next && (
            <NavCard href={lessonHref(next.id)} replace style={styles.arrow} label={`Next lesson: ${next.title}`}>
              <ChevronRight size={20} color={ink.text} />
            </NavCard>
          )}
        </View>

        <Text style={styles.h1} role="heading" aria-level={1}>
          {lesson.title}
        </Text>
        <Text style={styles.lede}>{lesson.summary}</Text>
        <Text style={styles.badges}>
          {[doc.minutes ? `${doc.minutes} min` : '', doc.level ?? '', `${steps.length} step${steps.length > 1 ? 's' : ''}`, isDone ? 'Done' : ''].filter(Boolean).join('  ·  ')}
        </Text>
        <ChapterSheet open={sheet} onClose={() => setSheet(false)} chapter={chapter} current={lesson.id} />

        {src3d.length > 0 && (
          <View style={styles.seg} accessibilityRole="tablist">
            {(
              [
                ['2d', '2D diagram', PenLine],
                ['3d', '3D model', Box],
              ] as const
            ).map(([k, label, Icon]) => (
              <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: view === k }} onPress={() => setView(k)} style={[styles.segBtn, view === k && styles.segOn]} hitSlop={4}>
                <Icon size={15} strokeWidth={1.75} color={view === k ? ink.text : ink.muted} />
                <Text style={[styles.segText, view === k && { color: ink.text }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={{ marginTop: src3d.length ? 12 : 20 }}>
          {view === '2d' || !src3d.length ? (
            <Player key={lesson.id} lesson={lesson} width={contentW} onFinish={onFinish} />
          ) : (
            <View>
              {src3d.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  {src3d.map((s, i) => (
                    <Pressable key={s.def.key} accessibilityRole="tab" accessibilityState={{ selected: i === pick }} onPress={() => setPick3d(i)} style={[styles.chip, i === pick && styles.chipOn]}>
                      <Text style={[styles.chipText, i === pick && { color: ink.onText }]}>{s.label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              {lesson.doc.views.model?.caption && pick === 0 && <Text style={styles.caption}>{lesson.doc.views.model.caption}</Text>}
              <ModelViewer
                key={src3d[pick].def.key}
                def={src3d[pick].def}
                width={contentW}
                onAR={() => router.push({ pathname: '/ar/[id]', params: { id: lesson.id, src: String(pick) } })}
              />
            </View>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={{ paddingRight: 8 }} accessibilityRole="tablist">
          {(
            [
              ['overview', 'Overview'],
              ['parts', 'Parts'],
              ['lab', 'Lab'],
              ['maths', course.codeLabel],
              ['practice', 'Quiz'],
            ] as const
          )
            .filter(([k]) => (k === 'lab' ? !!lesson.lab : k === 'maths' ? !!lesson.code : k === 'parts' ? !!lesson.parts?.length : k === 'practice' ? practice : true))
            .map(([k, label]) => (
              <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
                <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>{label}</Text>
              </Pressable>
            ))}
        </ScrollView>

        {tab === 'overview' && doc.question && (
          <Text style={styles.question} role="heading" aria-level={2}>
            {doc.question}
          </Text>
        )}
        {tab === 'overview' &&
          lesson.points.map((p, i) => (
            <Text key={i} style={styles.body}>
              {p}
            </Text>
          ))}
        {tab === 'overview' && !!doc.objectives?.length && (
          <View style={styles.box}>
            <Text style={styles.boxTitle}>After this lesson you can</Text>
            {doc.objectives.map((o, i) => (
              <Text key={i} style={styles.boxItem}>
                • {o}
              </Text>
            ))}
          </View>
        )}
        {tab === 'overview' && (
          <View style={{ marginTop: 8 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: asText }} onPress={() => setAsText((v) => !v)} style={styles.textToggle}>
              <Text style={styles.textToggleLabel}>{asText ? 'Hide the steps as text' : 'Read the steps as text'}</Text>
              <ChevronDown size={16} color={ink.secondary} style={{ transform: [{ rotate: asText ? '180deg' : '0deg' }] }} />
            </Pressable>
            {(asText || Platform.OS === 'web') && (
              <View style={!asText ? styles.srOnly : undefined}>
                <Text style={styles.h3} role="heading" aria-level={2}>
                  Step by step
                </Text>
                {steps.map((s, i) => (
                  <Text key={i} style={styles.stepText}>
                    {i + 1}. {s.note}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {tab === 'overview' && (lesson.time || lesson.space) && (
          <View style={styles.cost}>
            {lesson.time && (
              <View style={styles.costCell}>
                <Text style={styles.costLabel}>Time</Text>
                <Text style={styles.costValue}>{lesson.time}</Text>
              </View>
            )}
            {lesson.space && (
              <View style={[styles.costCell, lesson.time ? styles.costDivider : null]}>
                <Text style={styles.costLabel}>Extra space</Text>
                <Text style={styles.costValue}>{lesson.space}</Text>
              </View>
            )}
          </View>
        )}

        {tab === 'parts' &&
          (lesson.parts ?? []).map((key) => {
            const c = component(key);
            if (!c) return null;
            return (
              <View key={key} style={styles.partRow}>
                <View style={styles.partSym}>
                  <Symbol parts={c.symbol} width={84} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.partName}>{c.name}</Text>
                  <Text style={styles.partWhat}>{c.what}</Text>
                </View>
              </View>
            );
          })}

        {tab === 'practice' && (
          <View style={{ gap: 16 }}>
            {!!lesson.doc.quiz?.length && <Quiz key={lesson.id} questions={lesson.doc.quiz} onDone={(s, t) => saveQuiz(lesson.id, s, t)} />}
            {!!lesson.doc.exercises?.length && <Exercises items={lesson.doc.exercises} />}
          </View>
        )}

        {tab === 'lab' && lesson.lab && <LabView key={lesson.id} lab={lesson.lab} width={contentW} />}

        {tab === 'maths' && lesson.code && (
          course.codeStyle === 'maths' ? (
            <View style={styles.maths}>
              <Text style={styles.mathsText}>{lesson.code}</Text>
            </View>
          ) : (
            <ScrollView horizontal style={styles.codeBox} contentContainerStyle={{ padding: 16 }} showsHorizontalScrollIndicator={false}>
              <Text style={styles.code}>{lesson.code.replace(/^ +/gm, (m) => '\u00a0'.repeat(m.length))}</Text>
            </ScrollView>
          )
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ checked: isDone }}
          onPress={() => markDone(lesson.id)}
          disabled={isDone}
          style={[styles.finish, isDone && { backgroundColor: ink.raised, borderColor: ink.raised }]}
        >
          <Check size={18} color={isDone ? ink.positive : ink.onText} strokeWidth={2.2} />
          <Text style={[styles.finishText, isDone && { color: ink.text }]}>{isDone ? 'Lesson done' : 'Mark lesson as done'}</Text>
        </Pressable>
        {!!doc.quiz?.length && (quiz[lesson.id] || tab !== 'practice') && (
          <Text style={styles.finishHint}>{quiz[lesson.id] ? `Quiz best: ${quiz[lesson.id].best} of ${quiz[lesson.id].total}` : 'Test yourself in the Quiz tab.'}</Text>
        )}

        {(requires.length > 0 || related.length > 0) && (
          <View style={{ marginTop: 32 }}>
            {requires.length > 0 && (
              <>
                <Text style={styles.h3} role="heading" aria-level={2}>
                  Helpful to read first
                </Text>
                {requires.map((l) => (
                  <NavCard key={l.id} href={lessonHref(l.id)} style={styles.relRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.relCourse}>{courses.find((c) => c.id === l.id.split('~')[0])?.title}</Text>
                      <Text style={styles.relTitle}>{l.title}</Text>
                    </View>
                    <ChevronRight size={18} color={ink.muted} />
                  </NavCard>
                ))}
              </>
            )}
            {related.length > 0 && (
              <>
                <Text style={styles.h3} role="heading" aria-level={2}>
                  Related lessons
                </Text>
                {related.map((l) => (
                  <NavCard key={l.id} href={lessonHref(l.id)} style={styles.relRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.relCourse}>{courses.find((c) => c.id === l.id.split('~')[0])?.title}</Text>
                      <Text style={styles.relTitle}>{l.title}</Text>
                    </View>
                    <ChevronRight size={18} color={ink.muted} />
                  </NavCard>
                ))}
              </>
            )}
          </View>
        )}

        {chapterEnds && !!chapter.doc.quiz?.length && (
          <NavCard href={practiceHref(chapter.id)} style={[styles.next, { marginTop: 32 }]}>
            <ListChecks size={20} strokeWidth={1.5} color={ink.accent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.nextLabel}>End of chapter</Text>
              <Text style={styles.nextTitle}>Practice: check what you learned</Text>
            </View>
            <ChevronRight size={20} strokeWidth={1.5} color={ink.secondary} />
          </NavCard>
        )}

        {next && (
          <NavCard href={lessonHref(next.id)} replace style={[styles.next, chapterEnds && !!chapter.doc.quiz?.length ? { marginTop: 12 } : null]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextLabel}>{chapterEnds ? 'Next chapter' : 'Next lesson'}</Text>
              <Text style={styles.nextTitle}>{next.title}</Text>
            </View>
            <ChevronRight size={20} strokeWidth={1.5} color={ink.secondary} />
          </NavCard>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: PAD, paddingTop: 4, paddingBottom: 56, maxWidth: 640, width: '100%', alignSelf: 'center' },
  meta: { fontFamily: font.mono, fontSize: 12, color: ink.muted },
  h1: { fontFamily: font.medium, fontSize: 26, lineHeight: 32, color: ink.text, marginTop: 4, letterSpacing: -0.2 },
  lede: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: ink.secondary, marginTop: 6 },
  h2: { fontFamily: font.medium, fontSize: 18, color: ink.text, marginTop: 36, marginBottom: 8 },
  tabs: { flexGrow: 0, marginTop: 32, marginBottom: 16, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  tab: { minHeight: 44, justifyContent: 'center', paddingVertical: 12, marginRight: 18, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  tabOn: { borderBottomColor: ink.text },
  tabText: { fontFamily: font.medium, fontSize: 15, color: ink.muted },
  tabTextOn: { color: ink.text },
  chips: { gap: 8, paddingBottom: 12 },
  seg: { flexDirection: 'row', marginTop: 20, padding: 3, borderRadius: 12, backgroundColor: ink.raised, alignSelf: 'flex-start' },
  segBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 9 },
  segOn: { backgroundColor: ink.card, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontFamily: font.medium, fontSize: 14, color: ink.muted },
  caption: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginBottom: 10 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: ink.hairline, backgroundColor: ink.card, justifyContent: 'center' },
  chipOn: { backgroundColor: ink.text, borderColor: ink.text },
  chipText: { fontFamily: font.medium, fontSize: 13, color: ink.text },
  partRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  partSym: { width: 84, height: 52, borderRadius: 8, backgroundColor: ink.paper, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  partName: { fontFamily: font.medium, fontSize: 15, color: ink.text },
  partWhat: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: ink.secondary, marginTop: 2 },
  maths: { borderRadius: radius.card, backgroundColor: ink.card, borderWidth: 1, borderColor: ink.hairline, padding: 16 },
  mathsText: { fontFamily: font.mono, fontSize: 14, lineHeight: 24, color: ink.text },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 25, color: ink.text, marginBottom: 12 },
  cost: {
    flexDirection: 'row',
    marginTop: 8,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: ink.hairline,
    backgroundColor: ink.card,
  },
  costCell: { flex: 1, paddingVertical: 12, paddingHorizontal: 16 },
  costDivider: { borderLeftWidth: 1, borderLeftColor: ink.hairline },
  costLabel: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  costValue: { fontFamily: font.monoMedium, fontSize: 15, color: ink.text, marginTop: 2 },
  codeBox: { borderRadius: radius.card, backgroundColor: '#18181b' },
  code: { fontFamily: font.mono, fontSize: 13, lineHeight: 20, color: '#e4e4e7' },
  next: {
    marginTop: 40,
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: ink.hairline,
    backgroundColor: ink.card,
  },
  nextLabel: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  nextTitle: { fontFamily: font.medium, fontSize: 17, color: ink.text, marginTop: 2 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  crumbs: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  crumb: { minHeight: 32, justifyContent: 'center' },
  crumbText: { fontFamily: font.regular, fontSize: 13, color: ink.secondary },
  crumbSep: { fontFamily: font.regular, fontSize: 13, color: ink.muted, marginHorizontal: 6 },
  wayRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, marginBottom: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: ink.raised },
  pillText: { fontFamily: font.medium, fontSize: 13, color: ink.text },
  arrow: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ink.hairlineStrong, alignItems: 'center', justifyContent: 'center' },
  badges: { fontFamily: font.regular, fontSize: 13, color: ink.secondary, marginTop: 10 },
  question: { fontFamily: font.medium, fontSize: 18, lineHeight: 25, color: ink.text, marginBottom: 10 },
  box: { marginTop: 4, marginBottom: 8, padding: 14, borderRadius: radius.card, backgroundColor: ink.accentSoft },
  boxTitle: { fontFamily: font.medium, fontSize: 14, color: ink.text, marginBottom: 4 },
  boxItem: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: ink.text },
  textToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  textToggleLabel: { fontFamily: font.medium, fontSize: 14, color: ink.accent },
  srOnly: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  h3: { fontFamily: font.medium, fontSize: 16, color: ink.text, marginTop: 8, marginBottom: 8 },
  stepText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: ink.text, marginBottom: 6 },
  finish: { marginTop: 32, minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control, backgroundColor: ink.text, borderWidth: 1, borderColor: ink.text },
  finishText: { fontFamily: font.medium, fontSize: 15, color: ink.onText },
  finishHint: { fontFamily: font.regular, fontSize: 13, color: ink.secondary, marginTop: 8, textAlign: 'center' },
  relRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  relCourse: { fontFamily: font.regular, fontSize: 12, color: ink.muted },
  relTitle: { fontFamily: font.medium, fontSize: 15, color: ink.text, marginTop: 1 },
});
