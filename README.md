# Salvex Save

Aplicativo web estilo SaaS, responsivo (celular iOS/Android, tablet e computador) para baixar Reels, vídeos, fotos, carrosséis e fotos de perfil HD públicas do Instagram em qualidade original.

- **Página de vendas inicial** com super headline, benefícios, comparativo, plano **Gratuito (com anúncios)** e **Pro Sem Anúncios (preço de lançamento `R$ 9,99/mês`)** com urgência/escassez e ativação por chave de acesso.
- **Acesso direto sem anúncios via chave na URL**: basta abrir `https://seu-dominio/?key=SUA_CHAVE` (configurável em `APP_ACCESS_KEYS` no `.env` ou em Secrets).
- **Menu lateral (sidebar)** fixo no computador e recolhível em celular/tablet.
- **Download individual e por perfil**: Reels, vídeos, fotos, carrosséis e **foto de perfil HD** + 6 publicações públicas recentes.
- **Download em lote (Pro)**: processa link a link com progresso em tempo real e proteção contra bloqueio de múltiplos downloads.
- **Stories e Destaques**: o Instagram exige login na conta para exibir Stories/Destaques ativos; o aplicativo informa isso com transparência e exibe o perfil público relacionado quando informado.
- **Idiomas com bandeiras**: Português (Brasil), English (US) e Español.
- **Modo Claro e Modo Escuro** com alternador (toggle) no topo direito e na barra lateral.
- **Personalização centralizada** no `.env` (ou em **Secrets** no ambiente hospedado).

---

## Como instalar e rodar no computador

Pré-requisito: **Node.js 22 ou superior** ([https://nodejs.org/](https://nodejs.org/)).

```bash
npm install
cp .env.example .env   # No Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Em produção:

```bash
npm run build
NODE_ENV=production npm start
```

---

## Variáveis de configuração (`.env` / Secrets)

> No ambiente hospedado, variáveis definidas em **Secrets** têm prioridade sobre o arquivo `.env`.

| Variável | Exemplo / Produção | Descrição |
| --- | --- | --- |
| `APP_NAME` | `Salvex Save` | Nome da marca no cabeçalho, sidebar, rodapé e aba. |
| `APP_TAGLINE` | *(vazio)* | **Título principal (H1)** da página de vendas. Deixe `""` para usar a headline automática traduzida. Se colocar um crédito curto como `"By Salvex"`, ele aparece como assinatura acima do título. |
| `APP_DESCRIPTION` | *(vazio)* | **Subtítulo** logo abaixo da headline. Deixe `""` para usar o texto automático traduzido. |
| `APP_FILE_PREFIX` | `salvex` | Prefixo dos arquivos baixados (`salvex-CODIGO.mp4`). |
| `APP_SUPPORT_EMAIL` | `contato@salvex.site` | E-mail exibido na janela de Suporte e documentos legais. |
| `APP_SUPPORT_WHATSAPP` | *(vazio ou link wa.me)* | Link do WhatsApp exibido no Suporte. |
| `APP_SUPPORT_URL` | *(vazio)* | Link externo da central de ajuda (opcional). |
| `APP_FOOTER_NOTE` | `Salve mídias do Instagram com 1 clique` | Texto extra no rodapé. |
| `APP_DEFAULT_LANG` | `pt-BR` | Idioma padrão (`pt-BR`, `en` ou `es`). |
| `APP_DEFAULT_THEME` | `system` | Tema inicial (`light`, `dark` ou `system`). |
| `APP_ACCENT_COLOR` | `#E1306C` | Cor principal da marca (hexadecimal). |
| `APP_ACCENT_SECONDARY` | `#8134AF` | Segunda cor do gradiente. |
| `APP_ACCENT_WARM` | `#F58529` | Cor quente do gradiente. |
| `APP_PRO_PRICE` | `9,99` | Preço promocional de lançamento do plano Pro. |
| `APP_PRO_ORIGINAL_PRICE` | `97,00` | Preço cheio exibido riscado acima do preço de lançamento. |
| `APP_PRO_CURRENCY` | `R$` | Símbolo da moeda. |
| `APP_PRO_BILLING_PERIOD` | `/mês` | Periodicidade do plano Pro. |
| `APP_LAUNCH_OFFER_LABEL` | *(vazio)* | Rótulo opcional da oferta de lançamento. |
| `APP_LAUNCH_URGENCY_TEXT` | *(vazio)* | Texto opcional de urgência/escassez. |
| `APP_CHECKOUT_URL` | `https://app.salvex.site/c/dhmbpn5` | Link externo de assinatura/checkout. |
| `APP_FREE_ADS_ENABLED` | `true` | Exibe aviso patrocinado no plano gratuito (`true` / `false`). |
| `APP_AD_BANNER_TITLE` | `ESPAÇO PUBLICIDADE` | Título do banner patrocinado no plano gratuito. |
| `APP_AD_BANNER_TEXT` | `CONHEÇA A COMUNIDADE NO WHATSAPP` | Texto do banner patrocinado no plano gratuito. |
| `APP_AD_BANNER_URL` | `https://chat.whatsapp.com/...` | Link de destino do banner patrocinado. |
| `APP_ACCESS_KEYS` | *(secreta)* | Chave(s) de acesso Pro (separe por vírgula; validada apenas no servidor). |
| `APP_SESSION_SECRET` | *(opcional)* | Segredo fixo (mín. 16 caracteres) para manter sessões Pro após reinicializações. |
| `APP_MAX_BATCH_URLS` | `25` | Limite máximo de links por consulta no download em lote. |
| `APP_REFERENCE_URL` | `https://www.instagram.com/reel/DgnwG29IlNL/` | Reel de exemplo carregado no downloader. |
| `APP_REFERENCE_PROFILE` | `https://www.instagram.com/gustavosalvador.r/` | Perfil de exemplo carregado na aba Foto de perfil. |
| `APP_AUTO_LOAD_REFERENCE` | `true` | Carrega automaticamente o link de referência ao abrir o painel. |
| `APP_SHOW_HISTORY` | `true` | Exibe a seção Histórico. |
| `APP_SHOW_HOW_IT_WORKS` | `true` | Exibe a seção Como funciona. |
| `PORT` | `3000` | Porta do servidor. |
| `APP_MAX_VIDEO_MB` | `180` | Limite máximo por vídeo em MB. |
| `APP_MAX_IMAGE_MB` | `20` | Limite máximo por imagem em MB. |
| `APP_RATE_LIMIT_EXTRACT` | `45` | Limite de buscas por minuto por IP. |
| `APP_RATE_LIMIT_MEDIA` | `160` | Limite de transferências por minuto por IP. |
| `APP_TOKEN_TTL_MINUTES` | `30` | Validade dos identificadores temporários de mídia (minutos). |
