import { describe, expect, it } from 'vitest';
import { computeBmr, computeEnergy, computeFullPlan, computeMacros, DEFAULT_GOALS, katchMcArdle, mifflin, navyBodyFat } from '../src/core/metabolic';
import { buildMealSlots, fastingStatus, parseTime } from '../src/core/fasting';
import { suggestMeals, violatesPairs } from '../src/core/mealSuggestions';
import { buildShoppingList } from '../src/core/shopping';
import { FOODS_BY_ID, matchFood, nutrientsFor } from '../src/core/foods';
import { generateWorkout } from '../src/core/workouts';
import * as T from '../src/core/restTimer';
import { computeMood, streak, waterTargetMl, reactToMeal } from '../src/core/pet';
import { aiGuessesToItems, extractProductCode, parseOffResponse, withGrams, withNutrient, makeItem } from '../src/core/diary';
import { validateProfile } from '../src/core/validation';
import type { ActivityConfig, Profile } from '../src/core/types';

const man: Profile = { sex: 'male', ageYears: 30, weightKg: 80, heightCm: 180, method: 'basic', measurements: {} };
const act: ActivityConfig = {
  occupation: 'sedentary', trainingSessionsPerWeek: 4, trainingMinutes: 60, trainingIntensity: 'moderate',
  cardioSessionsPerWeek: 2, cardioMinutes: 30, cardioIntensity: 'moderate',
};

describe('metabólico', () => {
  it('Mifflin-St Jeor', () => {
    expect(mifflin('male', 80, 180, 30)).toBe(1780);
    expect(mifflin('female', 60, 165, 30)).toBeCloseTo(1320.25);
  });
  it('Katch-McArdle', () => expect(katchMcArdle(60)).toBe(1666));
  it('US Navy homem ~ valor de referência', () => {
    // 180 cm, pescoço 38, cintura 85 → ~15–16%
    const bf = navyBodyFat('male', 180, 38, 85);
    expect(bf).toBeGreaterThan(14);
    expect(bf).toBeLessThan(18);
  });
  it('US Navy mulher exige quadril', () => {
    expect(() => navyBodyFat('female', 165, 32, 70)).toThrow();
    const bf = navyBodyFat('female', 165, 32, 70, 98);
    expect(bf).toBeGreaterThan(20);
    expect(bf).toBeLessThan(32);
  });
  it('método circunferência usa Katch', () => {
    const r = computeBmr({ ...man, method: 'circumference', measurements: { neckCm: 38, waistCm: 85 } });
    expect(r.bmr).toBeCloseTo(370 + 21.6 * r.leanMassKg!);
    expect(r.steps.length).toBeGreaterThanOrEqual(3);
  });
  it('método % informado e massa magra', () => {
    expect(computeBmr({ ...man, method: 'bodyfat', bodyFatPercent: 20 }).bmr).toBeCloseTo(370 + 21.6 * 64);
    expect(computeBmr({ ...man, method: 'bodyfat', leanMassKg: 64 }).bodyFatPercent).toBeCloseTo(20);
  });
  it('gasto por tipo de dia', () => {
    const e = computeEnergy(1780, 80, act);
    expect(e.byDay.rest).toBeCloseTo(2136);
    expect(e.byDay.training).toBeGreaterThan(e.byDay.rest);
    expect(e.weeklyAverage).toBeGreaterThan(e.byDay.rest);
    expect(e.weeklyAverage).toBeLessThan(e.byDay.training);
  });
  it('macros fecham as calorias', () => {
    const m = computeMacros(2500, 80, 'male', 1780, DEFAULT_GOALS.lose);
    expect(m.kcal).toBe(2000);
    expect(m.proteinG).toBe(160);
    expect(Math.abs(m.proteinG * 4 + m.carbsG * 4 + m.fatG * 9 - m.kcal)).toBeLessThan(10);
  });
  it('piso de segurança', () => {
    const m = computeMacros(1600, 60, 'female', 1300, { ...DEFAULT_GOALS.lose, adjustPercent: -40 });
    expect(m.floorApplied).toBe(true);
    expect(m.kcal).toBe(1300);
  });
  it('ajuste manual', () => {
    const m = computeMacros(2500, 80, 'male', 1780, DEFAULT_GOALS.maintain, { kcal: 2300, proteinG: 180 });
    expect(m.kcal).toBe(2300);
    expect(m.proteinG).toBe(180);
  });
  it('pipeline completo', () => {
    const p = computeFullPlan(man, act, DEFAULT_GOALS.gain);
    expect(p.targets.training.kcal).toBeGreaterThan(p.targets.rest.kcal);
  });
  it('validação', () => {
    expect(validateProfile({ ...man, ageYears: 5 }).ageYears).toBeDefined();
    expect(validateProfile({ ...man, method: 'circumference', measurements: { neckCm: 40, waistCm: 30 } }).waistCm).toBeDefined();
    expect(validateProfile({ ...man, sex: 'female', method: 'circumference', measurements: { neckCm: 32, waistCm: 70 } }).hipCm).toBeDefined();
    expect(Object.keys(validateProfile(man))).toHaveLength(0);
  });
});

describe('jejum', () => {
  const day = { kcal: 2000, proteinG: 150, carbsG: 200, fatG: 67 };
  it('16:8 com 3 refeições dentro da janela e soma exata', () => {
    const s = buildMealSlots({ protocol: '16:8', windowStartMin: 12 * 60, mealsCount: 3 }, day);
    expect(s).toHaveLength(3);
    expect(s[0].timeMin).toBe(720);
    expect(s[2].timeMin).toBe(20 * 60);
    expect(s.reduce((a, x) => a + x.targets.kcal, 0)).toBe(2000);
    expect(s.reduce((a, x) => a + x.targets.proteinG, 0)).toBe(150);
  });
  it('status do jejum pelo relógio', () => {
    const cfg = { protocol: '16:8' as const, windowStartMin: 12 * 60, mealsCount: 3 };
    expect(fastingStatus(cfg, new Date(2026, 0, 1, 13, 0)).state).toBe('eating');
    const f = fastingStatus(cfg, new Date(2026, 0, 1, 22, 0));
    expect(f.state).toBe('fasting');
    expect(f.msToChange).toBe(14 * 3600000);
    expect(fastingStatus(cfg, new Date(2026, 0, 1, 8, 0)).state).toBe('fasting');
  });
  it('parseTime', () => {
    expect(parseTime('07:30')).toBe(450);
    expect(parseTime('25:00')).toBeUndefined();
  });
});

describe('sugestões de refeição', () => {
  const target = { kcal: 650, proteinG: 50, carbsG: 65, fatG: 20 };
  const prefs = { selectedIds: [], blockedIds: [], blockedPairs: [] as [string, string][] };
  it('gera até 4 opções próximas do alvo', () => {
    const o = suggestMeals(target, 'main', prefs);
    expect(o.length).toBe(4);
    for (const x of o) {
      expect(Math.abs(x.totals.kcal - 650)).toBeLessThan(130);
      expect(Math.abs(x.totals.protein - 50)).toBeLessThan(12);
    }
  });
  it('respeita bloqueios e combinações proibidas', () => {
    const o = suggestMeals(target, 'main', { ...prefs, blockedIds: ['frango-peito'], blockedPairs: [['patinho', 'arroz-branco']] });
    for (const x of o) {
      const ids = x.items.map((i) => i.foodId);
      expect(ids).not.toContain('frango-peito');
      expect(violatesPairs(ids, [['patinho', 'arroz-branco']])).toBe(false);
    }
  });
  it('respeita seleção do usuário', () => {
    const o = suggestMeals({ kcal: 400, proteinG: 30, carbsG: 40, fatG: 12 }, 'breakfast', { ...prefs, selectedIds: ['ovo', 'pao-integral', 'banana'] });
    for (const x of o) for (const i of x.items) expect(['ovo', 'pao-integral', 'banana']).toContain(i.foodId);
  });
});

describe('lista de compras', () => {
  const option = {
    id: 'x', title: 'x', error: 0, totals: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    items: [
      { foodId: 'arroz-branco', name: 'Arroz', grams: 150, nutrients: nutrientsFor(FOODS_BY_ID['arroz-branco'].per100, 150) },
      { foodId: 'frango-peito', name: 'Frango', grams: 140, nutrients: nutrientsFor(FOODS_BY_ID['frango-peito'].per100, 140) },
      { foodId: 'ovo', name: 'Ovo', grams: 100, nutrients: nutrientsFor(FOODS_BY_ID['ovo'].per100, 100) },
    ],
  };
  const base = { plan: [{ slotId: 's', slotLabel: 'Almoço', option, daysPerWeek: 7 }], pantry: {}, overrides: {}, removed: [], custom: [] };
  it('converte cozido → cru e arredonda', () => {
    const l = buildShoppingList({ ...base, period: 'week' });
    const arroz = l.find((x) => x.foodId === 'arroz-branco')!;
    expect(arroz.preparedG).toBe(1050);
    expect(arroz.purchaseG).toBe(500); // 1050/2,5 = 420 → 500
    const frango = l.find((x) => x.foodId === 'frango-peito')!;
    expect(frango.purchaseG).toBe(1400); // 980/0,7 = 1400
    const ovo = l.find((x) => x.foodId === 'ovo')!;
    expect(ovo.displayQty).toMatch(/^14 unidades/);
  });
  it('mensal escala e estoque abate', () => {
    const l = buildShoppingList({ ...base, period: 'month30', pantry: { 'frango-peito': 1000 } });
    const frango = l.find((x) => x.foodId === 'frango-peito')!;
    expect(frango.purchaseG).toBe(6000);
    expect(frango.toBuyG).toBe(5000);
  });
  it('edição manual, remoção e item avulso', () => {
    const l = buildShoppingList({
      ...base, period: 'week', overrides: { 'arroz-branco': 1000 }, removed: ['ovo'],
      custom: [{ key: 'c1', name: 'Café', grams: 500 }],
    });
    expect(l.find((x) => x.foodId === 'arroz-branco')!.purchaseG).toBe(1000);
    expect(l.find((x) => x.foodId === 'ovo')).toBeUndefined();
    expect(l.find((x) => x.key === 'c1')!.section).toBe('Outros');
  });
});

describe('treinos', () => {
  it('cabe no tempo disponível', () => {
    for (const min of [20, 45, 75]) {
      const w = generateWorkout('hypertrophy', 'intermediate', min, 'gym');
      expect(w.items.length).toBeGreaterThan(0);
      expect(w.estMinutes).toBeLessThanOrEqual(min);
    }
  });
  it('respeita equipamento e nível', () => {
    const w = generateWorkout('fat_loss', 'beginner', 40, 'bodyweight');
    for (const i of w.items) {
      expect(i.exercise.equipment).toContain('bodyweight');
      expect(i.exercise.minLevel).toBe('beginner');
    }
  });
  it('força tem descanso maior', () => {
    expect(generateWorkout('strength', 'advanced', 60, 'gym').items[0].restSec).toBe(150);
  });
});

describe('timer de descanso', () => {
  it('usa timestamp e sinaliza uma vez', () => {
    const t = T.startTimer(60, 1000);
    expect(T.remainingMs(t, 31000)).toBe(30000);
    // simula app em segundo plano por 2 min: continua correto
    expect(T.isDone(t, 121000)).toBe(true);
    expect(T.shouldSignal(t, 121000)).toBe(true);
    expect(T.shouldSignal({ ...t, signaled: true }, 121000)).toBe(false);
  });
  it('pausa, retoma e soma tempo', () => {
    let t = T.startTimer(60, 0);
    t = T.pause(t, 10000);
    expect(T.remainingMs(t, 999999)).toBe(50000);
    t = T.resume(t, 100000);
    expect(T.remainingMs(t, 100000)).toBe(50000);
    t = T.addSeconds(t, 15, 100000);
    expect(T.remainingMs(t, 100000)).toBe(65000);
  });
});

describe('mascote', () => {
  const target = { kcal: 2000, proteinG: 150, carbsG: 200, fatG: 60 };
  const base = { now: new Date(2026, 0, 1, 15), target, waterTargetMl: 2800, fastingState: 'eating' as const, dayProgress: 0.6, loggedToday: true };
  it('comemora com metas batidas', () => {
    expect(computeMood({ ...base, eaten: { kcal: 2000, protein: 150, carbs: 200, fat: 60 }, waterMl: 3000 }).mood).toBe('celebrating');
  });
  it('sede e fome', () => {
    expect(computeMood({ ...base, eaten: { kcal: 1100, protein: 90, carbs: 100, fat: 30 }, waterMl: 200 }).mood).toBe('thirsty');
    expect(computeMood({ ...base, eaten: { kcal: 200, protein: 10, carbs: 20, fat: 5 }, waterMl: 2000 }).mood).toBe('hungry');
  });
  it('preocupado sem culpa quando passa da meta', () => {
    expect(computeMood({ ...base, eaten: { kcal: 2600, protein: 150, carbs: 300, fat: 80 }, waterMl: 2000 }).mood).toBe('worried');
  });
  it('sequência não quebra no meio do dia', () => {
    const days = new Set(['2026-01-01', '2026-01-02', '2026-01-03']);
    expect(streak(days, new Date(2026, 0, 3))).toBe(3);
    expect(streak(days, new Date(2026, 0, 4))).toBe(3);
    expect(streak(days, new Date(2026, 0, 5))).toBe(0);
  });
  it('água e reação', () => {
    expect(waterTargetMl(80, true)).toBe(3300);
    expect(reactToMeal({ kcal: 600, protein: 50, carbs: 50, fat: 15 }, { kcal: 650, proteinG: 50, carbsG: 60, fatG: 20 })).toBe('great_protein');
  });
});

describe('diário', () => {
  it('Open Food Facts parser', () => {
    const p = parseOffResponse('789', { status: 1, product: { product_name: 'Iogurte', nutriments: { 'energy-kcal_100g': 60, proteins_100g: 5, carbohydrates_100g: 7, fat_100g: 1.5 } } });
    expect(p.per100.kcal).toBe(60);
    expect(() => parseOffResponse('1', { status: 0 })).toThrow();
    const kj = parseOffResponse('2', { status: 1, product: { nutriments: { 'energy-kj_100g': 418.4, proteins_100g: 1 } } });
    expect(kj.per100.kcal).toBe(100);
  });
  it('QR/código', () => {
    expect(extractProductCode('7891000100103')).toBe('7891000100103');
    expect(extractProductCode('https://id.gs1.org/01/07891000100103')).toBe('7891000100103');
  });
  it('IA usa base local quando reconhece o alimento', () => {
    const items = aiGuessesToItems([
      { name: 'arroz branco', grams: 150, kcal: 999, protein: 0, carbs: 0, fat: 0 },
      { name: 'farofa', grams: 40, kcal: 160, protein: 1, carbs: 20, fat: 8 },
    ]);
    expect(items[0].foodId).toBe('arroz-branco');
    expect(items[0].nutrients.kcal).toBe(192);
    expect(items[1].per100.kcal).toBe(400);
  });
  it('matchFood não força correspondência errada', () => {
    expect(matchFood('pizza de calabresa')).toBeUndefined();
    expect(matchFood('frango grelhado')?.id).toBe('frango-peito');
  });
  it('edição de gramas e macros', () => {
    const it0 = makeItem('X', 100, { kcal: 200, protein: 10, carbs: 20, fat: 5 });
    expect(withGrams(it0, 50).nutrients.kcal).toBe(100);
    const man = withNutrient(it0, 'kcal', 300);
    expect(man.manual).toBe(true);
    expect(withGrams(man, 50).nutrients.kcal).toBe(150);
  });
});
