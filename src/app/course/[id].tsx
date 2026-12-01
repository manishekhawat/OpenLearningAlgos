import { Redirect, useLocalSearchParams } from 'expo-router';

/** Old link format (/course/<id>). */
export default function OldCourse() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/${id}` as never} />;
}
