import { FOODS_BY_ID, toPurchaseGrams } from './foods';
import type { Food, MarketSection, PlannedMeal, ShoppingLine } from './types';

export type ShoppingPeriod = 'week' | 'month28' | 'month30';
export const PERIOD_DAYS: Record<ShoppingPeriod, number> = { week: 7, month28: 28, month30: 30 };

export const SECTION_ORDER: (MarketSection | 'Outros')[] = [
  'Hortifrúti',
  'Açougue e peixaria',
  'Laticínios e ovos',
  'Padaria',
  'Mercearia',
  'Suplementos',
  'Outros',
];

export interface CustomShoppingItem {
  key: string;
  name: string;
  grams: number;
  section?: MarketSection | 'Outros';
}

export interface ShoppingInput {
  plan: PlannedMeal[];
  period: ShoppingPeriod;
  /** gramas (peso de compra) já disponíveis em casa, por foodId ou key */
  pantry: Record<string, number>;
  /** quantidade de compra editada manualmente, por key */
  overrides: Record<string, number>;
  removed: string[];
  custom: CustomShoppingItem[];
  foodsById?: Record<string, Food>;
}

/** Arredonda para cima em incrementos práticos de compra */
export function roundPurchase(grams: number, food?: Food): number {
  if (grams <= 0) return 0;
  if (food?.unit) return Math.ceil(grams / food.unit.grams) * food.unit.grams;
  const step = grams < 250 ? 50 : grams < 2000 ? 100 : 250;
  return Math.ceil(grams / step) * step;
}

export function formatQty(grams: number, food?: Food): string {
  if (grams <= 0) return '—';
  if (food?.unit) {
    const n = Math.ceil(grams / food.unit.grams);
    return `${n} ${food.unit.name}${n > 1 && !food.unit.name.includes(' ') ? 's' : ''} (${fmtWeight(n * food.unit.grams)})`;
  }
  return fmtWeight(grams);
}

export const fmtWeight = (g: number) =>
  g >= 1000 ? `${(g / 1000).toFixed(g % 1000 === 0 ? 0 : 2).replace('.', ',')} kg` : `${Math.round(g)} g`;

/**
 * Agrega o plano em lista de compras:
 * porção pronta × dias → peso de compra (÷ rendimento) → arredonda → abate estoque.
 */
export function buildShoppingList(input: ShoppingInput): ShoppingLine[] {
  const foods = input.foodsById ?? FOODS_BY_ID;
  const days = PERIOD_DAYS[input.period];
  const prepared: Record<string, number> = {};
  for (const pm of input.plan) {
    const times = (pm.daysPerWeek / 7) * days;
    for (const item of pm.option.items) prepared[item.foodId] = (prepared[item.foodId] ?? 0) + item.grams * times;
  }

  const lines: ShoppingLine[] = [];
  const removed = new Set(input.removed);
  for (const [foodId, prepG] of Object.entries(prepared)) {
    if (removed.has(foodId)) continue;
    const food = foods[foodId];
    const auto = roundPurchase(toPurchaseGrams(food ?? { yieldFactor: 1 }, prepG), food);
    const edited = input.overrides[foodId] != null;
    const purchaseG = edited ? input.overrides[foodId] : auto;
    const pantryG = Math.min(input.pantry[foodId] ?? 0, purchaseG);
    const toBuy = Math.max(0, purchaseG - pantryG);
    lines.push({
      key: foodId,
      foodId,
      name: food?.name.replace(/ (cozid[oa]|grelhad[oa]|assad[oa]|refogad[oa])$/i, '') ?? foodId,
      section: food?.section ?? 'Outros',
      preparedG: Math.round(prepG),
      purchaseG,
      pantryG,
      toBuyG: food?.unit ? roundPurchase(toBuy, food) : toBuy,
      displayQty: formatQty(toBuy, food),
      edited,
      custom: false,
    });
  }
  for (const c of input.custom) {
    if (removed.has(c.key)) continue;
    const purchaseG = input.overrides[c.key] ?? c.grams;
    const pantryG = Math.min(input.pantry[c.key] ?? 0, purchaseG);
    const toBuy = Math.max(0, purchaseG - pantryG);
    lines.push({
      key: c.key,
      name: c.name,
      section: c.section ?? 'Outros',
      preparedG: 0,
      purchaseG,
      pantryG,
      toBuyG: toBuy,
      displayQty: formatQty(toBuy),
      edited: input.overrides[c.key] != null,
      custom: true,
    });
  }
  return lines.sort(
    (a, b) => SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) || a.name.localeCompare(b.name, 'pt-BR'),
  );
}

export function groupBySection(lines: ShoppingLine[]) {
  const out: { section: string; lines: ShoppingLine[] }[] = [];
  for (const l of lines) {
    const last = out[out.length - 1];
    if (last && last.section === l.section) last.lines.push(l);
    else out.push({ section: l.section, lines: [l] });
  }
  return out;
}
