/** Estado temporário da sessão (não persistido): rascunho de revisão e falas do mascote */
import { create } from 'zustand';
import type { DiaryItem, DiarySource } from '../core/types';

interface SessionState {
  draft: { source: DiarySource; items: DiaryItem[]; mealLabel?: string; notes?: string; photoUri?: string; editId?: string; date?: string } | null;
  petMessage: { text: string; at: number } | null;
  bump: number;
  setDraft: (d: SessionState['draft']) => void;
  say: (text: string) => void;
}

export const useSession = create<SessionState>((set) => ({
  draft: null,
  petMessage: null,
  bump: 0,
  setDraft: (draft) => set({ draft }),
  say: (text) => set((s) => ({ petMessage: { text, at: Date.now() }, bump: s.bump + 1 })),
}));
