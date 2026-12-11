import type {
  ActivityConfig,
  DayType,
  ExerciseIntensity,
  FormulaStep,
  GoalConfig,
  MacroTargets,
  ManualOverride,
  Occupation,
  Profile,
  Sex,
} from './types';

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

/* ---------------- % de gordura (US Navy) ---------------- */

/**
 * Protocolo US Navy (Hodgdon & Beckett), medidas em cm.
 * Homem:  %G = 495 / (1,0324 − 0,19077·log10(cintura − pescoço) + 0,15456·log10(altura)) − 450
 * Mulher: %G = 495 / (1,29579 − 0,35004·log10(cintura + quadril − pescoço) + 0,22100·log10(altura)) − 450
 */
export function navyBodyFat(sex: Sex, heightCm: number, neckCm: number, waistCm: number, hipCm?: number): number {
  let bf: number;
  if (sex === 'male') {
    const d = waistCm - neckCm;
    if (d <= 0) throw new Error('Cintura deve ser maior que o pescoço');
    bf = 495 / (1.0324 - 0.19077 * Math.log10(d) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    if (hipCm == null) throw new Error('Quadril é obrigatório para mulheres');
    const d = waistCm + hipCm - neckCm;
    if (d <= 0) throw new Error('Medidas inconsistentes');
    bf = 495 / (1.29579 - 0.35004 * Math.log10(d) + 0.221 * Math.log10(heightCm)) - 450;
  }
  // limites fisiológicos para evitar valores absurdos por medida errada
  return Math.min(60, Math.max(3, bf));
}

/* ---------------- TMB ---------------- */

export const mifflin = (sex: Sex, kg: number, cm: number, age: number) =>
  10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);

export const katchMcArdle = (leanKg: number) => 370 + 21.6 * leanKg;

export interface BmrResult {
  bmr: number;
  bodyFatPercent?: number;
  leanMassKg?: number;
  steps: FormulaStep[];
}

export function computeBmr(p: Profile): BmrResult {
  const steps: FormulaStep[] = [];
  if (p.method === 'basic') {
    const bmr = mifflin(p.sex, p.weightKg, p.heightCm, p.ageYears);
    steps.push({
      label: 'TMB (Mifflin-St Jeor)',
      formula: `10×${p.weightKg} + 6,25×${p.heightCm} − 5×${p.ageYears} ${p.sex === 'male' ? '+ 5' : '− 161'}`,
      value: round(bmr),
      unit: 'kcal',
    });
    return { bmr, steps };
  }

  let bf: number;
  let lean: number;
  if (p.method === 'circumference') {
    const m = p.measurements;
    bf = navyBodyFat(p.sex, p.heightCm, m.neckCm!, m.waistCm!, m.hipCm);
    steps.push({
      label: '% de gordura (US Navy)',
      formula:
        p.sex === 'male'
          ? `495 / (1,0324 − 0,19077·log(${m.waistCm}−${m.neckCm}) + 0,15456·log(${p.heightCm})) − 450`
          : `495 / (1,29579 − 0,35004·log(${m.waistCm}+${m.hipCm}−${m.neckCm}) + 0,221·log(${p.heightCm})) − 450`,
      value: round(bf, 1),
      unit: '%',
    });
    lean = p.weightKg * (1 - bf / 100);
  } else {
    if (p.leanMassKg != null && p.bodyFatPercent == null) {
      lean = p.leanMassKg;
      bf = (1 - lean / p.weightKg) * 100;
    } else {
      bf = p.bodyFatPercent!;
      lean = p.weightKg * (1 - bf / 100);
    }
  }
  steps.push({ label: 'Massa magra', formula: `${p.weightKg} × (1 − ${round(bf, 1)}/100)`, value: round(lean, 1), unit: 'kg' });
  const bmr = katchMcArdle(lean);
  steps.push({ label: 'TMB (Katch-McArdle)', formula: `370 + 21,6 × ${round(lean, 1)}`, value: round(bmr), unit: 'kcal' });
  return { bmr, bodyFatPercent: bf, leanMassKg: lean, steps };
}

/* ---------------- Gasto por tipo de dia ---------------- */

/** Fator da rotina diária SEM exercício (NEAT) */
export const OCCUPATION_FACTOR: Record<Occupation, number> = {
  sedentary: 1.2,
  moderate: 1.375,
  heavy: 1.55,
};

/** MET aproximado por intensidade (Compendium of Physical Activities) */
export const MET: Record<'training' | 'cardio', Record<ExerciseIntensity, number>> = {
  training: { light: 3.5, moderate: 5.0, vigorous: 6.0 },
  cardio: { light: 4.0, moderate: 7.0, vigorous: 10.0 },
};

/** kcal líquidas da sessão: (MET − 1) × kg × horas  (desconta o repouso já incluso na TMB) */
export const sessionKcal = (met: number, kg: number, minutes: number) => Math.max(0, (met - 1) * kg * (minutes / 60));

export interface EnergyResult {
  bmr: number;
  baseline: number;
  byDay: Record<DayType, number>;
  weeklyAverage: number;
  steps: FormulaStep[];
}

export function computeEnergy(bmr: number, weightKg: number, a: ActivityConfig): EnergyResult {
  const f = OCCUPATION_FACTOR[a.occupation];
  const baseline = bmr * f;
  const trainK = sessionKcal(MET.training[a.trainingIntensity], weightKg, a.trainingMinutes);
  const cardioK = sessionKcal(MET.cardio[a.cardioIntensity], weightKg, a.cardioMinutes);
  const byDay: Record<DayType, number> = {
    rest: baseline,
    training: baseline + trainK,
    cardio: baseline + cardioK,
  };
  const weeklyExtra = trainK * a.trainingSessionsPerWeek + cardioK * a.cardioSessionsPerWeek;
  const weeklyAverage = baseline + weeklyExtra / 7;
  const steps: FormulaStep[] = [
    { label: 'Rotina (sem exercício)', formula: `TMB ${round(bmr)} × ${f}`, value: round(baseline), unit: 'kcal' },
    {
      label: 'Sessão de treino',
      formula: `(MET ${MET.training[a.trainingIntensity]} − 1) × ${weightKg} kg × ${a.trainingMinutes}/60 h`,
      value: round(trainK),
      unit: 'kcal',
    },
    {
      label: 'Sessão de cardio',
      formula: `(MET ${MET.cardio[a.cardioIntensity]} − 1) × ${weightKg} kg × ${a.cardioMinutes}/60 h`,
      value: round(cardioK),
      unit: 'kcal',
    },
    {
      label: 'Média semanal (GET)',
      formula: `${round(baseline)} + (${round(trainK)}×${a.trainingSessionsPerWeek} + ${round(cardioK)}×${a.cardioSessionsPerWeek}) / 7`,
      value: round(weeklyAverage),
      unit: 'kcal',
    },
  ];
  return { bmr, baseline, byDay, weeklyAverage, steps };
}

/* ---------------- Meta e macros ---------------- */

export const DEFAULT_GOALS: Record<GoalConfig['goal'], GoalConfig> = {
  lose: { goal: 'lose', adjustPercent: -20, proteinPerKg: 2.0, fatPerKg: 0.8 },
  maintain: { goal: 'maintain', adjustPercent: 0, proteinPerKg: 1.8, fatPerKg: 0.9 },
  gain: { goal: 'gain', adjustPercent: 10, proteinPerKg: 2.0, fatPerKg: 1.0 },
};

/** Piso de segurança: nunca abaixo da TMB nem de 1200 (mulher) / 1500 (homem) */
export const safetyFloor = (sex: Sex, bmr: number) => Math.max(bmr, sex === 'male' ? 1500 : 1200);

export interface MacroResult extends MacroTargets {
  floorApplied: boolean;
  steps: FormulaStep[];
}

export function computeMacros(
  expenditure: number,
  weightKg: number,
  sex: Sex,
  bmr: number,
  g: GoalConfig,
  override?: ManualOverride,
): MacroResult {
  const steps: FormulaStep[] = [];
  let kcal = expenditure * (1 + g.adjustPercent / 100);
  steps.push({ label: 'Calorias da meta', formula: `${round(expenditure)} × (1 ${g.adjustPercent >= 0 ? '+' : '−'} ${Math.abs(g.adjustPercent)}%)`, value: round(kcal), unit: 'kcal' });
  let floorApplied = false;
  const floor = safetyFloor(sex, bmr);
  if (g.goal === 'lose' && kcal < floor) {
    kcal = floor;
    floorApplied = true;
    steps.push({ label: 'Piso de segurança aplicado', formula: 'máx(TMB, mínimo por sexo)', value: round(kcal), unit: 'kcal' });
  }
  if (override?.kcal) {
    kcal = override.kcal;
    steps.push({ label: 'Calorias ajustadas manualmente', formula: 'valor informado', value: kcal, unit: 'kcal' });
  }

  let protein = override?.proteinG ?? g.proteinPerKg * weightKg;
  let fat = override?.fatG ?? g.fatPerKg * weightKg;
  let carbs: number;
  if (override?.carbsG != null) {
    carbs = override.carbsG;
    // Se todos os macros foram fixados, as calorias passam a ser a soma deles
    if (override.proteinG != null && override.fatG != null && override.kcal == null) kcal = protein * 4 + carbs * 4 + fat * 9;
  } else {
    carbs = (kcal - protein * 4 - fat * 9) / 4;
    if (carbs < 0) {
      // reduz gordura até 0,6 g/kg antes de zerar carboidrato
      const minFat = override?.fatG ?? 0.6 * weightKg;
      fat = Math.max(minFat, (kcal - protein * 4) / 9);
      carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4);
    }
  }
  steps.push({ label: 'Proteína', formula: override?.proteinG != null ? 'manual' : `${g.proteinPerKg} g/kg × ${weightKg}`, value: round(protein), unit: 'g' });
  steps.push({ label: 'Gordura', formula: override?.fatG != null ? 'manual' : `${g.fatPerKg} g/kg × ${weightKg}`, value: round(fat), unit: 'g' });
  steps.push({ label: 'Carboidrato', formula: override?.carbsG != null ? 'manual' : `(kcal − P×4 − G×9) / 4`, value: round(carbs), unit: 'g' });

  return { kcal: round(kcal), proteinG: round(protein), carbsG: round(carbs), fatG: round(fat), floorApplied, steps };
}

/** kcal implícitas pelos macros, para avisar quando o ajuste manual não fecha */
export const macrosKcal = (m: Pick<MacroTargets, 'proteinG' | 'carbsG' | 'fatG'>) => m.proteinG * 4 + m.carbsG * 4 + m.fatG * 9;

export interface FullPlan {
  bmr: BmrResult;
  energy: EnergyResult;
  targets: Record<DayType, MacroResult>;
  average: MacroResult;
}

/** Pipeline completo: perfil → TMB → gasto por dia → metas por tipo de dia */
export function computeFullPlan(
  p: Profile,
  a: ActivityConfig,
  g: GoalConfig,
  overrides?: Partial<Record<DayType | 'average', ManualOverride>>,
): FullPlan {
  const bmr = computeBmr(p);
  const energy = computeEnergy(bmr.bmr, p.weightKg, a);
  const mk = (exp: number, o?: ManualOverride) => computeMacros(exp, p.weightKg, p.sex, bmr.bmr, g, o);
  return {
    bmr,
    energy,
    targets: {
      training: mk(energy.byDay.training, overrides?.training),
      cardio: mk(energy.byDay.cardio, overrides?.cardio),
      rest: mk(energy.byDay.rest, overrides?.rest),
    },
    average: mk(energy.weeklyAverage, overrides?.average),
  };
}
