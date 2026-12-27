import type { ProjectCaseDetail, ProjectCategory } from '@/types/project';
import type { ClientMark } from '@/types/content';

// Screenshots oficiais dos 14 sites do portfólio DeckCode
import img3dop from '@/assets/projects/site-3dop.png';
import imgChronos from '@/assets/projects/site-chronos.png';
import imgKorpusGeneses from '@/assets/projects/site-korpus-geneses.png';
import imgBpwl from '@/assets/projects/site-bpwl.png';
import imgProjetando from '@/assets/projects/site-projetando.png';
import imgContabilDay from '@/assets/projects/site-contabil-day.png';
import imgEcontadorSollo from '@/assets/projects/site-econtador-sollo.png';
import imgConexaoErp from '@/assets/projects/site-conexao-erp.png';
import imgContabilIa from '@/assets/projects/site-contabil-ia.png';
import imgNfStock from '@/assets/projects/site-nf-stock.png';
import imgCineEma from '@/assets/projects/site-cine-ema.png';
import imgAlterdataXp from '@/assets/projects/site-alterdata-experience.png';
import imgAlterdata from '@/assets/projects/site-alterdata.png';
import imgEmpreendimento from '@/assets/projects/site-empreendimento-projetando.png';

// Cenários editoriais existentes (fallback)
import scene3dop from '@/assets/portfolio-scenes/scene-3dop.jpg';
import sceneChronos from '@/assets/portfolio-scenes/scene-chronos.jpg';
import sceneKorpusGeneses from '@/assets/portfolio-scenes/scene-korpus-geneses.jpg';
import sceneBpwl from '@/assets/portfolio-scenes/scene-bpwl.jpg';
import sceneNfStock from '@/assets/portfolio-scenes/scene-nf-stock.jpg';
import sceneAlterdata from '@/assets/portfolio-scenes/scene-alterdata.jpg';
import sceneEcontadorSollo from '@/assets/portfolio-scenes/scene-econtador-sollo.jpg';
import sceneContabilDay from '@/assets/portfolio-scenes/scene-contabil-day.jpg';
import sceneConexaoErp from '@/assets/portfolio-scenes/scene-conexao-erp.jpg';
import sceneContabilIa from '@/assets/portfolio-scenes/scene-contabil-ia.jpg';
import sceneAlterdataXp from '@/assets/portfolio-scenes/scene-alterdata-experience.jpg';
import sceneProjetando from '@/assets/portfolio-scenes/scene-projetando.jpg';
import sceneCineEma from '@/assets/portfolio-scenes/scene-cine-ema.jpg';
import sceneEmpreendimento from '@/assets/portfolio-scenes/scene-empreendimento-projetando.jpg';

// Logos oficiais dos clientes/projetos
import logo3dop from '@/assets/clients/logo-3dop.svg';
import logoChronos from '@/assets/clients/logo-chronos.svg';
import logoKorpusGeneses from '@/assets/clients/logo-korpus-geneses.svg';
import logoBpwl from '@/assets/clients/logo-bpwl.webp';
import logoProjetando from '@/assets/clients/logo-projetando.png';
import logoContabilDay from '@/assets/clients/logo-contabil-day.svg';
import logoEcontadorSollo from '@/assets/clients/logo-econtador-sollo.svg';
import logoConexaoErp from '@/assets/clients/logo-conexao-erp.svg';
import logoContabilIa from '@/assets/clients/logo-contabil-ia.svg';
import logoNfStock from '@/assets/clients/logo-nf-stock.svg';
import logoCineEma from '@/assets/clients/logo-cineema.webp';
import logoAlterdataXp from '@/assets/clients/logo-alterdata-xp.png';
import logoAlterdata from '@/assets/clients/logo-alterdata.svg';

export const PROJECT_CATEGORIES: Array<{ id: 'all' | ProjectCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'alterdata-saas', label: 'SaaS & Tech' },
  { id: 'eventos', label: 'Eventos' },
  { id: 'institucional', label: 'Institucional & Imobiliário' },
  { id: 'cultura', label: 'Cultura' },
];

export const PROJECTS: ProjectCaseDetail[] = [
  {
    slug: 'site-3dop',
    title: 'Site 3DOP',
    shortTitle: '3DOP',
    displayLines: ['3DOP', 'Impressão 3D'],
    client: '3DOP',
    category: 'alterdata-saas',
    categoryLabel: 'SaaS & 3D',
    tagline: 'Site oficial de gestão inteligente, precificação real e produção para impressão 3D.',
    liveUrl: 'https://3dop.com.br/',
    screenshot: img3dop,
    sceneImage: scene3dop,
    clientLogo: logo3dop,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#3A1E12', to: '#0A0A0A' },
    shaderAccentRgb: [0.99, 0.61, 0.36],
    headline: '3DOP — Gestão Estratégica para Impressão 3D',
    introParagraphs: [
      'O site institucional da 3DOP apresenta uma plataforma SaaS especializada em fazendas e estúdios de impressão 3D, traduzindo precisão técnica em uma experiência escura de alto impacto com cenografia WebGL 3D e simulação interativa de custos.',
    ],
    highlights: [
      {
        title: 'Hero 3D Interativo & Identidade de Alto Contraste',
        description:
          'Abertura com cena 3D de impressora e emblema iridescente da marca sobre fundo obsidiana com feixes quentes em âmbar.',
      },
      {
        title: 'Simulação de Custo Real em Tempo Real',
        description:
          'Demonstração interativa de custo por grama de filamento, energia elétrica, depreciação de máquina e margem líquida em segundos.',
      },
      {
        title: 'Vitrine de Telas & Fluxo Operacional',
        description:
          'Carrossel de recursos reais cobrindo precificação, fluxo Kanban de bancada, controle de estoque em gramas, planos e FAQ completo.',
      },
    ],
    closingParagraph:
      'Um site comercial orientado à conversão que transforma uma operação complexa de impressão 3D em uma narrativa clara e memorável.',
    metrics: [
      { value: 'Real-time', label: 'simulação de custo por grama' },
      { value: '100%', label: 'foco em estúdios e fazendas 3D' },
    ],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'GSAP', 'WebGL'],
    videoDesktop: '/media/cases/site-3dop-desktop.mp4',
    videoMobile: '/media/cases/site-3dop-mobile.mp4',
    posterWebp: '/media/cases/site-3dop-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-3dop-desktop.mp4',
        mobile: '/media/cases/site-3dop-mobile.mp4',
        poster: '/media/cases/site-3dop-poster.webp',
        caption: 'Hero 3D ao vivo em 3dop.com.br e simulação interativa de custo real',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-3dop-clip2-desktop.mp4',
        mobile: '/media/cases/site-3dop-clip2-mobile.mp4',
        poster: '/media/cases/site-3dop-clip2-poster.webp',
        caption: 'Vitrine de recursos reais: precificação, fluxo Kanban e estoque em gramas',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'left', widthClass: 'md:col-start-1 md:col-end-8', aspect: 16 / 9 },
  },
  {
    slug: 'site-bpwl',
    title: 'Site BPWL',
    shortTitle: 'BPWL',
    displayLines: ['BPWL', 'Incorporadora'],
    client: 'BPWL Incorporação',
    category: 'institucional',
    categoryLabel: 'Imobiliário 3D',
    tagline: 'Experiência arquitetônica com maquetes 3D interativas e portfólio de 21 empreendimentos.',
    liveUrl: 'https://logical-aliceblue-dogfish-61.hostingersite.com/',
    screenshot: imgBpwl,
    sceneImage: sceneBpwl,
    clientLogo: logoBpwl,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#232833', to: '#0A0A0A' },
    shaderAccentRgb: [0.96, 0.82, 0.48],
    headline: 'BPWL — Incorporação e Construção em Teresópolis',
    introParagraphs: [
      'O novo site institucional da BPWL eleva a apresentação de empreendimentos residenciais e corporativos de alto padrão em Teresópolis/RJ, combinando tipografia monumental, estética editorial em crepúsculo e maquetes arquitetônicas 3D guiadas pelo scroll.',
    ],
    highlights: [
      {
        title: 'Hero Arquitetônico Guiado pelo Scroll',
        description:
          'Edifícios 3D (Bliss Homes, Summit Corporate e Botânico) emergem diante da marca BPWL desfocada com hotspots interativos e card em vidro fosco.',
      },
      {
        title: 'Indicadores de Solidez & Credibilidade',
        description:
          'Contadores animados destacando fundação em 2006, 100% de obras entregues no prazo, 21 empreendimentos e mais de 1.000 unidades entregues.',
      },
      {
        title: 'Estúdio de Maquetes 3D & Catálogo',
        description:
          'Grade de empreendimentos com acesso ao Estúdio 3D em tela cheia (14 a 17 pranchas por obra) e carrossel completo do portfólio.',
      },
    ],
    closingParagraph:
      'Uma vitrine imobiliária autoral que une sofisticação arquitetônica e interatividade 3D direto no navegador.',
    metrics: [
      { value: '21', label: 'empreendimentos no portfólio' },
      { value: '+1.000', label: 'unidades entregues desde 2006' },
    ],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Three.js', 'WebGL'],
    videoDesktop: '/media/cases/site-bpwl-desktop.mp4',
    videoMobile: '/media/cases/site-bpwl-mobile.mp4',
    posterWebp: '/media/cases/site-bpwl-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-bpwl-desktop.mp4',
        mobile: '/media/cases/site-bpwl-mobile.mp4',
        poster: '/media/cases/site-bpwl-poster.webp',
        caption: 'Hero com edifícios 3D sobre a Serra dos Órgãos e indicadores de credibilidade',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-bpwl-clip2-desktop.mp4',
        mobile: '/media/cases/site-bpwl-clip2-mobile.mp4',
        poster: '/media/cases/site-bpwl-clip2-poster.webp',
        caption: 'Grade de maquetes 3D interativas e carrossel completo de 21 projetos',
        aspect: 16 / 9,
      },
    ],
    gridLayout: {
      align: 'right',
      widthClass: 'md:col-start-8 md:col-end-13',
      aspect: 16 / 10,
      shiftClass: 'md:mt-[11vw]',
    },
  },
  {
    slug: 'site-korpus-geneses',
    title: 'Site Korpus Geneses',
    shortTitle: 'Korpus Geneses',
    displayLines: ['Korpus', 'Geneses'],
    client: 'Korpus Geneses',
    category: 'alterdata-saas',
    categoryLabel: 'Atlas 3D & Saúde',
    tagline: 'Site oficial do atlas anatômico 3D interativo e simulador biomecânico no navegador.',
    liveUrl: 'https://korpusgeneses.com.br/',
    screenshot: imgKorpusGeneses,
    sceneImage: sceneKorpusGeneses,
    clientLogo: logoKorpusGeneses,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#0A2538', to: '#0A0A0A' },
    shaderAccentRgb: [0.32, 0.78, 0.96],
    headline: 'Korpus Geneses — Atlas Anatômico 3D e Biomecânica',
    introParagraphs: [
      'O site da Korpus Geneses traduz tecnologia clínica e ciência do movimento em uma estética blueprint-navy luminosa, apresentando ao vivo o atlas anatômico 3D no navegador e demonstrações interativas para estudantes, personais, academias e clínicas.',
    ],
    highlights: [
      {
        title: 'Torso 3D Interativo por Camadas no Hero',
        description:
          'Modelo wireframe iluminado permitindo alternar em tempo real entre os sistemas Esquelético, Muscular, Órgãos e SNC e Vascular.',
      },
      {
        title: 'Simulador de Máquinas em SVG a 60 FPS',
        description:
          'Seção interativa que permite testar exercícios com controle de velocidade e visualização das fases concêntrica e excêntrica.',
      },
      {
        title: 'Gravações de Estúdio & Segmentos',
        description:
          'Navegação dedicada por abas mostrando camadas clínicas, gestão de academia, ficha A4 e busca rápida Ctrl+K.',
      },
    ],
    closingParagraph:
      'Uma página tecnológica e didática que comprova o valor do produto logo na primeira dobra com interatividade real.',
    metrics: [
      { value: '238 / 89', label: 'ossos e músculos em 3D' },
      { value: '18', label: 'máquinas animadas em SVG' },
    ],
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Three.js', 'WebGL', 'GSAP'],
    videoDesktop: '/media/cases/site-korpus-geneses-desktop.mp4',
    videoMobile: '/media/cases/site-korpus-geneses-mobile.mp4',
    posterWebp: '/media/cases/site-korpus-geneses-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-korpus-geneses-desktop.mp4',
        mobile: '/media/cases/site-korpus-geneses-mobile.mp4',
        poster: '/media/cases/site-korpus-geneses-poster.webp',
        caption: 'Hero com torso 3D wireframe e troca de camadas anatômicas ao vivo',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-korpus-geneses-clip2-desktop.mp4',
        mobile: '/media/cases/site-korpus-geneses-clip2-mobile.mp4',
        poster: '/media/cases/site-korpus-geneses-clip2-poster.webp',
        caption: 'Sincronização anatômica em tempo real, máquinas SVG e ficha A4',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'right', widthClass: 'md:col-start-5 md:col-end-13', aspect: 16 / 9 },
  },
  {
    slug: 'site-chronos',
    title: 'Site Chronos',
    shortTitle: 'Chronos',
    displayLines: ['Chronos', 'Suite'],
    client: 'Chronos',
    category: 'alterdata-saas',
    categoryLabel: 'SaaS & Produtividade',
    tagline: 'Site oficial de controle de ponto inteligente, Kanban e faturamento auditável.',
    liveUrl: 'https://chronos.dev.br/',
    screenshot: imgChronos,
    sceneImage: sceneChronos,
    clientLogo: logoChronos,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#092438', to: '#0A0A0A' },
    shaderAccentRgb: [0.22, 0.74, 0.97],
    headline: 'Chronos — Controle de Ponto, Kanban e Faturamento',
    introParagraphs: [
      'O site institucional da Chronos foi construído com iluminação volumétrica em azul-marinho e ciano elétrico para apresentar uma suíte de produtividade que conecta cronômetro persistente, detecção inteligente de lacunas e faturamento transparente ao cliente.',
    ],
    highlights: [
      {
        title: 'Hero com Iluminação Volumétrica & Mockup Vivo',
        description:
          'Apresentação imediata da proposta de valor acompanhada de painel operacional interativo com indicadores em tempo real.',
      },
      {
        title: 'Apontamento Inteligente & Mandala de Módulos',
        description:
          'Alternância entre Cronômetro na Tarefa e detecção automática de brechas sem sobreposição, além de engrenagem interativa do ecossistema.',
      },
      {
        title: 'Simulador de ROI & Governança',
        description:
          'Controles deslizantes que calculam a margem recuperada conforme o tamanho da equipe e o valor médio da hora trabalhada.',
      },
    ],
    closingParagraph:
      'Uma vitrine SaaS direta e interativa que transforma governança de horas em ganho financeiro mensurável.',
    metrics: [
      { value: '+35%', label: 'margem recuperada destacada' },
      { value: '100%', label: 'horas auditáveis e imutáveis' },
    ],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Canvas', 'WebGL'],
    videoDesktop: '/media/cases/site-chronos-desktop.mp4',
    videoMobile: '/media/cases/site-chronos-mobile.mp4',
    posterWebp: '/media/cases/site-chronos-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-chronos-desktop.mp4',
        mobile: '/media/cases/site-chronos-mobile.mp4',
        poster: '/media/cases/site-chronos-poster.webp',
        caption: 'Hero volumétrico e demonstração do painel operacional Chronos',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-chronos-clip2-desktop.mp4',
        mobile: '/media/cases/site-chronos-clip2-mobile.mp4',
        poster: '/media/cases/site-chronos-clip2-poster.webp',
        caption: 'Apontamento inteligente de lacunas, métricas e mandala do ecossistema',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'left', widthClass: 'md:col-start-1 md:col-end-9', aspect: 16 / 9 },
  },
  {
    slug: 'site-nf-stock',
    title: 'Site nf-stock',
    shortTitle: 'nf-stock',
    displayLines: ['nf-stock', 'Fiscal IA'],
    client: 'nf-stock × Alterdata',
    category: 'alterdata-saas',
    categoryLabel: 'SaaS & Fiscal',
    tagline: 'Automação fiscal inteligente e guarda segura de documentos XML.',
    liveUrl: 'https://nfstock.com.br/',
    screenshot: imgNfStock,
    sceneImage: sceneNfStock,
    clientLogo: logoNfStock,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#17345A', to: '#0A0A0A' },
    shaderAccentRgb: [0.95, 0.76, 0.68],
    headline: 'nf-stock — Automação Fiscal Inteligente',
    introParagraphs: [
      'O site nf-stock foi desenvolvido para apresentar uma solução tecnológica avançada da Alterdata, focada em automação fiscal e armazenamento seguro de documentos XML. O portal comunica de forma clara como a plataforma impulsionada por IA transforma a gestão de notas fiscais para empresas de todos os portes.',
    ],
    highlights: [
      {
        title: 'Proposta de Valor Centralizada',
        description:
          'Destaca imediatamente automação fiscal inteligente e armazenamento seguro de XML para NF-e, NFCe/CFe, CTe e NFSe com a chamada "É rápido, é fácil, é NFSTOCK!".',
      },
      {
        title: 'Segmentação de Público',
        description:
          'Comunicação direcionada com jornadas específicas para Pequenas Empresas, Grandes Empresas, Escritórios Contábeis e Administradoras de Condomínios.',
      },
      {
        title: 'Prova Social e Escala',
        description:
          'Números expressivos como mais de 5,9 bilhões de documentos armazenados e mais de 412 mil empresas ativas, acompanhados de depoimentos reais.',
      },
      {
        title: 'Transparência e API',
        description:
          'Planos claros, tabela comparativa frente a concorrentes e documentação da integração via API para gestão personalizada.',
      },
    ],
    closingParagraph:
      'Um portal estruturado como motor comercial de alta conversão, educando o mercado e apresentando o nf-stock como padrão em gestão fiscal.',
    metrics: [
      { value: '5,9 bi+', label: 'documentos XML armazenados' },
      { value: '412 mil+', label: 'empresas ativas na plataforma' },
    ],
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Joomla', 'YOOtheme', 'SEO'],
    videoDesktop: '/media/cases/site-nf-stock-desktop.mp4',
    videoMobile: '/media/cases/site-nf-stock-mobile.mp4',
    posterWebp: '/media/cases/site-nf-stock-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-nf-stock-desktop.mp4',
        mobile: '/media/cases/site-nf-stock-mobile.mp4',
        poster: '/media/cases/site-nf-stock-poster.webp',
        caption: 'Hero, proposta de valor e indicadores de escala ao vivo em nfstock.com.br',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-nf-stock-clip2-desktop.mp4',
        mobile: '/media/cases/site-nf-stock-clip2-mobile.mp4',
        poster: '/media/cases/site-nf-stock-clip2-poster.webp',
        caption: 'Seções segmentadas, depoimentos interativos e cobertura nacional de UFs',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'left', widthClass: 'md:col-start-1 md:col-end-8', aspect: 16 / 9 },
  },
  {
    slug: 'site-conexao-erp',
    title: 'Site Conexão ERP',
    shortTitle: 'Conexão ERP',
    displayLines: ['Conexão', 'ERP'],
    client: 'Conexão ERP × Alterdata',
    category: 'alterdata-saas',
    categoryLabel: 'Programa & Simulador',
    tagline: 'Programa de indicações Alterdata com simulador interativo de ganhos.',
    liveUrl: 'https://conexaoerp.com.br/',
    screenshot: imgConexaoErp,
    sceneImage: sceneConexaoErp,
    clientLogo: logoConexaoErp,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#2B1F4E', to: '#0A0A0A' },
    shaderAccentRgb: [0.62, 0.36, 0.87],
    headline: 'Conexão ERP — Simulador & Programa de Indicação',
    introParagraphs: [
      'O Conexão ERP foi criado como plataforma central para o programa de indicações da Alterdata, permitindo que qualquer parceiro transforme conexões profissionais em renda recorrente com cálculo transparente em tempo real.',
    ],
    highlights: [
      {
        title: 'Proposta de Valor Direta',
        description:
          'Comunicação direta de 10% de comissão recorrente sobre cada cliente indicado por até 36 meses ("Indicou? Fechou? Ganhou!").',
      },
      {
        title: 'Simulador Interativo de Ganhos',
        description:
          'Controle deslizante em tempo real que calcula o potencial de lucro acumulado ao longo de 36 meses conforme o volume de indicações.',
      },
      {
        title: 'Fluxo Mobile-First e FAQ Completo',
        description:
          'Recebimento via cashback ou Pix, jornada de cadastro ágil e FAQ detalhado para Pessoa Física e Jurídica.',
      },
    ],
    closingParagraph:
      'Uma experiência digital clara e interativa que converte visitantes em indicadores ativos com simulação imediata de retorno.',
    metrics: [
      { value: '10%', label: 'comissão recorrente por indicação' },
      { value: '36 meses', label: 'de recorrência simulável' },
    ],
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-conexao-erp-desktop.mp4',
    videoMobile: '/media/cases/site-conexao-erp-mobile.mp4',
    posterWebp: '/media/cases/site-conexao-erp-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-conexao-erp-desktop.mp4',
        mobile: '/media/cases/site-conexao-erp-mobile.mp4',
        poster: '/media/cases/site-conexao-erp-poster.webp',
        caption: 'Hero assimétrico e interação ao vivo no Simulador de Comissões',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-conexao-erp-clip2-desktop.mp4',
        mobile: '/media/cases/site-conexao-erp-clip2-mobile.mp4',
        poster: '/media/cases/site-conexao-erp-clip2-poster.webp',
        caption: 'Jornada de indicação em 3 passos, benefícios e FAQ interativo',
        aspect: 16 / 9,
      },
    ],
    gridLayout: {
      align: 'right',
      widthClass: 'md:col-start-8 md:col-end-13',
      aspect: 16 / 10,
      shiftClass: 'md:mt-[12vw]',
    },
  },
  {
    slug: 'site-alterdata',
    title: 'Site Alterdata',
    shortTitle: 'Alterdata',
    displayLines: ['Portal', 'Alterdata'],
    client: 'Alterdata Software',
    category: 'alterdata-saas',
    categoryLabel: 'Portal Corporativo',
    tagline: 'Principal portal institucional da líder em software com 35+ anos.',
    liveUrl: 'https://www.alterdata.com.br/',
    screenshot: imgAlterdata,
    sceneImage: sceneAlterdata,
    clientLogo: logoAlterdata,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#17345A', to: '#0A0A0A' },
    shaderAccentRgb: [0.5, 0.75, 1.0],
    headline: 'Portal Institucional Alterdata Software',
    introParagraphs: [
      'O portal institucional da Alterdata é o principal ponto de contato digital de uma das maiores empresas de software do país, organizando um ecossistema completo de soluções contábeis, empresariais, imobiliárias e de gestão para mais de 1 milhão de usuários.',
    ],
    highlights: [
      {
        title: 'Navegação Segmentada por Solução',
        description:
          'Arquitetura de informação clara dividindo Contábil, Empresarial, Imobiliário e Gestão para conduzir o visitante rapidamente ao produto certo.',
      },
      {
        title: 'Autoridade Institucional e Prova Social',
        description:
          'História de mais de 35 anos, prêmios, Alterdata Social, localizador de filiais, blog, podcast e Universidade Alterdata (UCA).',
      },
      {
        title: 'Múltiplos Canais de Conversão',
        description:
          'Fluxos dedicados para agendamento de demonstração, chat comercial, 0800 e portal de carreiras.',
      },
    ],
    closingParagraph:
      'A face digital da Alterdata, unindo clareza corporativa, captação de leads e escala de conteúdo.',
    metrics: [
      { value: '1M+', label: 'usuários atendidos' },
      { value: '35+ anos', label: 'de liderança em software' },
    ],
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'PHP', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-alterdata-desktop.mp4',
    videoMobile: '/media/cases/site-alterdata-mobile.mp4',
    posterWebp: '/media/cases/site-alterdata-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-alterdata-desktop.mp4',
        mobile: '/media/cases/site-alterdata-mobile.mp4',
        poster: '/media/cases/site-alterdata-poster.webp',
        caption: 'Navegação institucional, números de autoridade e soluções corporativas',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-alterdata-clip2-desktop.mp4',
        mobile: '/media/cases/site-alterdata-clip2-mobile.mp4',
        poster: '/media/cases/site-alterdata-clip2-poster.webp',
        caption: 'Ecossistema de marcas, unidades de negócios e canais de contato',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'right', widthClass: 'md:col-start-5 md:col-end-13', aspect: 16 / 9 },
  },
  {
    slug: 'site-alterdata-experience',
    title: 'Site Alterdata Experience',
    shortTitle: 'Alterdata Experience',
    displayLines: ['Alterdata', 'Experience'],
    client: 'Alterdata Experience',
    category: 'eventos',
    categoryLabel: 'Evento Itinerante',
    tagline: 'Hub do evento itinerante de inovação e tecnologia empresarial pelo Brasil.',
    liveUrl: 'https://experience.alterdata.com.br/',
    screenshot: imgAlterdataXp,
    sceneImage: sceneAlterdataXp,
    clientLogo: logoAlterdataXp,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#0D293E', to: '#0A0A0A' },
    shaderAccentRgb: [0.3, 0.82, 0.96],
    headline: 'Alterdata Experience — Inovação pelo Brasil',
    introParagraphs: [
      'O Alterdata Experience conecta lideranças e empresários em diversas capitais do Brasil com conteúdo exclusivo, palestras e o espaço Trade Innovation — traduzido digitalmente em uma experiência noturna de alto contraste e ritmo editorial.',
    ],
    highlights: [
      {
        title: 'Identidade Noturna com Vídeo Ambiente',
        description:
          'Hero em azul profundo com vídeo de palco ao fundo, mapa pontilhado do Brasil e tipografia de alto impacto.',
      },
      {
        title: 'Inscrição por Cidade & Palestrantes',
        description:
          'Carrossel de palestrantes, grade de cidades (São Paulo, Brasília, Porto Alegre) e galeria de edições anteriores.',
      },
      {
        title: 'Trade Innovation & Networking',
        description:
          'Destaque para estandes interativos de tecnologia e experiências presenciais com parceiros.',
      },
    ],
    closingParagraph:
      'Uma vitrine dinâmica construída para gerar inscrições qualificadas em cada parada do roadshow nacional.',
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-alterdata-experience-desktop.mp4',
    videoMobile: '/media/cases/site-alterdata-experience-mobile.mp4',
    posterWebp: '/media/cases/site-alterdata-experience-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-alterdata-experience-desktop.mp4',
        mobile: '/media/cases/site-alterdata-experience-mobile.mp4',
        poster: '/media/cases/site-alterdata-experience-poster.webp',
        caption: 'Hero com vídeo ambiente, pilares do evento e contadores de impacto',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-alterdata-experience-clip2-desktop.mp4',
        mobile: '/media/cases/site-alterdata-experience-clip2-mobile.mp4',
        poster: '/media/cases/site-alterdata-experience-clip2-poster.webp',
        caption: 'Carrossel de palestrantes, próximas cidades e galeria de edições',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'left', widthClass: 'md:col-start-1 md:col-end-9', aspect: 16 / 9 },
  },
  {
    slug: 'site-econtador-sollo',
    title: 'Site eContador Sollo',
    shortTitle: 'eContador Sollo',
    displayLines: ['eContador', 'Sollo'],
    client: 'eContador Sollo × Alterdata',
    category: 'alterdata-saas',
    categoryLabel: 'Plataforma',
    tagline: 'Plataforma inteligente que conecta escritórios contábeis e clientes.',
    liveUrl: 'https://econtadorsollo.com.br/',
    screenshot: imgEcontadorSollo,
    sceneImage: sceneEcontadorSollo,
    clientLogo: logoEcontadorSollo,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#341522', to: '#0A0A0A' },
    shaderAccentRgb: [0.85, 0.35, 0.42],
    headline: 'Plataforma eContador Sollo',
    introParagraphs: [
      'O eContador Sollo transforma a rotina dos escritórios contábeis conectando escritório e clientes em um único ambiente inteligente — compatível com todos os sistemas do mercado.',
    ],
    highlights: [
      {
        title: 'Seletor Interativo de Módulos',
        description:
          'Apresentação viva dos módulos eSindical (IA), eEscriture, eTarefas, eDrive e UpDocs com demonstração interativa na própria página.',
      },
      {
        title: 'Atendimento Omnichannel & eBot',
        description:
          'Integração centralizada com WhatsApp, robô assistente, protocolos digitais de leitura e gestão documental na nuvem.',
      },
    ],
    closingParagraph:
      'Design funcional orientado à clareza de produto, simplificando uma plataforma robusta em uma narrativa direta.',
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'UIkit', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-econtador-sollo-desktop.mp4',
    videoMobile: '/media/cases/site-econtador-sollo-mobile.mp4',
    posterWebp: '/media/cases/site-econtador-sollo-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-econtador-sollo-desktop.mp4',
        mobile: '/media/cases/site-econtador-sollo-mobile.mp4',
        poster: '/media/cases/site-econtador-sollo-poster.webp',
        caption: 'Apresentação dos pilares da plataforma e seletor de módulos inteligentes',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-econtador-sollo-clip2-desktop.mp4',
        mobile: '/media/cases/site-econtador-sollo-clip2-mobile.mp4',
        poster: '/media/cases/site-econtador-sollo-clip2-poster.webp',
        caption: 'Automação WhatsApp eBot, gestão de certidões e fluxos contábeis',
        aspect: 16 / 9,
      },
    ],
    gridLayout: {
      align: 'left',
      widthClass: 'md:col-start-2 md:col-end-9',
      aspect: 16 / 9,
      shiftClass: 'md:mt-[6vw]',
    },
  },
  {
    slug: 'site-contabil-day',
    title: 'Site Contabil Day',
    shortTitle: 'Contabil Day',
    displayLines: ['Contabil', 'Day'],
    client: 'Contabil Day × Alterdata',
    category: 'eventos',
    categoryLabel: 'Evento',
    tagline: 'Hub digital do Maior Evento Contábil do Brasil no ExpoMag RJ.',
    liveUrl: 'https://contabilday.com/',
    screenshot: imgContabilDay,
    sceneImage: sceneContabilDay,
    clientLogo: logoContabilDay,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#122038', to: '#0A0A0A' },
    shaderAccentRgb: [0.42, 0.68, 0.96],
    headline: 'Contábil Day — Maior Evento Contábil do Brasil',
    introParagraphs: [
      'O portal oficial do Contábil Day centraliza a divulgação, os grandes nomes do palco e o ecossistema de patrocinadores de um encontro de mais de 1.000 participantes sediado no ExpoMag, Rio de Janeiro.',
    ],
    highlights: [
      {
        title: 'Presença de Palco & Marquee Dinâmico',
        description:
          'Estética noturna cinematográfica com faixas tipográficas em movimento, vídeo recap e cartões de métricas (+1.000 participantes, +16 palestrantes, +10h).',
      },
      {
        title: 'Vitrine de Palestrantes & Patrocinadores',
        description:
          'Carrossel completo dos palestrantes principais e área comercial dedicada a marcas patrocinadoras.',
      },
    ],
    closingParagraph:
      'Hub central de marketing e conversão conectando participantes, palestrantes e patrocinadores.',
    metrics: [
      { value: '+1.000', label: 'participantes presenciais' },
      { value: '+10h', label: 'de conteúdo no palco principal' },
    ],
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-contabil-day-desktop.mp4',
    videoMobile: '/media/cases/site-contabil-day-mobile.mp4',
    posterWebp: '/media/cases/site-contabil-day-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-contabil-day-desktop.mp4',
        mobile: '/media/cases/site-contabil-day-mobile.mp4',
        poster: '/media/cases/site-contabil-day-poster.webp',
        caption: 'Hero escuro, faixas dinâmicas e indicadores do evento no Rio de Janeiro',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-contabil-day-clip2-desktop.mp4',
        mobile: '/media/cases/site-contabil-day-clip2-mobile.mp4',
        poster: '/media/cases/site-contabil-day-clip2-poster.webp',
        caption: 'Carrossel de palestrantes, patrocínio e programação oficial',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'right', widthClass: 'md:col-start-9 md:col-end-13', aspect: 16 / 10 },
  },
  {
    slug: 'site-projetando',
    title: 'Site Projetando',
    shortTitle: 'Projetando',
    displayLines: ['Projetando', 'Planejados'],
    client: 'Projetando Planejados',
    category: 'institucional',
    categoryLabel: 'Institucional',
    tagline: 'Vitrine digital sob medida para móveis planejados personalizados.',
    liveUrl: 'https://empreendimento.planejadosprojetando.com.br/',
    screenshot: imgProjetando,
    sceneImage: sceneProjetando,
    clientLogo: logoProjetando,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#28261E', to: '#0A0A0A' },
    shaderAccentRgb: [0.85, 0.78, 0.65],
    headline: 'Projetando — Móveis Planejados Sob Medida',
    introParagraphs: [
      'A vitrine digital da Projetando Planejados une arquitetura acolhedora, vídeo de fundo em tela cheia e navegação intuitiva por ambientes — conduzindo o cliente da inspiração inicial ao agendamento de projeto gratuito.',
    ],
    highlights: [
      {
        title: 'Showroom & Escolha por Ambiente',
        description:
          'Seletor interativo para Sala, Cozinha, Dormitório, Banheiro, Área Gourmet e Comercial, além de Paleta de Cores e Antes e Depois.',
      },
      {
        title: 'Diferenciais Claros & Localização',
        description:
          'Destaque para Projeto Grátis, Soluções Inovadoras e Obra com Apoio integrados ao mapa do showroom.',
      },
    ],
    closingParagraph:
      'Um site institucional sofisticado que traduz o cuidado artesanal da marca em presença digital.',
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Figma', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-projetando-desktop.mp4',
    videoMobile: '/media/cases/site-projetando-mobile.mp4',
    posterWebp: '/media/cases/site-projetando-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-projetando-desktop.mp4',
        mobile: '/media/cases/site-projetando-mobile.mp4',
        poster: '/media/cases/site-projetando-poster.webp',
        caption: 'Hero com vídeo arquitetônico e pilares de atendimento Projetando',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-projetando-clip2-desktop.mp4',
        mobile: '/media/cases/site-projetando-clip2-mobile.mp4',
        poster: '/media/cases/site-projetando-clip2-poster.webp',
        caption: 'Galeria de interiores sob medida e seletor por ambiente',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'left', widthClass: 'md:col-start-1 md:col-end-8', aspect: 16 / 9 },
  },
  {
    slug: 'site-empreendimento-projetando',
    title: 'Site Recanto das Águas',
    shortTitle: 'Recanto das Águas',
    displayLines: ['Recanto', 'das Águas'],
    client: 'Projetando × Recanto das Águas',
    category: 'institucional',
    categoryLabel: 'Imobiliário',
    tagline: 'Plataforma exclusiva de decoração planejada por planta e unidade.',
    liveUrl: 'https://planejadosprojetando.com.br/',
    screenshot: imgEmpreendimento,
    sceneImage: sceneEmpreendimento,
    clientLogo: logoProjetando,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#1E2C24', to: '#0A0A0A' },
    shaderAccentRgb: [0.76, 0.84, 0.58],
    headline: 'Recanto das Águas — Planejados por Unidade',
    introParagraphs: [
      'Criada em parceria com a Projetando exclusivamente para os moradores do condomínio Recanto das Águas, a plataforma permite explorar projetos de interiores sob medida filtrados exatamente pela tipologia e número do apartamento ou casa.',
    ],
    highlights: [
      {
        title: 'Filtro Direto por Bloco e Unidade',
        description:
          'Seleção interativa para Blocos 1–3, Blocos 4–17, Casa Garden e Sobrados de 2 e 3 quartos com acesso direto aos projetos de cada planta.',
      },
      {
        title: 'Paletas & Renders 3D em Carrossel',
        description:
          'Apresentação full-bleed dos ambientes planejados e seção de combinação de acabamentos.',
      },
    ],
    closingParagraph:
      'Uma ponte personalizada entre a marcenaria sob medida e novos moradores do empreendimento.',
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Figma', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-empreendimento-projetando-desktop.mp4',
    videoMobile: '/media/cases/site-empreendimento-projetando-mobile.mp4',
    posterWebp: '/media/cases/site-empreendimento-projetando-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-empreendimento-projetando-desktop.mp4',
        mobile: '/media/cases/site-empreendimento-projetando-mobile.mp4',
        poster: '/media/cases/site-empreendimento-projetando-poster.webp',
        caption: 'Hero imobiliário full-bleed e carrossel de projetos planejados',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-empreendimento-projetando-clip2-desktop.mp4',
        mobile: '/media/cases/site-empreendimento-projetando-clip2-mobile.mp4',
        poster: '/media/cases/site-empreendimento-projetando-clip2-poster.webp',
        caption: 'Seletor interativo de blocos, unidades e paletas de acabamento',
        aspect: 16 / 9,
      },
    ],
    gridLayout: {
      align: 'right',
      widthClass: 'md:col-start-5 md:col-end-13',
      aspect: 16 / 9,
    },
  },
  {
    slug: 'site-contabil-ia',
    title: 'Site IA Contabil Experience',
    shortTitle: 'IA Contabil XP',
    displayLines: ['IA Contabil', 'Experience'],
    client: 'IA Contabil Experience × Alterdata',
    category: 'eventos',
    categoryLabel: 'Evento & IA',
    tagline: 'Divulgação e vendas do evento de Inteligência Artificial na contabilidade.',
    liveUrl: 'https://www.contabilxp.com.br/',
    screenshot: imgContabilIa,
    sceneImage: sceneContabilIa,
    clientLogo: logoContabilIa,
    isAlterdataAttribution: true,
    cardGradient: { from: '#0A0A0A', via: '#10243C', to: '#0A0A0A' },
    shaderAccentRgb: [0.35, 0.72, 0.96],
    headline: 'IA Contabil Experience — O Futuro da Contabilidade',
    introParagraphs: [
      'Projetado para ser o principal canal de divulgação e inscrições do evento de Inteligência Artificial aplicada ao setor contábil, reunindo lideranças do Grupo Alterdata, workshops hands-on e urgência de conversão.',
    ],
    highlights: [
      {
        title: 'Comunicação Futurista & Palestrantes',
        description:
          'Chamada de alto impacto com biografias de lideranças da Alterdata e foco em aplicação prática de IA.',
      },
      {
        title: 'Cronograma Hands-On & Conversão',
        description:
          'Grade completa por horário, contador regressivo, vagas limitadas e área dedicada a patrocinadores.',
      },
    ],
    closingParagraph:
      'Página de vendas e posicionamento desenhada para comunicar claramente a revolução da IA na contabilidade.',
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-contabil-ia-desktop.mp4',
    videoMobile: '/media/cases/site-contabil-ia-mobile.mp4',
    posterWebp: '/media/cases/site-contabil-ia-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-contabil-ia-desktop.mp4',
        mobile: '/media/cases/site-contabil-ia-mobile.mp4',
        poster: '/media/cases/site-contabil-ia-poster.webp',
        caption: 'Registro panorâmico animado do site oficial IA Contabil Experience',
        aspect: 16 / 9,
      },
    ],
    gridLayout: { align: 'left', widthClass: 'md:col-start-1 md:col-end-8', aspect: 16 / 9 },
  },
  {
    slug: 'site-cine-ema',
    title: 'Site Festival Cine.Ema',
    shortTitle: 'Cine.Ema',
    displayLines: ['Festival', 'Cine.Ema'],
    client: 'Festival Nacional Cine.Ema',
    category: 'cultura',
    categoryLabel: 'Cultura & Cinema',
    tagline: 'Cinema virtual e votação online do Festival Nacional de Cinema Ambiental.',
    liveUrl: 'https://mostra.cineema.com.br/',
    screenshot: imgCineEma,
    sceneImage: sceneCineEma,
    clientLogo: logoCineEma,
    isAlterdataAttribution: false,
    cardGradient: { from: '#0A0A0A', via: '#172E22', to: '#0A0A0A' },
    shaderAccentRgb: [0.46, 0.78, 0.56],
    headline: 'Festival Cine.Ema — Cinema Ambiental Online',
    introParagraphs: [
      'Plataforma digital que transformou o Festival Nacional de Cinema Ambiental do Espírito Santo em um cinema virtual acessível a todo o Brasil, hospedando mostras por categoria, faixa etária e sistema de votação popular.',
    ],
    highlights: [
      {
        title: 'Mostras Online & Voto Popular',
        description:
          'Exibição direta organizada em Documentário, Ficção, Animação e Experimental, com sistema interativo de votação do público.',
      },
      {
        title: 'Identidade Ilustrada & Acessibilidade',
        description:
          'Direção de arte autoral combinando ilustração brasileira orgânica e divisão dedicada entre Mostra Cine.Ema e Mostra Cine.Eminha.',
      },
    ],
    closingParagraph:
      'Uma experiência cultural acessível e envolvente levando cinema ambiental a espectadores de todo o país.',
    stack: ['HTML 5', 'CSS 3', 'JavaScript', 'PHP', 'Joomla', 'YOOtheme'],
    videoDesktop: '/media/cases/site-cine-ema-desktop.mp4',
    videoMobile: '/media/cases/site-cine-ema-mobile.mp4',
    posterWebp: '/media/cases/site-cine-ema-poster.webp',
    caseVideos: [
      {
        desktop: '/media/cases/site-cine-ema-desktop.mp4',
        mobile: '/media/cases/site-cine-ema-mobile.mp4',
        poster: '/media/cases/site-cine-ema-poster.webp',
        caption: 'Edição ilustrada ao vivo em mostra.cineema.com.br',
        aspect: 16 / 9,
      },
      {
        desktop: '/media/cases/site-cine-ema-clip2-desktop.mp4',
        mobile: '/media/cases/site-cine-ema-clip2-mobile.mp4',
        poster: '/media/cases/site-cine-ema-clip2-poster.webp',
        caption: 'Vitrine completa da mostra online de filmes e votação do público',
        aspect: 16 / 9,
      },
    ],
    gridLayout: {
      align: 'right',
      widthClass: 'md:col-start-8 md:col-end-13',
      aspect: 16 / 10,
      shiftClass: 'md:mt-[10vw]',
    },
  },
];

export const CLIENT_MARKS: ClientMark[] = [
  { id: '3dop', name: '3DOP', logoUrl: logo3dop, projectSlug: 'site-3dop' },
  { id: 'bpwl', name: 'BPWL', logoUrl: logoBpwl, projectSlug: 'site-bpwl' },
  { id: 'korpus-geneses', name: 'Korpus Geneses', logoUrl: logoKorpusGeneses, projectSlug: 'site-korpus-geneses' },
  { id: 'chronos', name: 'Chronos', logoUrl: logoChronos, projectSlug: 'site-chronos' },
  { id: 'alterdata', name: 'Alterdata', logoUrl: logoAlterdata, projectSlug: 'site-alterdata', isAlterdata: true },
  { id: 'nf-stock', name: 'nf-stock', logoUrl: logoNfStock, projectSlug: 'site-nf-stock', isAlterdata: true },
  { id: 'econtador', name: 'eContador Sollo', logoUrl: logoEcontadorSollo, projectSlug: 'site-econtador-sollo', isAlterdata: true },
  { id: 'conexao-erp', name: 'Conexão ERP', logoUrl: logoConexaoErp, projectSlug: 'site-conexao-erp', isAlterdata: true },
  { id: 'contabil-day', name: 'Contabil Day', logoUrl: logoContabilDay, projectSlug: 'site-contabil-day', isAlterdata: true },
  { id: 'contabil-ia', name: 'IA Contabil XP', logoUrl: logoContabilIa, projectSlug: 'site-contabil-ia', isAlterdata: true },
  { id: 'alterdata-xp', name: 'Alterdata Experience', logoUrl: logoAlterdataXp, projectSlug: 'site-alterdata-experience', isAlterdata: true },
  { id: 'projetando', name: 'Projetando', logoUrl: logoProjetando, projectSlug: 'site-projetando' },
  { id: 'cine-ema', name: 'Cine.Ema', logoUrl: logoCineEma, projectSlug: 'site-cine-ema' },
];

export function getProjectBySlug(slug: string): ProjectCaseDetail | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
