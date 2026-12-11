/**
 * Mascote: humor, sequências (streaks) e falas. 100% determinístico e offline.
 * O desenho fica em src/ui/pets; aqui só a lógica.
 */
import type { MacroTargets, Nutrients } from './types';

export type Species = 'axolotl' | 'snake' | 'dog' | 'pogona' | 'cat' | 'capybara' | 'turtle' | 'bunny';

export const SPECIES: { id: Species; name: string; defaultName: string; sound: string }[] = [
  { id: 'axolotl', name: 'Axolote', defaultName: 'Axel', sound: 'blub blub' },
  { id: 'snake', name: 'Cobra', defaultName: 'Sibila', sound: 'sssss' },
  { id: 'dog', name: 'Cachorro', defaultName: 'Bolota', sound: 'au au' },
  { id: 'pogona', name: 'Pogona', defaultName: 'Draco', sound: '*balança a cabeça*' },
  { id: 'cat', name: 'Gato', defaultName: 'Mingau', sound: 'miau' },
  { id: 'capybara', name: 'Capivara', defaultName: 'Capi', sound: '*relaxa na água*' },
  { id: 'turtle', name: 'Tartaruga', defaultName: 'Tuga', sound: '*passinho lento*' },
  { id: 'bunny', name: 'Coelho', defaultName: 'Pipoca', sound: '*mexe o nariz*' },
];

export type Mood = 'celebrating' | 'happy' | 'neutral' | 'hungry' | 'thirsty' | 'zen' | 'sleepy' | 'worried';

export const MOOD_LABEL: Record<Mood, string> = {
  celebrating: 'Comemorando',
  happy: 'Feliz',
  neutral: 'De boa',
  hungry: 'Com fome',
  thirsty: 'Com sede',
  zen: 'Em jejum, focado',
  sleepy: 'Com sono',
  worried: 'Preocupado',
};

/** Meta de água: 35 ml/kg + 500 ml em dia de treino/cardio */
export const waterTargetMl = (weightKg: number, activeDay: boolean) => Math.round((weightKg * 35 + (activeDay ? 500 : 0)) / 50) * 50;

export interface MoodInput {
  now: Date;
  eaten: Nutrients;
  target: MacroTargets;
  waterMl: number;
  waterTargetMl: number;
  fastingState: 'eating' | 'fasting' | 'off';
  /** fração do dia alimentar já decorrida (0..1), para saber o "esperado até agora" */
  dayProgress: number;
  loggedToday: boolean;
}

export interface MoodResult {
  mood: Mood;
  /** 0..100: barra de energia do bicho */
  energy: number;
  reasons: string[];
}

const pct = (a: number, b: number) => (b > 0 ? a / b : 0);

export function computeMood(i: MoodInput): MoodResult {
  const h = i.now.getHours();
  const kcalP = pct(i.eaten.kcal, i.target.kcal);
  const protP = pct(i.eaten.protein, i.target.proteinG);
  const waterP = pct(i.waterMl, i.waterTargetMl);
  const reasons: string[] = [];

  // energia: média ponderada de quão perto das metas estamos, limitada a 100
  // passar da meta de kcal reduz a pontuação (2× o excesso)
  const kcalScore = kcalP <= 1 ? kcalP : Math.max(0, 1 - (kcalP - 1) * 2);
  const energy = Math.round(100 * (0.4 * kcalScore + 0.3 * Math.min(protP, 1) + 0.3 * Math.min(waterP, 1)));

  const goalsMet = kcalP >= 0.9 && kcalP <= 1.1 && protP >= 0.9 && waterP >= 1;
  if (goalsMet) {
    reasons.push('Todas as metas do dia batidas');
    return { mood: 'celebrating', energy: 100, reasons };
  }
  if (kcalP > 1.15) {
    reasons.push('Passou um pouco das calorias de hoje');
    return { mood: 'worried', energy, reasons };
  }
  if (i.fastingState === 'fasting') {
    if (h >= 22 || h < 6) return { mood: 'sleepy', energy, reasons: ['Hora de descansar'] };
    reasons.push('Janela de jejum');
    return { mood: 'zen', energy, reasons };
  }
  if (h >= 22 || h < 6) return { mood: 'sleepy', energy, reasons: ['Hora de descansar'] };
  if (h >= 11 && waterP < i.dayProgress * 0.5) {
    reasons.push('Água abaixo do esperado para o horário');
    return { mood: 'thirsty', energy, reasons };
  }
  if (i.dayProgress > 0.35 && kcalP < i.dayProgress * 0.4) {
    reasons.push('Comeu pouco até agora');
    return { mood: 'hungry', energy, reasons };
  }
  if (protP >= i.dayProgress * 0.8 && i.loggedToday) {
    reasons.push('Dia no caminho certo');
    return { mood: 'happy', energy, reasons };
  }
  return { mood: 'neutral', energy, reasons };
}

/* ---------------- Sequências ---------------- */

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/**
 * Dias seguidos com registro. Se hoje ainda não tem registro, a sequência
 * de ontem continua valendo (não "quebra" no meio do dia).
 */
export function streak(loggedDays: Set<string>, today: Date): number {
  let d = loggedDays.has(dateKey(today)) ? today : addDays(today, -1);
  let n = 0;
  while (loggedDays.has(dateKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 180, 365];
export const isMilestone = (n: number) => STREAK_MILESTONES.includes(n);

/* ---------------- Reação a uma refeição registrada ---------------- */

export type MealReaction = 'great_protein' | 'balanced' | 'light' | 'heavy' | 'low_protein';

export function reactToMeal(meal: Nutrients, slot?: MacroTargets): MealReaction {
  if (!slot) return meal.protein >= 25 ? 'great_protein' : 'balanced';
  const k = pct(meal.kcal, slot.kcal);
  const p = pct(meal.protein, slot.proteinG);
  if (k > 1.4) return 'heavy';
  if (p >= 0.9 && k <= 1.2) return 'great_protein';
  if (p < 0.5 && k > 0.6) return 'low_protein';
  if (k < 0.5) return 'light';
  return 'balanced';
}

/* ---------------- Falas ---------------- */

export const PHRASES: Record<Mood | MealReaction | 'tap' | 'water' | 'streak' | 'workout', string[]> = {
  celebrating: [
    'Metas batidas! Hoje você mandou muito bem! 🎉',
    'Dia perfeito! Estou orgulhoso de você!',
    'Calorias, proteína e água no alvo. Que dupla a gente forma!',
    'Isso é consistência! Vamos repetir amanhã?',
    'Dancinha da vitória liberada! 💃',
    'Se existisse medalha de ouro para hábitos, era sua.',
    'Você fechou o dia redondinho. Pode relaxar!',
    'Hoje foi daqueles dias que constroem resultado.',
  ],
  happy: [
    'Tá indo super bem hoje!',
    'Gostei do ritmo! Continua assim.',
    'Proteína em dia, corpo agradece!',
    'Que dia bom pra cuidar da gente, né?',
    'Seguindo o plano direitinho. Sou seu fã!',
    'Você tá no caminho certo, passo a passo.',
    'Eu fico feliz quando você se cuida!',
    'Mais um pouco e o dia fecha lindo.',
  ],
  neutral: [
    'Oi! Bora registrar a próxima refeição?',
    'Tô aqui de boa, te esperando.',
    'Lembrete gentil: o diário ajuda a gente a enxergar o dia.',
    'Que tal um copo de água agora?',
    'Sem pressa, um registro de cada vez.',
    'Me conta o que você comeu? Eu adoro saber!',
    'Pequenos hábitos, grandes resultados.',
    'Tô curioso pra saber o cardápio de hoje!',
  ],
  hungry: [
    'Barriguinha roncando… já comeu algo hoje?',
    'Acho que tá na hora de uma refeição!',
    'Comer pouco demais também atrapalha o resultado.',
    'Uma refeição com proteína agora cairia bem!',
    'Ei, não esquece de comer, tá?',
    'Seu corpo precisa de combustível pra render!',
    'Dá uma olhada nas sugestões de refeição, tem coisa boa lá.',
  ],
  thirsty: [
    'Tô ficando sequinho… bora beber água?',
    'Um copo de água agora e eu já fico feliz!',
    'Hidratação também é treino!',
    'Água ajuda até na fome. Bora um gole?',
    'Ei, cadê a garrafinha?',
    'Toca no copo ali embaixo pra registrar a água!',
  ],
  zen: [
    'Jejum em andamento. Respira fundo, você consegue!',
    'Modo foco ativado. Água, chá e café sem açúcar estão liberados.',
    'Cada minuto de jejum conta. Tô contigo!',
    'Tranquilidade… a janela alimentar já já abre.',
    'Se bater fome, água com gás ajuda!',
    'Jejum é disciplina, e disciplina você tem.',
    'Fica de olho no relógio: eu te aviso quando abrir a janela.',
  ],
  sleepy: [
    'Zzz… dormir bem também ajuda no resultado.',
    'Hora de descansar. Amanhã tem mais!',
    'Sono de qualidade = fome controlada. Boa noite!',
    '*bocejo* Já tá tarde, hein?',
    'Desliga a tela e vem dormir também.',
  ],
  worried: [
    'Passou um pouquinho hoje, e tudo bem! Amanhã a gente ajusta.',
    'Um dia não define nada. Consistência é o que conta.',
    'Sem culpa, tá? Bora caprichar na água e no sono.',
    'Fica tranquilo, a média da semana é o que importa.',
    'Que tal uma caminhada leve? Ajuda na digestão!',
    'Aconteceu, faz parte. Eu continuo do seu lado.',
  ],
  great_protein: [
    'Que refeição caprichada em proteína! 💪',
    'Isso sim é prato de quem quer resultado!',
    'Proteína no ponto. Seus músculos agradecem!',
    'Nota 10 nessa refeição!',
    'Hmm, isso parece delicioso e equilibrado!',
  ],
  balanced: [
    'Refeição registrada! Bem equilibrada.',
    'Anotado! Tá tudo indo bem.',
    'Boa escolha!',
    'Registrado com sucesso. Adoro quando você me conta!',
  ],
  light: [
    'Refeição leve registrada. Cuidado pra não ficar com fome depois!',
    'Anotado! Se der fome, tem lanche nas sugestões.',
    'Foi levinha essa, hein?',
  ],
  heavy: [
    'Essa foi reforçada! Tudo bem, a gente equilibra nas próximas.',
    'Refeição grande registrada. Nas próximas, mais leveza!',
    'Tá anotado! Bora caprichar na água agora.',
  ],
  low_protein: [
    'Anotado! Na próxima, tenta incluir mais proteína.',
    'Faltou um pouco de proteína aí. Ovo, frango ou iogurte ajudam!',
    'Registrado! Dica: proteína dá mais saciedade.',
  ],
  tap: [
    'Ei! Isso faz cócegas! 😆',
    'Oi, oi! Tô aqui!',
    'Você é meu humano favorito.',
    'Hehe, de novo!',
    'Me dá um petisco saudável?',
    'Tô torcendo por você hoje!',
    'Já bebeu água? Só conferindo 👀',
    'Bora treinar hoje?',
  ],
  water: [
    'Glub glub! Valeu pela água!',
    'Ahh, refrescante!',
    'Hidratação registrada! 💧',
    'Mais um copo pra conta!',
    'Assim eu fico brilhando!',
  ],
  streak: [
    '{n} dias seguidos! Você é incrível!',
    'Sequência de {n} dias! Não para não!',
    '{n} dias de foco. Isso vira hábito!',
  ],
  workout: [
    'Treino concluído! Agora é proteína e descanso.',
    'Que suor bonito! Mandou bem!',
    'Mais um treino pra conta. Orgulho!',
  ],
};

export const TIPS: string[] = [
  'Montar o prato começando pelos vegetais ajuda a comer com mais saciedade.',
  'Distribuir a proteína ao longo do dia favorece a manutenção de massa magra.',
  'Pesar os alimentos por alguns dias treina o olho para estimar porções.',
  'Arroz e feijão juntos formam uma proteína vegetal mais completa.',
  'Sono ruim aumenta a fome no dia seguinte. Tente dormir 7–9 h.',
  'Água antes das refeições pode ajudar a controlar o apetite.',
  'Prefira frutas inteiras a sucos: as fibras aumentam a saciedade.',
  'Cozinhar em lote no domingo facilita seguir o plano na semana.',
  'Óleo conta caloria: 1 colher de sopa de azeite tem cerca de 120 kcal.',
  'Progresso não é linear: olhe a média semanal do peso, não o dia a dia.',
  'Medir cintura a cada 2 semanas mostra progresso que a balança esconde.',
  'Descanso entre séries bem cronometrado deixa o treino mais eficiente.',
  'Treino de força ajuda a preservar músculos durante o emagrecimento.',
  'Durante o jejum, água, chá e café sem açúcar estão liberados.',
  'Leia o rótulo: a porção da embalagem nem sempre é o que você come.',
];

/** Escolha determinística de frase (mesmo seed → mesma frase) */
export function pickPhrase(key: keyof typeof PHRASES, seed: number, vars: Record<string, string | number> = {}): string {
  const list = PHRASES[key];
  const s = list[Math.abs(Math.floor(seed)) % list.length];
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

export const dailyTip = (date: Date) => TIPS[Math.floor(date.getTime() / 86400000) % TIPS.length];
