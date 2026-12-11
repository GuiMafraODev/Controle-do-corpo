/** Hooks que juntam estado salvo + cálculos do núcleo. Sem lógica de cálculo aqui. */
import { useMemo } from 'react';
import { FOODS } from '../core/foods';
import { computeFullPlan, type FullPlan } from '../core/metabolic';
import { dateKey } from '../core/pet';
import type { DayType, Food } from '../core/types';
import { hasErrors, validateActivity, validateProfile } from '../core/validation';
import { useApp } from './store';

export function usePlan(): { plan?: FullPlan; error?: string } {
  const profile = useApp((s) => s.profile);
  const activity = useApp((s) => s.activity);
  const goal = useApp((s) => s.goal);
  const overrides = useApp((s) => s.overrides);
  return useMemo(() => {
    const e = { ...validateProfile(profile), ...validateActivity(activity) };
    if (hasErrors(e)) return { error: Object.values(e)[0] };
    try {
      return { plan: computeFullPlan(profile, activity, goal, overrides) };
    } catch (err) {
      return { error: (err as Error).message };
    }
  }, [profile, activity, goal, overrides]);
}

export function useDayType(date = new Date()): DayType {
  const schedule = useApp((s) => s.weekSchedule);
  return schedule[date.getDay()] ?? 'rest';
}

export function useAllFoods(): Food[] {
  const custom = useApp((s) => s.customFoods);
  return useMemo(() => [...FOODS, ...custom], [custom]);
}

export const todayKey = () => dateKey(new Date());

export const DAY_LABEL: Record<DayType, string> = { training: 'Treino', cardio: 'Cardio', rest: 'Descanso' };
