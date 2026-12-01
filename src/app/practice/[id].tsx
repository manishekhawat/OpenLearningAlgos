import { Redirect, useLocalSearchParams } from 'expo-router';

import { practiceHref } from '../../nav';

/** Old link format (/practice/course~slug). */
export default function OldPractice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={practiceHref(String(id)) as never} />;
}
