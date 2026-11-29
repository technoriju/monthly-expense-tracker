import { Mic, Square } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon } from '@/components/ui';
import { makeStyles, useTheme, type IconSizeToken } from '@/theme';

export type MicButtonSize = 'default' | 'compact' | 'small';

export interface MicButtonProps {
  listening: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** Already-translated label describing what a press does. */
  accessibilityLabel: string;
  size?: MicButtonSize;
}

const PULSE_MS = 1400;
const PULSE_SCALE = 1.25;

const SIZES: Record<MicButtonSize, { ring: number; button: number; icon: IconSizeToken }> = {
  default: { ring: 132, button: 84, icon: 'xl' },
  compact: { ring: 104, button: 68, icon: 'lg' },
  small: { ring: 88, button: 56, icon: 'md' },
};

/**
 * Responsive circular microphone inside soft concentric rings.
 * Scales down on smaller screen heights to ensure all controls and the review button fit.
 * While listening the outer ring pulses and the icon becomes a stop square.
 */
export function MicButton({
  listening,
  disabled = false,
  onPress,
  accessibilityLabel,
  size = 'default',
}: MicButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  const dim = SIZES[size];

  useEffect(() => {
    if (listening && !reduceMotion) {
      pulse.value = withRepeat(
        withTiming(1, { duration: PULSE_MS, easing: Easing.out(Easing.ease) }),
        -1,
        false,
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = 0;
    }
  }, [listening, reduceMotion, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: listening ? 1 - pulse.value : 0,
    transform: [{ scale: 1 + (PULSE_SCALE - 1) * pulse.value }],
  }));

  return (
    <View style={[styles.root, { width: dim.ring, height: dim.ring }]}>
      <Animated.View
        style={[styles.ring, styles.pulse, { width: dim.ring, height: dim.ring }, pulseStyle]}
        pointerEvents="none"
      />
      <View
        style={[styles.ring, { width: dim.ring, height: dim.ring }, listening && styles.ringActive]}
        pointerEvents="none"
      />
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.button,
          { width: dim.button, height: dim.button },
          pressed && { backgroundColor: colors.primaryPressed },
          disabled && styles.disabled,
        ]}>
        <AppIcon icon={listening ? Square : Mic} size={dim.icon} color="onPrimary" />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  ring: {
    position: 'absolute',
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.primarySoft,
  },
  ringActive: { borderWidth: t.layout.borderWidth, borderColor: t.colors.primary },
  pulse: { backgroundColor: t.colors.primarySoft },
  button: {
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...t.shadows.raised,
  },
  disabled: { opacity: t.layout.disabledOpacity },
}));
