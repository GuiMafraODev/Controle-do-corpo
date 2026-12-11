/**
 * Tipos do domínio. Este diretório (src/core) é TypeScript puro:
 * não importa React, React Native, Expo, rede nem IA.
 */

export type Sex = 'male' | 'female';

export type BmrMethod = 'circumference' | 'basic' | 'bodyfat';

export type Occupation = 'sedentary' | 'moderate' | 'heavy';

export type ExerciseIntensity = 'light' | 'moderate' | 'vigorous';

export type Goal = 'lose' | 'maintain' | 'gain';

export type DayType = 'training' | 'cardio' | 'rest';

export interface Measurements {
  neckCm?: number;
  waistCm?: number;
  hipCm?: number;
  /** Medidas apenas de acompanhamento (não entram na fórmula) */
  thighCm?: number;
  armCm?: number;
  calfCm?: number;
}

export interface Profile {
  sex: Sex;
  ageYears: number;
  weightKg: number;
  heightCm: number;
  method: BmrMethod;
  measurements: Measurements;
  /** Usado no método 'bodyfat' (informe % ou massa magra) */
  bodyFatPercent?: number;
  leanMassKg?: number;
}

export interface ActivityConfig {
  occupation: Occupation;
  /** Sessões de musculação/treino por semana */
  trainingSessionsPerWeek: number;
  trainingMinutes: number;
  trainingIntensity: ExerciseIntensity;
  /** Sessões de cardio por semana */
  cardioSessionsPerWeek: number;
  cardioMinutes: number;
  cardioIntensity: ExerciseIntensity;
}

export interface MacroTargets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface GoalConfig {
  goal: Goal;
  /** Ajuste percentual sobre o gasto (ex.: -20 para déficit de 20%) */
  adjustPercent: number;
  proteinPerKg: number;
  fatPerKg: number;
}

export interface ManualOverride {
  kcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
}

/** Linha de explicação mostrada ao usuário (transparência das fórmulas) */
export interface FormulaStep {
  label: string;
  formula: string;
  value: number;
  unit: string;
}

export type FoodCategory = 'protein' | 'carb' | 'veg' | 'fat' | 'fruit' | 'dairy';

export type MarketSection =
  | 'Açougue e peixaria'
  | 'Hortifrúti'
  | 'Mercearia'
  | 'Laticínios e ovos'
  | 'Padaria'
  | 'Suplementos';

export type MealKind = 'breakfast' | 'main' | 'snack';

export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Food {
  id: string;
  name: string;
  category: FoodCategory;
  section: MarketSection;
  /** Nutrientes por 100 g no estado em que é consumido (ex.: arroz cozido) */
  per100: Nutrients;
  /**
   * Fator de rendimento = peso consumido / peso comprado (cru).
   * Arroz ≈ 2,5 (100 g cru viram 250 g cozido); frango ≈ 0,7.
   * 1 = vendido e consumido no mesmo estado.
   */
  yieldFactor: number;
  /** Rótulo do estado consumido, ex.: "cozido", "grelhado" */
  preparedLabel?: string;
  /** Unidade de compra, ex.: ovo = 50 g */
  unit?: { name: string; grams: number };
  meals: MealKind[];
  /** Porção mínima/máxima razoável em gramas consumidas */
  minG: number;
  maxG: number;
  custom?: boolean;
}

export interface FoodPreferences {
  /** ids de alimentos que o usuário consome. Vazio = todos */
  selectedIds: string[];
  /** ids bloqueados (restrição/alergia) */
  blockedIds: string[];
  /** combinações proibidas, ex.: ['ovo','leite-desnatado'] */
  blockedPairs: [string, string][];
}

export type FastingProtocol = 'none' | '14:10' | '16:8' | '18:6' | '20:4';

export interface FastingConfig {
  protocol: FastingProtocol;
  /** Início da janela alimentar em minutos desde 00:00 (ex.: 12:00 = 720) */
  windowStartMin: number;
  mealsCount: number;
}

export interface MealSlot {
  id: string;
  label: string;
  kind: MealKind;
  timeMin: number;
  share: number;
  targets: MacroTargets;
}

export interface MealItem {
  foodId: string;
  name: string;
  grams: number;
  nutrients: Nutrients;
}

export interface MealOption {
  id: string;
  title: string;
  items: MealItem[];
  totals: Nutrients;
  /** Erro relativo médio em relação ao alvo (0 = perfeito) */
  error: number;
}

export interface PlannedMeal {
  slotId: string;
  slotLabel: string;
  option: MealOption;
  /** Em quantos dias da semana essa refeição se repete */
  daysPerWeek: number;
}

export interface ShoppingLine {
  key: string;
  foodId?: string;
  name: string;
  section: MarketSection | 'Outros';
  /** Gramas consumidas (porção pronta) no período */
  preparedG: number;
  /** Gramas a comprar (cru/peso de mercado) antes de abater o estoque */
  purchaseG: number;
  /** Abatido do que já tem em casa */
  pantryG: number;
  /** Quanto falta comprar */
  toBuyG: number;
  displayQty: string;
  edited: boolean;
  custom: boolean;
}

export interface DiaryItem {
  name: string;
  grams: number;
  /** nutrientes por 100 g usados no cálculo */
  per100: Nutrients;
  /** se true, os nutrientes foram editados à mão e não seguem per100 × gramas */
  manual: boolean;
  nutrients: Nutrients;
  foodId?: string;
  barcode?: string;
}

export type DiarySource = 'manual' | 'barcode' | 'ai';

export interface DiaryEntry {
  id: string;
  date: string; // AAAA-MM-DD
  mealLabel: string;
  source: DiarySource;
  items: DiaryItem[];
  createdAt: number;
}
