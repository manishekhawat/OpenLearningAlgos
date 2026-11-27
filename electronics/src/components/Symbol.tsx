import { View } from 'react-native';

import { circuit } from '../engine/build';
import { CircuitView } from '../engine/panels/CircuitView';
import type { Part } from '../engine/types';

/** Draws one component symbol on its own. */
export function Symbol({ parts, width = 96 }: { parts: Part[]; width?: number }) {
  return (
    <View style={{ width, alignItems: 'center' }}>
      <CircuitView p={circuit(parts, [], 4, 2)} width={width} />
    </View>
  );
}
