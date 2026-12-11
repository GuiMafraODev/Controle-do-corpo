/**
 * Estado global persistido localmente (offline-first).
 * AsyncStorage → SQLite/arquivo no Android e iOS, localStorage na web.
 * Versão + migrate permitem evoluir o formato sem perder dados dos usuários.
 */
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_GOALS } from '../core/metabolic';
import type { CustomShoppingItem, ShoppingPeriod } from '../core/shopping';
import type { Species } from '../core/pet';
import type { RestTimerState } from '../core/restTimer';
import type { OffProduct } from '../core/diary';
import type { Equipment, Level, WorkoutGoal } from '../core/workouts';
import type {
  ActivityConfig,
  DayType,
  DiaryEntry,
  FastingConfig,
  Food,
  FoodPreferences,
  GoalConfig,
  ManualOverride,
  Measurements,
  PlannedMeal,
  Profile,
} from '../core/types';

export interface MeasurementLog {
  date: string;
  weightKg: number;
  measurements: Measurements;
  bodyFatPercent?: number;
}

export interface AppState {
  onboarded: boolean;
  deviceId: string;
  pet: { species: Species; name: string } | null;
  profile: Profile;
  activity: ActivityConfig;
  goal: GoalConfig;
  overrides: Partial<Record<DayType | 'average', ManualOverride>>;
  /** tipo de cada dia da semana, domingo = 0 */
  weekSchedule: DayType[];
  history: MeasurementLog[];
  prefs: FoodPreferences;
  customFoods: Food[];
  fasting: FastingConfig;
  plan: PlannedMeal[];
  shopping: {
    period: ShoppingPeriod;
    pantry: Record<string, number>;
    overrides: Record<string, number>;
    removed: string[];
    custom: CustomShoppingItem[];
    checked: string[];
    hideCovered: boolean;
  };
  diary: DiaryEntry[];
  water: Record<string, number>;
  productCache: Record<string, OffProduct>;
  workout: { goal: WorkoutGoal; level: Level; minutes: number; equipment: Equipment; variant: number };
  workoutsDone: string[];
  restTimer: RestTimerState | null;

  patch: (p: Partial<AppState>) => void;
  update: <K extends keyof AppState>(key: K, fn: (v: AppState[K]) => AppState[K]) => void;
  reset: () => void;
}

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const initialData = (): Omit<AppState, 'patch' | 'update' | 'reset'> => ({
  onboarded: false,
  deviceId: uid(),
  pet: null,
  profile: { sex: 'male', ageYears: 30, weightKg: 75, heightCm: 175, method: 'basic', measurements: {} },
  activity: {
    occupation: 'sedentary',
    trainingSessionsPerWeek: 3,
    trainingMinutes: 60,
    trainingIntensity: 'moderate',
    cardioSessionsPerWeek: 1,
    cardioMinutes: 30,
    cardioIntensity: 'moderate',
  },
  goal: DEFAULT_GOALS.lose,
  overrides: {},
  weekSchedule: ['rest', 'training', 'cardio', 'training', 'rest', 'training', 'rest'],
  history: [],
  prefs: { selectedIds: [], blockedIds: [], blockedPairs: [] },
  customFoods: [],
  fasting: { protocol: 'none', windowStartMin: 7 * 60, mealsCount: 4 },
  plan: [],
  shopping: { period: 'week', pantry: {}, overrides: {}, removed: [], custom: [], checked: [], hideCovered: true },
  diary: [],
  water: {},
  productCache: {},
  workout: { goal: 'hypertrophy', level: 'beginner', minutes: 45, equipment: 'gym', variant: 0 },
  workoutsDone: [],
  restTimer: null,
});

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      ...initialData(),
      patch: (p) => set(p),
      update: (key, fn) => set((s) => ({ [key]: fn(s[key]) }) as Partial<AppState>),
      reset: () => set({ ...initialData() }),
    }),
    {
      name: 'controledocorpo-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ patch, update, reset, ...data }) => data,
      // Exemplo de migração futura: if (version < 2) { ...ajusta campos... }
      migrate: (persisted, version) => {
        const base = initialData();
        const s = (persisted ?? {}) as Partial<AppState>;
        if (version < 1) return { ...base, ...s } as AppState;
        return { ...base, ...s } as AppState;
      },
      // garante que campos novos (adicionados em versões futuras) recebam padrão
      merge: (persisted, current) => ({ ...current, ...(persisted as object) }),
    },
  ),
);

/** true depois que os dados locais foram carregados */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useApp.persist.onFinishHydration(cb),
    () => useApp.persist.hasHydrated(),
    () => false,
  );
}

export const newId = uid;
