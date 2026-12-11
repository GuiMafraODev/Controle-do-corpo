import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Mood, Species } from '../../core/pet';
import { C } from '../kit';
import { PetArt } from './PetArt';

const native = Platform.OS !== 'web';

/**
 * Mascote animado: respira parado, pula quando toca, saltita comemorando,
 * balança devagar dormindo. Balão de fala acima.
 */
export function PetAvatar({
  species,
  mood,
  size = 180,
  speech,
  onPress,
  bumpKey,
}: {
  species: Species;
  mood: Mood;
  size?: number;
  speech?: string;
  onPress?: () => void;
  /** mude este valor para disparar um pulinho (ex.: ao registrar água) */
  bumpKey?: number;
}) {
  const idle = useState(() => new Animated.Value(0))[0];
  const jump = useState(() => new Animated.Value(0))[0];
  const wiggle = useState(() => new Animated.Value(0))[0];
  const bubble = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    const fast = mood === 'celebrating';
    const slow = mood === 'sleepy' || mood === 'zen';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(idle, { toValue: 1, duration: fast ? 380 : slow ? 2200 : 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
        Animated.timing(idle, { toValue: 0, duration: fast ? 380 : slow ? 2200 : 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, idle]);

  const bump = () => {
    jump.setValue(0);
    wiggle.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(jump, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: native }),
        Animated.spring(jump, { toValue: 0, friction: 3, tension: 120, useNativeDriver: native }),
      ]),
      Animated.sequence([
        Animated.timing(wiggle, { toValue: 1, duration: 90, useNativeDriver: native }),
        Animated.timing(wiggle, { toValue: -1, duration: 120, useNativeDriver: native }),
        Animated.timing(wiggle, { toValue: 0, duration: 90, useNativeDriver: native }),
      ]),
    ]).start();
  };

  useEffect(() => {
    if (bumpKey) bump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bumpKey]);

  useEffect(() => {
    bubble.setValue(0);
    Animated.spring(bubble, { toValue: 1, friction: 5, useNativeDriver: native }).start();
  }, [speech, bubble]);

  const hop = mood === 'celebrating' ? -14 : 0;
  const translateY = Animated.add(
    idle.interpolate({ inputRange: [0, 1], outputRange: [0, mood === 'celebrating' ? hop : -3] }),
    jump.interpolate({ inputRange: [0, 1], outputRange: [0, -26] }),
  );
  const scaleY = idle.interpolate({ inputRange: [0, 1], outputRange: [1, mood === 'celebrating' ? 1 : 1.03] });
  const rotate = Animated.add(
    wiggle.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }),
    idle.interpolate({ inputRange: [0, 1], outputRange: mood === 'sleepy' ? [-3, 3] : [0, 0] }),
  ).interpolate({ inputRange: [-20, 20], outputRange: ['-20deg', '20deg'] });

  return (
    <View style={{ alignItems: 'center' }}>
      {speech ? (
        <Animated.View style={[st.bubble, { opacity: bubble, transform: [{ scale: bubble.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>
          <Text style={st.bubbleText}>{speech}</Text>
          <View style={st.tail} />
        </Animated.View>
      ) : null}
      <Pressable
        onPress={() => {
          bump();
          onPress?.();
        }}
        accessibilityRole="button"
        accessibilityLabel="Tocar no mascote"
      >
        <Animated.View style={{ transform: [{ translateY }, { scaleY }, { rotate }] }}>
          <PetArt species={species} mood={mood} size={size} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  bubble: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: C.ink,
    maxWidth: 300,
    marginBottom: 10,
  },
  bubbleText: { color: C.ink, fontSize: 15, textAlign: 'center', fontWeight: '600' },
  tail: {
    position: 'absolute',
    bottom: -8,
    left: '50%',
    marginLeft: -7,
    width: 14,
    height: 14,
    backgroundColor: '#fff',
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: C.ink,
    transform: [{ rotate: '45deg' }],
  },
});
