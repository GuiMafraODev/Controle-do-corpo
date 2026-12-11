# ControleDoCorpo

Aplicativo fitness multiplataforma (Android + Web agora; iOS sem reescrever código) feito com **Expo SDK 58 / React Native + TypeScript**.
Funciona **offline-first**: todos os dados ficam no aparelho. Só o código de barras (primeira consulta) e a foto com IA precisam de internet.

## Rodar

```bash
npm install
npm test            # 36 testes do núcleo de cálculos
npm run typecheck
npx expo start      # abre menu: "a" Android, "w" web
```

> Câmera, notificações e haptics usam módulos nativos. No Android use um **development build**
> (`npx expo run:android` ou `npx eas-cli build --profile development --platform android`).

## Módulos

| Aba | O que faz |
|---|---|
| **Início** | Mascote (8 bichos em cartoon), humor, energia, sequência 🔥, metas do dia, água, timer de jejum ao vivo, dica do dia |
| **Corpo** | TMB por 3 métodos (Circunferências/US Navy + Katch-McArdle, Mifflin-St Jeor, % informado), rotina + exercícios, tipo de cada dia, meta e macros, ajuste manual, fórmulas explicadas, histórico de medidas |
| **Refeições** | Até 4 sugestões por refeição dentro da janela de jejum, alimentos ✓/⛔, combinações bloqueadas, alimento personalizado, protocolos 14:10 / 16:8 / 18:6 / 20:4 |
| **Compras** | Lista semanal / 28 / 30 dias a partir do plano, cozido → cru, por seção do mercado, "tenho em casa", edição, item avulso |
| **Diário** | Manual, código de barras/QR (Open Food Facts) e foto com IA, sempre com **tela de revisão** antes de salvar |
| **Treinos** | Treino por objetivo/nível/tempo/equipamento, séries clicáveis, "Aprenda o movimento" com fotos e vídeo no YouTube, cronômetro de descanso |

## Arquitetura

```
src/
  core/        ← regras determinísticas, TypeScript puro (sem React, rede ou IA)
    metabolic.ts  TMB, %G, gasto por tipo de dia, macros
    fasting.ts    janela de jejum e divisão das refeições
    mealSuggestions.ts, shopping.ts, diary.ts, workouts.ts, restTimer.ts, pet.ts, validation.ts, foods.ts
  data/        ← estado persistido (zustand + AsyncStorage, versionado com migrate)
  services/    ← rede: Open Food Facts, proxy de IA, vibração/notificações
  ui/          ← componentes, mascotes (SVG), fotos dos exercícios
  app/         ← telas (Expo Router)
server/ai-proxy ← Cloudflare Worker que guarda a chave da IA
tests/          ← testes do núcleo
```

## IA sem chave no celular

O app chama **o seu** servidor (`server/ai-proxy`), que é quem tem a chave. Quem instala o app só precisa de internet.

```bash
cd server/ai-proxy
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY     # chave fica só no servidor
npx wrangler kv namespace create RATE          # limite diário por aparelho (recomendado)
#   → cole o id no wrangler.toml
npx wrangler deploy                            # retorna https://controledocorpo-ai.<conta>.workers.dev
```

Depois coloque a URL em `app.json → expo.extra.aiProxyUrl` (ou na variável `EXPO_PUBLIC_AI_PROXY_URL`).
Confira em `wrangler.toml` o nome do modelo (`MODEL`) e o limite diário (`DAILY_LIMIT`, padrão 25 fotos/dia por aparelho).
O custo da IA fica na sua conta. O limite por aparelho existe para conter abuso.

## APK de teste

Duas formas (escolha uma):

1. **GitHub Actions (sem instalar nada):** suba este projeto para um repositório no GitHub, vá em **Actions → APK de teste → Run workflow** e baixe o artefato `ControleDoCorpo-apk` ao terminar (~15 min). Opcional: crie a variável de repositório `AI_PROXY_URL` com a URL do proxy de IA.
2. **Expo EAS (na nuvem da Expo):** `npm i -g eas-cli && eas login && eas build -p android --profile preview`. Ao terminar, o terminal mostra um link/QR para baixar o APK.

O APK de teste é assinado com chave de depuração: instale no celular permitindo "fontes desconhecidas". Para a Play Store use o perfil `production`.

## Publicar

- **Android**: `npx eas-cli build --platform android` (gera AAB para a Play Store).
- **Web**: `npm run build:web` → pasta `dist/` (hospede em Vercel, Netlify, Cloudflare Pages…). Configure fallback de rotas para `index.html`.
- **iOS (depois)**: `npx eas-cli build --platform ios` (precisa de conta Apple Developer). O `bundleIdentifier` já está no `app.json`.

## Observações

- Valores nutricionais da base local são aproximados (médias TACO/USDA). Revise ou acrescente em `src/core/foods.ts`.
- Fotos dos exercícios: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), domínio público (Unlicense), embutidas em `assets/exercises/`. O burpee não tem foto na base e usa ilustração vetorial.
- O botão do YouTube abre a busca do exercício. Para fixar um vídeo específico, troque a função `youtubeUrl` em `src/core/workouts.ts`.
- Cronômetro: baseado em horário absoluto. Com a tela bloqueada, uma notificação local avisa o fim (Android/iOS). No navegador, o alerta aparece ao voltar para a aba.
- Para adicionar sincronização entre aparelhos no futuro, a camada `src/data/store.ts` já isola a persistência.
