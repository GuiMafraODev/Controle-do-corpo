import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { entryTotals, makeItem, withGrams, withNutrient } from '../core/diary';
import { searchFoods } from '../core/foods';
import { dateKey, pickPhrase, reactToMeal } from '../core/pet';
import type { DiaryItem, Nutrients } from '../core/types';
import { parseNum, validateGrams } from '../core/validation';
import { useAllFoods } from '../data/selectors';
import { useSession } from '../data/session';
import { newId, useApp } from '../data/store';
import { Button, C, Card, Chip, Empty, ErrorBox, Field, H2, MacroLine, P, Row, Screen } from '../ui/kit';

const MEALS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Ceia', 'Pré-treino', 'Pós-treino'];

function defaultMeal(d = new Date()) {
  const h = d.getHours();
  return h < 10 ? 'Café da manhã' : h < 15 ? 'Almoço' : h < 18 ? 'Lanche' : h < 22 ? 'Jantar' : 'Ceia';
}

const fmt = (n: number) => String(n).replace('.', ',');

/**
 * Etapa obrigatória antes de salvar (manual, código ou IA):
 * o usuário confere e corrige alimentos, gramas e macros.
 */
export default function Revisao() {
  const router = useRouter();
  const draft = useSession((s) => s.draft);
  const update = useApp((s) => s.update);
  const foods = useAllFoods();
  const [items, setItems] = useState<DiaryItem[]>(draft?.items ?? []);
  // texto bruto dos campos para permitir digitar "12," sem perder a vírgula
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [meal, setMeal] = useState(draft?.mealLabel ?? defaultMeal());
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string>();

  if (!draft) {
    return (
      <Screen>
        <Empty emoji="🤔" text="Nada para revisar." />
        <Button title="Voltar" onPress={() => router.back()} />
      </Screen>
    );
  }

  const t = (k: string, v: number) => texts[k] ?? fmt(v);
  const setItem = (i: number, it: DiaryItem) => setItems((l) => l.map((x, j) => (j === i ? it : x)));
  const onGrams = (i: number, text: string) => {
    setTexts((x) => ({ ...x, [`${i}-g`]: text }));
    const g = parseNum(text);
    if (g != null && g > 0) {
      const next = withGrams(items[i], g);
      setItem(i, next);
      // limpa textos de macros para refletirem o recálculo
      setTexts((x) => {
        const n = { ...x };
        for (const k of ['kcal', 'protein', 'carbs', 'fat']) delete n[`${i}-${k}`];
        return n;
      });
    }
  };
  const onNutrient = (i: number, key: keyof Nutrients, text: string) => {
    setTexts((x) => ({ ...x, [`${i}-${key}`]: text }));
    const v = parseNum(text);
    if (v != null && v >= 0) setItem(i, withNutrient(items[i], key, v));
  };
  const totals = entryTotals({ items });
  const errors = items.map((it, i) => validateGrams(parseNum(texts[`${i}-g`] ?? String(it.grams))) ?? (it.name.trim() ? undefined : 'Nome vazio'));
  const canSave = items.length > 0 && errors.every((e) => !e);

  const save = () => {
    if (!canSave) {
      setError(items.length ? 'Corrija os itens destacados.' : 'Adicione pelo menos um alimento.');
      return;
    }
    const entry = {
      id: draft.editId ?? newId(),
      date: draft.date ?? dateKey(new Date()),
      mealLabel: meal,
      source: draft.source,
      items,
      createdAt: Date.now(),
    };
    update('diary', (d) => (draft.editId ? d.map((x) => (x.id === draft.editId ? { ...entry, createdAt: x.createdAt } : x)) : [...d, entry]));
    useSession.getState().say(pickPhrase(reactToMeal(totals), Date.now() / 1000));
    useSession.getState().setDraft(null);
    router.back();
  };

  const results = query.trim().length >= 2 ? searchFoods(query, foods).slice(0, 8) : [];

  return (
    <Screen>
      {draft.photoUri ? <Image source={{ uri: draft.photoUri }} style={{ width: '100%', height: 180, borderRadius: 16 }} resizeMode="cover" /> : null}
      {draft.source === 'ai' ? (
        <Card tone="orange">
          <P small>
            🤖 Estimativa da IA. Confira cada item e ajuste as gramas: fotos enganam no tamanho da porção. Itens reconhecidos na base local usam os valores da tabela.
          </P>
          {draft.notes ? <P muted small>{draft.notes}</P> : null}
        </Card>
      ) : null}

      <Card>
        <H2>Refeição</H2>
        <Row wrap gap={6}>
          {MEALS.map((m) => (
            <Chip key={m} label={m} on={meal === m} onPress={() => setMeal(m)} />
          ))}
        </Row>
      </Card>

      {items.map((it, i) => (
        <Card key={i} style={errors[i] ? { borderColor: C.red } : undefined}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Field label="Alimento" value={it.name} onChangeText={(name) => setItem(i, { ...it, name })} />
            <Pressable onPress={() => setItems((l) => l.filter((_, j) => j !== i))} accessibilityLabel="Remover item" style={{ padding: 8, marginTop: 18 }}>
              <Text style={{ fontSize: 20 }}>🗑️</Text>
            </Pressable>
          </Row>
          <Row wrap gap={8}>
            <Field label="Gramas" suffix="g" keyboardType="decimal-pad" value={t(`${i}-g`, it.grams)} onChangeText={(v) => onGrams(i, v)} error={errors[i]} />
            <Field label="kcal" keyboardType="decimal-pad" value={t(`${i}-kcal`, it.nutrients.kcal)} onChangeText={(v) => onNutrient(i, 'kcal', v)} />
          </Row>
          <Row wrap gap={8}>
            <Field label="Proteína g" keyboardType="decimal-pad" value={t(`${i}-protein`, it.nutrients.protein)} onChangeText={(v) => onNutrient(i, 'protein', v)} />
            <Field label="Carbo g" keyboardType="decimal-pad" value={t(`${i}-carbs`, it.nutrients.carbs)} onChangeText={(v) => onNutrient(i, 'carbs', v)} />
            <Field label="Gordura g" keyboardType="decimal-pad" value={t(`${i}-fat`, it.nutrients.fat)} onChangeText={(v) => onNutrient(i, 'fat', v)} />
          </Row>
          <P muted small>
            {it.manual ? '✏️ Macros editados à mão (escalam se mudar as gramas)' : `Calculado: ${it.per100.kcal} kcal / 100 g`}
            {it.barcode ? ` · código ${it.barcode}` : ''}
          </P>
        </Card>
      ))}

      <Card>
        <H2>Adicionar alimento</H2>
        <Field label="Buscar na base" value={query} onChangeText={setQuery} placeholder="frango, arroz, banana…" />
        {results.map((f) => (
          <Pressable
            key={f.id}
            onPress={() => {
              setItems((l) => [...l, makeItem(f.name, f.unit?.grams ?? 100, f.per100, { foodId: f.id })]);
              setQuery('');
            }}
            style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }}
          >
            <Text style={{ fontWeight: '600', color: C.ink }}>+ {f.name}</Text>
            <P muted small>
              {f.per100.kcal} kcal · P {f.per100.protein} · C {f.per100.carbs} · G {f.per100.fat} (100 g)
            </P>
          </Pressable>
        ))}
        <Button kind="ghost" small title="+ Item em branco (digitar valores)" onPress={() => setItems((l) => [...l, { ...makeItem('Novo alimento', 100, { kcal: 0, protein: 0, carbs: 0, fat: 0 }), manual: true }])} />
      </Card>

      <Card tone="primary">
        <P style={{ fontWeight: '700' }}>Total da refeição</P>
        <MacroLine kcal={totals.kcal} p={totals.protein} c={totals.carbs} f={totals.fat} />
      </Card>
      <ErrorBox message={error} />
      <Row gap={8}>
        <Button title={draft.editId ? 'Salvar alterações' : 'Salvar no diário'} onPress={save} disabled={!canSave} style={{ flex: 1 }} />
        <Button
          kind="ghost"
          title="Descartar"
          onPress={() => {
            useSession.getState().setDraft(null);
            router.back();
          }}
        />
      </Row>
      <View style={{ height: 20 }} />
    </Screen>
  );
}
