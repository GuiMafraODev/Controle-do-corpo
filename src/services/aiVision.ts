import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { AiFoodGuess } from '../core/diary';
import { useApp } from '../data/store';
import { config, fetchWithTimeout } from './config';

/** Reduz a foto para ~1024 px em JPEG antes de enviar (menos dados, resposta mais rápida) */
export async function prepareImage(uri: string): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  ctx.resize({ width: 1024 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  if (!out.base64) throw new Error('Não foi possível processar a imagem');
  return out.base64;
}

/**
 * Envia a foto para o proxy de IA do app (server/ai-proxy).
 * O usuário final não configura nada: só precisa de internet.
 */
export async function analyzeMealPhoto(base64Jpeg: string): Promise<{ items: AiFoodGuess[]; notes?: string }> {
  if (!config.aiProxyUrl) throw new Error('Serviço de IA ainda não configurado neste app (aiProxyUrl).');
  const res = await fetchWithTimeout(
    `${config.aiProxyUrl}/v1/meal-photo`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': config.appId,
        'X-Device-Id': useApp.getState().deviceId,
      },
      body: JSON.stringify({ image: base64Jpeg, mimeType: 'image/jpeg', locale: 'pt-BR' }),
    },
    60000,
  );
  if (res.status === 429) throw new Error('Limite diário de análises por foto atingido. Tente amanhã ou registre manualmente.');
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(`A análise falhou (${res.status}). ${msg.slice(0, 120)}`);
  }
  const data = (await res.json()) as { items?: AiFoodGuess[]; notes?: string };
  if (!Array.isArray(data.items) || data.items.length === 0) throw new Error('Não identifiquei alimentos nesta foto. Tente outra foto ou registre manualmente.');
  return { items: data.items, notes: data.notes };
}
