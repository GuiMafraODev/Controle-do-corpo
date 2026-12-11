import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { dateKey, pickPhrase } from '../../core/pet';
import { generateWorkout, type Equipment, type Level, type WorkoutGoal } from '../../core/workouts';
import { useSession } from '../../data/session';
import { useApp } from '../../data/store';
import { Button, C, Card, Chip, Empty, H2, P, Row, Screen, Segmented } from '../../ui/kit';
import { EXERCISE_IMAGES } from '../../ui/exerciseImages';
import { RestTimerCard, startRest } from '../../ui/RestTimer';

const MINUTES = [20, 30, 45, 60, 75, 90];

export default function Treinos() {
  const router = useRouter();
  const cfg = useApp((s) => s.workout);
  const done = useApp((s) => s.workoutsDone);
  const patch = useApp((s) => s.patch);
  const update = useApp((s) => s.update);
  const [sets, setSets] = useState<Record<string, number>>({});
  const w = useMemo(() => generateWorkout(cfg.goal, cfg.level, cfg.minutes, cfg.equipment, cfg.variant), [cfg]);
  const set = (p: Partial<typeof cfg>) => {
    patch({ workout: { ...cfg, ...p } });
    setSets({});
  };
  const today = dateKey(new Date());
  const finished = done.includes(today);

  return (
    <Screen>
      <RestTimerCard />
      <Card>
        <H2>Objetivo</H2>
        <Segmented<WorkoutGoal>
          value={cfg.goal}
          onChange={(goal) => set({ goal })}
          options={[
            { value: 'fat_loss', label: 'Emagrecer' },
            { value: 'hypertrophy', label: 'Massa' },
            { value: 'strength', label: 'Força' },
            { value: 'endurance', label: 'Resistência' },
          ]}
        />
        <Segmented<Level>
          value={cfg.level}
          onChange={(level) => set({ level })}
          options={[
            { value: 'beginner', label: 'Iniciante' },
            { value: 'intermediate', label: 'Intermediário' },
            { value: 'advanced', label: 'Avançado' },
          ]}
        />
        <Segmented<Equipment>
          value={cfg.equipment}
          onChange={(equipment) => set({ equipment })}
          options={[
            { value: 'gym', label: 'Academia' },
            { value: 'dumbbells', label: 'Halteres' },
            { value: 'bodyweight', label: 'Peso do corpo' },
          ]}
        />
        <P muted small>Tempo disponível</P>
        <Row wrap gap={6}>
          {MINUTES.map((m) => (
            <Chip key={m} label={`${m} min`} on={cfg.minutes === m} onPress={() => set({ minutes: m })} />
          ))}
        </Row>
      </Card>

      <Card tone="primary">
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <H2>{w.title}</H2>
            <P muted small>
              Aquecimento {w.warmupMin} min + {w.items.length} exercícios · ~{w.estMinutes} min
            </P>
          </View>
          <Button small kind="soft" title="🔀 Variar" onPress={() => set({ variant: cfg.variant + 1 })} />
        </Row>
      </Card>

      {w.items.length === 0 ? <Empty emoji="⏱️" text="Tempo curto demais para este objetivo. Aumente o tempo disponível." /> : null}

      {w.items.map((it, idx) => {
        const doneSets = sets[it.exercise.id] ?? 0;
        return (
          <Card key={it.exercise.id}>
            <Row gap={12} style={{ alignItems: 'center' }}>
              {EXERCISE_IMAGES[it.exercise.id] ? (
                <Pressable onPress={() => router.push(`/aprenda/${it.exercise.id}`)}>
                  <Image source={EXERCISE_IMAGES[it.exercise.id][1]} style={{ width: 78, height: 52, borderRadius: 10 }} resizeMode="cover" />
                </Pressable>
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>
                  {idx + 1}. {it.exercise.name}
                </Text>
                <P muted small>{it.exercise.muscles}</P>
              </View>
            </Row>
            <Row gap={16}>
              <Info label="Séries" value={String(it.sets)} />
              <Info label={it.exercise.timed ? 'Tempo' : 'Repetições'} value={it.target} />
              <Info label="Descanso" value={`${it.restSec}s`} />
            </Row>
            <Row gap={6} wrap>
              {Array.from({ length: it.sets }, (_, i) => {
                const ok = i < doneSets;
                return (
                  <Pressable
                    key={i}
                    accessibilityLabel={`Série ${i + 1}`}
                    onPress={() => {
                      const n = ok ? i : i + 1;
                      setSets((s) => ({ ...s, [it.exercise.id]: n }));
                      // concluir uma série (que não seja a última) já inicia o descanso
                      if (!ok && n < it.sets) void startRest(it.restSec);
                    }}
                    style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: C.primary, backgroundColor: ok ? C.primary : '#fff', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ color: ok ? '#fff' : C.primary, fontWeight: '800' }}>{ok ? '✓' : i + 1}</Text>
                  </Pressable>
                );
              })}
              <Button small kind="soft" title={`⏱ Descanso ${it.restSec}s`} onPress={() => void startRest(it.restSec)} />
            </Row>
            <Button small kind="ghost" title="📖 Aprenda o movimento (foto + vídeo)" onPress={() => router.push(`/aprenda/${it.exercise.id}`)} />
          </Card>
        );
      })}

      {w.items.length ? (
        <Button
          title={finished ? 'Treino de hoje concluído ✔' : 'Concluir treino'}
          disabled={finished}
          onPress={() => {
            update('workoutsDone', (d) => [...d, today]);
            useSession.getState().say(pickPhrase('workout', Date.now() / 1000));
          }}
        />
      ) : null}
    </Screen>
  );
}

const Info = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    <Text style={{ color: C.ink, fontSize: 18, fontWeight: '800' }}>{value}</Text>
  </View>
);
