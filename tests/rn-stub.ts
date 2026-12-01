// Minimal stand-in for react-native in Node tests.
export const Platform = { OS: 'test' };
export const Appearance = { getColorScheme: () => 'light' };
export const StyleSheet = { create: <T,>(s: T) => s, flatten: <T,>(s: T) => s };
