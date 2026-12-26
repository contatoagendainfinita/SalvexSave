# RioSave

Aplicativo web estilo SaaS, responsivo (celular iOS/Android, tablet e computador) para baixar vídeos, Reels, fotos e carrosséis públicos do Instagram em qualidade original.

- **Página de vendas inicial** com benefícios, comparação entre plano **Gratuito (com anúncios)** e **Pro Sem Anúncios (`R$ 99/mês`)** e ativação por chave de acesso.
- **Acesso direto sem anúncios via chave na URL**: basta abrir `https://seu-dominio/?key=SLV2026` (configurável em `APP_ACCESS_KEYS` no `.env`).
- **Menu lateral (sidebar)** fixo no computador e recolhível em celular/tablet.
- **Download individual** com prévia real em vídeo e **Download em lote** (vários links de uma vez no plano Pro).
- **Idiomas com bandeiras**: Português (Brasil), English (US) e Español.
- **Modo Claro e Modo Escuro** com alternador (toggle) no topo direito e na barra lateral.
- **Botão de Suporte** integrado com WhatsApp, e-mail, central de ajuda e dúvidas frequentes.
- **Personalização centralizada no `.env`**.

---

## Pré-requisitos no computador

Instale o **Node.js 22 ou superior** (Windows, macOS ou Linux):

1. Baixe a versão LTS em: [https://nodejs.org/](https://nodejs.org/)
2. Instale seguindo o assistente.
3. Confirme no terminal:

```bash
node -v
npm -v
```

---

## Como instalar e rodar no computador

### 1. Entre na pasta do projeto

```bash
cd caminho/para/riosave
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Crie o arquivo `.env`

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**Windows (CMD):**
```cmd
copy .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas cores, preço, links de checkout, suporte e chaves de acesso.

### 4. Inicie em modo desenvolvimento

```bash
npm run dev
```

Acesse:
- Página de vendas (sem chave): `http://localhost:3000/`
- Acesso direto Pro sem anúncios (com chave padrão de exemplo): `http://localhost:3000/?key=SLV2026`

---

## Como compilar e rodar em produção

```bash
npm run build
NODE_ENV=production npm start
```

No **Windows (PowerShell)**:
```powershell
npm run build
$env:NODE_ENV="production"
npm start
```

---

## Variáveis de configuração no `.env`

| Variável | Exemplo | Descrição |
| --- | --- | --- |
| `APP_NAME` | `RioSave` | Nome da marca no cabeçalho, sidebar, rodapé e aba. |
| `APP_TAGLINE` | *(vazio)* | Título principal personalizado (deixe vazio para tradução automática). |
| `APP_DESCRIPTION` | *(vazio)* | Subtítulo personalizado (deixe vazio para tradução automática). |
| `APP_FILE_PREFIX` | `riosave` | Prefixo dos arquivos baixados (`riosave-CODIGO.mp4`). |
| `APP_SUPPORT_EMAIL` | `suporte@riosave.app` | E-mail exibido na janela de Suporte. |
| `APP_SUPPORT_WHATSAPP` | `https://wa.me/...` | Link do WhatsApp exibido no Suporte. |
| `APP_SUPPORT_URL` | `https://riosave.app/suporte` | Link externo da central de ajuda (opcional). |
| `APP_FOOTER_NOTE` | *(vazio)* | Texto extra opcional no rodapé. |
| `APP_DEFAULT_LANG` | `pt-BR` | Idioma padrão (`pt-BR`, `en` ou `es`). |
| `APP_DEFAULT_THEME` | `light` | Tema inicial (`light`, `dark` ou `system`). |
| `APP_ACCENT_COLOR` | `#E1306C` | Cor principal da marca (hexadecimal). |
| `APP_ACCENT_SECONDARY` | `#8134AF` | Segunda cor do gradiente. |
| `APP_ACCENT_WARM` | `#F58529` | Cor quente do gradiente. |
| `APP_PRO_PRICE` | `99` | Preço exibido no plano Pro. |
| `APP_PRO_CURRENCY` | `R$` | Símbolo da moeda do plano Pro. |
| `APP_PRO_BILLING_PERIOD` | `/mês` | Periodicidade do plano Pro. |
| `APP_CHECKOUT_URL` | `https://...` | Link externo de assinatura/checkout. |
| `APP_FREE_ADS_ENABLED` | `true` | Exibe aviso patrocinado no plano gratuito (`true` / `false`). |
| `APP_AD_BANNER_TITLE` | `Remova todos os anúncios...` | Título do banner patrocinado no plano gratuito. |
| `APP_AD_BANNER_TEXT` | `Assine o RioSave Pro...` | Texto do banner patrocinado no plano gratuito. |
| `APP_AD_BANNER_URL` | `https://...` | Link de destino do banner patrocinado. |
| `APP_ACCESS_KEYS` | `SLV2026` | Chave(s) de acesso Pro (somente no servidor; separe por vírgula). |
| `APP_MAX_BATCH_URLS` | `10` | Limite de links por consulta no download em lote. |
| `APP_REFERENCE_URL` | `https://www.instagram.com/p/DgdoitLOb36/` | Link de exemplo carregado no downloader. |
| `APP_AUTO_LOAD_REFERENCE` | `true` | Carrega automaticamente o link de referência ao abrir o downloader. |
| `APP_SHOW_HISTORY` | `true` | Exibe a seção Histórico. |
| `APP_SHOW_HOW_IT_WORKS` | `true` | Exibe a seção Como funciona. |
| `PORT` | `3000` | Porta do servidor. |
| `APP_MAX_VIDEO_MB` | `180` | Limite máximo por vídeo em MB. |
| `APP_MAX_IMAGE_MB` | `20` | Limite máximo por imagem em MB. |
| `APP_RATE_LIMIT_EXTRACT` | `30` | Limite de buscas por minuto por IP. |
| `APP_RATE_LIMIT_MEDIA` | `120` | Limite de transferências por minuto por IP. |
| `APP_TOKEN_TTL_MINUTES` | `30` | Validade dos identificadores temporários de mídia (minutos). |

> **Importante:** altere `APP_ACCESS_KEYS` no seu servidor antes de publicar e reinicie o servidor após editar o `.env`.
> A validação da chave acontece exclusivamente no servidor (nunca enviada ao navegador no `/api/config`).

---

## Solução de problemas

- **iPhone (iOS)**: após baixar, o vídeo aparece no app **Arquivos → Explorar → Downloads**.
- **Android**: o arquivo vai direto para a pasta **Downloads** e para a **Galeria**.
- **Chave `?key=` não ativa**: confira se `APP_ACCESS_KEYS` está preenchida corretamente no `.env` e se o servidor foi reiniciado.
- **Porta 3000 ocupada**: altere `PORT="3001"` no `.env`.
