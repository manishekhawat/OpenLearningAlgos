import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, useFonts } from '@expo-google-fonts/geist';
import { GeistMono_400Regular, GeistMono_500Medium } from '@expo-google-fonts/geist-mono';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { ContentProvider } from '../content/store';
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
