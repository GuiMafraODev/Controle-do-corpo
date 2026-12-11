import type { Food, FoodCategory, Nutrients } from './types';

/**
 * Base nutricional local (offline). Valores aproximados por 100 g no estado consumido,
 * baseados em médias das tabelas TACO (Unicamp) e USDA. Revise/complete conforme sua necessidade.
 * yieldFactor = peso pronto / peso cru (para converter porção pronta → peso de compra).
 */
const f = (
  id: string,
  name: string,
  category: FoodCategory,
  section: Food['section'],
  per100: [number, number, number, number],
  opts: Partial<Omit<Food, 'id' | 'name' | 'category' | 'section' | 'per100'>> = {},
): Food => ({
  id,
  name,
  category,
  section,
  per100: { kcal: per100[0], protein: per100[1], carbs: per100[2], fat: per100[3] },
  yieldFactor: 1,
  meals: ['main'],
  minG: 20,
  maxG: 400,
  ...opts,
});

export const FOODS: Food[] = [
  // Proteínas
  f('frango-peito', 'Peito de frango grelhado', 'protein', 'Açougue e peixaria', [159, 32, 0, 2.5], { yieldFactor: 0.7, preparedLabel: 'grelhado', minG: 60, maxG: 300 }),
  f('patinho', 'Patinho grelhado', 'protein', 'Açougue e peixaria', [219, 35.9, 0, 7.3], { yieldFactor: 0.65, preparedLabel: 'grelhado', minG: 60, maxG: 300 }),
  f('carne-moida', 'Carne moída (patinho) refogada', 'protein', 'Açougue e peixaria', [212, 26.7, 0, 11], { yieldFactor: 0.7, preparedLabel: 'refogada', minG: 60, maxG: 300 }),
  f('tilapia', 'Filé de tilápia grelhado', 'protein', 'Açougue e peixaria', [128, 26, 0, 2.7], { yieldFactor: 0.75, preparedLabel: 'grelhado', minG: 80, maxG: 350 }),
  f('lombo-suino', 'Lombo suíno assado', 'protein', 'Açougue e peixaria', [210, 32, 0, 8.8], { yieldFactor: 0.7, preparedLabel: 'assado', minG: 60, maxG: 300 }),
  f('atum-agua', 'Atum em água (lata)', 'protein', 'Mercearia', [116, 26, 0, 1], { meals: ['main', 'snack'], minG: 40, maxG: 200, unit: { name: 'lata (120 g drenado)', grams: 120 } }),
  f('ovo', 'Ovo inteiro cozido', 'protein', 'Laticínios e ovos', [146, 13.3, 0.6, 9.5], { meals: ['breakfast', 'main', 'snack'], unit: { name: 'unidade', grams: 50 }, minG: 50, maxG: 250 }),
  f('clara', 'Clara de ovo', 'protein', 'Laticínios e ovos', [52, 11, 0.7, 0.2], { meals: ['breakfast', 'snack'], unit: { name: 'clara', grams: 33 }, minG: 33, maxG: 165 }),
  f('whey', 'Whey protein', 'protein', 'Suplementos', [400, 80, 8, 6], { meals: ['breakfast', 'snack'], minG: 15, maxG: 60, unit: { name: 'scoop', grams: 30 } }),
  f('iogurte-natural', 'Iogurte natural', 'dairy', 'Laticínios e ovos', [51, 4.1, 1.9, 3], { meals: ['breakfast', 'snack'], minG: 100, maxG: 340, unit: { name: 'pote 170 g', grams: 170 } }),
  f('cottage', 'Queijo cottage', 'dairy', 'Laticínios e ovos', [98, 11, 3.4, 4.3], { meals: ['breakfast', 'snack'], minG: 30, maxG: 200 }),
  f('queijo-minas', 'Queijo minas frescal', 'dairy', 'Laticínios e ovos', [264, 17.4, 3.2, 20.2], { meals: ['breakfast', 'snack'], minG: 20, maxG: 100 }),
  f('leite-desnatado', 'Leite desnatado', 'dairy', 'Laticínios e ovos', [35, 3.4, 5, 0.1], { meals: ['breakfast', 'snack'], minG: 100, maxG: 400 }),

  // Carboidratos
  f('arroz-branco', 'Arroz branco cozido', 'carb', 'Mercearia', [128, 2.5, 28.1, 0.2], { yieldFactor: 2.5, preparedLabel: 'cozido', minG: 50, maxG: 400 }),
  f('arroz-integral', 'Arroz integral cozido', 'carb', 'Mercearia', [124, 2.6, 25.8, 1], { yieldFactor: 2.4, preparedLabel: 'cozido', minG: 50, maxG: 400 }),
  f('macarrao', 'Macarrão cozido', 'carb', 'Mercearia', [158, 5.8, 30.9, 0.9], { yieldFactor: 2.3, preparedLabel: 'cozido', minG: 50, maxG: 400 }),
  f('batata-doce', 'Batata-doce cozida', 'carb', 'Hortifrúti', [77, 0.6, 18.4, 0.1], { yieldFactor: 0.95, preparedLabel: 'cozida', minG: 60, maxG: 500 }),
  f('batata', 'Batata inglesa cozida', 'carb', 'Hortifrúti', [52, 1.2, 11.9, 0], { yieldFactor: 0.95, preparedLabel: 'cozida', minG: 60, maxG: 500 }),
  f('mandioca', 'Mandioca cozida', 'carb', 'Hortifrúti', [125, 0.6, 30.1, 0.3], { yieldFactor: 0.95, preparedLabel: 'cozida', minG: 50, maxG: 400 }),
  f('feijao', 'Feijão carioca cozido', 'carb', 'Mercearia', [76, 4.8, 13.6, 0.5], { yieldFactor: 2.4, preparedLabel: 'cozido', minG: 50, maxG: 250 }),
  f('lentilha', 'Lentilha cozida', 'carb', 'Mercearia', [93, 6.3, 16.3, 0.5], { yieldFactor: 2.5, preparedLabel: 'cozida', minG: 50, maxG: 250 }),
  f('quinoa', 'Quinoa cozida', 'carb', 'Mercearia', [120, 4.4, 21.3, 1.9], { yieldFactor: 2.7, preparedLabel: 'cozida', minG: 50, maxG: 300 }),
  f('cuscuz', 'Cuscuz de milho', 'carb', 'Mercearia', [113, 2.2, 25.3, 0.7], { yieldFactor: 2, preparedLabel: 'cozido', meals: ['breakfast', 'main'], minG: 60, maxG: 300 }),
  f('aveia', 'Aveia em flocos', 'carb', 'Mercearia', [394, 13.9, 66.6, 8.5], { meals: ['breakfast', 'snack'], minG: 15, maxG: 100 }),
  f('pao-frances', 'Pão francês', 'carb', 'Padaria', [300, 8, 58.6, 3.1], { meals: ['breakfast', 'snack'], unit: { name: 'unidade', grams: 50 }, minG: 25, maxG: 150 }),
  f('pao-integral', 'Pão de forma integral', 'carb', 'Padaria', [253, 9.4, 49.9, 3.7], { meals: ['breakfast', 'snack'], unit: { name: 'fatia', grams: 25 }, minG: 25, maxG: 125 }),
  f('tapioca', 'Tapioca (goma hidratada)', 'carb', 'Mercearia', [240, 0, 60, 0], { meals: ['breakfast', 'snack'], minG: 30, maxG: 150 }),
  f('banana', 'Banana prata', 'fruit', 'Hortifrúti', [98, 1.3, 26, 0.1], { meals: ['breakfast', 'snack'], unit: { name: 'unidade', grams: 70 }, minG: 50, maxG: 250 }),
  f('maca', 'Maçã', 'fruit', 'Hortifrúti', [56, 0.3, 15.2, 0], { meals: ['breakfast', 'snack'], unit: { name: 'unidade', grams: 130 }, minG: 80, maxG: 300 }),
  f('mamao', 'Mamão papaia', 'fruit', 'Hortifrúti', [40, 0.5, 10.4, 0.1], { meals: ['breakfast', 'snack'], minG: 100, maxG: 350 }),

  // Legumes e verduras
  f('brocolis', 'Brócolis cozido', 'veg', 'Hortifrúti', [25, 2.1, 4.4, 0.5], { minG: 50, maxG: 250 }),
  f('alface', 'Alface', 'veg', 'Hortifrúti', [11, 1.3, 1.7, 0.2], { minG: 30, maxG: 150 }),
  f('tomate', 'Tomate', 'veg', 'Hortifrúti', [15, 1.1, 3.1, 0.2], { minG: 50, maxG: 200 }),
  f('cenoura', 'Cenoura', 'veg', 'Hortifrúti', [34, 1.3, 7.7, 0.2], { minG: 30, maxG: 200 }),
  f('abobrinha', 'Abobrinha refogada', 'veg', 'Hortifrúti', [15, 1.1, 3, 0.2], { minG: 50, maxG: 250 }),
  f('vagem', 'Vagem cozida', 'veg', 'Hortifrúti', [25, 1.6, 5.4, 0.2], { minG: 50, maxG: 200 }),
  f('pepino', 'Pepino', 'veg', 'Hortifrúti', [10, 0.9, 2, 0], { minG: 50, maxG: 200 }),
  f('repolho', 'Repolho', 'veg', 'Hortifrúti', [17, 0.9, 3.9, 0.1], { minG: 50, maxG: 200 }),

  // Gorduras
  f('azeite', 'Azeite de oliva', 'fat', 'Mercearia', [884, 0, 0, 100], { minG: 3, maxG: 30 }),
  f('pasta-amendoim', 'Pasta de amendoim', 'fat', 'Mercearia', [588, 25, 20, 50], { meals: ['breakfast', 'snack'], minG: 10, maxG: 40 }),
  f('abacate', 'Abacate', 'fat', 'Hortifrúti', [96, 1.2, 6, 8.4], { meals: ['breakfast', 'main', 'snack'], minG: 30, maxG: 200 }),
  f('castanha-para', 'Castanha-do-pará', 'fat', 'Mercearia', [643, 14.5, 15.1, 63.5], { meals: ['breakfast', 'snack'], minG: 5, maxG: 30 }),
  f('amendoas', 'Amêndoas', 'fat', 'Mercearia', [581, 18.6, 29.5, 47.3], { meals: ['breakfast', 'snack'], minG: 10, maxG: 40 }),
  f('chia', 'Semente de chia', 'fat', 'Mercearia', [486, 17, 42, 31], { meals: ['breakfast', 'snack'], minG: 5, maxG: 30 }),
  f('manteiga', 'Manteiga', 'fat', 'Laticínios e ovos', [726, 0.4, 0, 82.4], { meals: ['breakfast'], minG: 3, maxG: 20 }),
];

export const FOODS_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((x) => [x.id, x]));

export const CATEGORY_LABEL: Record<FoodCategory, string> = {
  protein: 'Proteínas',
  dairy: 'Laticínios',
  carb: 'Carboidratos',
  fruit: 'Frutas',
  veg: 'Legumes e verduras',
  fat: 'Gorduras',
};

/** Nutrientes de uma porção em gramas a partir dos valores por 100 g */
export function nutrientsFor(per100: Nutrients, grams: number): Nutrients {
  const k = grams / 100;
  return {
    kcal: Math.round(per100.kcal * k),
    protein: Math.round(per100.protein * k * 10) / 10,
    carbs: Math.round(per100.carbs * k * 10) / 10,
    fat: Math.round(per100.fat * k * 10) / 10,
  };
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  const t = list.reduce(
    (a, n) => ({ kcal: a.kcal + n.kcal, protein: a.protein + n.protein, carbs: a.carbs + n.carbs, fat: a.fat + n.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return { kcal: Math.round(t.kcal), protein: Math.round(t.protein * 10) / 10, carbs: Math.round(t.carbs * 10) / 10, fat: Math.round(t.fat * 10) / 10 };
}

/** Gramas compradas (crua/peso de mercado) a partir do peso pronto */
export const toPurchaseGrams = (food: Pick<Food, 'yieldFactor'>, preparedG: number) => preparedG / (food.yieldFactor || 1);

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Procura na base local o alimento mais parecido com um nome livre (ex.: vindo da IA).
 * Retorna undefined se a similaridade for baixa. Puramente determinístico.
 */
const STOP = new Set(['de', 'do', 'da', 'com', 'em', 'sem', 'cozido', 'cozida', 'grelhado', 'grelhada', 'assado', 'assada', 'refogado', 'refogada', 'inteiro', 'natural', 'lata', 'agua']);
/** Preparos que mudam muito a composição: não casar com a versão "simples" */
const HEAVY_PREP = ['frit', 'empanad', 'milanesa', 'parmegian'];

export function matchFood(name: string, foods: Food[] = FOODS): Food | undefined {
  const qAll = norm(name);
  const q = qAll.split(' ').filter((w) => w.length > 2 && !STOP.has(w));
  if (!q.length) return undefined;
  const heavy = HEAVY_PREP.some((h) => qAll.includes(h));
  let best: { food: Food; score: number } | undefined;
  for (const food of foods) {
    const fname = norm(food.name);
    if (heavy && !HEAVY_PREP.some((h) => fname.includes(h))) continue;
    const words = fname.split(' ').filter((w) => w.length > 2 && !STOP.has(w));
    const same = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
    const hits = q.filter((w) => words.some((fw) => same(w, fw))).length;
    if (!hits) continue;
    const precision = hits / q.length;
    const recall = hits / words.length;
    const score = (2 * precision * recall) / (precision + recall);
    if (score >= 0.5 && (!best || score > best.score)) best = { food, score };
  }
  return best?.food;
}

export const searchFoods = (query: string, foods: Food[] = FOODS) => {
  const q = norm(query);
  if (!q) return foods;
  return foods.filter((x) => norm(x.name).includes(q));
};
