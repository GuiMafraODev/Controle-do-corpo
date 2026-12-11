import { matchFood, nutrientsFor, sumNutrients } from './foods';
import type { DiaryEntry, DiaryItem, Food, Nutrients } from './types';

export function makeItem(name: string, grams: number, per100: Nutrients, extra: Partial<DiaryItem> = {}): DiaryItem {
  return { name, grams, per100, manual: false, nutrients: nutrientsFor(per100, grams), ...extra };
}

/** Recalcula um item quando o usuário muda as gramas (se não estiver em modo manual) */
export function withGrams(item: DiaryItem, grams: number): DiaryItem {
  if (item.manual) {
    // em modo manual, escala proporcionalmente os valores digitados
    const k = item.grams > 0 ? grams / item.grams : 1;
    const n = item.nutrients;
    return { ...item, grams, nutrients: { kcal: Math.round(n.kcal * k), protein: r1(n.protein * k), carbs: r1(n.carbs * k), fat: r1(n.fat * k) } };
  }
  return { ...item, grams, nutrients: nutrientsFor(item.per100, grams) };
}

/** Edição manual de um macro: marca o item como manual */
export function withNutrient(item: DiaryItem, key: keyof Nutrients, value: number): DiaryItem {
  return { ...item, manual: true, nutrients: { ...item.nutrients, [key]: value } };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export const entryTotals = (e: Pick<DiaryEntry, 'items'>) => sumNutrients(e.items.map((i) => i.nutrients));

export function dayTotals(entries: DiaryEntry[], date: string): Nutrients {
  return sumNutrients(entries.filter((e) => e.date === date).flatMap((e) => e.items.map((i) => i.nutrients)));
}

/* ---------- Open Food Facts → item (parser puro) ---------- */

export interface OffProduct {
  code: string;
  name: string;
  brand?: string;
  per100: Nutrients;
  servingG?: number;
}

/** Converte a resposta JSON da API do Open Food Facts. Lança erro se faltar dado essencial. */
export function parseOffResponse(code: string, json: unknown): OffProduct {
  const j = json as { status?: number; product?: Record<string, unknown> };
  if (!j || j.status === 0 || !j.product) throw new Error('Produto não encontrado na base Open Food Facts');
  const p = j.product as Record<string, unknown> & { nutriments?: Record<string, unknown> };
  const n = p.nutriments ?? {};
  const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(',', '.')) : NaN);
  let kcal = num(n['energy-kcal_100g']);
  if (!Number.isFinite(kcal)) {
    const kj = num(n['energy-kj_100g'] ?? n['energy_100g']);
    kcal = Number.isFinite(kj) ? kj / 4.184 : NaN;
  }
  const protein = num(n['proteins_100g']);
  const carbs = num(n['carbohydrates_100g']);
  const fat = num(n['fat_100g']);
  if (![kcal, protein, carbs, fat].some(Number.isFinite)) throw new Error('Produto sem tabela nutricional cadastrada');
  const name = String(p.product_name_pt || p.product_name || p.generic_name || `Produto ${code}`);
  const serving = num(p.serving_quantity);
  return {
    code,
    name,
    brand: typeof p.brands === 'string' ? p.brands.split(',')[0] : undefined,
    per100: {
      kcal: Math.round(Number.isFinite(kcal) ? kcal : 0),
      protein: r1(Number.isFinite(protein) ? protein : 0),
      carbs: r1(Number.isFinite(carbs) ? carbs : 0),
      fat: r1(Number.isFinite(fat) ? fat : 0),
    },
    servingG: Number.isFinite(serving) && serving > 0 ? serving : undefined,
  };
}

/** Extrai um código de produto (EAN/UPC) de um QR code ou texto lido */
export function extractProductCode(raw: string): string | undefined {
  const t = raw.trim();
  if (/^\d{8,14}$/.test(t)) return t;
  // URLs de GS1 Digital Link: .../01/07891234567895
  const gs1 = /\/01\/(\d{8,14})/.exec(t);
  if (gs1) return gs1[1].replace(/^0+(?=\d{8,13}$)/, '');
  const any = /(\d{8,14})/.exec(t);
  return any?.[1];
}

/* ---------- Resposta da IA → itens revisáveis (normalização pura) ---------- */

export interface AiFoodGuess {
  name: string;
  grams: number;
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  confidence?: number;
}

/**
 * Converte palpites da IA em itens do diário. Quando o alimento existe na base local,
 * usa os valores da base (mais confiáveis); senão, deriva por 100 g do que a IA estimou.
 */
export function aiGuessesToItems(guesses: AiFoodGuess[], foods?: Food[]): DiaryItem[] {
  return guesses
    .filter((g) => g && typeof g.name === 'string' && Number(g.grams) > 0)
    .slice(0, 15)
    .map((g) => {
      const grams = Math.min(2000, Math.round(Number(g.grams)));
      const local = matchFood(g.name, foods);
      if (local) return makeItem(local.name, grams, local.per100, { foodId: local.id });
      const k = 100 / grams;
      const per100: Nutrients = {
        kcal: Math.round((Number(g.kcal) || 0) * k),
        protein: r1((Number(g.protein) || 0) * k),
        carbs: r1((Number(g.carbs) || 0) * k),
        fat: r1((Number(g.fat) || 0) * k),
      };
      return makeItem(g.name, grams, per100);
    });
}
