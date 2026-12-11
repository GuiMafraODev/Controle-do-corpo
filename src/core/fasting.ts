import type { FastingConfig, FastingProtocol, MacroTargets, MealKind, MealSlot } from './types';

export const FASTING_HOURS: Record<FastingProtocol, { fast: number; eat: number }> = {
  none: { fast: 0, eat: 24 },
  '14:10': { fast: 14, eat: 10 },
  '16:8': { fast: 16, eat: 8 },
  '18:6': { fast: 18, eat: 6 },
  '20:4': { fast: 20, eat: 4 },
};

export const fmtTime = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** "07:30" → 450 */
export const parseTime = (s: string): number | undefined => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return undefined;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return undefined;
  return h * 60 + mi;
};

function labelFor(timeMin: number, index: number, count: number): { label: string; kind: MealKind } {
  const t = ((timeMin % 1440) + 1440) % 1440;
  if (t < 10 * 60 + 30) return { label: index === 0 && count > 1 ? 'Café da manhã' : 'Lanche da manhã', kind: 'breakfast' };
  if (t < 15 * 60) return { label: 'Almoço', kind: 'main' };
  if (t < 18 * 60 + 30) return { label: 'Lanche da tarde', kind: 'snack' };
  return { label: 'Jantar', kind: 'main' };
}

/**
 * Pesos de distribuição: refeições principais recebem mais.
 * Ex.: 3 refeições → ~30/40/30 dependendo dos rótulos.
 */
const KIND_WEIGHT: Record<MealKind, number> = { breakfast: 1, main: 1.4, snack: 0.6 };

/**
 * Divide calorias e macros apenas dentro da janela alimentar.
 * Sem jejum: janela padrão de 07:00 às 21:00.
 */
export function buildMealSlots(cfg: FastingConfig, day: MacroTargets): MealSlot[] {
  const { eat } = FASTING_HOURS[cfg.protocol];
  const start = cfg.protocol === 'none' ? (cfg.windowStartMin ?? 420) : cfg.windowStartMin;
  const windowMin = cfg.protocol === 'none' ? 14 * 60 : eat * 60;
  const n = Math.max(1, Math.min(6, Math.round(cfg.mealsCount)));
  // primeira refeição no início da janela, última no fim
  const gap = n === 1 ? 0 : windowMin / (n - 1);
  const raw = Array.from({ length: n }, (_, i) => {
    const timeMin = start + gap * i;
    return { timeMin, ...labelFor(timeMin, i, n) };
  });
  // evita dois "Almoço" seguidos: o mais leve vira lanche
  for (let i = 1; i < raw.length; i++) {
    if (raw[i].label === raw[i - 1].label) {
      raw[i - 1] = { ...raw[i - 1], label: raw[i - 1].kind === 'main' ? 'Lanche' : raw[i - 1].label, kind: 'snack' };
    }
  }
  const weights = raw.map((r) => KIND_WEIGHT[r.kind]);
  const total = weights.reduce((a, b) => a + b, 0);
  let usedK = 0, usedP = 0, usedC = 0, usedF = 0;
  return raw.map((r, i) => {
    const share = weights[i] / total;
    const last = i === raw.length - 1;
    // a última refeição recebe o resto para a soma bater exatamente com a meta
    const kcal = last ? day.kcal - usedK : Math.round(day.kcal * share);
    const proteinG = last ? day.proteinG - usedP : Math.round(day.proteinG * share);
    const carbsG = last ? day.carbsG - usedC : Math.round(day.carbsG * share);
    const fatG = last ? day.fatG - usedF : Math.round(day.fatG * share);
    usedK += kcal; usedP += proteinG; usedC += carbsG; usedF += fatG;
    return {
      id: `slot-${i}`,
      label: `${r.label} · ${fmtTime(r.timeMin)}`,
      kind: r.kind,
      timeMin: Math.round(r.timeMin) % 1440,
      share,
      targets: { kcal, proteinG, carbsG, fatG },
    };
  });
}

export interface FastingStatus {
  state: 'eating' | 'fasting' | 'off';
  /** ms até a mudança de estado */
  msToChange: number;
  /** 0..1 progresso da fase atual */
  progress: number;
  windowStart: string;
  windowEnd: string;
}

/** Status do jejum agora, baseado no relógio (não depende de timer rodando) */
export function fastingStatus(cfg: FastingConfig, now: Date): FastingStatus {
  const { eat, fast } = FASTING_HOURS[cfg.protocol];
  const ws = cfg.windowStartMin;
  const we = ws + eat * 60;
  if (cfg.protocol === 'none') return { state: 'off', msToChange: 0, progress: 0, windowStart: fmtTime(ws), windowEnd: fmtTime(we) };
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  // minutos desde o início da janela, normalizado em [0, 1440)
  const since = (((nowMin - ws) % 1440) + 1440) % 1440;
  if (since < eat * 60) {
    return { state: 'eating', msToChange: (eat * 60 - since) * 60000, progress: since / (eat * 60), windowStart: fmtTime(ws), windowEnd: fmtTime(we) };
  }
  const intoFast = since - eat * 60;
  return { state: 'fasting', msToChange: (fast * 60 - intoFast) * 60000, progress: intoFast / (fast * 60), windowStart: fmtTime(ws), windowEnd: fmtTime(we) };
}

export const fmtDuration = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};
