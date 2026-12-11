import { FOODS, nutrientsFor, sumNutrients } from './foods';
import type { Food, FoodPreferences, MacroTargets, MealItem, MealKind, MealOption } from './types';

/** Alimentos que o usuário pode comer, respeitando seleção e bloqueios */
export function allowedFoods(prefs: FoodPreferences, foods: Food[] = FOODS): Food[] {
  const blocked = new Set(prefs.blockedIds);
  const selected = new Set(prefs.selectedIds);
  return foods.filter((x) => !blocked.has(x.id) && (selected.size === 0 || selected.has(x.id)));
}

export function violatesPairs(ids: string[], pairs: [string, string][]): boolean {
  const s = new Set(ids);
  return pairs.some(([a, b]) => s.has(a) && s.has(b));
}

const snap = (g: number, food: Food) => {
  const step = food.maxG <= 40 ? 1 : 5;
  const clamped = Math.min(food.maxG, Math.max(food.minG, g));
  return Math.round(clamped / step) * step;
};

/** Resolve sistema linear 3×3 (Cramer). Retorna undefined se singular. */
function solve3(A: number[][], b: number[]): number[] | undefined {
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  if (Math.abs(D) < 1e-9) return undefined;
  return [0, 1, 2].map((col) => det(A.map((row, i) => row.map((v, j) => (j === col ? b[i] : v)))) / D);
}

function relError(t: MacroTargets, n: { kcal: number; protein: number; carbs: number; fat: number }) {
  const e = (target: number, got: number, floor: number) => Math.abs(got - target) / Math.max(target, floor);
  // calorias e proteína pesam mais
  return (2 * e(t.kcal, n.kcal, 100) + 2 * e(t.proteinG, n.protein, 10) + e(t.carbsG, n.carbs, 10) + e(t.fatG, n.fat, 5)) / 6;
}

/**
 * Calcula gramas de proteína/carbo/gordura para bater P, C e G do alvo,
 * depois de reservar uma porção fixa de vegetais.
 */
function portion(target: MacroTargets, p: Food, c: Food, fat: Food | undefined, veg: Food | undefined): MealItem[] | undefined {
  const vegG = veg ? (target.kcal > 350 ? 100 : 60) : 0;
  const vegN = veg ? nutrientsFor(veg.per100, vegG) : { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const rest = { P: target.proteinG - vegN.protein, C: target.carbsG - vegN.carbs, F: target.fatG - vegN.fat };

  let gp: number, gc: number, gf = 0;
  const per = (x: Food) => [x.per100.protein / 100, x.per100.carbs / 100, x.per100.fat / 100];
  const sol = fat
    ? solve3(
        [0, 1, 2].map((i) => [per(p)[i], per(c)[i], per(fat)[i]]),
        [rest.P, rest.C, rest.F],
      )
    : undefined;

  if (sol && sol.every((v) => v >= 0)) {
    [gp, gc, gf] = sol;
  } else {
    // fallback sequencial: proteína → carbo → gordura
    gp = Math.max(0, rest.P / Math.max(per(p)[0], 0.01));
    const cLeft = rest.C - gp * per(p)[1];
    gc = Math.max(0, cLeft / Math.max(per(c)[1], 0.01));
    if (fat) {
      const fLeft = rest.F - gp * per(p)[2] - gc * per(c)[2];
      gf = Math.max(0, fLeft / Math.max(per(fat)[2], 0.01));
    }
  }

  const items: MealItem[] = [];
  const push = (food: Food, g: number) => {
    if (g < food.minG * 0.5) return; // quantidade irrisória: omite
    const grams = snap(g, food);
    items.push({ foodId: food.id, name: food.name, grams, nutrients: nutrientsFor(food.per100, grams) });
  };
  push(p, gp);
  push(c, gc);
  if (veg) items.push({ foodId: veg.id, name: veg.name, grams: vegG, nutrients: vegN });
  if (fat) push(fat, gf);
  if (!items.some((i) => i.foodId === p.id)) return undefined;
  return items;
}

/**
 * Gera até `max` opções de refeição para o momento, respeitando macros e
 * alimentos permitidos. Determinístico: mesma entrada → mesmas opções;
 * `seed` permite "embaralhar" e ver outras combinações.
 */
export function suggestMeals(
  target: MacroTargets,
  kind: MealKind,
  prefs: FoodPreferences,
  opts: { max?: number; seed?: number; foods?: Food[] } = {},
): MealOption[] {
  const max = opts.max ?? 4;
  const pool = allowedFoods(prefs, opts.foods).filter((x) => x.meals.includes(kind));
  const proteins = pool.filter((x) => x.category === 'protein' || x.category === 'dairy');
  const carbs = pool.filter((x) => x.category === 'carb' || x.category === 'fruit');
  const fats = pool.filter((x) => x.category === 'fat');
  const vegs = kind === 'main' ? pool.filter((x) => x.category === 'veg') : [];
  if (!proteins.length || !carbs.length) return [];

  const seed = opts.seed ?? 0;
  const rot = <T,>(arr: T[], k: number) => (arr.length ? arr.map((_, i) => arr[(i + k) % arr.length]) : arr);
  const candidates: MealOption[] = [];
  const P = rot(proteins, seed);
  const C = rot(carbs, seed * 2);
  for (let i = 0; i < P.length; i++) {
    for (let j = 0; j < C.length; j++) {
      const p = P[i];
      const c = C[j];
      const fat = fats.length ? fats[(i + j + seed) % fats.length] : undefined;
      const veg = vegs.length ? vegs[(i * 3 + j + seed) % vegs.length] : undefined;
      const ids = [p.id, c.id, fat?.id, veg?.id].filter(Boolean) as string[];
      if (violatesPairs(ids, prefs.blockedPairs)) continue;
      const items = portion(target, p, c, fat, veg);
      if (!items) continue;
      const totals = sumNutrients(items.map((x) => x.nutrients));
      candidates.push({
        id: `${kind}-${ids.join('+')}`,
        title: items.map((x) => x.name.split(' (')[0]).join(' + '),
        items,
        totals,
        error: relError(target, totals),
      });
    }
  }
  candidates.sort((a, b) => a.error - b.error);
  // diversidade: no máximo uma opção por proteína principal
  const out: MealOption[] = [];
  const usedProtein = new Set<string>();
  for (const c of candidates) {
    const pid = c.items[0].foodId;
    if (usedProtein.has(pid)) continue;
    usedProtein.add(pid);
    out.push(c);
    if (out.length >= max) break;
  }
  return out;
}
