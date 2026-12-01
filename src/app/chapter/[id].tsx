import { Redirect, useLocalSearchParams } from 'expo-router';

import { chapterHref } from '../../nav';

/** Old link format (/chapter/course~slug). */
export default function OldChapter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={chapterHref(String(id)) as never} />;
}
