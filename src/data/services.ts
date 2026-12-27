import type { BusinessFormatPlan, ServiceItem } from '@/types/content';

export const SERVICES: ServiceItem[] = [
  {
    id: 'sites-landing',
    title: 'Sites & Landing Pages',
    description:
      'Interfaces modernas, responsivas e focadas em refletir sua essência e gerar contatos qualificados.',
    iconVariant: 'arrow',
  },
  {
    id: 'ux-sistemas',
    title: 'Experiência & UX',
    description:
      'Design sob medida no Figma com identidade forte, navegação fluida e foco total na jornada do cliente.',
    iconVariant: 'user',
  },
  {
    id: 'integracoes-3d',
    title: 'Integrações & 3D',
    description:
      'React, Three.js, shaders GLSL, GSAP, WhatsApp, Instagram, Google Analytics, APIs e sistemas de pagamento.',
    iconVariant: 'gear',
  },
  {
    id: 'performance-suporte',
    title: 'Performance & Suporte',
    description:
      'SEO técnico, orientação completa de domínio e hospedagem e acompanhamento contínuo pós-lançamento.',
    iconVariant: 'check',
    highlighted: true,
  },
];

export const BUSINESS_PLANS: BusinessFormatPlan[] = [
  {
    id: 'essencial',
    name: 'Essencial — Landing Page',
    subtitle: 'Ideal para lançamentos, captação de leads e validação rápida.',
    deliveryEstimate: 'Prazo médio: 7 a 14 dias úteis',
    features: [
      'Página exclusiva 100% responsiva (desktop, tablet e celular)',
      'SEO on-page estruturado e carregamento ultra-rápido',
      'Integração direta com WhatsApp, Analytics e redes sociais',
      'Orientação completa de domínio e hospedagem',
    ],
    whatsappContext:
      'Olá Caio! Tenho interesse no formato Essencial — Landing Page da DeckCode. Podemos conversar sobre meu projeto?',
  },
  {
    id: 'institucional-pro',
    name: 'Institucional Pro',
    subtitle: 'Presença digital sólida para empresas e marcas em crescimento.',
    deliveryEstimate: 'Prazo médio: 3 a 5 semanas',
    recommended: true,
    features: [
      'Múltiplas páginas (Home, Serviços, Portfólio, Sobre e Contato)',
      'Arquitetura moderna em React ou CMS sob medida (WordPress / Joomla)',
      'Schema.org, Open Graph completo e otimização Core Web Vitals',
      'Integrações com formulários, CRM, WhatsApp e pagamentos',
    ],
    whatsappContext:
      'Olá Caio! Quero solicitar um orçamento para o formato Institucional Pro da DeckCode.',
  },
  {
    id: 'premium-3d',
    name: 'Premium 3D & Sistemas',
    subtitle: 'Experiências interativas memoráveis e sistemas web sob medida.',
    deliveryEstimate: 'Prazo médio: 5 a 10 semanas',
    features: [
      'Cenas 3D (Three.js), shaders interativos e coreografias GSAP',
      'Sistemas web personalizados, simuladores e ferramentas interativas',
      'Arquitetura modular escalável (TypeScript + APIs externas)',
      'Suporte técnico dedicado e plano opcional de evolução contínua',
    ],
    whatsappContext:
      'Olá Caio! Quero conversar sobre um projeto Premium 3D / Sistema Web com a DeckCode.',
  },
];
