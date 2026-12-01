/**
 * Clean URLs: /electronics, /electronics/led-resistor-picker, /electronics/chapter/leds-diodes,
 * /electronics/practice/leds-diodes, /electronics/cheatsheet. Internal ids stay `course~slug`.
 */
export const slugOf = (id: string) => id.slice(id.indexOf('~') + 1);
export const courseOf = (id: string) => id.slice(0, id.indexOf('~'));
export const idOf = (course: string, slug: string) => `${course}~${slug}`;

export const courseHref = (course: string) => `/${course}`;
export const lessonHref = (id: string) => `/${courseOf(id)}/${slugOf(id)}`;
export const chapterHref = (id: string) => `/${courseOf(id)}/chapter/${slugOf(id)}`;
export const practiceHref = (id: string) => `/${courseOf(id)}/practice/${slugOf(id)}`;
export const cheatsheetHref = (course: string) => `/${course}/cheatsheet`;

/** Path segments a lesson slug may not use, because routes own them. */
export const RESERVED_SLUGS = ['chapter', 'practice', 'cheatsheet'];
