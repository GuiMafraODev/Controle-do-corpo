import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fmtDuration } from '../../core/fasting';
import { dailyTip, isMilestone, MOOD_LABEL, pickPhrase, SPECIES } from '../../core/pet';
import { DAY_LABEL } from '../../data/selectors';
import { useSession } from '../../data/session';
import { useApp } from '../../data/store';
import { Bar, Button, C, Card, H2, P, Row, Screen } from '../../ui/kit';
import { PetAvatar } from '../../ui/pets/PetAvatar';
import { useNow, usePetState } from '../../ui/pets/usePet';

export default function Home() {
  const router = useRouter();
  const now = useNow(1000);
  const pet = useApp((s) => s.pet) ?? { species: 'axolotl' as const, name: 'Axel' };
  const update = useApp((s) => s.update);
  const st = usePetState(now);
  const { petMessage, bump, say } = useSession();
  const [taps, setTaps] = useState(0);

  const recent = petMessage && now.getTime() - petMessage.at < 60_000 ? petMessage.text : undefined;
  const hourSeed = now.getHours() + now.getDate();
  const speech =
    recent ??
    (taps > 0
      ? pickPhrase('tap', taps + hourSeed)
      : isMilestone(st.streak)
        ? pickPhrase('streak', hourSeed, { n: st.streak })
        : pickPhrase(st.mood.mood, hourSeed));

  const addWater = (ml: number) => {
    update('water', (w) => ({ ...w, [st.today]: Math.max(0, (w[st.today] ?? 0) + ml) }));
    if (ml > 0) say(pickPhrase('water', Date.now() / 1000));
  };

  const t = st.target;
  const e = st.eaten;
  const sound = SPECIES.find((x) => x.id === pet.species)?.sound;

  return (
    <Screen>
      <Card style={{ alignItems: 'center', paddingTop: 20 }}>
        <PetAvatar species={pet.species} mood={st.mood.mood} speech={speech} bumpKey={bump} onPress={() => setTaps((n) => n + 1)} />
        <Row style={{ justifyContent: 'space-between', alignSelf: 'stretch' }}>
          <View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.ink }}>{pet.name}</Text>
            <P muted small>
              {MOOD_LABEL[st.mood.mood]} · {sound}
            </P>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.orange }}>🔥 {st.streak}</Text>
            <P muted small>{st.streak === 1 ? 'dia seguido' : 'dias seguidos'}</P>
          </View>
        </Row>
        <View style={{ alignSelf: 'stretch' }}>
          <Bar value={st.mood.energy} max={100} color={C.green} label="Energia do bichinho" right={`${st.mood.energy}%`} />
        </View>
        <Pressable onPress={() => router.push('/pet')}>
          <Text style={{ color: C.primary, fontWeight: '600' }}>Trocar bichinho</Text>
        </Pressable>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Hoje</H2>
          <Text style={{ color: C.primary, fontWeight: '700' }}>Dia de {DAY_LABEL[st.dayType].toLowerCase()}</Text>
        </Row>
        <Bar value={e.kcal} max={t.kcal} color={C.primary} label="Calorias" right={`${Math.round(e.kcal)} / ${t.kcal} kcal`} />
        <Bar value={e.protein} max={t.proteinG} color={C.protein} label="Proteína" right={`${Math.round(e.protein)} / ${t.proteinG} g`} />
        <Bar value={e.carbs} max={t.carbsG} color={C.carbs} label="Carboidrato" right={`${Math.round(e.carbs)} / ${t.carbsG} g`} />
        <Bar value={e.fat} max={t.fatG} color={C.fat} label="Gordura" right={`${Math.round(e.fat)} / ${t.fatG} g`} />
        <Row gap={8}>
          <Button small title="📷 Foto" onPress={() => router.push('/foto')} style={{ flex: 1 }} />
          <Button small kind="soft" title="▦ Código" onPress={() => router.push('/scanner')} style={{ flex: 1 }} />
          <Button
            small
            kind="soft"
            title="✍️ Manual"
            onPress={() => {
              useSession.getState().setDraft({ source: 'manual', items: [] });
              router.push('/revisao');
            }}
            style={{ flex: 1 }}
          />
        </Row>
      </Card>

      <Card tone="blue">
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>💧 Água</H2>
          <Text style={{ fontWeight: '700', color: C.blue }}>
            {(st.water / 1000).toFixed(2).replace('.', ',')} / {(st.waterTarget / 1000).toFixed(1).replace('.', ',')} L
          </Text>
        </Row>
        <Bar value={st.water} max={st.waterTarget} color={C.blue} />
        <Row gap={8}>
          <Button small kind="ghost" title="−250" onPress={() => addWater(-250)} />
          <Button small title="+ copo 250 ml" onPress={() => addWater(250)} style={{ flex: 1 }} />
          <Button small kind="soft" title="+500" onPress={() => addWater(500)} />
        </Row>
      </Card>

      {st.fasting.state !== 'off' ? (
        <Card tone={st.fasting.state === 'fasting' ? 'primary' : 'green'}>
          <H2>{st.fasting.state === 'fasting' ? '⏳ Em jejum' : '🍽️ Janela alimentar aberta'}</H2>
          <Text style={{ fontSize: 34, fontWeight: '800', color: C.ink, fontVariant: ['tabular-nums'] }}>{fmtDuration(st.fasting.msToChange)}</Text>
          <P muted small>
            {st.fasting.state === 'fasting' ? 'até abrir a janela' : 'até fechar a janela'} · janela {st.fasting.windowStart}–{st.fasting.windowEnd}
          </P>
          <Bar value={st.fasting.progress} max={1} color={st.fasting.state === 'fasting' ? C.primary : C.green} />
        </Card>
      ) : null}

      <Card tone="orange">
        <H2>💡 Dica do dia</H2>
        <P>{dailyTip(now)}</P>
      </Card>
    </Screen>
  );
}
