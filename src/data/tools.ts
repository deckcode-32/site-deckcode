import type { ToolItem } from '@/types/content';

export const TOOLS: ToolItem[] = [
  {
    id: 'marcador-de-ponto',
    slug: 'marcador-de-ponto',
    path: '/ferramentas/marcador-de-ponto',
    name: 'Marcador de Ponto',
    shortDescription:
      'Cronômetro inteligente para controlar sua jornada, registrar pausas, incluir observações e exportar tudo em planilha CSV.',
    benefit: 'Persistência local + CSV pronto para Excel',
    iconName: 'clock',
  },
  {
    id: 'chat-gpt',
    slug: 'chat-gpt',
    path: '/ferramentas/chat-gpt',
    name: 'Gerador de Prompts SEO',
    shortDescription:
      'Crie 7 prompts profissionais de SEO para ChatGPT sob medida para Site, YouTube ou Instagram e copie com um clique.',
    benefit: 'Palavras-chave, Meta, Title, H1–H3, Slug e Copy',
    iconName: 'sparkles',
  },
  {
    id: 'gerador-qr-code',
    slug: 'gerador-qr-code',
    path: '/ferramentas/gerador-qr-code',
    name: 'Gerador de QR Code',
    shortDescription:
      'Personalize cores, fundo transparente, margem e logo central (PNG/JPG até 200KB), baixe em PNG ou SVG e salve no histórico.',
    benefit: 'Exportação PNG/SVG em alta definição',
    iconName: 'qr',
  },
];
