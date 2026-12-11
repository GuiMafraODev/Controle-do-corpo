import { useEffect, useState } from 'react';
import { Animated, Image, Platform, Pressable, Text, View } from 'react-native';
import type { Exercise } from '../core/workouts';
import { EXERCISE_IMAGES } from './exerciseImages';
import { C, Row } from './kit';
import { MovementArt } from './MovementArt';

/**
 * Mostra as duas posições do exercício alternando (efeito de animação).
 * Toque para pausar/retomar. Sem foto → ilustração vetorial.
 */
export function ExercisePhotos({ exercise, compact }: { exercise: Exercise; compact?: boolean }) {
  const imgs = EXERCISE_IMAGES[exercise.id];
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!imgs || !playing) return;
    const id = setInterval(() => {
      Animated.timing(fade, { toValue: 0.35, duration: 120, useNativeDriver: Platform.OS !== 'web' }).start(() => {
        setFrame((f) => 1 - f);
        Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start();
      });
    }, 1200);
    return () => clearInterval(id);
  }, [imgs, playing, fade]);

  if (!imgs) return <MovementArt pattern={exercise.pattern} width={compact ? 220 : 300} />;

  return (
    <View style={{ gap: 8, width: '100%' }}>
      <Pressable onPress={() => setPlaying((p) => !p)} accessibilityLabel="Pausar ou retomar demonstração">
        <Animated.View style={{ opacity: fade, borderRadius: 14, overflow: 'hidden', backgroundColor: '#eee', width: '100%', aspectRatio: 3 / 2 }}>
          <Image source={imgs[frame]} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={`${exercise.name}, posição ${frame + 1}`} />
          <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>
              Posição {frame + 1} {playing ? '' : '· pausado'}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
      {!compact ? (
        <Row gap={8}>
          {imgs.map((src, i) => (
            <Pressable
              key={i}
              onPress={() => {
                setPlaying(false);
                setFrame(i);
              }}
              style={{ flex: 1, aspectRatio: 3 / 2, borderRadius: 10, overflow: 'hidden', borderWidth: 2.5, borderColor: frame === i ? C.primary : 'transparent' }}
            >
              <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            </Pressable>
          ))}
        </Row>
      ) : null}
    </View>
  );
}
