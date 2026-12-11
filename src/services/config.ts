import Constants from 'expo-constants';

/**
 * Configuração vinda do app.json → expo.extra.
 * O app NÃO guarda chave de IA: ele fala com o seu proxy (pasta server/),
 * que é quem guarda a chave no servidor.
 */
const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

export const config = {
  aiProxyUrl: (process.env.EXPO_PUBLIC_AI_PROXY_URL ?? extra.aiProxyUrl ?? '').replace(/\/$/, ''),
  /** identificador público do app (não é segredo; só filtra chamadas aleatórias) */
  appId: process.env.EXPO_PUBLIC_APP_ID ?? extra.appId ?? 'controledocorpo',
  offBaseUrl: 'https://world.openfoodfacts.org',
};

export async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 15000): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new Error('Tempo esgotado. Verifique sua conexão.');
    throw new Error('Sem conexão com a internet.');
  } finally {
    clearTimeout(t);
  }
}
