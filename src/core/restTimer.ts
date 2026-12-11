/**
 * Cronômetro de descanso baseado em timestamp absoluto (Date.now()).
 * Não acumula "ticks": o tempo restante é sempre endAt − agora, então continua
 * correto se a tela bloquear, o app for para segundo plano ou o JS for pausado.
 */
export interface RestTimerState {
  id: string;
  durationMs: number;
  startedAt: number;
  endAt: number;
  /** pausado: guarda o restante */
  pausedRemainingMs?: number;
  /** já disparou o alerta de fim (vibração/piscar) */
  signaled: boolean;
}

export function startTimer(durationSec: number, now: number): RestTimerState {
  const durationMs = Math.max(1, Math.round(durationSec)) * 1000;
  return { id: `t${now}`, durationMs, startedAt: now, endAt: now + durationMs, signaled: false };
}

export function remainingMs(t: RestTimerState, now: number): number {
  if (t.pausedRemainingMs != null) return t.pausedRemainingMs;
  return Math.max(0, t.endAt - now);
}

export const isDone = (t: RestTimerState, now: number) => t.pausedRemainingMs == null && now >= t.endAt;

export const progress = (t: RestTimerState, now: number) => 1 - remainingMs(t, now) / t.durationMs;

export function pause(t: RestTimerState, now: number): RestTimerState {
  if (t.pausedRemainingMs != null || isDone(t, now)) return t;
  return { ...t, pausedRemainingMs: remainingMs(t, now) };
}

export function resume(t: RestTimerState, now: number): RestTimerState {
  if (t.pausedRemainingMs == null) return t;
  return { ...t, endAt: now + t.pausedRemainingMs, pausedRemainingMs: undefined };
}

export function addSeconds(t: RestTimerState, sec: number, now: number): RestTimerState {
  if (t.pausedRemainingMs != null) return { ...t, pausedRemainingMs: Math.max(0, t.pausedRemainingMs + sec * 1000), durationMs: t.durationMs + sec * 1000 };
  const endAt = Math.max(now, t.endAt + sec * 1000);
  return { ...t, endAt, durationMs: Math.max(1000, t.durationMs + sec * 1000), signaled: endAt > now ? false : t.signaled };
}

/** Deve disparar o alerta agora? (uma única vez por timer) */
export const shouldSignal = (t: RestTimerState, now: number) => isDone(t, now) && !t.signaled;

export const fmtClock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
