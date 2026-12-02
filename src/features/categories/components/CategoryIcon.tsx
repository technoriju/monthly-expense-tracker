import { View } from 'react-native';

import { AppIcon } from '@/components/ui';
import { makeStyles, useTheme } from '@/theme';

import { CATEGORY_TONES, getCategoryVisual } from '../categoryVisuals';
import type { Category } from '../types';

/** Pastel circle with a Lucide icon (design.md §6 Category Icons). */
export function CategoryIcon({
  category,
  size = 'md',
}: {
  category: Pick<Category, 'icon' | 'color'>;
  size?: 'sm' | 'md';
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { icon, tone } = getCategoryVisual(category);
  const { background, foreground } = CATEGORY_TONES[tone];
  const isSm = size === 'sm';
  return (
    <View style={[styles.circle, isSm && styles.circleSm, { backgroundColor: colors[background] }]}>
      <AppIcon icon={icon} size={isSm ? 'sm' : 'md'} color={foreground} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  circle: {
    width: t.layout.categoryIconSize,
    height: t.layout.categoryIconSize,
    borderRadius: t.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSm: {
    width: 36,
    height: 36,
  },
}));
