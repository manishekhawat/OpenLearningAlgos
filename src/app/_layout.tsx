import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, useFonts } from '@expo-google-fonts/geist';
import { GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View } from 'react-native';

import { ContentProvider, resetContentCache } from '../content/store';
import { ProgressProvider } from '../state/progress';
import { font, ink } from '../theme';

export default function RootLayout() {
  const [loaded] = useFonts({
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    GeistMono_400Regular,
    GeistMono_500Medium,
  });

  if (!loaded) return <View style={{ flex: 1, backgroundColor: ink.bg }} />;

  return (
    <ContentProvider>
    <ProgressProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: ink.bg },
          headerTintColor: ink.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: font.medium, fontSize: 15 },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: ink.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="course/[id]" options={{ title: '' }} />
        <Stack.Screen name="chapter/[id]" options={{ title: '' }} />
        <Stack.Screen name="lesson/[id]" options={{ title: '' }} />
        <Stack.Screen name="components" options={{ title: 'Components' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="workbench" options={{ title: '3D workbench' }} />
        <Stack.Screen name="model/[key]" options={{ title: '' }} />
        <Stack.Screen name="practice/[id]" options={{ title: 'Practice' }} />
        <Stack.Screen name="ar/[id]" options={{ headerShown: false, animation: 'fade' }} />
      </Stack>
    </ProgressProvider>
    </ContentProvider>
  );
}

/** Shown instead of a screen that crashed, with a way out that does not need an app update. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, backgroundColor: ink.bg, padding: 24, justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.medium, fontSize: 22, color: ink.text }}>This screen could not open</Text>
      <Text style={{ fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: ink.secondary, marginTop: 8 }}>
        A lesson update may be damaged. Reset to the lessons built into the app, then try again.
      </Text>
      <Text style={{ fontFamily: font.mono, fontSize: 12, color: ink.muted, marginTop: 12 }} numberOfLines={3}>
        {error.message}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => { resetContentCache(); retry(); }} style={{ marginTop: 20, height: 48, borderRadius: 12, backgroundColor: ink.text, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.medium, fontSize: 15, color: '#fff' }}>Reset lessons and try again</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={retry} style={{ marginTop: 10, height: 48, borderRadius: 12, borderWidth: 1, borderColor: ink.hairlineStrong, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.medium, fontSize: 15, color: ink.text }}>Try again</Text>
      </Pressable>
    </View>
  );
}
