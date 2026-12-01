import { router, Stack } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { font, ink } from '../theme';

/** A dead end with a way out, for old or mistyped links. */
export function NotFound({ what }: { what: string }) {
  return (
    <View style={{ flex: 1, padding: 24, justifyContent: 'center', backgroundColor: ink.bg }}>
      <Stack.Screen options={{ title: '' }} />
      <Text style={{ fontFamily: font.medium, fontSize: 22, color: ink.text }}>{what} not found</Text>
      <Text style={{ fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: ink.secondary, marginTop: 8 }}>The link may be old, or the lessons on this phone may need updating.</Text>
      <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={{ marginTop: 20, height: 48, borderRadius: 12, backgroundColor: ink.text, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.medium, fontSize: 15, color: ink.onText }}>Go to all courses</Text>
      </Pressable>
    </View>
  );
}
