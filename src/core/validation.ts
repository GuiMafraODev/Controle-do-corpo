import type { ActivityConfig, FastingConfig, ManualOverride, Profile } from './types';

export type Errors = Record<string, string>;

export const LIMITS = {
  ageYears: [14, 100],
  weightKg: [30, 300],
  heightCm: [120, 230],
  neckCm: [20, 70],
  waistCm: [40, 200],
  hipCm: [50, 200],
  thighCm: [25, 110],
  armCm: [15, 70],
  calfCm: [20, 70],
  bodyFatPercent: [3, 60],
} as const;

/** Converte texto digitado ("72,5") em número; retorna undefined se vazio/inválido */
export function parseNum(text: string | undefined | null): number | undefined {
  if (text == null) return undefined;
  const t = String(text).trim().replace(',', '.');
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function checkRange(errors: Errors, key: keyof typeof LIMITS, value: number | undefined, label: string, required: boolean) {
  const [min, max] = LIMITS[key];
  if (value == null || Number.isNaN(value)) {
    if (required) errors[key] = `${label} é obrigatório`;
    return;
  }
  if (value < min || value > max) errors[key] = `${label} deve estar entre ${min} e ${max}`;
}

export function validateProfile(p: Profile): Errors {
  const e: Errors = {};
  checkRange(e, 'ageYears', p.ageYears, 'Idade', true);
  checkRange(e, 'weightKg', p.weightKg, 'Peso', true);
  checkRange(e, 'heightCm', p.heightCm, 'Altura', true);
  const m = p.measurements;

  if (p.method === 'circumference') {
    checkRange(e, 'neckCm', m.neckCm, 'Pescoço', true);
    checkRange(e, 'waistCm', m.waistCm, 'Cintura', true);
    checkRange(e, 'hipCm', m.hipCm, 'Quadril', p.sex === 'female');
    if (m.neckCm && m.waistCm) {
      const diff = p.sex === 'male' ? m.waistCm - m.neckCm : m.waistCm + (m.hipCm ?? 0) - m.neckCm;
      if (diff <= 0) e.waistCm = 'A cintura deve ser maior que o pescoço';
    }
  }
  checkRange(e, 'thighCm', m.thighCm, 'Coxa', false);
  checkRange(e, 'armCm', m.armCm, 'Braço', false);
  checkRange(e, 'calfCm', m.calfCm, 'Panturrilha', false);

  if (p.method === 'bodyfat') {
    if (p.bodyFatPercent == null && p.leanMassKg == null) {
      e.bodyFatPercent = 'Informe o % de gordura ou a massa magra';
    } else if (p.bodyFatPercent != null) {
      checkRange(e, 'bodyFatPercent', p.bodyFatPercent, '% de gordura', true);
    } else if (p.leanMassKg != null && (p.leanMassKg <= 20 || p.leanMassKg >= p.weightKg)) {
      e.leanMassKg = 'Massa magra deve ser maior que 20 kg e menor que o peso';
    }
  }
  return e;
}

export function validateActivity(a: ActivityConfig): Errors {
  const e: Errors = {};
  const intIn = (k: keyof ActivityConfig, v: number, min: number, max: number, label: string) => {
    if (!Number.isFinite(v) || v < min || v > max) e[k] = `${label}: entre ${min} e ${max}`;
  };
  intIn('trainingSessionsPerWeek', a.trainingSessionsPerWeek, 0, 7, 'Treinos/semana');
  intIn('cardioSessionsPerWeek', a.cardioSessionsPerWeek, 0, 7, 'Cardios/semana');
  intIn('trainingMinutes', a.trainingMinutes, 0, 240, 'Duração do treino (min)');
  intIn('cardioMinutes', a.cardioMinutes, 0, 240, 'Duração do cardio (min)');
  if (a.trainingSessionsPerWeek + a.cardioSessionsPerWeek > 14) e.cardioSessionsPerWeek = 'Total de sessões muito alto';
  return e;
}

export function validateOverride(o: ManualOverride): Errors {
  const e: Errors = {};
  if (o.kcal != null && (o.kcal < 800 || o.kcal > 7000)) e.kcal = 'Calorias entre 800 e 7000';
  for (const k of ['proteinG', 'carbsG', 'fatG'] as const) {
    const v = o[k];
    if (v != null && (v < 0 || v > 800)) e[k] = 'Valor entre 0 e 800 g';
  }
  return e;
}

export function validateFasting(f: FastingConfig): Errors {
  const e: Errors = {};
  if (f.mealsCount < 1 || f.mealsCount > 6) e.mealsCount = 'Entre 1 e 6 refeições';
  if (f.windowStartMin < 0 || f.windowStartMin >= 24 * 60) e.windowStartMin = 'Horário inválido';
  return e;
}

export function validateGrams(g: number | undefined): string | undefined {
  if (g == null || !Number.isFinite(g)) return 'Informe a quantidade';
  if (g <= 0) return 'Quantidade deve ser maior que zero';
  if (g > 5000) return 'Quantidade muito alta';
  return undefined;
}

export const hasErrors = (e: Errors) => Object.keys(e).length > 0;
