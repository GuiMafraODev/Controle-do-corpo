import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { dayTotals, entryTotals } from '../../core/diary';
import { dateKey } from '../../core/pet';
import { usePlan } from '../../data/selectors';
import { useSession } from '../../data/session';
import { useApp } from '../../data/store';
import { Bar, Button, C, Card, Empty, H2, MacroLine, P, Row, Screen } from '../../ui/kit';

const SRC_LABEL = { manual: '✍️ manual', barcode: '▦ código', ai: '📷 foto + IA' };

export default function Diario() {
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const diary = useApp((s) => s.diary);
  const schedule = useApp((s) => s.weekSchedule);
  const update = useApp((s) => s.update);
  const { plan } = usePlan();
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const key = dateKey(date);
  const entries = diary.filter((e) => e.date === key).sort((a, b) => a.createdAt - b.createdAt);
  const tot = dayTotals(diary, key);
  const target = plan?.targets[schedule[date.getDay()]];
  const label = offset === 0 ? 'Hoje' : offset === -1 ? 'Ontem' : date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

  const start = (source: 'manual') => {
    useSession.getState().setDraft({ source, items: [], date: key });
    router.push('/revisao');
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small kind="ghost" title="‹ Anterior" onPress={() => setOffset((o) => o - 1)} />
        <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{label}</Text>
        <Button small kind="ghost" title="Próximo ›" disabled={offset >= 0} onPress={() => setOffset((o) => Math.min(0, o + 1))} />
      </Row>

      <Card>
        {target ? (
          <>
            <Bar value={tot.kcal} max={target.kcal} color={C.primary} label="Calorias" right={`${tot.kcal} / ${target.kcal}`} />
            <Row gap={8}>
              <View style={{ flex: 1 }}>
                <Bar value={tot.protein} max={target.proteinG} color={C.protein} label="P" right={`${Math.round(tot.protein)}/${target.proteinG}`} />
              </View>
              <View style={{ flex: 1 }}>
                <Bar value={tot.carbs} max={target.carbsG} color={C.carbs} label="C" right={`${Math.round(tot.carbs)}/${target.carbsG}`} />
              </View>
              <View style={{ flex: 1 }}>
                <Bar value={tot.fat} max={target.fatG} color={C.fat} label="G" right={`${Math.round(tot.fat)}/${target.fatG}`} />
              </View>
            </Row>
          </>
        ) : (
          <MacroLine kcal={tot.kcal} p={tot.protein} c={tot.carbs} f={tot.fat} />
        )}
        <Row gap={8}>
          <Button small title="📷 Foto" onPress={() => router.push('/foto')} style={{ flex: 1 }} />
          <Button small kind="soft" title="▦ Código / QR" onPress={() => router.push('/scanner')} style={{ flex: 1 }} />
          <Button small kind="soft" title="✍️ Manual" onPress={() => start('manual')} style={{ flex: 1 }} />
        </Row>
      </Card>

      {entries.length === 0 ? (
        <Card>
          <Empty emoji="📒" text="Nenhuma refeição registrada neste dia." />
        </Card>
      ) : (
        entries.map((e) => {
          const t = entryTotals(e);
          return (
            <Card key={e.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>{e.mealLabel}</H2>
                <P muted small>
                  {new Date(e.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {SRC_LABEL[e.source]}
                </P>
              </Row>
              {e.items.map((it, i) => (
                <Row key={i} style={{ justifyContent: 'space-between' }}>
                  <P small style={{ flex: 1 }}>
                    {it.name} · {it.grams} g{it.manual ? ' (editado)' : ''}
                  </P>
                  <P muted small>
                    {it.nutrients.kcal} kcal
                  </P>
                </Row>
              ))}
              <MacroLine kcal={t.kcal} p={t.protein} c={t.carbs} f={t.fat} />
              <Row gap={8}>
                <Button
                  small
                  kind="ghost"
                  title="Editar"
                  onPress={() => {
                    useSession.getState().setDraft({ source: e.source, items: e.items, mealLabel: e.mealLabel, editId: e.id, date: e.date });
                    router.push('/revisao');
                  }}
                />
                <Button small kind="ghost" title="Excluir" onPress={() => update('diary', (d) => d.filter((x) => x.id !== e.id))} />
              </Row>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
