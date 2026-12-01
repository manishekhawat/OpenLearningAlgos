import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { ink } from '../theme';

/**
 * A tappable card or row that is a real link: an <a href> on the web (so search engines and
 * screen readers see it), a pressable with ripple feedback on phones. The style is flattened
 * because the web link cannot take a style array with gaps such as `cond && style`.
 */
export function NavCard({ href, style, children, label, replace }: { href: Href; style?: StyleProp<ViewStyle>; children: ReactNode; label?: string; replace?: boolean }) {
  return (
    <Link href={href} asChild replace={replace}>
      <Pressable accessibilityRole="link" accessibilityLabel={label} android_ripple={{ color: ink.raised }} style={StyleSheet.flatten(style)}>
        {children}
      </Pressable>
    </Link>
  );
}
