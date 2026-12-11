import { useEffect, useMemo, useState } from 'react';
import { dayTotals } from '../../core/diary';
import { fastingStatus } from '../../core/fasting';
import { computeMood, dateKey, streak, waterTargetMl, type MoodResult } from '../../core/pet';
import { useDayType, usePlan } from '../../data/selectors';
import { useApp } from '../../data/store';

/** Relógio que atualiza a cada `ms` */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Junta dados salvos e regras do núcleo para obter o estado do mascote */
export function usePetState(now: Date) {
  const diary = useApp((s) => s.diary);
  const water = useApp((s) => s.water);
  const fasting = useApp((s) => s.fasting);
  const weightKg = useApp((s) => s.profile.weightKg);
  const dayType = useDayType(now);
  const { plan } = usePlan();
  const today = dateKey(now);
  const minuteKey = Math.floor(now.getTime() / 60000);

  return useMemo(() => {
    const target = plan?.targets[dayType] ?? { kcal: 2000, proteinG: 120, carbsG: 220, fatG: 65 };
    const eaten = dayTotals(diary, today);
    const wTarget = waterTargetMl(weightKg, dayType !== 'rest');
    const fs = fastingStatus(fasting, now);
    // progresso do "dia alimentar": dentro da janela (jejum) ou entre 07h e 22h
    const nowMin = now.getHours() * 60 + now.getMinutes();
    let dayProgress: number;
    if (fasting.protocol === 'none') dayProgress = Math.min(1, Math.max(0, (nowMin - 420) / (15 * 60)));
    else dayProgress = fs.state === 'eating' ? fs.progress : nowMin < fasting.windowStartMin ? 0 : 1;
    const mood: MoodResult = computeMood({
      now,
      eaten,
      target,
      waterMl: water[today] ?? 0,
      waterTargetMl: wTarget,
      fastingState: fs.state,
      dayProgress,
      loggedToday: diary.some((e) => e.date === today),
    });
    const days = new Set(diary.map((e) => e.date));
    return { mood, target, eaten, waterTarget: wTarget, water: water[today] ?? 0, fasting: fs, streak: streak(days, now), dayType, today };
    // recalcula a cada minuto (não a cada segundo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diary, water, fasting, weightKg, dayType, plan, today, minuteKey]);
}
