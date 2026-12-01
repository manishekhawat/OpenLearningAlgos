import { Redirect, useLocalSearchParams } from 'expo-router';

import { lessonHref } from '../../nav';

/** Old link format (/lesson/course~slug): send it to the clean URL. */
export default function OldLesson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={lessonHref(String(id)) as never} />;
}
