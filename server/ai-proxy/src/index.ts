/**
 * Proxy de IA do ControleDoCorpo (Cloudflare Worker).
 *
 * O app nunca guarda chave de IA: ele chama este endpoint, e só o servidor
 * conhece a ANTHROPIC_API_KEY (configurada como secret no Cloudflare).
 * Inclui limite diário por aparelho para controlar custo.
 */

export interface Env {
  ANTHROPIC_API_KEY: string;
  APP_ID: string;
  MODEL?: string;
  DAILY_LIMIT?: string;
  ALLOWED_ORIGINS?: string;
  RATE?: KVNamespace; // opcional: habilita o limite por aparelho
}

interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

const MAX_IMAGE_B64 = 6_000_000; // ~4,5 MB

const PROMPT = `Você é um nutricionista analisando a foto de uma refeição.
Identifique cada alimento visível, estime o peso em gramas da porção como está no prato
(pronto para comer) e estime kcal, proteína, carboidrato e gordura dessa porção.
Use nomes simples em português do Brasil (ex.: "arroz branco cozido", "peito de frango grelhado", "feijão carioca").
Inclua óleos/molhos aparentes como item separado quando visíveis. Se a imagem não for comida, retorne lista vazia.
Seja conservador; o usuário vai revisar os valores.`;

const TOOL = {
  name: 'registrar_refeicao',
  description: 'Registra os alimentos identificados na foto',
  input_schema: {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            grams: { type: 'number' },
            kcal: { type: 'number' },
            protein: { type: 'number' },
            carbs: { type: 'number' },
            fat: { type: 'number' },
            confidence: { type: 'number', description: '0 a 1' },
          },
          required: ['name', 'grams', 'kcal', 'protein', 'carbs', 'fat'],
        },
      },
      notes: { type: 'string', description: 'Observação curta para o usuário (opcional)' },
    },
    required: ['items'],
  },
};

function cors(env: Env, origin: string | null): Record<string, string> {
  const allowed = (env.ALLOWED_ORIGINS ?? '*').split(',').map((s) => s.trim());
  const o = allowed.includes('*') ? '*' : origin && allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-App-Id, X-Device-Id',
  };
}

const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

async function checkLimit(env: Env, deviceId: string): Promise<boolean> {
  if (!env.RATE) return true;
  const limit = Number(env.DAILY_LIMIT ?? '25');
  const day = new Date().toISOString().slice(0, 10);
  const key = `photo:${deviceId}:${day}`;
  const n = Number((await env.RATE.get(key)) ?? '0');
  if (n >= limit) return false;
  await env.RATE.put(key, String(n + 1), { expirationTtl: 60 * 60 * 26 });
  return true;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const h = cors(env, req.headers.get('Origin'));
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true }, 200, h);
    if (req.method !== 'POST' || url.pathname !== '/v1/meal-photo') return json({ error: 'not_found' }, 404, h);

    if (req.headers.get('X-App-Id') !== env.APP_ID) return json({ error: 'forbidden' }, 403, h);
    const deviceId = (req.headers.get('X-Device-Id') ?? '').slice(0, 64);
    if (deviceId.length < 8) return json({ error: 'device_id_required' }, 400, h);

    let body: { image?: string; mimeType?: string };
    try {
      body = await req.json();
    } catch {
      return json({ error: 'invalid_json' }, 400, h);
    }
    const image = body.image ?? '';
    const mime = body.mimeType ?? 'image/jpeg';
    if (!image || image.length > MAX_IMAGE_B64) return json({ error: 'invalid_image' }, 413, h);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return json({ error: 'invalid_mime' }, 400, h);
    if (!(await checkLimit(env, deviceId))) return json({ error: 'daily_limit' }, 429, h);

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: env.MODEL ?? 'claude-haiku-5-5',
        max_tokens: 1200,
        tools: [TOOL],
        tool_choice: { type: 'tool', name: TOOL.name },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mime, data: image } },
              { type: 'text', text: PROMPT },
            ],
          },
        ],
      }),
    });

    if (!upstream.ok) {
      console.error('upstream', upstream.status, await upstream.text());
      return json({ error: 'ai_unavailable' }, 502, h);
    }
    const data = (await upstream.json()) as { content?: { type: string; input?: { items?: unknown[]; notes?: string } }[] };
    const tool = data.content?.find((c) => c.type === 'tool_use');
    const items = Array.isArray(tool?.input?.items) ? tool!.input!.items!.slice(0, 15) : [];
    return json({ items, notes: tool?.input?.notes }, 200, h);
  },
};
