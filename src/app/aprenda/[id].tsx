import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, View } from 'react-native';
import { EXERCISES, youtubeUrl } from '../../core/workouts';
import { Button, Card, Empty, H1, H2, P, Screen } from '../../ui/kit';
import { ExercisePhotos } from '../../ui/ExercisePhotos';
import { RestTimerCard } from '../../ui/RestTimer';

export default function Aprenda() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ex = EXERCISES.find((x) => x.id === id);
  if (!ex) return <Empty emoji="🤷" text="Exercício não encontrado." />;
  return (
    <Screen>
      <H1>{ex.name}</H1>
      <P muted>{ex.muscles}</P>
      <RestTimerCard />
      <Card style={{ alignItems: 'center' }}>
        <ExercisePhotos exercise={ex} />
        <P muted small>Toque na foto para pausar. Fotos: Free Exercise DB (domínio público).</P>
      </Card>
      <Card>
        <H2>Pontos-chave</H2>
        {ex.cues.map((c) => (
          <P key={c}>• {c}</P>
        ))}
      </Card>
      <Button title="▶ Ver vídeo no YouTube" onPress={() => void Linking.openURL(youtubeUrl(ex))} />
      <P muted small>Abre vídeos demonstrativos do exercício no YouTube. Em caso de dor, pare e procure um profissional.</P>
      <View style={{ height: 8 }} />
      <Button kind="ghost" title="Fechar" onPress={() => router.back()} />
    </Screen>
  );
}
