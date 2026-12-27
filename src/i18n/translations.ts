import type { AppLocale, ExtractErrorPayload, ExtractedPost } from '../../shared/types.ts';

export interface Translations {
  nav: {
    home: string;
    download: string;
    batch: string;
    history: string;
    howItWorks: string;
    support: string;
    pasteLink: string;
    openMenu: string;
    closeMenu: string;
    planFree: string;
    planPro: string;
    unlockPro: string;
    viewPlans: string;
    features: string;
    comparison: string;
    pricing: string;
    faq: string;
    signIn: string;
    signOut: string;
    openDashboard: string;
    backToSite: string;
    integrations: string;
  };
  controls: {
    languageLabel: string;
    switchToLight: string;
    switchToDark: string;
    light: string;
    dark: string;
  };
  sales: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    ctaFree: string;
    ctaPro: string;
    ctaOpenApp: string;
    deviceNote: string;
    benefitsTitle: string;
    benefitsSubtitle: string;
    benefits: Array<{ title: string; body: string }>;
    pricingTitle: string;
    pricingSubtitle: string;
    freePlanName: string;
    freePlanDesc: string;
    freePlanPrice: string;
    freePlanPeriod: string;
    freePlanCta: string;
    freeFeatures: string[];
    proPlanName: string;
    proPlanDesc: string;
    proPlanCta: string;
    proPlanActive: string;
    proFeatures: string[];
    keyBoxTitle: string;
    keyBoxSubtitle: string;
    keyPlaceholder: string;
    keySubmit: string;
    keyVerifying: string;
    keyInvalid: string;
    keySuccess: string;
    previewTitle: string;
    previewFormat: string;
    previewResolution: string;
    previewMode: string;
    previewDownloadLabel: string;
    previewBatchRow1: string;
    previewBatchRow2: string;
    previewBatchReady: string;
    comparisonTitle: string;
    comparisonSubtitle: string;
    comparisonColFeature: string;
    comparisonColFree: string;
    comparisonColPro: string;
    comparisonRows: Array<{ label: string; free: string; pro: string }>;
    faqTitle: string;
    faqSubtitle: string;
    faqs: Array<{ q: string; a: string }>;
    launchOfferLabel: string;
    launchUrgencyText: string;
    fromPricePrefix: string;
  };
  legal: {
    disclaimerLink: string;
    privacyLink: string;
    termsLink: string;
    contactPrefix: string;
    disclaimer: { title: string; paragraphs: string[] };
    privacy: { title: string; paragraphs: string[] };
    terms: { title: string; paragraphs: string[] };
  };
  ads: {
    label: string;
    defaultTitle: string;
    defaultText: string;
    cta: string;
  };
  batch: {
    title: string;
    subtitle: (max: number) => string;
    placeholder: string;
    textareaAria: string;
    fetchAll: string;
    fetching: string;
    loadSample: string;
    clearList: string;
    lockedTitle: string;
    lockedSubtitle: string;
    lockedCta: string;
    selectAll: string;
    deselectAll: string;
    downloadSelected: (count: number) => string;
    downloadingQueue: (current: number, total: number) => string;
    statusReady: string;
    statusError: string;
    statusDone: string;
    statusDownloading: string;
    emptyNotice: string;
    downloadOne: string;
    limitNote: (count: number, max: number) => string;
    fetchingItem: (current: number, total: number) => string;
    sessionExpiredTitle: string;
    sessionExpiredSubtitle: string;
    sessionExpiredCta: string;
  };
  downloader: {
    tabPost: string;
    tabProfile: string;
    tabAudio: string;
    tabStories: string;
    profileHeadline: string;
    profileSubtitle: string;
    profilePlaceholder: string;
    profileSubmit: string;
    profileLoading: string;
    profileReferenceLabel: string;
    profileSupportedFormats: string;
    profileEmptyError: string;
    storiesHeadline: string;
    storiesSubtitle: string;
    storiesPlaceholder: string;
    storiesSubmit: string;
    storiesNoticeTitle: string;
    storiesNoticeBody: string;
    storiesOpenInstagram: string;
    storiesEmptyError: string;
  };
  profile: {
    followers: string;
    posts: string;
    downloadAvatar: string;
    downloadingAvatar: string;
    avatarSaved: string;
    avatarFailed: string;
    viewProfileOnInstagram: string;
    recentPostsTitle: string;
    recentPostsSubtitle: string;
    openPost: string;
    videoLabel: string;
    photoLabel: string;
    publicStoryTitle: string;
    publicStoryNote: string;
    noRecentPosts: string;
    highlightsTitle: string;
    highlightsSubtitle: string;
    highlightLoading: string;
    highlightDownload: string;
    highlightSaved: string;
    highlightEmpty: string;
    highlightError: string;
  };
  hero: {
    headline: string;
    subtitle: string;
    inputPlaceholder: string;
    inputAriaLabel: string;
    clearTitle: string;
    pasteTitle: string;
    submitIdle: string;
    submitLoading: string;
    referenceLabel: string;
    supportedFormats: string;
    emptyClipboard: string;
    clipboardDenied: string;
    clipboardFallback: string;
    emptyUrlError: string;
    loadingAria: string;
  };
  error: {
    title: string;
    retry: string;
    openInstagram: string;
    networkError: string;
    apiUnavailable: string;
    fallback: string;
    byCode: Record<ExtractErrorPayload['code'], string>;
  };
  result: {
    regionAria: string;
    previewUnavailable: string;
    prevMedia: string;
    nextMedia: string;
    itemCounter: (current: number, total: number) => string;
    selectItem: (index: number) => string;
    viewOnInstagram: string;
    views: string;
    likes: string;
    comments: string;
    showLess: string;
    showFullCaption: string;
    originalAudio: string;
    quality: string;
    resolution: string;
    duration: string;
    mediaType: string;
    size: string;
    imageValue: string;
    originalDimension: string;
    downloadVideo: (quality: string) => string;
    downloadPhoto: (quality: string) => string;
    downloading: string;
    downloadingPercent: (percent: number) => string;
    downloadDone: string;
    downloadAll: (count: number) => string;
    bytesProgress: (received: string, total: string) => string;
    bytesDownloaded: (received: string) => string;
    downloadFailed: string;
    connectionLost: string;
    copyLink: string;
    copied: string;
    downloadCover: string;
    videoBadgeNote: string;
    imageBadgeNote: string;
    downloadMp3: string;
    extractingMp3: string;
    copyCaption: string;
    captionCopied: string;
    share: string;
    postTypes: Record<ExtractedPost['postType'], string>;
  };
  history: {
    title: string;
    subtitle: string;
    filterAll: string;
    filterVideos: string;
    filterPhotos: string;
    clearAll: string;
    emptyTitle: string;
    emptySubtitle: string;
    tryReference: string;
    searchPlaceholder: string;
    searchAria: string;
    noMatches: string;
    colPost: string;
    colType: string;
    colResolution: string;
    colSize: string;
    colWhen: string;
    colActions: string;
    actionReload: string;
    actionOpen: string;
    actionRemove: string;
    justNow: string;
    minutesAgo: (m: number) => string;
    hoursAgo: (h: number) => string;
  };
  audio: {
    headline: string;
    subtitle: string;
    placeholder: string;
    submit: string;
    loading: string;
    sampleLabel: string;
    noteTitle: string;
    noteBody: string;
    emptyError: string;
    noReels: string;
    modalTitle: string;
    stageDownloading: string;
    stageDecoding: string;
    stageEncoding: string;
    stageDone: string;
    localNote: string;
    saveMp3: string;
    close: string;
    errorFetch: string;
    errorDecode: string;
    errorUnsupported: string;
    downloadMp4: string;
    extractMp3: string;
    openReel: string;
    reelsCount: (n: number) => string;
  };
  toast: {
    linkCopied: string;
    captionCopied: string;
    mp3Ready: string;
    mp3Saved: string;
    videoSaved: string;
    historyCleared: string;
    historyItemRemoved: string;
    keySaved: string;
    keyRemoved: string;
    shareUnavailable: string;
    copiedShare: string;
  };
  confirm: {
    cancel: string;
    clearHistoryTitle: string;
    clearHistoryBody: string;
    clearHistoryConfirm: string;
    removeKeyTitle: string;
    removeKeyBody: string;
    removeKeyConfirm: string;
  };
  integrations: {
    title: string;
    subtitle: string;
    statusConnected: string;
    statusDisconnected: string;
    creditsLabel: (credits: number) => string;
    keyLabel: string;
    keyPlaceholder: string;
    showKey: string;
    hideKey: string;
    saveButton: string;
    savingButton: string;
    removeButton: string;
    savedNotice: string;
    removedNotice: string;
    emptyKeyError: string;
    privacyNote: string;
    benefitsTitle: string;
    benefits: string[];
    noKeyTitle: string;
    noKeyBody: string;
    signupCta: string;
    docsCta: string;
    bannerTitle: string;
    bannerBody: string;
    bannerConfigureCta: string;
    bannerSignupCta: string;
  };
  howItWorks: {
    title: string;
    steps: Array<{ title: string; body: string }>;
  };
  support: {
    title: string;
    subtitle: string;
    close: string;
    whatsappLabel: string;
    whatsappSub: string;
    emailLabel: string;
    helpCenterLabel: string;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
  };
  footer: {
    tagline: string;
    rightsNote: string;
    supportLabel: string;
  };
  units: {
    thousand: string;
    million: string;
  };
  meta: {
    titleSuffix: string;
  };
}

export const LOCALE_OPTIONS: Array<{ code: AppLocale; short: string; label: string }> = [
  { code: 'pt-BR', short: 'PT', label: 'Português (Brasil)' },
  { code: 'en', short: 'EN', label: 'English (US)' },
  { code: 'es', short: 'ES', label: 'Español' },
];

export const TRANSLATIONS: Record<AppLocale, Translations> = {
  'pt-BR': {
    nav: {
      home: 'Início',
      download: 'Baixar vídeo',
      batch: 'Download em lote',
      history: 'Histórico',
      howItWorks: 'Como funciona',
      support: 'Suporte',
      pasteLink: 'Colar link',
      openMenu: 'Abrir menu',
      closeMenu: 'Fechar menu',
      planFree: 'Plano Gratuito',
      planPro: 'Plano Pro ativo',
      unlockPro: 'Ativar chave',
      viewPlans: 'Ver planos',
      features: 'Funcionalidades',
      comparison: 'Comparativo',
      pricing: 'Planos',
      faq: 'Dúvidas',
      signIn: 'Entrar',
      signOut: 'Sair',
      openDashboard: 'Abrir painel',
      backToSite: 'Página inicial',
      integrations: 'API ScrapeCreators',
    },
    controls: {
      languageLabel: 'Idioma',
      switchToLight: 'Ativar modo claro',
      switchToDark: 'Ativar modo escuro',
      light: 'Claro',
      dark: 'Escuro',
    },
    sales: {
      eyebrow: 'iOS, Android, Tablet e Desktop',
      headline: 'Baixe Reels, vídeos e fotos do Instagram em HD — em 1 clique.',
      subtitle:
        'Salve vídeos, carrosséis e fotos de perfil em qualidade original, sem marca d’água e direto no navegador. Comece grátis ou ative o Pro sem anúncios e com download em lote.',
      ctaFree: 'Usar grátis agora',
      ctaPro: 'Assinar plano Pro',
      ctaOpenApp: 'Abrir downloader',
      deviceNote: 'Funciona direto no navegador, sem instalar aplicativos extras.',
      benefitsTitle: 'Tudo o que você precisa para salvar conteúdo rápido',
      benefitsSubtitle:
        'Pensado para criadores, social media e quem precisa baixar vídeos limpos todos os dias.',
      benefits: [
        {
          title: 'Qualidade original em MP4 e JPG',
          body: 'Baixa o arquivo real publicado no Instagram, preservando nitidez, áudio e proporção sem marca d’água.',
        },
        {
          title: 'Download em lote (Pro)',
          body: 'Cole vários links de uma só vez, acompanhe cada item em tempo real e baixe em fila automática.',
        },
        {
          title: 'Reels, fotos e foto de perfil HD',
          body: 'Baixe Reels, vídeos, fotos, carrosséis e a foto de perfil em alta resolução direto de contas públicas.',
        },
        {
          title: '100% responsivo',
          body: 'Interface adaptada para celular (iOS e Android), tablet e computador com navegação rápida por menu lateral.',
        },
        {
          title: 'Sem anúncios no Pro',
          body: 'Quem assina ou acessa com chave autorizada usa o painel limpo, direto ao ponto e sem distrações.',
        },
        {
          title: 'Histórico privado local',
          body: 'Seus downloads recentes ficam salvos apenas no seu navegador para baixar novamente com um clique.',
        },
      ],
      pricingTitle: 'Escolha como prefere usar',
      pricingSubtitle: 'Comece grátis ou libere o acesso completo sem anúncios.',
      freePlanName: 'Gratuito',
      freePlanDesc: 'Ideal para downloads ocasionais.',
      freePlanPrice: 'R$ 0',
      freePlanPeriod: '/mês',
      freePlanCta: 'Continuar no gratuito',
      freeFeatures: [
        'Download individual em alta qualidade',
        'Reels, vídeos, fotos e carrosséis públicos',
        'Prévia de vídeo e capa antes de baixar',
        'Histórico local no navegador',
        'Exibe anúncios patrocinados discretos',
      ],
      proPlanName: 'Pro Sem Anúncios',
      proPlanDesc: 'Para criadores, agências e uso diário.',
      proPlanCta: 'Quero o plano Pro',
      proPlanActive: 'Acesso Pro liberado',
      proFeatures: [
        'Zero anúncios e zero distrações',
        'Download em lote de vários vídeos de uma vez',
        'Seleção em massa e fila automática',
        'Histórico completo com busca e filtros',
        'Suporte prioritário por e-mail e WhatsApp',
      ],
      keyBoxTitle: 'Já tem uma chave de acesso?',
      keyBoxSubtitle:
        'Digite sua chave abaixo ou abra o link com o parâmetro de acesso para liberar o modo Pro sem anúncios imediatamente.',
      keyPlaceholder: 'Digite sua chave (ex.: sua chave Pro)',
      keySubmit: 'Ativar acesso',
      keyVerifying: 'Validando...',
      keyInvalid: 'Chave inválida. Confira o código recebido e tente novamente.',
      keySuccess: 'Acesso Pro ativado! Modo sem anúncios e download em lote liberados.',
      previewTitle: 'Painel de downloads',
      previewFormat: 'MP4 HD',
      previewResolution: '720 × 1280',
      previewMode: 'Sem anúncios',
      previewDownloadLabel: 'Baixar vídeo HD',
      previewBatchRow1: 'Reel · Tutorial edição',
      previewBatchRow2: 'Vídeo · Campanha verão',
      previewBatchReady: 'Pronto',
      comparisonTitle: 'Gratuito vs Pro Sem Anúncios',
      comparisonSubtitle: 'Compare o que está incluído em cada plano antes de escolher.',
      comparisonColFeature: 'Recurso',
      comparisonColFree: 'Gratuito',
      comparisonColPro: 'Pro Sem Anúncios',
      comparisonRows: [
        { label: 'Qualidade original (MP4 / JPG)', free: 'Incluído', pro: 'Incluído' },
        { label: 'Sem marca d’água', free: 'Incluído', pro: 'Incluído' },
        { label: 'Reels, vídeos, fotos e carrosséis', free: 'Incluído', pro: 'Incluído' },
        { label: 'Foto de perfil HD e publicações recentes', free: 'Incluído', pro: 'Incluído' },
        { label: 'Experiência sem anúncios', free: 'Com anúncios', pro: '100% sem anúncios' },
        { label: 'Download em lote (vários links)', free: '1 por vez', pro: 'Fila automática' },
        { label: 'Histórico local com busca e filtros', free: 'Básico', pro: 'Completo' },
        { label: 'iOS, Android, tablet e computador', free: 'Incluído', pro: 'Incluído' },
        { label: 'Suporte por WhatsApp e e-mail', free: 'Padrão', pro: 'Prioritário' },
      ],
      faqTitle: 'Dúvidas frequentes',
      faqSubtitle: 'Respostas diretas antes de começar ou assinar o plano Pro.',
      faqs: [
        {
          q: 'Preciso instalar algum aplicativo no celular ou computador?',
          a: 'Não. Tudo funciona diretamente pelo navegador no iPhone (iOS), Android, tablet, Windows, macOS e Linux.',
        },
        {
          q: 'Qual a diferença entre usar grátis e o plano Pro?',
          a: 'No plano Gratuito você baixa um link público por vez com um aviso patrocinado discreto. No Pro você remove todos os anúncios, libera o download em lote e conta com suporte prioritário.',
        },
        {
          q: 'Como funciona a chave de acesso?',
          a: 'Ao receber sua chave Pro, basta acessar o link com a chave ou digitá-la no campo de ativação aqui na página inicial para entrar diretamente no painel sem anúncios.',
        },
        {
          q: 'Consigo baixar vídeos de perfis privados?',
          a: 'Não. O aplicativo acessa apenas publicações e Reels públicos do Instagram, respeitando a privacidade de contas fechadas.',
        },
        {
          q: 'Onde ficam salvos os arquivos no iPhone e Android?',
          a: 'No iPhone (Safari), os vídeos vão para o app Arquivos → Downloads. No Android (Chrome), aparecem na pasta Downloads e na Galeria.',
        },
        {
          q: 'Posso cancelar quando quiser?',
          a: 'Sim. Não há fidelidade: você gerencia sua assinatura diretamente com o suporte ou pelo link de pagamento.',
        },
        {
          q: 'O aplicativo baixa Stories e Destaques?',
          a: 'O Instagram exige login na conta para exibir Stories e Destaques, por isso não acessamos essas mídias privadas sem autenticação. Você pode baixar livremente Reels, vídeos, fotos, carrosséis e a foto de perfil HD de qualquer conta pública.',
        },
      ],
      launchOfferLabel: 'Preço especial de lançamento por tempo limitado',
      launchUrgencyText:
        'Valor promocional válido apenas para os primeiros assinantes. O preço pode ser reajustado em breve.',
      fromPricePrefix: 'De',
    },
    legal: {
      disclaimerLink: 'Aviso legal',
      privacyLink: 'Privacidade',
      termsLink: 'Termos de uso',
      contactPrefix: 'Contato:',
      disclaimer: {
        title: 'Aviso legal (Disclaimer)',
        paragraphs: [
          'O {APP} é uma ferramenta independente e não possui vínculo, patrocínio ou endosso oficial da Meta Platforms, Inc. ou do Instagram.',
          'O serviço permite apenas o acesso a conteúdos publicamente disponíveis na internet. Não acessamos contas privadas, não contornamos telas de login nem removemos proteções de direitos autorais.',
          'A responsabilidade pelo uso, armazenamento e redistribuição de qualquer mídia baixada é exclusivamente do usuário. Utilize o aplicativo apenas para conteúdos próprios ou com autorização expressa do titular dos direitos.',
        ],
      },
      privacy: {
        title: 'Política de Privacidade',
        paragraphs: [
          'O {APP} não exige criação de conta, não solicita sua senha do Instagram e não armazena seus cookies ou credenciais pessoais.',
          'Seu histórico de downloads e preferências de idioma e tema ficam salvos exclusivamente no navegador do seu dispositivo (armazenamento local). Você pode limpá-los a qualquer momento.',
          'As chaves de acesso Pro são validadas de forma segura no servidor apenas para liberar o acesso temporário à sessão durante o uso, sem venda ou compartilhamento de dados com terceiros.',
        ],
      },
      terms: {
        title: 'Termos de Uso',
        paragraphs: [
          'Ao utilizar o {APP}, você concorda em baixar somente mídias públicas que tenha direito legal de salvar e a não utilizar o serviço para fins ilícitos ou violação de propriedade intelectual.',
          'Os planos pagos removem anúncios exibidos no aplicativo e liberam o recurso de download em lote enquanto a assinatura ou chave de acesso estiver ativa.',
          'O serviço depende da disponibilidade técnica das páginas públicas de origem e pode passar por manutenções ou limites temporários de requisição para garantir estabilidade.',
        ],
      },
    },
    ads: {
      label: 'Espaço patrocinado',
      defaultTitle: 'Remova todos os anúncios e baixe vários vídeos de uma vez',
      defaultText:
        'Ative o plano Pro ou informe sua chave de acesso para usar o downloader completamente limpo.',
      cta: 'Liberar Pro',
    },
    batch: {
      title: 'Download em lote',
      subtitle: (max) =>
        `Cole até ${max} links públicos do Instagram (um por linha) para buscar e baixar vários vídeos de uma só vez.`,
      placeholder:
        'https://www.instagram.com/p/...\nhttps://www.instagram.com/reel/...\nhttps://www.instagram.com/p/...',
      textareaAria: 'Lista de links do Instagram',
      fetchAll: 'Buscar todos os links',
      fetching: 'Buscando links...',
      loadSample: 'Inserir link de exemplo',
      clearList: 'Limpar lista',
      lockedTitle: 'Download em lote é exclusivo do plano Pro',
      lockedSubtitle:
        'Ative sua chave de acesso ou assine o plano Pro para colar e baixar vários vídeos de uma só vez, sem anúncios.',
      lockedCta: 'Ver planos e ativar chave',
      selectAll: 'Selecionar todos',
      deselectAll: 'Desmarcar todos',
      downloadSelected: (count) => `Baixar selecionados (${count})`,
      downloadingQueue: (current, total) => `Baixando ${current} de ${total}...`,
      statusReady: 'Pronto',
      statusError: 'Erro',
      statusDone: 'Salvo',
      statusDownloading: 'Baixando...',
      emptyNotice: 'Cole pelo menos um link válido do Instagram (um por linha).',
      downloadOne: 'Baixar',
      limitNote: (count, max) => `${count} / ${max} links`,
      fetchingItem: (current, total) => `Buscando ${current} de ${total}...`,
      sessionExpiredTitle: 'Sua sessão Pro expirou',
      sessionExpiredSubtitle:
        'Por segurança, reative sua chave de acesso para continuar usando o download em lote.',
      sessionExpiredCta: 'Reativar chave de acesso',
    },
    downloader: {
      tabPost: 'Publicação / Reel',
      tabProfile: 'Foto de perfil',
      tabAudio: 'Áudio / MP3',
      tabStories: 'Stories e Destaques',
      profileHeadline: 'Baixar foto de perfil HD',
      profileSubtitle:
        'Informe o @usuário ou link de um perfil público para salvar a foto em alta qualidade e baixar publicações recentes.',
      profilePlaceholder: 'https://www.instagram.com/usuario/ ou @usuario',
      profileSubmit: 'Buscar perfil',
      profileLoading: 'Buscando perfil...',
      profileReferenceLabel: 'Perfil de exemplo:',
      profileSupportedFormats: 'Foto de perfil HD + 6 publicações públicas recentes',
      profileEmptyError: 'Informe o link de um perfil ou @usuário público do Instagram.',
      storiesHeadline: 'Stories e Destaques',
      storiesSubtitle:
        'Cole um link de Story, Destaque ou @usuário para conferir o perfil público relacionado.',
      storiesPlaceholder: 'https://www.instagram.com/stories/usuario/ ou @usuario',
      storiesSubmit: 'Consultar perfil',
      storiesNoticeTitle: 'Stories e Destaques exigem login no Instagram',
      storiesNoticeBody:
        'Por limitação do próprio Instagram, Stories e Destaques ativos só podem ser acessados por quem está conectado na conta. Quando você informa um perfil público, carregamos abaixo a foto de perfil HD e as publicações públicas recentes para download.',
      storiesOpenInstagram: 'Abrir Stories no Instagram',
      storiesEmptyError: 'Informe o link de um Story, Destaque ou @usuário.',
    },
    profile: {
      followers: 'seguidores',
      posts: 'publicações',
      downloadAvatar: 'Baixar foto de perfil HD',
      downloadingAvatar: 'Baixando foto...',
      avatarSaved: 'Foto salva',
      avatarFailed: 'Não foi possível baixar a foto. Busque o perfil novamente.',
      viewProfileOnInstagram: 'Ver perfil no Instagram',
      recentPostsTitle: 'Publicações recentes',
      recentPostsSubtitle: 'Clique em qualquer mídia para carregar a prévia e baixar em HD.',
      openPost: 'Carregar para baixar',
      videoLabel: 'Vídeo',
      photoLabel: 'Foto',
      publicStoryTitle: 'Este perfil tem Stories públicos ativos',
      publicStoryNote:
        'Como o Instagram exige login para exibir Stories, abra diretamente no Instagram para assisti-los.',
      noRecentPosts: 'Nenhuma publicação pública recente foi retornada para este perfil.',
      highlightsTitle: 'Destaques públicos (via ScrapeCreators)',
      highlightsSubtitle: 'Clique em um destaque para carregar e baixar os vídeos e fotos em HD.',
      highlightLoading: 'Carregando destaque...',
      highlightDownload: 'Baixar',
      highlightSaved: 'Salvo',
      highlightEmpty: 'Nenhum item encontrado neste destaque.',
      highlightError: 'Não foi possível carregar este destaque agora.',
    },
    hero: {
      headline: 'Baixar vídeo',
      subtitle:
        'Cole o link de um vídeo, Reel ou carrossel público para visualizar a prévia real e salvar em alta qualidade.',
      inputPlaceholder: 'https://www.instagram.com/p/...',
      inputAriaLabel: 'Link do vídeo ou publicação do Instagram',
      clearTitle: 'Limpar campo',
      pasteTitle: 'Colar da área de transferência',
      submitIdle: 'Buscar vídeo',
      submitLoading: 'Buscando...',
      referenceLabel: 'Link de referência:',
      supportedFormats: 'Reels, vídeos, fotos e carrosséis públicos',
      emptyClipboard: 'A área de transferência está vazia.',
      clipboardDenied: 'Permissão de leitura negada. Cole o link com Ctrl+V.',
      clipboardFallback: 'Use Ctrl+V ou toque em Colar no campo acima.',
      emptyUrlError: 'Cole o link de uma publicação, Reel ou vídeo do Instagram para começar.',
      loadingAria: 'Buscando informações do vídeo',
    },
    error: {
      title: 'Não foi possível carregar este link',
      retry: 'Tentar novamente',
      openInstagram: 'Abrir no Instagram',
      networkError: 'Falha de conexão com o servidor. Verifique sua rede e tente novamente.',
      apiUnavailable:
        'A API do servidor (/api) não está ativa neste domínio (erro 405). Publique o projeto com o servidor Node.js (npm start), não apenas os arquivos estáticos da pasta dist.',
      fallback: 'Não foi possível buscar esta publicação. Tente novamente.',
      byCode: {
        INVALID_URL:
          'Link inválido. Cole a URL completa de um vídeo, Reel, foto ou publicação pública do Instagram.',
        NOT_FOUND: 'Publicação não encontrada. O link pode estar incorreto ou ter sido excluído.',
        PRIVATE_OR_RESTRICTED:
          'Não foi possível acessar esta mídia. Verifique se o perfil e a publicação são públicos.',
        COPYRIGHT_RESTRICTED:
          'Este vídeo possui áudio ou conteúdo protegido por direitos autorais no Instagram e não é liberado para download público.',
        STORIES_REQUIRE_LOGIN:
          'O Instagram exige login para acessar Stories e Destaques. Conecte sua chave da API ScrapeCreators no menu para baixar Destaques públicos, ou use a aba "Foto de perfil".',
        SCRAPECREATORS_REQUIRED:
          'Adicione sua chave da API ScrapeCreators no menu lateral para usar este recurso.',
        AUDIO_NOT_SUPPORTED:
          'Links de página de música (/reels/audio/...) não disponibilizam o arquivo de áudio para download direto no Instagram. Cole o link de um Reel ou publicação pública específica.',
        RATE_LIMITED: 'O Instagram limitou temporariamente as consultas. Aguarde e tente novamente.',
        UPSTREAM_ERROR:
          'Erro temporário ao buscar os dados da publicação. Tente novamente em instantes.',
      },
    },
    result: {
      regionAria: 'Prévia e download da mídia',
      previewUnavailable:
        'Prévia indisponível neste navegador, mas o arquivo está pronto para download.',
      prevMedia: 'Mídia anterior',
      nextMedia: 'Próxima mídia',
      itemCounter: (current, total) => `Item ${current} / ${total}`,
      selectItem: (index) => `Selecionar item ${index}`,
      viewOnInstagram: 'Ver no Instagram',
      views: 'visualizações',
      likes: 'curtidas',
      comments: 'comentários',
      showLess: 'Mostrar menos',
      showFullCaption: 'Ver legenda completa',
      originalAudio: 'Áudio original',
      quality: 'Qualidade',
      resolution: 'Resolução',
      duration: 'Duração',
      mediaType: 'Tipo',
      size: 'Tamanho',
      imageValue: 'Imagem',
      originalDimension: 'Original',
      downloadVideo: (quality) => `Baixar vídeo ${quality}`,
      downloadPhoto: (quality) => `Baixar foto ${quality}`,
      downloading: 'Baixando...',
      downloadingPercent: (percent) => `Baixando ${percent}%`,
      downloadDone: 'Arquivo salvo',
      downloadAll: (count) => `Baixar todos (${count})`,
      bytesProgress: (received, total) => `${received} de ${total}`,
      bytesDownloaded: (received) => `${received} baixados`,
      downloadFailed: 'Não foi possível concluir o download. Busque o link novamente.',
      connectionLost: 'A conexão foi interrompida durante o download. Tente novamente.',
      copyLink: 'Copiar link original',
      copied: 'Link copiado',
      downloadCover: 'Baixar capa (JPG)',
      videoBadgeNote: 'MP4 · Sem marca d’água',
      imageBadgeNote: 'JPG · Resolução original',
      downloadMp3: 'Extrair MP3',
      extractingMp3: 'Extraindo MP3…',
      copyCaption: 'Copiar legenda',
      captionCopied: 'Legenda copiada',
      share: 'Compartilhar',
      postTypes: {
        reel: 'Reel',
        video: 'Vídeo',
        photo: 'Foto',
        carousel: 'Carrossel',
      },
    },
    history: {
      title: 'Histórico local',
      subtitle: 'Salvo apenas neste navegador para baixar novamente com um clique.',
      filterAll: 'Todos',
      filterVideos: 'Vídeos',
      filterPhotos: 'Fotos',
      clearAll: 'Limpar',
      emptyTitle: 'Nenhum download registrado ainda.',
      emptySubtitle:
        'Assim que você baixar um vídeo ou foto, ele aparecerá aqui para acesso rápido.',
      tryReference: 'Testar vídeo de referência',
      searchPlaceholder: 'Filtrar por @autor ou código',
      searchAria: 'Filtrar histórico',
      noMatches: 'Nenhum item corresponde ao filtro selecionado.',
      colPost: 'Publicação',
      colType: 'Tipo',
      colResolution: 'Resolução',
      colSize: 'Tamanho',
      colWhen: 'Quando',
      colActions: 'Ações',
      actionReload: 'Baixar novamente',
      actionOpen: 'Abrir no Instagram',
      actionRemove: 'Remover do histórico',
      justNow: 'Agora',
      minutesAgo: (m) => `Há ${m} min`,
      hoursAgo: (h) => `Há ${h} h`,
    },
    audio: {
      headline: 'Extrair MP3 & Reels por áudio viral',
      subtitle:
        'Cole o link de um Reel público para ouvir e baixar o áudio em MP3 direto no navegador — ou cole uma página /reels/audio/... com sua chave ScrapeCreators para ver os Reels virais daquele som.',
      placeholder: 'https://www.instagram.com/reel/... ou /reels/audio/444416492801171/',
      submit: 'Buscar áudio',
      loading: 'Buscando…',
      sampleLabel: 'Testar com áudio viral:',
      noteTitle: 'Sobre músicas licenciadas (/reels/audio/...)',
      noteBody:
        'O Instagram não libera MP3 direto de músicas comerciais na página de áudio. Conectando sua chave ScrapeCreators, listamos os Reels públicos que usam o som para você baixar em MP4 ou extrair o MP3 do vídeo.',
      emptyError: 'Cole um link de Reel ou de página de áudio (/reels/audio/ID/).',
      noReels: 'Nenhum Reel público foi retornado para este áudio.',
      modalTitle: 'Áudio MP3 pronto',
      stageDownloading: 'Baixando mídia para conversão…',
      stageDecoding: 'Decodificando faixa de áudio…',
      stageEncoding: 'Convertendo para MP3 (128 kbps)…',
      stageDone: 'Conversão concluída!',
      localNote: 'A conversão acontece direto no seu dispositivo com qualidade original.',
      saveMp3: 'Baixar MP3',
      close: 'Fechar',
      errorFetch: 'Não foi possível obter o vídeo para extrair o áudio. Busque o link novamente.',
      errorDecode: 'Este vídeo não possui faixa de áudio legível ou usa um formato incompatível neste navegador.',
      errorUnsupported: 'Seu navegador não suporta conversão de áudio local (Web Audio API).',
      downloadMp4: 'MP4',
      extractMp3: 'MP3',
      openReel: 'Abrir',
      reelsCount: (n) => `${n} Reels encontrados`,
    },
    toast: {
      linkCopied: 'Link copiado para a área de transferência.',
      captionCopied: 'Legenda copiada com sucesso.',
      mp3Ready: 'Áudio MP3 pronto para ouvir e baixar!',
      mp3Saved: 'Download do MP3 iniciado.',
      videoSaved: 'Download concluído!',
      historyCleared: 'Histórico limpo com sucesso.',
      historyItemRemoved: 'Item removido do histórico.',
      keySaved: 'Chave ScrapeCreators salva e validada.',
      keyRemoved: 'Chave ScrapeCreators removida.',
      shareUnavailable: 'Link copiado para compartilhar.',
      copiedShare: 'Link pronto para compartilhar!',
    },
    confirm: {
      cancel: 'Cancelar',
      clearHistoryTitle: 'Limpar todo o histórico?',
      clearHistoryBody: 'Todos os registros salvos neste navegador serão removidos permanentemente.',
      clearHistoryConfirm: 'Limpar histórico',
      removeKeyTitle: 'Remover chave ScrapeCreators?',
      removeKeyBody: 'Sua chave será apagada deste navegador e os Destaques deixarão de ser carregados.',
      removeKeyConfirm: 'Remover chave',
    },
    integrations: {
      title: 'Credencial da API ScrapeCreators',
      subtitle:
        'Conecte sua chave pessoal da ScrapeCreators para melhorar a estabilidade dos downloads de Reels, vídeos, perfis em HD e liberar o download de Destaques públicos.',
      statusConnected: 'API conectada',
      statusDisconnected: 'Nenhuma chave configurada',
      creditsLabel: (credits) => `Créditos disponíveis: ${credits.toLocaleString('pt-BR')}`,
      keyLabel: 'Sua chave da API (x-api-key)',
      keyPlaceholder: 'Cole sua chave da ScrapeCreators...',
      showKey: 'Mostrar chave',
      hideKey: 'Ocultar chave',
      saveButton: 'Salvar e validar',
      savingButton: 'Validando...',
      removeButton: 'Remover chave',
      savedNotice: 'Chave validada e salva neste navegador.',
      removedNotice: 'Chave removida deste navegador.',
      emptyKeyError: 'Cole a sua chave da API ScrapeCreators antes de salvar.',
      privacyNote:
        'Sua credencial fica salva somente neste navegador e é enviada de forma segura pelo servidor apenas no momento da consulta — nunca fica gravada em banco de dados.',
      benefitsTitle: 'O que sua chave ScrapeCreators libera',
      benefits: [
        'Extração direta e estável de Reels, vídeos, fotos e carrosséis',
        'Foto de perfil em resolução máxima (HD)',
        'Consulta e download de Destaques públicos (Highlights) do perfil',
        'Fallback automático para o modo gratuito caso os créditos acabem',
      ],
      noKeyTitle: 'Ainda não tem uma chave da ScrapeCreators?',
      noKeyBody:
        'Crie sua conta na ScrapeCreators para gerar sua API Key e acompanhar seu saldo de créditos. Se preferir usar via MCP no seu editor de código, o guia oficial também está logo abaixo.',
      signupCta: 'Criar conta na ScrapeCreators',
      docsCta: 'Ver guia MCP oficial',
      bannerTitle: 'Conecte sua API ScrapeCreators para baixar Destaques',
      bannerBody:
        'Sem a chave da API, apenas a foto de perfil HD e as publicações públicas recentes ficam disponíveis. Adicione sua credencial ou crie uma conta na ScrapeCreators.',
      bannerConfigureCta: 'Configurar chave',
      bannerSignupCta: 'Criar conta',
    },
    howItWorks: {
      title: 'Como funciona',
      steps: [
        {
          title: '01. Copie o link da publicação',
          body: 'No Instagram, abra o vídeo, Reel ou foto pública, toque em compartilhar e escolha copiar link.',
        },
        {
          title: '02. Cole no aplicativo',
          body: 'Carregue a prévia real com resolução, duração e tamanho do arquivo antes de baixar.',
        },
        {
          title: '03. Salve em qualidade original',
          body: 'Clique em baixar para transferir o MP4 ou JPG diretamente para o seu celular, tablet ou computador.',
        },
      ],
    },
    support: {
      title: 'Suporte',
      subtitle: 'Precisa de ajuda com downloads ou com sua chave de acesso?',
      close: 'Fechar suporte',
      whatsappLabel: 'WhatsApp',
      whatsappSub: 'Atendimento rápido',
      emailLabel: 'E-mail de suporte',
      helpCenterLabel: 'Abrir central de ajuda',
      faqTitle: 'Dúvidas frequentes',
      faqs: [
        {
          q: 'Funciona no iPhone (iOS) e Android?',
          a: 'Sim. No iPhone, após baixar, o arquivo vai para o app Arquivos (Downloads). No Android, aparece direto na pasta Downloads e na Galeria.',
        },
        {
          q: 'Por que um vídeo não carregou?',
          a: 'Verifique se o perfil e a publicação são públicos. Contas privadas ou vídeos com bloqueio de direitos autorais não podem ser baixados.',
        },
        {
          q: 'Como ativo o modo sem anúncios?',
          a: 'Acesse com o link contendo sua chave de acesso ou digite a chave na página de planos para liberar o modo Pro e o download em lote.',
        },
      ],
    },
    footer: {
      tagline: 'Download direto de mídias públicas do Instagram.',
      rightsNote: 'Use apenas para salvar conteúdos autorizados ou de sua autoria.',
      supportLabel: 'Suporte',
    },
    units: {
      thousand: 'mil',
      million: 'mi',
    },
    meta: {
      titleSuffix: 'Baixar vídeos do Instagram em alta qualidade',
    },
  },

  en: {
    nav: {
      home: 'Home',
      download: 'Download video',
      batch: 'Batch download',
      history: 'History',
      howItWorks: 'How it works',
      support: 'Support',
      pasteLink: 'Paste link',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      planFree: 'Free Plan',
      planPro: 'Pro Plan active',
      unlockPro: 'Enter key',
      viewPlans: 'View plans',
      features: 'Features',
      comparison: 'Compare',
      pricing: 'Pricing',
      faq: 'FAQ',
      signIn: 'Sign in',
      signOut: 'Sign out',
      openDashboard: 'Open dashboard',
      backToSite: 'Home page',
      integrations: 'ScrapeCreators API',
    },
    controls: {
      languageLabel: 'Language',
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      light: 'Light',
      dark: 'Dark',
    },
    sales: {
      eyebrow: 'iOS, Android, Tablet & Desktop',
      headline: 'Download Instagram Reels, videos & HD photos in one click.',
      subtitle:
        'Save videos, carousels, and HD profile pictures in original quality, watermark-free right in your browser. Start free or unlock ad-free Pro with batch downloads.',
      ctaFree: 'Use free now',
      ctaPro: 'Get Pro plan',
      ctaOpenApp: 'Open downloader',
      deviceNote: 'Works directly in your browser — no extra apps required.',
      benefitsTitle: 'Everything you need to save content fast',
      benefitsSubtitle:
        'Built for creators, social media teams, and anyone who needs clean video downloads every day.',
      benefits: [
        {
          title: 'Original MP4 & JPG quality',
          body: 'Saves the real file published on Instagram, keeping sharpness, audio, and aspect ratio without watermarks.',
        },
        {
          title: 'Batch download (Pro)',
          body: 'Paste multiple links at once, track each item live, and download them in an automatic queue.',
        },
        {
          title: 'Reels, photos & HD profile pics',
          body: 'Download public Reels, videos, photos, carousels, and full-size profile pictures in seconds.',
        },
        {
          title: 'Fully responsive',
          body: 'Adapted for mobile (iOS & Android), tablets, and desktops with a clean sidebar navigation.',
        },
        {
          title: 'Ad-free on Pro',
          body: 'Subscribers or access-key holders enjoy a distraction-free workspace built for speed.',
        },
        {
          title: 'Private local history',
          body: 'Recent downloads stay saved only in your browser so you can grab them again in one click.',
        },
      ],
      pricingTitle: 'Choose your plan',
      pricingSubtitle: 'Start free or unlock full ad-free access.',
      freePlanName: 'Free',
      freePlanDesc: 'Best for occasional downloads.',
      freePlanPrice: '$0',
      freePlanPeriod: '/month',
      freePlanCta: 'Continue free',
      freeFeatures: [
        'Single downloads in high quality',
        'Public Reels, videos, photos & carousels',
        'Video and cover preview before saving',
        'Local browser history',
        'Includes lightweight sponsored banners',
      ],
      proPlanName: 'Pro Ad-Free',
      proPlanDesc: 'For creators, agencies, and daily use.',
      proPlanCta: 'Get Pro plan',
      proPlanActive: 'Pro access unlocked',
      proFeatures: [
        'Zero ads and zero distractions',
        'Batch download multiple videos at once',
        'Bulk selection and automatic queue',
        'Full history with search and filters',
        'Priority email and WhatsApp support',
      ],
      keyBoxTitle: 'Already have an access key?',
      keyBoxSubtitle:
        'Enter your key below or open your access link to unlock the ad-free Pro dashboard right away.',
      keyPlaceholder: 'Enter your key',
      keySubmit: 'Activate access',
      keyVerifying: 'Checking...',
      keyInvalid: 'Invalid access key. Check your code and try again.',
      keySuccess: 'Pro access activated! Ad-free mode and batch downloads are unlocked.',
      previewTitle: 'Downloads workspace',
      previewFormat: 'MP4 HD',
      previewResolution: '720 × 1280',
      previewMode: 'Ad-free',
      previewDownloadLabel: 'Download HD video',
      previewBatchRow1: 'Reel · Editing tutorial',
      previewBatchRow2: 'Video · Summer campaign',
      previewBatchReady: 'Ready',
      comparisonTitle: 'Free vs Pro Ad-Free',
      comparisonSubtitle: 'See exactly what is included in each plan before deciding.',
      comparisonColFeature: 'Feature',
      comparisonColFree: 'Free',
      comparisonColPro: 'Pro Ad-Free',
      comparisonRows: [
        { label: 'Original quality (MP4 / JPG)', free: 'Included', pro: 'Included' },
        { label: 'No watermark', free: 'Included', pro: 'Included' },
        { label: 'Reels, videos, photos & carousels', free: 'Included', pro: 'Included' },
        { label: 'HD profile picture & recent posts', free: 'Included', pro: 'Included' },
        { label: 'Ad-free workspace', free: 'With ads', pro: '100% ad-free' },
        { label: 'Batch download (multiple links)', free: '1 at a time', pro: 'Automatic queue' },
        { label: 'Local history with search & filters', free: 'Basic', pro: 'Full' },
        { label: 'iOS, Android, tablet & desktop', free: 'Included', pro: 'Included' },
        { label: 'WhatsApp & email support', free: 'Standard', pro: 'Priority' },
      ],
      faqTitle: 'Frequently asked questions',
      faqSubtitle: 'Clear answers before starting free or upgrading to Pro.',
      faqs: [
        {
          q: 'Do I need to install an app on my phone or computer?',
          a: 'No. Everything runs right in the browser on iPhone (iOS), Android, tablets, Windows, macOS, and Linux.',
        },
        {
          q: 'What is the difference between Free and Pro?',
          a: 'The Free plan lets you download one public link at a time with a lightweight sponsored banner. Pro removes all ads, unlocks batch downloads, and includes priority support.',
        },
        {
          q: 'How does the access key work?',
          a: 'Open your access-key link or enter your key in the activation box on the home page to jump straight into the ad-free dashboard.',
        },
        {
          q: 'Can I download videos from private accounts?',
          a: 'No. The app only accesses public Instagram posts and Reels, respecting private account permissions.',
        },
        {
          q: 'Where are files saved on iPhone and Android?',
          a: 'On iPhone (Safari), files save to the Files app → Downloads. On Android (Chrome), they appear in Downloads and Gallery.',
        },
        {
          q: 'Can I cancel anytime?',
          a: 'Yes. There is no long-term lock-in — manage your plan directly via support or your payment link.',
        },
        {
          q: 'Can it download Stories and Highlights?',
          a: 'Instagram requires an account login to view Stories and Highlights, so we cannot access them without authentication. Public Reels, videos, photos, carousels, and HD profile pictures work freely.',
        },
      ],
      launchOfferLabel: 'Limited-time launch pricing',
      launchUrgencyText:
        'Special promotional rate for early subscribers. Regular pricing may apply soon.',
      fromPricePrefix: 'Was',
    },
    legal: {
      disclaimerLink: 'Disclaimer',
      privacyLink: 'Privacy',
      termsLink: 'Terms of use',
      contactPrefix: 'Contact:',
      disclaimer: {
        title: 'Disclaimer',
        paragraphs: [
          '{APP} is an independent utility and is not affiliated with, sponsored by, or endorsed by Meta Platforms, Inc. or Instagram.',
          'The service only accesses publicly available media. We do not access private accounts, bypass logins, or remove copyright protections.',
          'Users are solely responsible for how they use, store, or share downloaded media. Only save content you own or have permission to download.',
        ],
      },
      privacy: {
        title: 'Privacy Policy',
        paragraphs: [
          '{APP} does not require account registration, never asks for your Instagram password, and does not store your personal cookies or credentials.',
          'Download history, language, and theme preferences are stored exclusively in your browser (local storage) and can be cleared at any time.',
          'Pro access keys are validated securely on the server solely to enable your active session, with no data sold or shared with third parties.',
        ],
      },
      terms: {
        title: 'Terms of Use',
        paragraphs: [
          'By using {APP}, you agree to download only public media that you are legally permitted to save and never use the service for unlawful purposes.',
          'Paid plans remove in-app ads and unlock batch downloading while your subscription or access key remains active.',
          'Service availability depends on upstream public pages and may be subject to maintenance or temporary rate limits.',
        ],
      },
    },
    ads: {
      label: 'Sponsored',
      defaultTitle: 'Remove all ads and download multiple videos at once',
      defaultText:
        'Upgrade to Pro or enter your access key to use the downloader completely ad-free.',
      cta: 'Unlock Pro',
    },
    batch: {
      title: 'Batch download',
      subtitle: (max) =>
        `Paste up to ${max} public Instagram links (one per line) to fetch and download multiple videos at once.`,
      placeholder:
        'https://www.instagram.com/p/...\nhttps://www.instagram.com/reel/...\nhttps://www.instagram.com/p/...',
      textareaAria: 'List of Instagram links',
      fetchAll: 'Fetch all links',
      fetching: 'Fetching links...',
      loadSample: 'Insert sample link',
      clearList: 'Clear list',
      lockedTitle: 'Batch download is included in Pro',
      lockedSubtitle:
        'Activate your access key or upgrade to Pro to paste and download multiple videos at once without ads.',
      lockedCta: 'View plans & activate key',
      selectAll: 'Select all',
      deselectAll: 'Deselect all',
      downloadSelected: (count) => `Download selected (${count})`,
      downloadingQueue: (current, total) => `Downloading ${current} of ${total}...`,
      statusReady: 'Ready',
      statusError: 'Error',
      statusDone: 'Saved',
      statusDownloading: 'Downloading...',
      emptyNotice: 'Paste at least one valid Instagram link (one per line).',
      downloadOne: 'Download',
      limitNote: (count, max) => `${count} / ${max} links`,
      fetchingItem: (current, total) => `Fetching ${current} of ${total}...`,
      sessionExpiredTitle: 'Your Pro session expired',
      sessionExpiredSubtitle:
        'Please re-enter your access key to continue using batch downloads.',
      sessionExpiredCta: 'Reactivate access key',
    },
    downloader: {
      tabPost: 'Post / Reel',
      tabProfile: 'Profile photo',
      tabAudio: 'Audio / MP3',
      tabStories: 'Stories & Highlights',
      profileHeadline: 'Download HD profile picture',
      profileSubtitle:
        'Enter a public @username or profile URL to save the HD avatar and browse recent posts.',
      profilePlaceholder: 'https://www.instagram.com/username/ or @username',
      profileSubmit: 'Fetch profile',
      profileLoading: 'Fetching profile...',
      profileReferenceLabel: 'Sample profile:',
      profileSupportedFormats: 'HD profile photo + 6 recent public posts',
      profileEmptyError: 'Enter a valid public Instagram profile URL or @username.',
      storiesHeadline: 'Stories & Highlights',
      storiesSubtitle:
        'Paste a Story, Highlight, or @username to inspect the related public profile.',
      storiesPlaceholder: 'https://www.instagram.com/stories/username/ or @username',
      storiesSubmit: 'Check profile',
      storiesNoticeTitle: 'Stories and Highlights require Instagram login',
      storiesNoticeBody:
        'Instagram only serves active Stories and Highlights to signed-in accounts. When you provide a public profile, we still load its HD profile photo and recent public posts below.',
      storiesOpenInstagram: 'Open Stories on Instagram',
      storiesEmptyError: 'Enter a Story, Highlight, or @username.',
    },
    profile: {
      followers: 'followers',
      posts: 'posts',
      downloadAvatar: 'Download HD profile photo',
      downloadingAvatar: 'Downloading photo...',
      avatarSaved: 'Photo saved',
      avatarFailed: 'Could not download the photo. Please fetch the profile again.',
      viewProfileOnInstagram: 'View profile on Instagram',
      recentPostsTitle: 'Recent posts',
      recentPostsSubtitle: 'Select any item to load its full preview and download in HD.',
      openPost: 'Load to download',
      videoLabel: 'Video',
      photoLabel: 'Photo',
      publicStoryTitle: 'This profile has active public Stories',
      publicStoryNote:
        'Because Instagram requires login to play Stories, open the profile directly on Instagram to watch them.',
      noRecentPosts: 'No recent public posts were returned for this profile.',
      highlightsTitle: 'Public Highlights (via ScrapeCreators)',
      highlightsSubtitle: 'Click any highlight to load and download its HD videos and photos.',
      highlightLoading: 'Loading highlight...',
      highlightDownload: 'Download',
      highlightSaved: 'Saved',
      highlightEmpty: 'No items found in this highlight.',
      highlightError: 'Could not load this highlight right now.',
    },
    hero: {
      headline: 'Download video',
      subtitle:
        'Paste a public video, Reel, or carousel link to preview and save in high quality.',
      inputPlaceholder: 'https://www.instagram.com/p/...',
      inputAriaLabel: 'Instagram video or post link',
      clearTitle: 'Clear field',
      pasteTitle: 'Paste from clipboard',
      submitIdle: 'Fetch video',
      submitLoading: 'Fetching...',
      referenceLabel: 'Reference link:',
      supportedFormats: 'Public Reels, videos, photos & carousels',
      emptyClipboard: 'Your clipboard is empty.',
      clipboardDenied: 'Clipboard access denied. Paste the link with Ctrl+V.',
      clipboardFallback: 'Use Ctrl+V or tap Paste in the field above.',
      emptyUrlError: 'Paste a valid Instagram post, Reel, or video link to start.',
      loadingAria: 'Fetching video details',
    },
    error: {
      title: 'Could not load this link',
      retry: 'Try again',
      openInstagram: 'Open on Instagram',
      networkError: 'Connection to the server failed. Check your network and try again.',
      apiUnavailable:
        'The backend API (/api) is not running on this domain (error 405). Deploy the app with its Node.js server (npm start), not just static files from dist.',
      fallback: 'Could not fetch this post. Please try again.',
      byCode: {
        INVALID_URL:
          'Invalid link. Paste the full URL of a public Instagram video, Reel, photo, or post.',
        NOT_FOUND: 'Post not found. The link may be incorrect or the post was removed.',
        PRIVATE_OR_RESTRICTED:
          'Could not access this media. Make sure the account and post are public.',
        COPYRIGHT_RESTRICTED:
          'This video contains copyrighted audio or content restricted by Instagram and cannot be downloaded publicly.',
        STORIES_REQUIRE_LOGIN:
          'Instagram requires login to access Stories and Highlights. Connect your ScrapeCreators API key in the sidebar to download public Highlights, or use the "Profile photo" tab.',
        SCRAPECREATORS_REQUIRED:
          'Add your ScrapeCreators API key in the sidebar menu to use this feature.',
        AUDIO_NOT_SUPPORTED:
          'Instagram audio page links (/reels/audio/...) do not provide a public file for direct download. Paste the link to a specific public Reel or post instead.',
        RATE_LIMITED: 'Instagram temporarily limited requests. Wait a moment and try again.',
        UPSTREAM_ERROR: 'Temporary error while fetching post details. Please try again shortly.',
      },
    },
    result: {
      regionAria: 'Media preview and download',
      previewUnavailable:
        'Preview is unavailable in this browser, but the file is ready to download.',
      prevMedia: 'Previous item',
      nextMedia: 'Next item',
      itemCounter: (current, total) => `Item ${current} / ${total}`,
      selectItem: (index) => `Select item ${index}`,
      viewOnInstagram: 'View on Instagram',
      views: 'views',
      likes: 'likes',
      comments: 'comments',
      showLess: 'Show less',
      showFullCaption: 'Read full caption',
      originalAudio: 'Original audio',
      quality: 'Quality',
      resolution: 'Resolution',
      duration: 'Duration',
      mediaType: 'Type',
      size: 'Size',
      imageValue: 'Image',
      originalDimension: 'Original',
      downloadVideo: (quality) => `Download video ${quality}`,
      downloadPhoto: (quality) => `Download photo ${quality}`,
      downloading: 'Downloading...',
      downloadingPercent: (percent) => `Downloading ${percent}%`,
      downloadDone: 'File saved',
      downloadAll: (count) => `Download all (${count})`,
      bytesProgress: (received, total) => `${received} of ${total}`,
      bytesDownloaded: (received) => `${received} downloaded`,
      downloadFailed: 'Could not finish the download. Please fetch the link again.',
      connectionLost: 'Connection was interrupted during download. Please try again.',
      copyLink: 'Copy original link',
      copied: 'Link copied',
      downloadCover: 'Download cover (JPG)',
      videoBadgeNote: 'MP4 · No watermark',
      imageBadgeNote: 'JPG · Original resolution',
      downloadMp3: 'Extract MP3',
      extractingMp3: 'Extracting MP3…',
      copyCaption: 'Copy caption',
      captionCopied: 'Caption copied',
      share: 'Share',
      postTypes: {
        reel: 'Reel',
        video: 'Video',
        photo: 'Photo',
        carousel: 'Carousel',
      },
    },
    history: {
      title: 'Local history',
      subtitle: 'Stored only in this browser so you can re-download with one click.',
      filterAll: 'All',
      filterVideos: 'Videos',
      filterPhotos: 'Photos',
      clearAll: 'Clear',
      emptyTitle: 'No downloads yet.',
      emptySubtitle: 'Once you download a video or photo, it will appear here for quick access.',
      tryReference: 'Try reference video',
      searchPlaceholder: 'Filter by @author or code',
      searchAria: 'Filter history',
      noMatches: 'No items match the selected filter.',
      colPost: 'Post',
      colType: 'Type',
      colResolution: 'Resolution',
      colSize: 'Size',
      colWhen: 'When',
      colActions: 'Actions',
      actionReload: 'Download again',
      actionOpen: 'Open on Instagram',
      actionRemove: 'Remove from history',
      justNow: 'Just now',
      minutesAgo: (m) => `${m} min ago`,
      hoursAgo: (h) => `${h} h ago`,
    },
    audio: {
      headline: 'Extract MP3 & Reels by viral audio',
      subtitle:
        'Paste a public Reel link to preview and save its MP3 audio right in your browser — or paste an /reels/audio/... page with your ScrapeCreators key to browse public Reels using that sound.',
      placeholder: 'https://www.instagram.com/reel/... or /reels/audio/444416492801171/',
      submit: 'Fetch audio',
      loading: 'Fetching…',
      sampleLabel: 'Try viral audio:',
      noteTitle: 'About licensed music (/reels/audio/...)',
      noteBody:
        'Instagram does not expose direct MP3 files for commercial tracks on audio pages. With a ScrapeCreators key, we list public Reels using that sound so you can download MP4 or extract MP3 from the video.',
      emptyError: 'Paste a Reel link or an audio page link (/reels/audio/ID/).',
      noReels: 'No public Reels were returned for this audio.',
      modalTitle: 'MP3 audio ready',
      stageDownloading: 'Downloading media for conversion…',
      stageDecoding: 'Decoding audio track…',
      stageEncoding: 'Encoding to MP3 (128 kbps)…',
      stageDone: 'Conversion complete!',
      localNote: 'Conversion runs locally on your device.',
      saveMp3: 'Download MP3',
      close: 'Close',
      errorFetch: 'Could not download the video to extract audio. Please fetch the link again.',
      errorDecode: 'This video has no readable audio track or uses an unsupported format in this browser.',
      errorUnsupported: 'Your browser does not support local audio conversion (Web Audio API).',
      downloadMp4: 'MP4',
      extractMp3: 'MP3',
      openReel: 'Open',
      reelsCount: (n) => `${n} Reels found`,
    },
    toast: {
      linkCopied: 'Link copied to clipboard.',
      captionCopied: 'Caption copied successfully.',
      mp3Ready: 'MP3 audio ready to preview and download!',
      mp3Saved: 'MP3 download started.',
      videoSaved: 'Download complete!',
      historyCleared: 'History cleared.',
      historyItemRemoved: 'Item removed from history.',
      keySaved: 'ScrapeCreators key saved and verified.',
      keyRemoved: 'ScrapeCreators key removed.',
      shareUnavailable: 'Link copied to share.',
      copiedShare: 'Link ready to share!',
    },
    confirm: {
      cancel: 'Cancel',
      clearHistoryTitle: 'Clear all history?',
      clearHistoryBody: 'All records saved in this browser will be permanently removed.',
      clearHistoryConfirm: 'Clear history',
      removeKeyTitle: 'Remove ScrapeCreators key?',
      removeKeyBody: 'Your key will be deleted from this browser and Highlights will stop loading.',
      removeKeyConfirm: 'Remove key',
    },
    integrations: {
      title: 'ScrapeCreators API Credential',
      subtitle:
        'Connect your personal ScrapeCreators API key for higher reliability on Reels, videos, HD profiles, and to unlock public Highlight downloads.',
      statusConnected: 'API connected',
      statusDisconnected: 'No key configured',
      creditsLabel: (credits) => `Credits remaining: ${credits.toLocaleString('en-US')}`,
      keyLabel: 'Your API key (x-api-key)',
      keyPlaceholder: 'Paste your ScrapeCreators key...',
      showKey: 'Show key',
      hideKey: 'Hide key',
      saveButton: 'Save & verify',
      savingButton: 'Verifying...',
      removeButton: 'Remove key',
      savedNotice: 'API key verified and saved in this browser.',
      removedNotice: 'API key removed from this browser.',
      emptyKeyError: 'Paste your ScrapeCreators API key before saving.',
      privacyNote:
        'Your credential is stored only in this browser and forwarded through the server solely during requests — never persisted in a database.',
      benefitsTitle: 'What your ScrapeCreators key unlocks',
      benefits: [
        'Reliable extraction for Reels, videos, photos, and carousels',
        'Full HD profile pictures',
        'Browse and download public profile Highlights',
        'Automatic fallback to the free public mode if credits run out',
      ],
      noKeyTitle: "Don't have a ScrapeCreators key yet?",
      noKeyBody:
        'Create a ScrapeCreators account to generate your API key and track credits. You can also check the official MCP setup guide below.',
      signupCta: 'Sign up at ScrapeCreators',
      docsCta: 'View MCP guide',
      bannerTitle: 'Connect your ScrapeCreators API to download Highlights',
      bannerBody:
        'Without an API key, only HD profile pictures and recent public posts are available. Add your credential or sign up at ScrapeCreators.',
      bannerConfigureCta: 'Configure key',
      bannerSignupCta: 'Sign up',
    },
    howItWorks: {
      title: 'How it works',
      steps: [
        {
          title: '01. Copy the post link',
          body: 'On Instagram, open the public video, Reel, or photo, tap share, and copy the link.',
        },
        {
          title: '02. Paste it in the app',
          body: 'Load the real preview with resolution, duration, and file size before downloading.',
        },
        {
          title: '03. Save in original quality',
          body: 'Click download to transfer the MP4 or JPG straight to your phone, tablet, or computer.',
        },
      ],
    },
    support: {
      title: 'Support',
      subtitle: 'Need help with downloads or your access key?',
      close: 'Close support',
      whatsappLabel: 'WhatsApp',
      whatsappSub: 'Fast response',
      emailLabel: 'Support email',
      helpCenterLabel: 'Open help center',
      faqTitle: 'Frequently asked questions',
      faqs: [
        {
          q: 'Does it work on iPhone (iOS) and Android?',
          a: 'Yes. On iPhone, downloaded files appear in the Files app (Downloads). On Android, they save straight to Downloads and Gallery.',
        },
        {
          q: 'Why did a video fail to load?',
          a: 'Make sure the account and post are public. Private accounts or copyright-restricted media cannot be downloaded.',
        },
        {
          q: 'How do I enable ad-free mode?',
          a: 'Open the app using your access-key link or enter your key on the plans page to unlock Pro and batch downloads.',
        },
      ],
    },
    footer: {
      tagline: 'Direct downloads for public Instagram media.',
      rightsNote: 'Only use this tool for content you own or have permission to save.',
      supportLabel: 'Support',
    },
    units: {
      thousand: 'K',
      million: 'M',
    },
    meta: {
      titleSuffix: 'Download Instagram videos in high quality',
    },
  },

  es: {
    nav: {
      home: 'Inicio',
      download: 'Descargar video',
      batch: 'Descarga en lote',
      history: 'Historial',
      howItWorks: 'Cómo funciona',
      support: 'Soporte',
      pasteLink: 'Pegar enlace',
      openMenu: 'Abrir menú',
      closeMenu: 'Cerrar menú',
      planFree: 'Plan Gratuito',
      planPro: 'Plan Pro activo',
      unlockPro: 'Activar clave',
      viewPlans: 'Ver planes',
      features: 'Funciones',
      comparison: 'Comparativa',
      pricing: 'Planes',
      faq: 'Preguntas',
      signIn: 'Entrar',
      signOut: 'Salir',
      openDashboard: 'Abrir panel',
      backToSite: 'Página principal',
      integrations: 'API ScrapeCreators',
    },
    controls: {
      languageLabel: 'Idioma',
      switchToLight: 'Cambiar a modo claro',
      switchToDark: 'Cambiar a modo oscuro',
      light: 'Claro',
      dark: 'Oscuro',
    },
    sales: {
      eyebrow: 'iOS, Android, Tablet y Escritorio',
      headline: 'Descarga Reels, videos y fotos de Instagram en HD — en 1 clic.',
      subtitle:
        'Guarda videos, carruseles y fotos de perfil en calidad original, sin marca de agua y directo en tu navegador. Empieza gratis o activa Pro sin anuncios con descarga en lote.',
      ctaFree: 'Usar gratis ahora',
      ctaPro: 'Obtener plan Pro',
      ctaOpenApp: 'Abrir descargador',
      deviceNote: 'Funciona directo en el navegador, sin instalar apps adicionales.',
      benefitsTitle: 'Todo lo que necesitas para guardar contenido rápido',
      benefitsSubtitle:
        'Diseñado para creadores, equipos de redes y quienes descargan videos limpios cada día.',
      benefits: [
        {
          title: 'Calidad original en MP4 y JPG',
          body: 'Descarga el archivo real publicado en Instagram, conservando nitidez, audio y formato sin marcas de agua.',
        },
        {
          title: 'Descarga en lote (Pro)',
          body: 'Pega varios enlaces a la vez, sigue cada elemento en vivo y descárgalos en cola automática.',
        },
        {
          title: 'Reels, fotos y foto de perfil HD',
          body: 'Descarga Reels, videos, fotos, carruseles y la foto de perfil en alta calidad de cuentas públicas.',
        },
        {
          title: '100% adaptable',
          body: 'Interfaz optimizada para móvil (iOS y Android), tablet y computadora con menú lateral.',
        },
        {
          title: 'Sin anuncios en Pro',
          body: 'Con suscripción o clave activa disfrutas de un panel limpio y directo.',
        },
        {
          title: 'Historial privado local',
          body: 'Tus descargas recientes se guardan solo en tu navegador para volver a bajarlas con un clic.',
        },
      ],
      pricingTitle: 'Elige cómo prefieres usarlo',
      pricingSubtitle: 'Empieza gratis o desbloquea el acceso completo sin anuncios.',
      freePlanName: 'Gratuito',
      freePlanDesc: 'Ideal para descargas ocasionales.',
      freePlanPrice: '$0',
      freePlanPeriod: '/mes',
      freePlanCta: 'Continuar gratis',
      freeFeatures: [
        'Descarga individual en alta calidad',
        'Reels, videos, fotos y carruseles públicos',
        'Vista previa antes de descargar',
        'Historial local en el navegador',
        'Muestra anuncios patrocinados discretos',
      ],
      proPlanName: 'Pro Sin Anuncios',
      proPlanDesc: 'Para creadores, agencias y uso diario.',
      proPlanCta: 'Quiero el plan Pro',
      proPlanActive: 'Acceso Pro activo',
      proFeatures: [
        'Cero anuncios y cero distracciones',
        'Descarga en lote de varios videos a la vez',
        'Selección masiva y cola automática',
        'Historial completo con búsqueda y filtros',
        'Soporte prioritario por correo y WhatsApp',
      ],
      keyBoxTitle: '¿Ya tienes una clave de acceso?',
      keyBoxSubtitle:
        'Ingresa tu clave abajo o abre el enlace con tu clave para activar el modo Pro sin anuncios al instante.',
      keyPlaceholder: 'Ingresa tu clave',
      keySubmit: 'Activar acceso',
      keyVerifying: 'Validando...',
      keyInvalid: 'Clave inválida. Revisa el código e inténtalo de nuevo.',
      keySuccess: '¡Acceso Pro activado! Modo sin anuncios y descarga en lote desbloqueados.',
      previewTitle: 'Panel de descargas',
      previewFormat: 'MP4 HD',
      previewResolution: '720 × 1280',
      previewMode: 'Sin anuncios',
      previewDownloadLabel: 'Descargar video HD',
      previewBatchRow1: 'Reel · Tutorial de edición',
      previewBatchRow2: 'Video · Campaña de verano',
      previewBatchReady: 'Listo',
      comparisonTitle: 'Gratuito vs Pro Sin Anuncios',
      comparisonSubtitle: 'Compara exactamente lo que incluye cada plan antes de elegir.',
      comparisonColFeature: 'Función',
      comparisonColFree: 'Gratuito',
      comparisonColPro: 'Pro Sin Anuncios',
      comparisonRows: [
        { label: 'Calidad original (MP4 / JPG)', free: 'Incluido', pro: 'Incluido' },
        { label: 'Sin marca de agua', free: 'Incluido', pro: 'Incluido' },
        { label: 'Reels, videos, fotos y carruseles', free: 'Incluido', pro: 'Incluido' },
        { label: 'Foto de perfil HD y posts recientes', free: 'Incluido', pro: 'Incluido' },
        { label: 'Sin anuncios', free: 'Con anuncios', pro: '100% sin anuncios' },
        { label: 'Descarga en lote (varios enlaces)', free: '1 a la vez', pro: 'Cola automática' },
        { label: 'Historial local con búsqueda', free: 'Básico', pro: 'Completo' },
        { label: 'iOS, Android, tablet y escritorio', free: 'Incluido', pro: 'Incluido' },
        { label: 'Soporte por WhatsApp y correo', free: 'Estándar', pro: 'Prioritario' },
      ],
      faqTitle: 'Preguntas frecuentes',
      faqSubtitle: 'Respuestas claras antes de comenzar o activar el plan Pro.',
      faqs: [
        {
          q: '¿Necesito instalar alguna aplicación?',
          a: 'No. Funciona directamente en el navegador en iPhone (iOS), Android, tablet, Windows, macOS y Linux.',
        },
        {
          q: '¿Cuál es la diferencia entre Gratis y Pro?',
          a: 'En el plan Gratuito descargas un enlace público a la vez con un anuncio discreto. En Pro eliminas todos los anuncios, activas descargas en lote y tienes soporte prioritario.',
        },
        {
          q: '¿Cómo funciona la clave de acceso?',
          a: 'Abre tu enlace con la clave o escríbela en la caja de activación de la página inicial para entrar directo al panel sin anuncios.',
        },
        {
          q: '¿Puedo descargar videos de cuentas privadas?',
          a: 'No. Solo se accede a publicaciones y Reels públicos de Instagram, respetando la privacidad de cuentas cerradas.',
        },
        {
          q: '¿Dónde se guardan los archivos en iPhone y Android?',
          a: 'En iPhone (Safari), van a la app Archivos → Descargas. En Android (Chrome), aparecen en Descargas y Galería.',
        },
        {
          q: '¿Puedo cancelar cuando quiera?',
          a: 'Sí. Sin permanencia: gestiona tu suscripción con soporte o desde tu enlace de pago.',
        },
        {
          q: '¿Se pueden descargar Stories y Destacados?',
          a: 'Instagram exige iniciar sesión para ver Stories y Destacados, por lo que no accedemos a ellos sin autenticación. Puedes descargar Reels, videos, fotos, carruseles y la foto de perfil HD de cuentas públicas.',
        },
      ],
      launchOfferLabel: 'Precio de lanzamiento por tiempo limitado',
      launchUrgencyText:
        'Tarifa promocional para los primeros suscriptores. El precio puede actualizarse pronto.',
      fromPricePrefix: 'Antes',
    },
    legal: {
      disclaimerLink: 'Aviso legal',
      privacyLink: 'Privacidad',
      termsLink: 'Términos de uso',
      contactPrefix: 'Contacto:',
      disclaimer: {
        title: 'Aviso legal (Disclaimer)',
        paragraphs: [
          '{APP} es una herramienta independiente y no está afiliada, patrocinada ni respaldada por Meta Platforms, Inc. ni por Instagram.',
          'El servicio solo accede a contenido disponible públicamente. No accedemos a cuentas privadas, no omitimos inicios de sesión ni eliminamos protecciones de derechos de autor.',
          'Cada usuario es responsable del uso, almacenamiento y distribución de los archivos descargados. Úsalo únicamente para contenido propio o autorizado.',
        ],
      },
      privacy: {
        title: 'Política de Privacidad',
        paragraphs: [
          '{APP} no requiere registro, nunca pide tu contraseña de Instagram y no almacena tus cookies ni credenciales personales.',
          'Tu historial de descargas, idioma y tema se guardan exclusivamente en tu navegador (almacenamiento local) y puedes borrarlos cuando quieras.',
          'Las claves de acceso Pro se verifican en el servidor únicamente para habilitar tu sesión activa, sin vender ni compartir datos con terceros.',
        ],
      },
      terms: {
        title: 'Términos de Uso',
        paragraphs: [
          'Al usar {APP}, aceptas descargar únicamente contenido público que tengas permiso legal para guardar y no emplear el servicio con fines ilícitos.',
          'Los planes de pago eliminan los anuncios y habilitan la descarga en lote mientras la suscripción o clave permanezca activa.',
          'La disponibilidad depende de las páginas públicas de origen y puede presentar mantenimientos o límites temporales de solicitud.',
        ],
      },
    },
    ads: {
      label: 'Espacio patrocinado',
      defaultTitle: 'Elimina todos los anuncios y descarga varios videos a la vez',
      defaultText:
        'Activa el plan Pro o ingresa tu clave de acceso para usar el descargador completamente limpio.',
      cta: 'Activar Pro',
    },
    batch: {
      title: 'Descarga en lote',
      subtitle: (max) =>
        `Pega hasta ${max} enlaces públicos de Instagram (uno por línea) para buscar y descargar varios videos a la vez.`,
      placeholder:
        'https://www.instagram.com/p/...\nhttps://www.instagram.com/reel/...\nhttps://www.instagram.com/p/...',
      textareaAria: 'Lista de enlaces de Instagram',
      fetchAll: 'Buscar todos los enlaces',
      fetching: 'Buscando enlaces...',
      loadSample: 'Insertar enlace de ejemplo',
      clearList: 'Limpiar lista',
      lockedTitle: 'La descarga en lote es exclusiva del plan Pro',
      lockedSubtitle:
        'Activa tu clave de acceso o suscríbete al plan Pro para descargar varios videos a la vez sin anuncios.',
      lockedCta: 'Ver planes y activar clave',
      selectAll: 'Seleccionar todos',
      deselectAll: 'Deseleccionar todos',
      downloadSelected: (count) => `Descargar seleccionados (${count})`,
      downloadingQueue: (current, total) => `Descargando ${current} de ${total}...`,
      statusReady: 'Listo',
      statusError: 'Error',
      statusDone: 'Guardado',
      statusDownloading: 'Descargando...',
      emptyNotice: 'Pega al menos un enlace válido de Instagram (uno por línea).',
      downloadOne: 'Descargar',
      limitNote: (count, max) => `${count} / ${max} enlaces`,
      fetchingItem: (current, total) => `Buscando ${current} de ${total}...`,
      sessionExpiredTitle: 'Tu sesión Pro expiró',
      sessionExpiredSubtitle:
        'Vuelve a activar tu clave de acceso para continuar usando la descarga en lote.',
      sessionExpiredCta: 'Reactivar clave de acceso',
    },
    downloader: {
      tabPost: 'Publicación / Reel',
      tabProfile: 'Foto de perfil',
      tabAudio: 'Audio / MP3',
      tabStories: 'Stories y Destacados',
      profileHeadline: 'Descargar foto de perfil HD',
      profileSubtitle:
        'Ingresa un @usuario o enlace público para guardar la foto en alta calidad y ver publicaciones recientes.',
      profilePlaceholder: 'https://www.instagram.com/usuario/ o @usuario',
      profileSubmit: 'Buscar perfil',
      profileLoading: 'Buscando perfil...',
      profileReferenceLabel: 'Perfil de ejemplo:',
      profileSupportedFormats: 'Foto de perfil HD + 6 publicaciones públicas recientes',
      profileEmptyError: 'Ingresa el enlace de un perfil o @usuario público de Instagram.',
      storiesHeadline: 'Stories y Destacados',
      storiesSubtitle:
        'Pega un enlace de Story, Destacado o @usuario para consultar el perfil público relacionado.',
      storiesPlaceholder: 'https://www.instagram.com/stories/usuario/ o @usuario',
      storiesSubmit: 'Consultar perfil',
      storiesNoticeTitle: 'Stories y Destacados requieren inicio de sesión',
      storiesNoticeBody:
        'Instagram solo muestra Stories y Destacados activos a usuarios con sesión iniciada. Si ingresas un perfil público, cargamos abajo su foto HD y sus publicaciones recientes.',
      storiesOpenInstagram: 'Abrir Stories en Instagram',
      storiesEmptyError: 'Ingresa un enlace de Story, Destacado o @usuario.',
    },
    profile: {
      followers: 'seguidores',
      posts: 'publicaciones',
      downloadAvatar: 'Descargar foto de perfil HD',
      downloadingAvatar: 'Descargando foto...',
      avatarSaved: 'Foto guardada',
      avatarFailed: 'No se pudo descargar la foto. Vuelve a buscar el perfil.',
      viewProfileOnInstagram: 'Ver perfil en Instagram',
      recentPostsTitle: 'Publicaciones recientes',
      recentPostsSubtitle: 'Toca cualquier publicación para cargar la vista previa y descargar en HD.',
      openPost: 'Cargar para descargar',
      videoLabel: 'Video',
      photoLabel: 'Foto',
      publicStoryTitle: 'Este perfil tiene Stories públicos activos',
      publicStoryNote:
        'Como Instagram exige iniciar sesión para ver Stories, ábrelos directamente en Instagram.',
      noRecentPosts: 'No se encontraron publicaciones públicas recientes para este perfil.',
      highlightsTitle: 'Destacados públicos (vía ScrapeCreators)',
      highlightsSubtitle: 'Haz clic en un destacado para cargar y descargar sus videos y fotos en HD.',
      highlightLoading: 'Cargando destacado...',
      highlightDownload: 'Descargar',
      highlightSaved: 'Guardado',
      highlightEmpty: 'No se encontraron elementos en este destacado.',
      highlightError: 'No se pudo cargar este destacado ahora.',
    },
    hero: {
      headline: 'Descargar video',
      subtitle:
        'Pega el enlace de un video, Reel o carrusel público para ver la vista previa y guardar en alta calidad.',
      inputPlaceholder: 'https://www.instagram.com/p/...',
      inputAriaLabel: 'Enlace del video o publicación de Instagram',
      clearTitle: 'Limpiar campo',
      pasteTitle: 'Pegar desde el portapapeles',
      submitIdle: 'Buscar video',
      submitLoading: 'Buscando...',
      referenceLabel: 'Enlace de referencia:',
      supportedFormats: 'Reels, videos, fotos y carruseles públicos',
      emptyClipboard: 'El portapapeles está vacío.',
      clipboardDenied: 'Permiso denegado. Pega el enlace con Ctrl+V.',
      clipboardFallback: 'Usa Ctrl+V o pulsa Pegar en el campo superior.',
      emptyUrlError: 'Pega un enlace válido de Instagram para comenzar.',
      loadingAria: 'Obteniendo información del video',
    },
    error: {
      title: 'No se pudo cargar este enlace',
      retry: 'Reintentar',
      openInstagram: 'Abrir en Instagram',
      networkError: 'Error de conexión con el servidor. Revisa tu red e inténtalo de nuevo.',
      apiUnavailable:
        'La API del servidor (/api) no está activa en este dominio (error 405). Publica el proyecto con su servidor Node.js (npm start), no solo los archivos estáticos de dist.',
      fallback: 'No se pudo obtener esta publicación. Inténtalo de nuevo.',
      byCode: {
        INVALID_URL:
          'Enlace inválido. Pega la URL completa de un video, Reel, foto o publicación pública de Instagram.',
        NOT_FOUND: 'Publicación no encontrada. El enlace puede ser incorrecto o fue eliminado.',
        PRIVATE_OR_RESTRICTED:
          'No se pudo acceder a este contenido. Verifica que la cuenta y la publicación sean públicas.',
        COPYRIGHT_RESTRICTED:
          'Este video tiene audio o contenido protegido por derechos de autor en Instagram y no se libera para descarga pública.',
        STORIES_REQUIRE_LOGIN:
          'Instagram exige inicio de sesión para acceder a Stories y Destacados. Conecta tu clave de la API ScrapeCreators en el menú para descargar Destacados públicos, o usa "Foto de perfil".',
        SCRAPECREATORS_REQUIRED:
          'Agrega tu clave de la API ScrapeCreators en el menú lateral para usar esta función.',
        AUDIO_NOT_SUPPORTED:
          'Los enlaces de página de audio (/reels/audio/...) no ofrecen el archivo para descarga directa en Instagram. Pega el enlace de un Reel o publicación pública específica.',
        RATE_LIMITED: 'Instagram limitó temporalmente las consultas. Espera un momento y reintenta.',
        UPSTREAM_ERROR:
          'Error temporal al obtener los datos de la publicación. Inténtalo en unos segundos.',
      },
    },
    result: {
      regionAria: 'Vista previa y descarga',
      previewUnavailable:
        'La vista previa no está disponible en este navegador, pero el archivo está listo para descargar.',
      prevMedia: 'Elemento anterior',
      nextMedia: 'Siguiente elemento',
      itemCounter: (current, total) => `Elemento ${current} / ${total}`,
      selectItem: (index) => `Seleccionar elemento ${index}`,
      viewOnInstagram: 'Ver en Instagram',
      views: 'visualizaciones',
      likes: 'me gusta',
      comments: 'comentarios',
      showLess: 'Mostrar menos',
      showFullCaption: 'Ver descripción completa',
      originalAudio: 'Audio original',
      quality: 'Calidad',
      resolution: 'Resolución',
      duration: 'Duración',
      mediaType: 'Tipo',
      size: 'Tamaño',
      imageValue: 'Imagen',
      originalDimension: 'Original',
      downloadVideo: (quality) => `Descargar video ${quality}`,
      downloadPhoto: (quality) => `Descargar foto ${quality}`,
      downloading: 'Descargando...',
      downloadingPercent: (percent) => `Descargando ${percent}%`,
      downloadDone: 'Archivo guardado',
      downloadAll: (count) => `Descargar todos (${count})`,
      bytesProgress: (received, total) => `${received} de ${total}`,
      bytesDownloaded: (received) => `${received} descargados`,
      downloadFailed: 'No se pudo completar la descarga. Vuelve a buscar el enlace.',
      connectionLost: 'Se interrumpió la conexión durante la descarga. Inténtalo de nuevo.',
      copyLink: 'Copiar enlace original',
      copied: 'Enlace copiado',
      downloadCover: 'Descargar portada (JPG)',
      videoBadgeNote: 'MP4 · Sin marca de agua',
      imageBadgeNote: 'JPG · Resolución original',
      downloadMp3: 'Extraer MP3',
      extractingMp3: 'Extrayendo MP3…',
      copyCaption: 'Copiar texto',
      captionCopied: 'Texto copiado',
      share: 'Compartir',
      postTypes: {
        reel: 'Reel',
        video: 'Video',
        photo: 'Foto',
        carousel: 'Carrusel',
      },
    },
    history: {
      title: 'Historial local',
      subtitle: 'Guardado solo en este navegador para volver a descargar con un clic.',
      filterAll: 'Todos',
      filterVideos: 'Videos',
      filterPhotos: 'Fotos',
      clearAll: 'Limpiar',
      emptyTitle: 'Aún no hay descargas registradas.',
      emptySubtitle: 'Cuando descargues un video o foto, aparecerá aquí para acceso rápido.',
      tryReference: 'Probar video de referencia',
      searchPlaceholder: 'Filtrar por @autor o código',
      searchAria: 'Filtrar historial',
      noMatches: 'Ningún elemento coincide con el filtro.',
      colPost: 'Publicación',
      colType: 'Tipo',
      colResolution: 'Resolución',
      colSize: 'Tamaño',
      colWhen: 'Cuándo',
      colActions: 'Acciones',
      actionReload: 'Descargar de nuevo',
      actionOpen: 'Abrir en Instagram',
      actionRemove: 'Eliminar del historial',
      justNow: 'Ahora',
      minutesAgo: (m) => `Hace ${m} min`,
      hoursAgo: (h) => `Hace ${h} h`,
    },
    audio: {
      headline: 'Extraer MP3 y Reels por audio viral',
      subtitle:
        'Pega el enlace de un Reel público para escuchar y guardar su audio MP3 en el navegador — o pega una página /reels/audio/... con tu clave ScrapeCreators para ver los Reels virales de ese sonido.',
      placeholder: 'https://www.instagram.com/reel/... o /reels/audio/444416492801171/',
      submit: 'Buscar audio',
      loading: 'Buscando…',
      sampleLabel: 'Probar con audio viral:',
      noteTitle: 'Sobre música con licencia (/reels/audio/...)',
      noteBody:
        'Instagram no expone archivos MP3 directos de canciones comerciales en páginas de audio. Con tu clave ScrapeCreators, listamos los Reels públicos que usan ese sonido para descargar en MP4 o extraer MP3.',
      emptyError: 'Pega un enlace de Reel o de página de audio (/reels/audio/ID/).',
      noReels: 'No se encontraron Reels públicos para este audio.',
      modalTitle: 'Audio MP3 listo',
      stageDownloading: 'Descargando video para conversión…',
      stageDecoding: 'Decodificando pista de audio…',
      stageEncoding: 'Convirtiendo a MP3 (128 kbps)…',
      stageDone: '¡Conversión completada!',
      localNote: 'La conversión se realiza localmente en tu dispositivo.',
      saveMp3: 'Descargar MP3',
      close: 'Cerrar',
      errorFetch: 'No se pudo obtener el video para extraer el audio. Vuelve a buscar el enlace.',
      errorDecode: 'Este video no tiene una pista de audio legible o su formato no es compatible.',
      errorUnsupported: 'Tu navegador no soporta conversión de audio local (Web Audio API).',
      downloadMp4: 'MP4',
      extractMp3: 'MP3',
      openReel: 'Abrir',
      reelsCount: (n) => `${n} Reels encontrados`,
    },
    toast: {
      linkCopied: 'Enlace copiado al portapapeles.',
      captionCopied: 'Texto copiado con éxito.',
      mp3Ready: '¡Audio MP3 listo para escuchar y descargar!',
      mp3Saved: 'Descarga de MP3 iniciada.',
      videoSaved: '¡Descarga completada!',
      historyCleared: 'Historial borrado.',
      historyItemRemoved: 'Elemento eliminado del historial.',
      keySaved: 'Clave ScrapeCreators guardada y validada.',
      keyRemoved: 'Clave ScrapeCreators eliminada.',
      shareUnavailable: 'Enlace copiado para compartir.',
      copiedShare: '¡Enlace listo para compartir!',
    },
    confirm: {
      cancel: 'Cancelar',
      clearHistoryTitle: '¿Borrar todo el historial?',
      clearHistoryBody: 'Todos los registros guardados en este navegador se eliminarán permanentemente.',
      clearHistoryConfirm: 'Borrar historial',
      removeKeyTitle: '¿Eliminar clave ScrapeCreators?',
      removeKeyBody: 'Tu clave se eliminará de este navegador y los Destacados dejarán de cargarse.',
      removeKeyConfirm: 'Eliminar clave',
    },
    integrations: {
      title: 'Credencial de la API ScrapeCreators',
      subtitle:
        'Conecta tu clave personal de ScrapeCreators para mayor estabilidad en Reels, videos, perfiles en HD y desbloquear la descarga de Destacados públicos.',
      statusConnected: 'API conectada',
      statusDisconnected: 'Sin clave configurada',
      creditsLabel: (credits) => `Créditos disponibles: ${credits.toLocaleString('es-ES')}`,
      keyLabel: 'Tu clave de API (x-api-key)',
      keyPlaceholder: 'Pega tu clave de ScrapeCreators...',
      showKey: 'Mostrar clave',
      hideKey: 'Ocultar clave',
      saveButton: 'Guardar y validar',
      savingButton: 'Validando...',
      removeButton: 'Eliminar clave',
      savedNotice: 'Clave validada y guardada en este navegador.',
      removedNotice: 'Clave eliminada de este navegador.',
      emptyKeyError: 'Pega tu clave de la API ScrapeCreators antes de guardar.',
      privacyNote:
        'Tu credencial se guarda solo en este navegador y se envía por el servidor únicamente durante cada consulta — nunca se almacena en base de datos.',
      benefitsTitle: 'Qué desbloquea tu clave de ScrapeCreators',
      benefits: [
        'Extracción estable de Reels, videos, fotos y carruseles',
        'Foto de perfil en máxima resolución (HD)',
        'Consulta y descarga de Destacados públicos (Highlights)',
        'Respaldo automático al modo gratuito si se agotan los créditos',
      ],
      noKeyTitle: '¿Aún no tienes una clave de ScrapeCreators?',
      noKeyBody:
        'Crea tu cuenta en ScrapeCreators para generar tu API Key y gestionar tus créditos. Abajo también tienes la guía oficial de MCP.',
      signupCta: 'Crear cuenta en ScrapeCreators',
      docsCta: 'Ver guía MCP oficial',
      bannerTitle: 'Conecta tu API ScrapeCreators para descargar Destacados',
      bannerBody:
        'Sin clave de API solo se muestran la foto de perfil HD y publicaciones recientes. Agrega tu credencial o regístrate en ScrapeCreators.',
      bannerConfigureCta: 'Configurar clave',
      bannerSignupCta: 'Registrarse',
    },
    howItWorks: {
      title: 'Cómo funciona',
      steps: [
        {
          title: '01. Copia el enlace de la publicación',
          body: 'En Instagram, abre el video, Reel o foto pública, pulsa compartir y copia el enlace.',
        },
        {
          title: '02. Pégalo en la app',
          body: 'Carga la vista previa real con resolución, duración y tamaño antes de descargar.',
        },
        {
          title: '03. Guarda en calidad original',
          body: 'Haz clic en descargar para transferir el MP4 o JPG directo a tu teléfono, tablet o computadora.',
        },
      ],
    },
    support: {
      title: 'Soporte',
      subtitle: '¿Necesitas ayuda con descargas o con tu clave de acceso?',
      close: 'Cerrar soporte',
      whatsappLabel: 'WhatsApp',
      whatsappSub: 'Atención rápida',
      emailLabel: 'Correo de soporte',
      helpCenterLabel: 'Abrir centro de ayuda',
      faqTitle: 'Preguntas frecuentes',
      faqs: [
        {
          q: '¿Funciona en iPhone (iOS) y Android?',
          a: 'Sí. En iPhone, el archivo aparece en la app Archivos (Descargas). En Android, se guarda en Descargas y en la Galería.',
        },
        {
          q: '¿Por qué no cargó un video?',
          a: 'Verifica que la cuenta y la publicación sean públicas. Las cuentas privadas o con derechos de autor no pueden descargarse.',
        },
        {
          q: '¿Cómo activo el modo sin anuncios?',
          a: 'Abre el enlace con tu clave de acceso o escríbela en la página de planes para activar Pro y descargas en lote.',
        },
      ],
    },
    footer: {
      tagline: 'Descarga directa de contenido público de Instagram.',
      rightsNote: 'Úsalo únicamente para guardar contenido autorizado o de tu autoría.',
      supportLabel: 'Soporte',
    },
    units: {
      thousand: 'mil',
      million: 'M',
    },
    meta: {
      titleSuffix: 'Descargar videos de Instagram en alta calidad',
    },
  },
};
