import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DEFAULT_GOALS, macrosKcal } from '../../core/metabolic';
import { dateKey } from '../../core/pet';
import type { ActivityConfig, BmrMethod, DayType, ExerciseIntensity, Goal, ManualOverride, Occupation, Profile, Sex } from '../../core/types';
import { hasErrors, parseNum, validateActivity, validateOverride, validateProfile } from '../../core/validation';
import { DAY_LABEL, usePlan } from '../../data/selectors';
import { useApp } from '../../data/store';
import { Button, C, Card, ErrorBox, Field, H2, MacroLine, P, Row, Screen, Segmented } from '../../ui/kit';

const str = (n?: number) => (n == null ? '' : String(n).replace('.', ','));
const WEEK = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const NEXT: Record<DayType, DayType> = { rest: 'training', training: 'cardio', cardio: 'rest' };
const INTENSITY = [
  { value: 'light' as ExerciseIntensity, label: 'Leve' },
  { value: 'moderate' as ExerciseIntensity, label: 'Moderada' },
  { value: 'vigorous' as ExerciseIntensity, label: 'Intensa' },
];

export default function Corpo() {
  const s = useApp();
  const [f, setF] = useState(() => ({
    sex: s.profile.sex as Sex,
    method: s.profile.method as BmrMethod,
    age: str(s.profile.ageYears),
    weight: str(s.profile.weightKg),
    height: str(s.profile.heightCm),
    neck: str(s.profile.measurements.neckCm),
    waist: str(s.profile.measurements.waistCm),
    hip: str(s.profile.measurements.hipCm),
    thigh: str(s.profile.measurements.thighCm),
    arm: str(s.profile.measurements.armCm),
    calf: str(s.profile.measurements.calfCm),
    bf: str(s.profile.bodyFatPercent),
    lean: str(s.profile.leanMassKg),
  }));
  const [act, setAct] = useState<ActivityConfig>(s.activity);
  const [actText, setActText] = useState({
    ts: str(s.activity.trainingSessionsPerWeek),
    tm: str(s.activity.trainingMinutes),
    cs: str(s.activity.cardioSessionsPerWeek),
    cm: str(s.activity.cardioMinutes),
  });
  const [goal, setGoal] = useState(s.goal);
  const [goalText, setGoalText] = useState({ adj: str(s.goal.adjustPercent), p: str(s.goal.proteinPerKg), g: str(s.goal.fatPerKg) });
  const [ovDay, setOvDay] = useState<DayType>('training');
  const [ovText, setOvText] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<string>();
  const { plan, error } = usePlan();

  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const profile: Profile = {
    sex: f.sex,
    method: f.method,
    ageYears: parseNum(f.age) ?? NaN,
    weightKg: parseNum(f.weight) ?? NaN,
    heightCm: parseNum(f.height) ?? NaN,
    measurements: {
      neckCm: parseNum(f.neck),
      waistCm: parseNum(f.waist),
      hipCm: parseNum(f.hip),
      thighCm: parseNum(f.thigh),
      armCm: parseNum(f.arm),
      calfCm: parseNum(f.calf),
    },
    bodyFatPercent: f.method === 'bodyfat' ? parseNum(f.bf) : undefined,
    leanMassKg: f.method === 'bodyfat' && !f.bf ? parseNum(f.lean) : undefined,
  };
  const activity: ActivityConfig = {
    ...act,
    trainingSessionsPerWeek: parseNum(actText.ts) ?? NaN,
    trainingMinutes: parseNum(actText.tm) ?? NaN,
    cardioSessionsPerWeek: parseNum(actText.cs) ?? NaN,
    cardioMinutes: parseNum(actText.cm) ?? NaN,
  };
  const goalCfg = { ...goal, adjustPercent: parseNum(goalText.adj) ?? 0, proteinPerKg: parseNum(goalText.p) ?? 0, fatPerKg: parseNum(goalText.g) ?? 0 };
  const errs = { ...validateProfile(profile), ...validateActivity(activity) };
  const goalErr = goalCfg.adjustPercent < -35 || goalCfg.adjustPercent > 30 ? 'Ajuste entre −35% e +30%' : goalCfg.proteinPerKg < 0.8 || goalCfg.proteinPerKg > 3.5 ? 'Proteína entre 0,8 e 3,5 g/kg' : goalCfg.fatPerKg < 0.5 || goalCfg.fatPerKg > 2 ? 'Gordura entre 0,5 e 2 g/kg' : undefined;

  const save = () => {
    if (hasErrors(errs) || goalErr) return;
    s.patch({ profile, activity, goal: goalCfg });
    setSaved('Dados salvos e metas recalculadas ✔');
    setTimeout(() => setSaved(undefined), 2500);
  };

  const logMeasurements = () => {
    if (hasErrors(errs)) return;
    s.patch({ profile, activity, goal: goalCfg });
    const today = dateKey(new Date());
    s.update('history', (h) => [
      { date: today, weightKg: profile.weightKg, measurements: profile.measurements, bodyFatPercent: plan?.bmr.bodyFatPercent },
      ...h.filter((x) => x.date !== today),
    ]);
    setSaved('Medidas registradas no histórico ✔');
    setTimeout(() => setSaved(undefined), 2500);
  };

  const ov: ManualOverride = { kcal: parseNum(ovText.kcal), proteinG: parseNum(ovText.p), carbsG: parseNum(ovText.c), fatG: parseNum(ovText.g) };
  const ovErr = validateOverride(ov);

  return (
    <Screen>
      <Card>
        <H2>1. Método de cálculo da TMB</H2>
        <Segmented
          value={f.method}
          onChange={(v) => setF((x) => ({ ...x, method: v }))}
          options={[
            { value: 'circumference', label: 'Circunferências' },
            { value: 'basic', label: 'Dados básicos' },
            { value: 'bodyfat', label: '% de gordura' },
          ]}
        />
        <P muted small>
          {f.method === 'circumference'
            ? 'Estima o % de gordura pelo protocolo US Navy e aplica Katch-McArdle (370 + 21,6 × massa magra).'
            : f.method === 'basic'
              ? 'Equação de Mifflin-St Jeor com peso, altura, idade e sexo.'
              : 'Usa o % de gordura (ou massa magra) que você informar, com Katch-McArdle.'}
        </P>
        <Segmented value={f.sex} onChange={(v) => setF((x) => ({ ...x, sex: v }))} options={[{ value: 'male', label: 'Masculino' }, { value: 'female', label: 'Feminino' }]} />
        <Row wrap gap={10}>
          <Field label="Idade" suffix="anos" keyboardType="numeric" value={f.age} onChangeText={set('age')} error={errs.ageYears} />
          <Field label="Peso" suffix="kg" keyboardType="decimal-pad" value={f.weight} onChangeText={set('weight')} error={errs.weightKg} />
          <Field label="Altura" suffix="cm" keyboardType="numeric" value={f.height} onChangeText={set('height')} error={errs.heightCm} />
        </Row>
        {f.method === 'circumference' ? (
          <Row wrap gap={10}>
            <Field label="Pescoço" suffix="cm" keyboardType="decimal-pad" value={f.neck} onChangeText={set('neck')} error={errs.neckCm} hint="abaixo do pomo" />
            <Field label="Cintura" suffix="cm" keyboardType="decimal-pad" value={f.waist} onChangeText={set('waist')} error={errs.waistCm} hint={f.sex === 'male' ? 'na altura do umbigo' : 'parte mais fina'} />
            <Field label={f.sex === 'female' ? 'Quadril' : 'Quadril (opcional)'} suffix="cm" keyboardType="decimal-pad" value={f.hip} onChangeText={set('hip')} error={errs.hipCm} />
          </Row>
        ) : null}
        {f.method === 'bodyfat' ? (
          <Row wrap gap={10}>
            <Field label="% de gordura" suffix="%" keyboardType="decimal-pad" value={f.bf} onChangeText={set('bf')} error={errs.bodyFatPercent} />
            <Field label="ou massa magra" suffix="kg" keyboardType="decimal-pad" value={f.lean} onChangeText={set('lean')} error={errs.leanMassKg} hint="usada se % vazio" />
          </Row>
        ) : null}
        <P muted small>Medidas de acompanhamento (não entram na fórmula):</P>
        <Row wrap gap={10}>
          <Field label="Coxa" suffix="cm" keyboardType="decimal-pad" value={f.thigh} onChangeText={set('thigh')} error={errs.thighCm} />
          <Field label="Braço" suffix="cm" keyboardType="decimal-pad" value={f.arm} onChangeText={set('arm')} error={errs.armCm} />
          <Field label="Panturrilha" suffix="cm" keyboardType="decimal-pad" value={f.calf} onChangeText={set('calf')} error={errs.calfCm} />
        </Row>
      </Card>

      <Card>
        <H2>2. Rotina e exercícios</H2>
        <P muted small>Rotina do dia a dia (trabalho), sem contar o treino:</P>
        <Segmented<Occupation>
          value={act.occupation}
          onChange={(v) => setAct((a) => ({ ...a, occupation: v }))}
          options={[
            { value: 'sedentary', label: 'Escritório' },
            { value: 'moderate', label: 'Moderada' },
            { value: 'heavy', label: 'Esforço pesado' },
          ]}
        />
        <P style={{ fontWeight: '700' }}>Musculação / treino</P>
        <Row wrap gap={10}>
          <Field label="Vezes por semana" keyboardType="numeric" value={actText.ts} onChangeText={(v) => setActText((x) => ({ ...x, ts: v }))} error={errs.trainingSessionsPerWeek} />
          <Field label="Duração média" suffix="min" keyboardType="numeric" value={actText.tm} onChangeText={(v) => setActText((x) => ({ ...x, tm: v }))} error={errs.trainingMinutes} />
        </Row>
        <Segmented value={act.trainingIntensity} onChange={(v) => setAct((a) => ({ ...a, trainingIntensity: v }))} options={INTENSITY} />
        <P style={{ fontWeight: '700' }}>Cardio</P>
        <Row wrap gap={10}>
          <Field label="Vezes por semana" keyboardType="numeric" value={actText.cs} onChangeText={(v) => setActText((x) => ({ ...x, cs: v }))} error={errs.cardioSessionsPerWeek} />
          <Field label="Duração média" suffix="min" keyboardType="numeric" value={actText.cm} onChangeText={(v) => setActText((x) => ({ ...x, cm: v }))} error={errs.cardioMinutes} />
        </Row>
        <Segmented value={act.cardioIntensity} onChange={(v) => setAct((a) => ({ ...a, cardioIntensity: v }))} options={INTENSITY} />
        <P muted small>Tipo de cada dia da semana (toque para alternar):</P>
        <Row wrap gap={6}>
          {WEEK.map((d, i) => {
            const t = s.weekSchedule[i];
            const bg = t === 'training' ? C.primary : t === 'cardio' ? C.orange : '#fff';
            return (
              <Pressable
                key={d}
                onPress={() => s.update('weekSchedule', (w) => w.map((x, j) => (j === i ? NEXT[x] : x)))}
                style={{ padding: 8, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: bg, alignItems: 'center', minWidth: 52 }}
              >
                <Text style={{ fontWeight: '700', color: t === 'rest' ? C.ink : '#fff' }}>{d}</Text>
                <Text style={{ fontSize: 11, color: t === 'rest' ? C.muted : '#fff' }}>{DAY_LABEL[t]}</Text>
              </Pressable>
            );
          })}
        </Row>
      </Card>

      <Card>
        <H2>3. Meta</H2>
        <Segmented<Goal>
          value={goal.goal}
          onChange={(v) => {
            setGoal(DEFAULT_GOALS[v]);
            setGoalText({ adj: str(DEFAULT_GOALS[v].adjustPercent), p: str(DEFAULT_GOALS[v].proteinPerKg), g: str(DEFAULT_GOALS[v].fatPerKg) });
          }}
          options={[
            { value: 'lose', label: 'Emagrecer' },
            { value: 'maintain', label: 'Manter' },
            { value: 'gain', label: 'Ganhar massa' },
          ]}
        />
        <Row wrap gap={10}>
          <Field label="Ajuste calórico" suffix="%" keyboardType="numbers-and-punctuation" value={goalText.adj} onChangeText={(v) => setGoalText((x) => ({ ...x, adj: v }))} />
          <Field label="Proteína" suffix="g/kg" keyboardType="decimal-pad" value={goalText.p} onChangeText={(v) => setGoalText((x) => ({ ...x, p: v }))} />
          <Field label="Gordura" suffix="g/kg" keyboardType="decimal-pad" value={goalText.g} onChangeText={(v) => setGoalText((x) => ({ ...x, g: v }))} />
        </Row>
        <ErrorBox message={goalErr} />
        <Row gap={8}>
          <Button title="Calcular e salvar" onPress={save} disabled={hasErrors(errs) || !!goalErr} style={{ flex: 1 }} />
          <Button kind="soft" title="Registrar medidas" onPress={logMeasurements} disabled={hasErrors(errs)} />
        </Row>
        {saved ? <P style={{ color: C.green, fontWeight: '700' }}>{saved}</P> : null}
        {hasErrors(errs) ? <P small style={{ color: C.red }}>Corrija os campos destacados para calcular.</P> : null}
      </Card>

      <ErrorBox message={error} />
      {plan ? (
        <>
          <Card tone="primary">
            <H2>Resultado</H2>
            <Row wrap gap={16}>
              <Stat label="TMB" value={`${Math.round(plan.bmr.bmr)} kcal`} />
              {plan.bmr.bodyFatPercent != null ? <Stat label="% gordura" value={`${plan.bmr.bodyFatPercent.toFixed(1).replace('.', ',')}%`} /> : null}
              {plan.bmr.leanMassKg != null ? <Stat label="Massa magra" value={`${plan.bmr.leanMassKg.toFixed(1).replace('.', ',')} kg`} /> : null}
              <Stat label="Gasto médio" value={`${Math.round(plan.energy.weeklyAverage)} kcal`} />
            </Row>
            {(['training', 'cardio', 'rest'] as DayType[]).map((d) => {
              const t = plan.targets[d];
              return (
                <View key={d} style={{ gap: 2 }}>
                  <P style={{ fontWeight: '700' }}>
                    Dia de {DAY_LABEL[d].toLowerCase()} · gasto {Math.round(plan.energy.byDay[d])} kcal
                  </P>
                  <MacroLine kcal={t.kcal} p={t.proteinG} c={t.carbsG} f={t.fatG} />
                  {t.floorApplied ? <P small style={{ color: C.orange }}>Piso de segurança aplicado (não fica abaixo da TMB).</P> : null}
                </View>
              );
            })}
          </Card>

          <Card>
            <H2>Como chegamos nesses números</H2>
            {[...plan.bmr.steps, ...plan.energy.steps, ...plan.targets.training.steps].map((st, i) => (
              <View key={i} style={{ borderBottomWidth: 1, borderColor: C.line, paddingBottom: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '700', color: C.ink, flex: 1 }}>{st.label}</Text>
                  <Text style={{ fontWeight: '700', color: C.primary }}>
                    {String(st.value).replace('.', ',')} {st.unit}
                  </Text>
                </Row>
                <Text style={{ color: C.muted, fontSize: 12, fontFamily: 'monospace' }}>{st.formula}</Text>
              </View>
            ))}
            <P muted small>Exemplo de macros mostrado para dia de treino. Fórmulas de estimativa; resultados individuais variam.</P>
          </Card>

          <Card>
            <H2>Ajuste manual das metas</H2>
            <Segmented<DayType>
              value={ovDay}
              onChange={(v) => {
                setOvDay(v);
                const o = s.overrides[v] ?? {};
                setOvText({ kcal: str(o.kcal), p: str(o.proteinG), c: str(o.carbsG), g: str(o.fatG) });
              }}
              options={[
                { value: 'training', label: 'Treino' },
                { value: 'cardio', label: 'Cardio' },
                { value: 'rest', label: 'Descanso' },
              ]}
            />
            <Row wrap gap={10}>
              <Field label="Calorias" suffix="kcal" keyboardType="numeric" placeholder={String(plan.targets[ovDay].kcal)} value={ovText.kcal ?? ''} onChangeText={(v) => setOvText((x) => ({ ...x, kcal: v }))} error={ovErr.kcal} />
              <Field label="Proteína" suffix="g" keyboardType="numeric" placeholder={String(plan.targets[ovDay].proteinG)} value={ovText.p ?? ''} onChangeText={(v) => setOvText((x) => ({ ...x, p: v }))} error={ovErr.proteinG} />
            </Row>
            <Row wrap gap={10}>
              <Field label="Carboidrato" suffix="g" keyboardType="numeric" placeholder={String(plan.targets[ovDay].carbsG)} value={ovText.c ?? ''} onChangeText={(v) => setOvText((x) => ({ ...x, c: v }))} error={ovErr.carbsG} />
              <Field label="Gordura" suffix="g" keyboardType="numeric" placeholder={String(plan.targets[ovDay].fatG)} value={ovText.g ?? ''} onChangeText={(v) => setOvText((x) => ({ ...x, g: v }))} error={ovErr.fatG} />
            </Row>
            {ov.proteinG != null && ov.carbsG != null && ov.fatG != null && ov.kcal != null && Math.abs(macrosKcal({ proteinG: ov.proteinG, carbsG: ov.carbsG, fatG: ov.fatG }) - ov.kcal) > 50 ? (
              <P small style={{ color: C.orange }}>
                Atenção: os macros somam {Math.round(macrosKcal({ proteinG: ov.proteinG, carbsG: ov.carbsG, fatG: ov.fatG }))} kcal, diferente das calorias informadas.
              </P>
            ) : null}
            <Row gap={8}>
              <Button title="Aplicar ajuste" disabled={hasErrors(ovErr)} onPress={() => s.update('overrides', (o) => ({ ...o, [ovDay]: ov }))} style={{ flex: 1 }} />
              <Button
                kind="ghost"
                title="Limpar"
                onPress={() => {
                  setOvText({});
                  s.update('overrides', (o) => ({ ...o, [ovDay]: undefined }));
                }}
              />
            </Row>
          </Card>
        </>
      ) : null}

      {s.history.length ? (
        <Card>
          <H2>Histórico de medidas</H2>
          {s.history.slice(0, 12).map((h) => (
            <View key={h.date} style={{ borderBottomWidth: 1, borderColor: C.line, paddingBottom: 6 }}>
              <Text style={{ fontWeight: '700', color: C.ink }}>
                {h.date.split('-').reverse().join('/')} · {str(h.weightKg)} kg{h.bodyFatPercent != null ? ` · ${h.bodyFatPercent.toFixed(1).replace('.', ',')}% gordura` : ''}
              </Text>
              <P muted small>
                {[
                  h.measurements.waistCm && `cintura ${str(h.measurements.waistCm)}`,
                  h.measurements.hipCm && `quadril ${str(h.measurements.hipCm)}`,
                  h.measurements.armCm && `braço ${str(h.measurements.armCm)}`,
                  h.measurements.thighCm && `coxa ${str(h.measurements.thighCm)}`,
                  h.measurements.calfCm && `panturrilha ${str(h.measurements.calfCm)}`,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'sem circunferências'}
              </P>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Text style={{ color: C.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    <Text style={{ color: C.ink, fontSize: 18, fontWeight: '800' }}>{value}</Text>
  </View>
);
