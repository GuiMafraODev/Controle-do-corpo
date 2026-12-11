export type WorkoutGoal = 'fat_loss' | 'hypertrophy' | 'strength' | 'endurance';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'gym' | 'dumbbells' | 'bodyweight';
export type Pattern = 'squat' | 'hinge' | 'push' | 'pull' | 'lunge' | 'core' | 'press' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  pattern: Pattern;
  muscles: string;
  equipment: Equipment[];
  minLevel: Level;
  /** exercício medido em tempo (prancha, polichinelo) */
  timed?: boolean;
  compound: boolean;
  cues: string[];
}

const LV: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export const youtubeUrl = (ex: Pick<Exercise, 'name'>) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} execução correta`)}`;

const e = (
  id: string, name: string, pattern: Pattern, muscles: string, equipment: Equipment[], minLevel: Level, compound: boolean, cues: string[], timed = false,
): Exercise => ({ id, name, pattern, muscles, equipment, minLevel, compound, cues, timed });

export const EXERCISES: Exercise[] = [
  e('agachamento-livre', 'Agachamento livre com barra', 'squat', 'Quadríceps, glúteos', ['gym'], 'intermediate', true, ['Pés na largura dos ombros', 'Joelhos acompanham a ponta dos pés', 'Desça até a coxa ficar paralela ao chão']),
  e('leg-press', 'Leg press 45°', 'squat', 'Quadríceps, glúteos', ['gym'], 'beginner', true, ['Lombar sempre apoiada', 'Não trave os joelhos no topo']),
  e('goblet', 'Agachamento goblet', 'squat', 'Quadríceps, glúteos', ['dumbbells', 'gym'], 'beginner', true, ['Halter junto ao peito', 'Tronco ereto', 'Cotovelos entre os joelhos no fundo']),
  e('agachamento-livre-pc', 'Agachamento com peso corporal', 'squat', 'Quadríceps, glúteos', ['bodyweight', 'dumbbells', 'gym'], 'beginner', true, ['Braços à frente para equilibrar', 'Quadril vai para trás e para baixo']),
  e('terra-romeno', 'Levantamento terra romeno', 'hinge', 'Posteriores, glúteos', ['gym', 'dumbbells'], 'intermediate', true, ['Coluna neutra', 'Quadril vai para trás', 'Peso perto das pernas']),
  e('ponte-gluteo', 'Elevação pélvica (ponte)', 'hinge', 'Glúteos, posteriores', ['bodyweight', 'dumbbells', 'gym'], 'beginner', true, ['Calcanhares perto do quadril', 'Contraia o glúteo no topo por 1 s']),
  e('mesa-flexora', 'Mesa flexora', 'hinge', 'Posteriores de coxa', ['gym'], 'beginner', false, ['Quadril colado no banco', 'Desça devagar']),
  e('supino-reto', 'Supino reto com barra', 'push', 'Peitoral, tríceps', ['gym'], 'intermediate', true, ['Escápulas juntas', 'Barra desce até a linha do mamilo', 'Pés firmes no chão']),
  e('supino-halter', 'Supino com halteres', 'push', 'Peitoral, tríceps', ['dumbbells', 'gym'], 'beginner', true, ['Cotovelos a ~45° do tronco', 'Desça controlando']),
  e('flexao', 'Flexão de braço', 'push', 'Peitoral, tríceps, core', ['bodyweight', 'dumbbells', 'gym'], 'beginner', true, ['Corpo em linha reta', 'Iniciante: apoie os joelhos']),
  e('desenvolvimento', 'Desenvolvimento com halteres', 'press', 'Ombros, tríceps', ['dumbbells', 'gym'], 'beginner', true, ['Abdômen contraído', 'Não arqueie a lombar']),
  e('flexao-declinada', 'Flexão declinada (pés elevados)', 'press', 'Ombros, peitoral superior, tríceps', ['bodyweight'], 'intermediate', true, ['Pés apoiados em banco ou cadeira firme', 'Corpo em linha reta', 'Desça o peito controlando']),
  e('puxada-frente', 'Puxada frontal', 'pull', 'Dorsais, bíceps', ['gym'], 'beginner', true, ['Puxe a barra até o peito', 'Peito aberto, sem balançar']),
  e('barra-fixa', 'Barra fixa', 'pull', 'Dorsais, bíceps', ['gym', 'bodyweight'], 'advanced', true, ['Pegada pronada', 'Queixo acima da barra', 'Desça até estender os braços']),
  e('remada-curvada', 'Remada curvada com halter', 'pull', 'Dorsais, romboides', ['dumbbells', 'gym'], 'beginner', true, ['Tronco inclinado com coluna neutra', 'Puxe o cotovelo para trás']),
  e('remada-toalha', 'Remada invertida na mesa', 'pull', 'Dorsais, bíceps', ['bodyweight'], 'intermediate', true, ['Use uma mesa firme', 'Corpo reto, puxe o peito até a borda']),
  e('afundo', 'Afundo alternado', 'lunge', 'Quadríceps, glúteos', ['bodyweight', 'dumbbells', 'gym'], 'beginner', true, ['Passo longo', 'Joelho de trás quase toca o chão']),
  e('bulgaro', 'Agachamento búlgaro', 'lunge', 'Quadríceps, glúteos', ['dumbbells', 'gym', 'bodyweight'], 'intermediate', true, ['Pé de trás apoiado no banco', 'Tronco levemente inclinado']),
  e('prancha', 'Prancha abdominal', 'core', 'Core', ['bodyweight', 'dumbbells', 'gym'], 'beginner', false, ['Cotovelos sob os ombros', 'Glúteo contraído, sem afundar o quadril'], true),
  e('abdominal-bicicleta', 'Abdominal bicicleta', 'core', 'Abdômen, oblíquos', ['bodyweight', 'dumbbells', 'gym'], 'beginner', false, ['Lombar no chão', 'Cotovelo em direção ao joelho oposto']),
  e('polichinelo', 'Polichinelo', 'cardio', 'Corpo todo', ['bodyweight', 'dumbbells', 'gym'], 'beginner', false, ['Ritmo constante', 'Aterrisse na ponta dos pés'], true),
  e('burpee', 'Burpee', 'cardio', 'Corpo todo', ['bodyweight', 'dumbbells', 'gym'], 'intermediate', true, ['Mãos no chão, pés para trás', 'Volte e salte'], true),
  e('mountain-climber', 'Escalador (mountain climber)', 'cardio', 'Core, ombros', ['bodyweight', 'dumbbells', 'gym'], 'beginner', false, ['Posição de prancha alta', 'Alterne os joelhos rapidamente'], true),
];

export interface GoalScheme {
  sets: [number, number, number]; // por nível
  reps: string;
  repsAvg: number;
  seconds: number; // trabalho em exercícios por tempo
  restSec: number;
  includeCardio: boolean;
}

export const SCHEMES: Record<WorkoutGoal, GoalScheme> = {
  strength: { sets: [3, 4, 5], reps: '4–6', repsAvg: 5, seconds: 30, restSec: 150, includeCardio: false },
  hypertrophy: { sets: [3, 3, 4], reps: '8–12', repsAvg: 10, seconds: 40, restSec: 75, includeCardio: false },
  fat_loss: { sets: [2, 3, 3], reps: '12–15', repsAvg: 13, seconds: 40, restSec: 45, includeCardio: true },
  endurance: { sets: [2, 3, 3], reps: '15–20', repsAvg: 18, seconds: 45, restSec: 30, includeCardio: true },
};

export interface WorkoutItem {
  exercise: Exercise;
  sets: number;
  /** "8–12" ou "40 s" */
  target: string;
  restSec: number;
  estSec: number;
}

export interface Workout {
  title: string;
  warmupMin: number;
  items: WorkoutItem[];
  estMinutes: number;
}

const ORDER_A: Pattern[] = ['squat', 'push', 'hinge', 'pull', 'lunge', 'press', 'core', 'cardio'];
const ORDER_B: Pattern[] = ['hinge', 'pull', 'squat', 'push', 'press', 'lunge', 'cardio', 'core'];

/**
 * Monta um treino de corpo inteiro que cabe no tempo disponível.
 * variant alterna A/B e a escolha de exercícios dentro do padrão.
 */
export function generateWorkout(goal: WorkoutGoal, level: Level, minutes: number, equipment: Equipment, variant = 0): Workout {
  const scheme = SCHEMES[goal];
  const sets = scheme.sets[LV[level]];
  const warmupMin = minutes >= 30 ? 5 : 3;
  const budget = (minutes - warmupMin) * 60;
  const order = (variant % 2 === 0 ? ORDER_A : ORDER_B).filter((p) => p !== 'cardio' || scheme.includeCardio);
  const items: WorkoutItem[] = [];
  let used = 0;
  const repSec = goal === 'strength' ? 4 : 3;
  // até duas voltas pela lista de padrões se houver tempo
  for (let round = 0; round < 2; round++) {
    for (const pattern of order) {
      const options = EXERCISES.filter(
        (x) => x.pattern === pattern && x.equipment.includes(equipment) && LV[x.minLevel] <= LV[level] && !items.some((i) => i.exercise.id === x.id),
      );
      if (!options.length) continue;
      const ex = options[(variant + round) % options.length];
      const work = ex.timed ? scheme.seconds : scheme.repsAvg * repSec;
      const s = ex.compound ? sets : Math.max(2, sets - 1);
      const transition = 45;
      const estSec = s * work + (s - 1) * scheme.restSec + transition;
      if (used + estSec > budget) continue;
      used += estSec;
      items.push({ exercise: ex, sets: s, target: ex.timed ? `${scheme.seconds} s` : scheme.reps, restSec: scheme.restSec, estSec });
    }
    if (round === 0 && budget - used < 240) break;
  }
  const names: Record<WorkoutGoal, string> = { fat_loss: 'Emagrecimento', hypertrophy: 'Hipertrofia', strength: 'Força', endurance: 'Resistência' };
  return {
    title: `${names[goal]} · Treino ${variant % 2 === 0 ? 'A' : 'B'}`,
    warmupMin,
    items,
    estMinutes: Math.round(warmupMin + used / 60),
  };
}
