import { Platform } from 'react-native';

export { colors } from './colors';

export const mono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, monospace',
});

export const radius = { sm: 8, md: 14, lg: 20 };
