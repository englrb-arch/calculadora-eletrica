# Calculadora Elétrica

App para registrar recargas, km rodados e gastos de um carro elétrico e acompanhar o custo real:
R$/km, consumo (kWh/100 km), gasto mensal e quanto você economiza em relação a um carro a combustão.

Feito com Expo (React Native + web) a partir de um único código. Os dados ficam salvos no próprio
aparelho (ou no navegador, na versão web).

**Versão web:** https://englrb-arch.github.io/calculadora-eletrica/

### Instalar na tela inicial do celular

- **Android (Chrome):** abra o link, toque no menu **⋮** e em **Adicionar à tela inicial** (ou
  **Instalar app**).
- **iPhone (Safari):** abra o link, toque em **Compartilhar** e em **Adicionar à Tela de Início**.

O app abre em tela cheia, com ícone próprio. No iPhone, o app da tela de início guarda os dados
separado do Safari: depois de instalar, use sempre pelo ícone.

**Funciona sem internet:** depois da primeira abertura com conexão, o app abre e salva dados
offline (um service worker guarda os arquivos do app; os dados já ficam no aparelho). Só a leitura
por foto precisa de internet. Quando sai uma versão nova, ela é baixada em segundo plano e passa a
valer na próxima vez que o app for aberto.

## Funcionalidades

- **Ajustes:** veículo (bateria e odômetro inicial), backup e restauração dos dados (arquivo
  `.json`), comparação com carro a combustão (R$/L e km/L) e exportação de recargas e gastos em CSV
  (Excel / Google Planilhas).
- **Recargas:** data, local (casa, posto, trabalho, grátis), kWh, valor total ou preço por kWh,
  odômetro e % da bateria antes/depois.
- **Gastos:** manutenção, seguro, IPVA e taxas, pneus e outros.
- **Painel:** custo total e de energia por km, consumo médio, km rodados, gasto por mês e economia
  em relação a um carro a combustão.

## Rodando

```bash
npm install
npm run web        # abre no navegador
npm start          # Expo Go / emulador
```

## Qualidade

```bash
npm run lint       # ESLint + Prettier
npm run typecheck  # TypeScript strict
npm test           # Jest + React Native Testing Library
npm run check      # os três acima

npm run build:web  # gera a versão web em dist/
npm run e2e        # testes de ponta a ponta (Playwright) contra dist/
npm run icons      # regera os ícones a partir de assets/icon-source/icon.svg
```

Um hook de pre-commit (husky + lint-staged) formata e corrige os arquivos alterados. A CI
(GitHub Actions) roda lint, typecheck, testes e os testes de ponta a ponta em todo PR.

## Publicação (GitHub Pages)

Todo push no `main` roda as verificações e publica a versão web no GitHub Pages
(`.github/workflows/deploy.yml`). Para funcionar, o repositório precisa ser público e, em
**Settings → Pages → Build and deployment**, a origem deve ser **GitHub Actions**.

## Leitura por foto (opcional)

O botão **Preencher pela foto** (na recarga) lê a tela de estatísticas do carro com o Claude, da
Anthropic. A chave da API fica num pequeno servidor (Cloudflare Worker, pasta `worker/`), nunca no
app. Para ativar:

1. **Anthropic:** em console.anthropic.com, crie a conta, adicione créditos, crie uma API key e
   defina um limite de gasto mensal.
2. **Cloudflare:** em dash.cloudflare.com, crie a conta gratuita; anote o Account ID e crie um API
   token com o modelo **Edit Cloudflare Workers**.
3. **GitHub:** em Settings → Secrets and variables → Actions, crie os secrets
   `ANTHROPIC_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` e `PHOTO_ACCESS_CODE`
   (um código que você inventa e depois digita em Ajustes no app).
4. Rode o workflow **Deploy photo reader**. Ele publica o Worker e testa se a chave e o código
   funcionam. O endereço do Worker fica em `EXPO_PUBLIC_PHOTO_READER_URL` no
   `.github/workflows/deploy.yml`.

Sem o endereço configurado, o recurso fica escondido no app.

## Estrutura

```
src/
  app/                rotas (Expo Router): só compõem telas
  bootstrap/          composition root: escolhe as implementações concretas
  features/<feature>/ components, hooks, services, domain (regras puras, sem React)
  shared/
    ui/               design system e tokens de tema
    lib/              i18n, storage, formatação, exportação de arquivos
    config/           variáveis de ambiente validadas com Zod
e2e/                  testes de ponta a ponta (Playwright)
worker/               servidor da leitura por foto (Cloudflare Worker + Claude)
```

Regras de dependência e convenções completas estão em [AGENTS.md](AGENTS.md).
