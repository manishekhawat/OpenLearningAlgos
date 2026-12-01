import { View } from 'react-native';

import { themeOf } from '../theme';

/** The Stepwise Lab mark: three rising steps in course colours. */
export function Mark({ size = 20 }: { size?: number }) {
  const ids = ['algorithms', 'electronics', 'networking'];
  const w = size / 3.6;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: w * 0.3, height: size, width: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ids.map((id, i) => (
        <View key={id} style={{ width: w, height: size * (0.42 + i * 0.29), borderRadius: w * 0.3, backgroundColor: themeOf(id).accent }} />
      ))}
    </View>
  );
}
