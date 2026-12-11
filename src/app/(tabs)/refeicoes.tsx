import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { makeItem } from '../../core/diary';
import { buildMealSlots, FASTING_HOURS, fmtTime, parseTime } from '../../core/fasting';
import { CATEGORY_LABEL, FOODS_BY_ID } from '../../core/foods';
import { suggestMeals } from '../../core/mealSuggestions';
import type { DayType, FastingProtocol, Food, FoodCategory, MealSlot } from '../../core/types';
import { parseNum } from '../../core/validation';
import { DAY_LABEL, useAllFoods, useDayType, usePlan } from '../../data/selectors';
import { useSession } from '../../data/session';
import { newId, useApp } from '../../data/store';
import { Button, C, Card, Chip, Empty, ErrorBox, Field, H2, MacroLine, P, Row, Screen, Segmented } from '../../ui/kit';

type Tab = 'suggest' | 'foods' | 'fasting';

export default function Refeicoes() {
  const [tab, setTab] = useState<Tab>('suggest');
  return (
    <Screen>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'suggest', label: 'Sugestões' },
          { value: 'foods', label: 'Meus alimentos' },
          { value: 'fasting', label: 'Jejum' },
        ]}
      />
      {tab === 'suggest' ? <Suggestions /> : tab === 'foods' ? <Foods /> : <Fasting />}
    </Screen>
  );
}

/* ---------------- Sugestões ---------------- */

function Suggestions() {
  const router = useRouter();
  const { plan, error } = usePlan();
  const today = useDayType();
  const [day, setDay] = useState<DayType>(today);
  const fasting = useApp((s) => s.fasting);
  const prefs = useApp((s) => s.prefs);
  const mealPlan = useApp((s) => s.plan);
  const update = useApp((s) => s.update);
  const foods = useAllFoods();
  const [seeds, setSeeds] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<string | null>('slot-0');

  const slots = useMemo(() => (plan ? buildMealSlots(fasting, plan.targets[day]) : []), [plan, fasting, day]);

  if (error || !plan) return <ErrorBox message={error ?? 'Preencha seus dados na aba Corpo'} />;

  const addToPlan = (slot: MealSlot, option: ReturnType<typeof suggestMeals>[number], daysPerWeek: number) => {
    update('plan', (p) => [...p.filter((x) => x.slotId !== slot.id || x.option.id !== option.id), { slotId: slot.id, slotLabel: slot.label, option, daysPerWeek }]);
    useSession.getState().say('Adicionado ao plano! A lista de compras já foi atualizada 🛒');
  };

  return (
    <>
      <Segmented<DayType>
        value={day}
        onChange={setDay}
        options={(['training', 'cardio', 'rest'] as DayType[]).map((d) => ({ value: d, label: `${DAY_LABEL[d]}${d === today ? ' (hoje)' : ''}` }))}
      />
      <Card tone="primary">
        <P style={{ fontWeight: '700' }}>Meta do dia de {DAY_LABEL[day].toLowerCase()}</P>
        <MacroLine kcal={plan.targets[day].kcal} p={plan.targets[day].proteinG} c={plan.targets[day].carbsG} f={plan.targets[day].fatG} />
        <P muted small>
          {fasting.protocol === 'none' ? 'Sem jejum' : `Jejum ${fasting.protocol}: tudo dentro da janela ${fmtTime(fasting.windowStartMin)}–${fmtTime(fasting.windowStartMin + FASTING_HOURS[fasting.protocol].eat * 60)}`} · {slots.length} refeições
        </P>
        {mealPlan.length ? (
          <Pressable onPress={() => router.push('/compras')}>
            <Text style={{ color: C.primary, fontWeight: '700' }}>{mealPlan.length} refeição(ões) no plano → ver lista de compras</Text>
          </Pressable>
        ) : null}
      </Card>

      {slots.map((slot) => {
        const isOpen = open === slot.id;
        const options = isOpen ? suggestMeals(slot.targets, slot.kind, prefs, { foods, seed: seeds[slot.id] ?? 0 }) : [];
        const planned = mealPlan.filter((p) => p.slotId === slot.id);
        return (
          <Card key={slot.id}>
            <Pressable onPress={() => setOpen(isOpen ? null : slot.id)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>{slot.label}</H2>
                <Text style={{ color: C.primary, fontSize: 18 }}>{isOpen ? '▾' : '▸'}</Text>
              </Row>
              <MacroLine kcal={slot.targets.kcal} p={slot.targets.proteinG} c={slot.targets.carbsG} f={slot.targets.fatG} />
              {planned.length ? <P small style={{ color: C.green }}>✔ {planned.length} opção(ões) no plano</P> : null}
            </Pressable>
            {isOpen ? (
              options.length === 0 ? (
                <Empty emoji="🥲" text="Nenhuma combinação possível com os alimentos permitidos. Libere mais itens em “Meus alimentos”." />
              ) : (
                <>
                  {options.map((o, i) => {
                    const inPlan = planned.find((p) => p.option.id === o.id);
                    return (
                      <View key={o.id} style={{ borderWidth: 1.5, borderColor: inPlan ? C.green : C.line, borderRadius: 14, padding: 12, gap: 6 }}>
                        <Text style={{ fontWeight: '800', color: C.ink }}>
                          Opção {i + 1}: {o.title}
                        </Text>
                        {o.items.map((it) => {
                          const food = FOODS_BY_ID[it.foodId] ?? foods.find((x) => x.id === it.foodId);
                          const unit = food?.unit ? ` (≈${(it.grams / food.unit.grams).toFixed(1).replace('.0', '').replace('.', ',')} ${food.unit.name})` : '';
                          return (
                            <P key={it.foodId} small>
                              • {it.grams} g de {it.name.toLowerCase()}
                              {unit}
                            </P>
                          );
                        })}
                        <MacroLine kcal={o.totals.kcal} p={o.totals.protein} c={o.totals.carbs} f={o.totals.fat} />
                        <Row gap={8} wrap>
                          {inPlan ? (
                            <Button small kind="ghost" title="Remover do plano" onPress={() => update('plan', (p) => p.filter((x) => x !== inPlan))} />
                          ) : (
                            <>
                              <Button small title="+ Plano (todo dia)" onPress={() => addToPlan(slot, o, 7)} />
                              <Button small kind="soft" title="+ Plano (dias úteis)" onPress={() => addToPlan(slot, o, 5)} />
                            </>
                          )}
                          <Button
                            small
                            kind="soft"
                            title="Comi isso"
                            onPress={() => {
                              useSession.getState().setDraft({
                                source: 'manual',
                                mealLabel: slot.label.split(' · ')[0],
                                items: o.items.map((it) => {
                                  const f = foods.find((x) => x.id === it.foodId)!;
                                  return makeItem(it.name, it.grams, f.per100, { foodId: it.foodId });
                                }),
                              });
                              router.push('/revisao');
                            }}
                          />
                        </Row>
                      </View>
                    );
                  })}
                  <Button kind="ghost" small title="🔀 Ver outras combinações" onPress={() => setSeeds((s) => ({ ...s, [slot.id]: (s[slot.id] ?? 0) + 1 }))} />
                </>
              )
            ) : null}
          </Card>
        );
      })}
    </>
  );
}

/* ---------------- Meus alimentos ---------------- */

const CATS: FoodCategory[] = ['protein', 'dairy', 'carb', 'fruit', 'veg', 'fat'];

function Foods() {
  const prefs = useApp((s) => s.prefs);
  const update = useApp((s) => s.update);
  const foods = useAllFoods();
  const [pairMode, setPairMode] = useState(false);
  const [first, setFirst] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const state = (id: string) => (prefs.blockedIds.includes(id) ? 'blocked' : prefs.selectedIds.includes(id) ? 'selected' : 'none');
  const cycle = (id: string) => {
    if (pairMode) {
      if (!first) return setFirst(id);
      if (first !== id) update('prefs', (p) => ({ ...p, blockedPairs: [...p.blockedPairs, [first, id]] }));
      setFirst(null);
      setPairMode(false);
      return;
    }
    const st = state(id);
    update('prefs', (p) => ({
      ...p,
      selectedIds: st === 'none' ? [...p.selectedIds, id] : p.selectedIds.filter((x) => x !== id),
      blockedIds: st === 'selected' ? [...p.blockedIds, id] : p.blockedIds.filter((x) => x !== id),
    }));
  };
  const nameOf = (id: string) => foods.find((f) => f.id === id)?.name ?? id;

  return (
    <>
      <Card tone="blue">
        <P small>
          Toque para alternar: <Text style={{ fontWeight: '700' }}>neutro → ✓ eu como → ⛔ bloqueado</Text>. Se nenhum estiver marcado com ✓, todos os não bloqueados são usados nas sugestões.
        </P>
      </Card>
      {CATS.map((cat) => (
        <Card key={cat}>
          <H2>{CATEGORY_LABEL[cat]}</H2>
          <Row wrap gap={6}>
            {foods
              .filter((f) => f.category === cat)
              .map((f) => {
                const st = state(f.id);
                return (
                  <Chip
                    key={f.id}
                    label={`${st === 'selected' ? '✓ ' : st === 'blocked' ? '⛔ ' : ''}${f.name}${pairMode && first === f.id ? ' (1º)' : ''}`}
                    on={st !== 'none' || first === f.id}
                    tone={st === 'blocked' ? 'red' : undefined}
                    onPress={() => cycle(f.id)}
                  />
                );
              })}
          </Row>
        </Card>
      ))}
      <Card>
        <H2>Combinações bloqueadas</H2>
        {prefs.blockedPairs.length === 0 ? <P muted small>Nenhuma. Ex.: não sugerir “ovo + leite” na mesma refeição.</P> : null}
        {prefs.blockedPairs.map(([a, b], i) => (
          <Row key={`${a}-${b}-${i}`} style={{ justifyContent: 'space-between' }}>
            <P small>
              {nameOf(a)} + {nameOf(b)}
            </P>
            <Button small kind="ghost" title="Remover" onPress={() => update('prefs', (p) => ({ ...p, blockedPairs: p.blockedPairs.filter((_, j) => j !== i) }))} />
          </Row>
        ))}
        <Button
          kind={pairMode ? 'danger' : 'soft'}
          title={pairMode ? (first ? `Agora toque no 2º alimento (cancelar)` : 'Toque no 1º alimento acima (cancelar)') : '+ Bloquear combinação'}
          onPress={() => {
            setPairMode((m) => !m);
            setFirst(null);
          }}
        />
      </Card>
      <Card>
        <H2>Alimento personalizado</H2>
        {showAdd ? <CustomFoodForm onDone={() => setShowAdd(false)} /> : <Button kind="soft" title="+ Cadastrar alimento" onPress={() => setShowAdd(true)} />}
        {foods.filter((f) => f.custom).map((f) => (
          <Row key={f.id} style={{ justifyContent: 'space-between' }}>
            <P small>{f.name}</P>
            <Button small kind="ghost" title="Excluir" onPress={() => update('customFoods', (l) => l.filter((x) => x.id !== f.id))} />
          </Row>
        ))}
      </Card>
    </>
  );
}

function CustomFoodForm({ onDone }: { onDone: () => void }) {
  const update = useApp((s) => s.update);
  const [cat, setCat] = useState<FoodCategory>('protein');
  const [v, setV] = useState({ name: '', kcal: '', p: '', c: '', g: '', y: '1' });
  const n = { kcal: parseNum(v.kcal), p: parseNum(v.p), c: parseNum(v.c), g: parseNum(v.g), y: parseNum(v.y) };
  const err =
    v.name.trim().length < 2 ? 'Informe o nome'
    : [n.kcal, n.p, n.c, n.g].some((x) => x == null || x < 0) ? 'Preencha os valores por 100 g'
    : n.kcal! > 900 ? 'Máximo de 900 kcal por 100 g'
    : n.p! + n.c! + n.g! > 100 ? 'Macros somam mais que 100 g'
    : !n.y || n.y <= 0 || n.y > 5 ? 'Rendimento entre 0,1 e 5'
    : undefined;
  return (
    <View style={{ gap: 10 }}>
      <Field label="Nome" value={v.name} onChangeText={(x) => setV({ ...v, name: x })} />
      <Row wrap gap={6}>
        {CATS.map((c) => (
          <Chip key={c} label={CATEGORY_LABEL[c]} on={cat === c} onPress={() => setCat(c)} />
        ))}
      </Row>
      <P muted small>Valores por 100 g do alimento pronto para comer:</P>
      <Row wrap gap={8}>
        <Field label="kcal" keyboardType="decimal-pad" value={v.kcal} onChangeText={(x) => setV({ ...v, kcal: x })} />
        <Field label="Proteína g" keyboardType="decimal-pad" value={v.p} onChangeText={(x) => setV({ ...v, p: x })} />
      </Row>
      <Row wrap gap={8}>
        <Field label="Carbo g" keyboardType="decimal-pad" value={v.c} onChangeText={(x) => setV({ ...v, c: x })} />
        <Field label="Gordura g" keyboardType="decimal-pad" value={v.g} onChangeText={(x) => setV({ ...v, g: x })} />
      </Row>
      <Field label="Rendimento (pronto ÷ cru)" keyboardType="decimal-pad" value={v.y} onChangeText={(x) => setV({ ...v, y: x })} hint="1 = compra e consome igual. Arroz ≈ 2,5; carne ≈ 0,7" />
      <ErrorBox message={v.name || v.kcal ? err : undefined} />
      <Row gap={8}>
        <Button
          title="Salvar alimento"
          disabled={!!err}
          style={{ flex: 1 }}
          onPress={() => {
            const food: Food = {
              id: `custom-${newId()}`,
              name: v.name.trim(),
              category: cat,
              section: cat === 'veg' || cat === 'fruit' ? 'Hortifrúti' : cat === 'dairy' ? 'Laticínios e ovos' : 'Mercearia',
              per100: { kcal: n.kcal!, protein: n.p!, carbs: n.c!, fat: n.g! },
              yieldFactor: n.y!,
              meals: ['breakfast', 'main', 'snack'],
              minG: 10,
              maxG: 400,
              custom: true,
            };
            update('customFoods', (l) => [...l, food]);
            onDone();
          }}
        />
        <Button kind="ghost" title="Cancelar" onPress={onDone} />
      </Row>
    </View>
  );
}

/* ---------------- Jejum ---------------- */

const PROTOCOLS: FastingProtocol[] = ['none', '14:10', '16:8', '18:6', '20:4'];

function Fasting() {
  const fasting = useApp((s) => s.fasting);
  const patch = useApp((s) => s.patch);
  const [start, setStart] = useState(fmtTime(fasting.windowStartMin));
  const { plan } = usePlan();
  const startMin = parseTime(start);
  const slots = plan ? buildMealSlots(fasting, plan.targets.training) : [];
  const set = (p: Partial<typeof fasting>) => patch({ fasting: { ...fasting, ...p } });
  const eat = FASTING_HOURS[fasting.protocol].eat;

  return (
    <>
      <Card>
        <H2>Protocolo</H2>
        <Row wrap gap={6}>
          {PROTOCOLS.map((p) => (
            <Chip key={p} label={p === 'none' ? 'Sem jejum' : p} on={fasting.protocol === p} onPress={() => set({ protocol: p, mealsCount: p === 'none' ? 4 : p === '20:4' ? 2 : 3 })} />
          ))}
        </Row>
        <Row gap={10} wrap>
          <Field
            label={fasting.protocol === 'none' ? 'Primeira refeição' : 'Abre a janela às'}
            value={start}
            onChangeText={(v) => {
              setStart(v);
              const m = parseTime(v);
              if (m != null) set({ windowStartMin: m });
            }}
            placeholder="12:00"
            error={startMin == null ? 'Use o formato HH:MM' : undefined}
            hint={fasting.protocol === 'none' ? undefined : `Fecha às ${fmtTime(fasting.windowStartMin + eat * 60)}`}
          />
          <View style={{ gap: 4, flex: 1, minWidth: 130 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: C.muted }}>Refeições na janela</Text>
            <Row gap={6}>
              <Button small kind="soft" title="−" onPress={() => set({ mealsCount: Math.max(1, fasting.mealsCount - 1) })} />
              <Text style={{ fontSize: 20, fontWeight: '800', minWidth: 28, textAlign: 'center' }}>{fasting.mealsCount}</Text>
              <Button small kind="soft" title="+" onPress={() => set({ mealsCount: Math.min(6, fasting.mealsCount + 1) })} />
            </Row>
          </View>
        </Row>
      </Card>
      <Card tone="primary">
        <H2>Distribuição (exemplo: dia de treino)</H2>
        {slots.map((s) => (
          <View key={s.id}>
            <P style={{ fontWeight: '700' }}>
              {s.label} · {Math.round(s.share * 100)}%
            </P>
            <MacroLine kcal={s.targets.kcal} p={s.targets.proteinG} c={s.targets.carbsG} f={s.targets.fatG} />
          </View>
        ))}
        {!plan ? <P muted>Preencha seus dados na aba Corpo para ver os valores.</P> : null}
      </Card>
      <P muted small>Jejum intermitente não é indicado para gestantes, menores de idade ou pessoas com histórico de transtorno alimentar ou diabetes sem acompanhamento profissional.</P>
    </>
  );
}
