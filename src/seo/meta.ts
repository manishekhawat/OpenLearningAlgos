/**
 * Page titles, descriptions and structured data worked out from the address alone, using the
 * lessons bundled with the app. The static web build puts these in each page's <head> before any
 * JavaScript runs (see src/app/+html.tsx); the Seo component keeps them current after that.
 */
import { bundledIndex, bundledModules } from '../content/bundled';
import type { ChapterDoc, LessonDoc, ModuleDoc } from '../content/schema';
import { SITE_NAME, SITE_URL } from '../site';

export type PageMeta = { title: string; description: string; path: string; image: string; jsonLd: object[]; noindex?: boolean };

const BASE = new URL(SITE_URL).pathname.replace(/\/$/, '');
const mods = (): ModuleDoc[] => bundledIndex.modules.map((r) => bundledModules[r.id]?.()).filter((m): m is ModuleDoc => !!m);
const short = (id: string) => id.slice(id.indexOf('~') + 1);
const clip = (s: string) => (s.length > 158 ? s.slice(0, 155).replace(/\s+\S*$/, '') + '…' : s);
const og = (name: string) => `${SITE_URL}/og/${name}.png`;
const lessonCount = () => mods().reduce((a, m) => a + m.chapters.reduce((b, c) => b + c.lessons.length, 0), 0);

export const breadcrumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path })),
});

const provider = { '@type': 'Organization', name: SITE_NAME, url: SITE_URL };

function quizLd(name: string, qs: NonNullable<LessonDoc['quiz']>) {
  return {
    '@type': 'Quiz',
    name,
    hasPart: qs.map((q) => ({
      '@type': 'Question',
      eduQuestionType: q.kind === 'number' ? 'Short answer' : 'Multiple choice',
      text: q.q,
      acceptedAnswer: { '@type': 'Answer', text: q.kind === 'number' ? `${q.value}${q.unit ? ` ${q.unit}` : ''}` : q.options[q.answer] },
      ...(q.kind === 'number' ? {} : { suggestedAnswer: q.options.filter((_, i) => i !== q.answer).map((o) => ({ '@type': 'Answer', text: o })) }),
    })),
  };
}

function lessonMeta(m: ModuleDoc, ch: ChapterDoc, l: LessonDoc): PageMeta {
  const path = `/${m.id}/${short(l.id)}`;
  const ld: object[] = [
    {
      '@type': 'LearningResource',
      name: l.title,
      description: l.summary,
      url: SITE_URL + path,
      learningResourceType: 'Interactive lesson',
      educationalLevel: l.level,
      timeRequired: l.minutes ? `PT${l.minutes}M` : undefined,
      teaches: l.question ?? l.title,
      isAccessibleForFree: true,
      inLanguage: 'en',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      dateModified: l.updated,
      isPartOf: { '@type': 'Course', name: m.title, url: `${SITE_URL}/${m.id}` },
    },
    breadcrumbs([['Courses', '/'], [m.title, `/${m.id}`], [ch.title, `/${m.id}/chapter/${short(ch.id)}`], [l.title, path]]),
  ];
  if (l.quiz?.length) ld.push(quizLd(`${l.title}: quick check`, l.quiz));
  return { title: `${l.title} (${m.title})`, description: clip([l.question, l.summary + '.', l.points[0]].filter(Boolean).join(' ')), path, image: og(m.id), jsonLd: ld };
}

/** Metadata for a page address such as /electronics/ohms-law, or undefined if it is not a known page. */
export function metaFor(pathname: string): PageMeta | undefined {
  let p = (pathname || '/').split(/[?#]/)[0];
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length) || '/';
  p = p.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/$/, '') || '/';
  const parts = p.split('/').filter(Boolean);
  const all = mods();

  if (p === '/')
    return {
      title: `${SITE_NAME}: learn how things work, one step at a time`,
      description: clip(`Free visual lessons in electronics, Arduino, Raspberry Pi, robotics, algorithms, networking and system design. ${lessonCount()} short lessons you step through, build in 3D and try out.`),
      path: '/',
      image: og('default'),
      jsonLd: [
        { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search?q={query}`, 'query-input': 'required name=query' } },
        { ...provider, logo: og('logo') },
        { '@type': 'ItemList', itemListElement: all.map((m, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/${m.id}`, name: m.title })) },
      ],
    };
  const fixed: Record<string, Omit<PageMeta, 'path' | 'image' | 'jsonLd'>> = {
    '/components': { title: 'Electronic components and their circuit symbols', description: 'Resistors, LEDs, capacitors, diodes, transistors and more: what each part does, how it behaves, its circuit symbol and the lessons that use it.' },
    '/workbench': { title: '3D workbench: boards, parts and circuits to turn over', description: 'Interactive 3D models of microcontroller boards, single-board computers, breadboards, components and finished circuits, with numbered callouts.' },
    '/about': { title: `About ${SITE_NAME}`, description: `Who makes ${SITE_NAME}, how lessons are checked, and the licences for the code (MIT) and lessons (CC BY 4.0).` },
    '/privacy': { title: 'Privacy policy', description: `${SITE_NAME} has no accounts, ads or tracking. Your progress stays on your device.` },
    '/search': { title: 'Search lessons', description: `Search every ${SITE_NAME} lesson.`, noindex: true },
    '/settings': { title: 'Settings', description: `${SITE_NAME} settings.`, noindex: true },
  };
  if (fixed[p]) return { ...fixed[p], path: p, image: og('default'), jsonLd: [breadcrumbs([['Home', '/'], [fixed[p].title, p]])] };

  const m = all.find((x) => x.id === parts[0]);
  if (!m) return undefined;
  const lessons = m.chapters.flatMap((c) => c.lessons);
  if (parts.length === 1)
    return {
      title: `${m.title}: free interactive course`,
      description: clip(`${m.tagline}. ${m.blurb} ${lessons.length} short lessons you step through, free.`),
      path: p,
      image: og(m.id),
      jsonLd: [
        {
          '@type': 'Course',
          name: m.title,
          description: m.blurb,
          url: SITE_URL + p,
          provider,
          isAccessibleForFree: true,
          inLanguage: 'en',
          hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: `PT${lessons.reduce((a, l) => a + (l.minutes ?? 5), 0)}M` },
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', category: 'Free' },
          syllabusSections: m.chapters.map((c) => ({ '@type': 'Syllabus', name: c.title, description: c.blurb })),
        },
        breadcrumbs([['Courses', '/'], [m.title, p]]),
      ],
    };
  if (parts[1] === 'cheatsheet' && parts.length === 2)
    return { title: `${m.title} cheat sheet`, description: `Every key formula, cost and snippet from the ${m.title} course on one page.`, path: p, image: og(m.id), jsonLd: [breadcrumbs([['Courses', '/'], [m.title, `/${m.id}`], ['Cheat sheet', p]])] };
  if ((parts[1] === 'chapter' || parts[1] === 'practice') && parts.length === 3) {
    const ch = m.chapters.find((c) => short(c.id) === parts[2]);
    if (!ch) return undefined;
    const crumb = breadcrumbs([['Courses', '/'], [m.title, `/${m.id}`], [ch.title, `/${m.id}/chapter/${parts[2]}`]]);
    if (parts[1] === 'chapter')
      return {
        title: `${ch.title}: ${m.title}`,
        description: clip(`${ch.blurb} ${ch.lessons.length} short interactive lessons: ${ch.lessons.slice(0, 4).map((l) => l.title).join(', ')}.`),
        path: p,
        image: og(m.id),
        jsonLd: [{ '@type': 'ItemList', name: ch.title, itemListElement: ch.lessons.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/${m.id}/${short(l.id)}`, name: l.title })) }, crumb],
      };
    return { title: `${ch.title} practice questions: ${m.title}`, description: clip(`Test yourself on ${ch.title.toLowerCase()}: ${ch.quiz?.length ?? 0} questions with explanations.`), path: p, image: og(m.id), jsonLd: ch.quiz?.length ? [quizLd(`${ch.title} practice`, ch.quiz), crumb] : [crumb] };
  }
  if (parts.length === 2) {
    for (const ch of m.chapters) {
      const l = ch.lessons.find((x) => short(x.id) === parts[1]);
      if (l) return lessonMeta(m, ch, l);
    }
  }
  return undefined;
}
