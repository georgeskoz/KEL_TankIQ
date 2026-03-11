import React, { useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolateColor,
  useDerivedValue,
} from 'react-native-reanimated';
import { getFillColor } from '@/lib/tankData';

interface TankFillProps {
  level: number;
  online: boolean;
  width?: number;
  height?: number;
  showLabel?: boolean;
}

export function TankFill({
  level,
  online,
  width = 48,
  height = 120,
  showLabel = true,
}: TankFillProps) {
  const fillPercent = useSharedValue(0);
  const waveOffset = useSharedValue(0);

  useEffect(() => {
    fillPercent.value = withTiming(online ? level / 100 : 0, {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  }, [level, online]);

  useEffect(() => {
    waveOffset.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, []);

  const fillColor = useDerivedValue(() => {
    return interpolateColor(
      fillPercent.value,
      [0, 0.15, 0.25, 1],
      ['#EF4444', '#EF4444', '#F59E0B', '#10B981']
    );
  });

  const fillStyle = useAnimatedStyle(() => {
    const fillHeight = fillPercent.value * height;
    const waveAmplitude = 3;
    const waveY = waveOffset.value * waveAmplitude;

    return {
      height: fillHeight + waveY,
      backgroundColor: fillColor.value,
    };
  });

  const glowStyle = useAnimatedStyle(() => {
    return {
      backgroundColor: fillColor.value,
      opacity: 0.15,
    };
  });

  const effectiveLevel = online ? level : 0;
  const displayColor = online ? getFillColor(level) : '#4B5563';

  return (
    <View style={[styles.container, { width, height }]}>
      {/* Tank body */}
      <View style={[styles.tankBody, { width, height }]}>
        {/* Background */}
        <View style={styles.tankBackground} />

        {/* Tick marks */}
        {[25, 50, 75].map((tick) => (
          <View
            key={tick}
            style={[
              styles.tickMark,
              { bottom: (tick / 100) * height - 0.5 },
            ]}
          />
        ))}

        {/* Glow layer */}
        <Animated.View style={[styles.glowLayer, { width, height }, glowStyle]} />

        {/* Fill */}
        <Animated.View
          style={[
            styles.fill,
            { width: width - 4 },
            fillStyle,
          ]}
        />

        {/* Shine overlay */}
        <View style={[styles.shineOverlay, { width: width * 0.3, height }]} />

        {/* Border */}
        <View style={[styles.border, { width, height }]} />
      </View>

      {/* Label */}
      {showLabel ? (
        <Text style={[styles.label, { color: displayColor }]}>
          {online ? `${effectiveLevel}%` : '--'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 6,
  },
  tankBody: {
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  tankBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D1117',
    borderRadius: 8,
  },
  tickMark: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#30363D',
    zIndex: 2,
  },
  glowLayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    borderRadius: 6,
  },
  fill: {
    borderRadius: 6,
    marginHorizontal: 2,
    zIndex: 1,
  },
  shineOverlay: {
    position: 'absolute',
    top: 0,
    left: 4,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 4,
    zIndex: 3,
  },
  border: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#30363D',
    zIndex: 4,
  },
  label: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 0.5,
  },
});
