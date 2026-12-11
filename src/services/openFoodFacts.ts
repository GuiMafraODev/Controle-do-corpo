import { parseOffResponse, type OffProduct } from '../core/diary';
import { useApp } from '../data/store';
import { config, fetchWithTimeout } from './config';

/**
 * Busca produto pelo código de barras. Primeiro no cache local (funciona offline
 * para produtos já escaneados), depois na API pública do Open Food Facts (sem chave).
 */
export async function lookupBarcode(code: string): Promise<OffProduct> {
  const cached = useApp.getState().productCache[code];
  if (cached) return cached;
  const url = `${config.offBaseUrl}/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_pt,generic_name,brands,nutriments,serving_quantity`;
  const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } });
  if (res.status === 404) throw new Error('Produto não encontrado. Você pode cadastrar manualmente.');
  if (!res.ok) throw new Error(`Falha ao consultar a base (${res.status})`);
  const product = parseOffResponse(code, await res.json());
  useApp.getState().update('productCache', (c) => ({ ...c, [code]: product }));
  return product;
}
