export type PromptMode = 'Site' | 'YouTube' | 'Instagram';

export interface SeoPromptTemplate {
  id: string;
  order: number;
  title: string;
  build: (params: { url: string; resumo: string; mode: PromptMode }) => string;
}

function channelLabel(mode: PromptMode): string {
  if (mode === 'YouTube') return 'vídeo/canal no YouTube';
  if (mode === 'Instagram') return 'publicação/perfil no Instagram';
  return 'página do site';
}

export const SEO_PROMPT_TEMPLATES: SeoPromptTemplate[] = [
  {
    id: 'keywords',
    order: 1,
    title: '1. Prompt para Palavras-chave',
    build: ({ url, resumo, mode }) =>
      `Gerei um conteúdo (${channelLabel(mode)}) com o seguinte link: ${url || '[insira o link]'}\nConteúdo/resumo: ${resumo || '[insira o resumo]'}\n\nGere palavras-chave otimizadas para SEO, separadas por vírgulas. As palavras devem refletir o conteúdo, ter bom potencial de busca e respeitar boas práticas de SEO on-page.`,
  },
  {
    id: 'meta-description',
    order: 2,
    title: '2. Prompt para Meta Descrição',
    build: ({ url, resumo, mode }) =>
      `Com base neste ${channelLabel(mode)}: ${url || '[insira o link]'}\nConteúdo/resumo: ${resumo || '[insira o resumo]'}\n\nCrie uma meta descrição com até 150 caracteres, que seja atrativa, clara, objetiva e otimizada para SEO. Ela deve incentivar o clique nos mecanismos de busca.`,
  },
  {
    id: 'tag-title',
    order: 3,
    title: '3. Prompt para Tag Title',
    build: ({ url, resumo, mode }) =>
      `Aqui está o link e conteúdo do meu ${channelLabel(mode)}: ${url || '[insira o link]'}\nConteúdo/resumo: ${resumo || '[insira o resumo]'}\n\nGere uma tag <title> (ou título principal) para SEO com até 60 caracteres, contendo a palavra-chave principal, sendo clara, atrativa e coerente com o conteúdo.`,
  },
  {
    id: 'headings',
    order: 4,
    title: '4. Prompt para Cabeçalhos SEO (H1, H2, H3...)',
    build: ({ url, resumo, mode }) =>
      `Acesse meu ${channelLabel(mode)}: ${url || '[insira o link]'}\nCrie uma estrutura de cabeçalhos (H1, H2, H3) hierárquica e otimizada para SEO sobre o tema "${resumo || '[tema]'}".\nUse palavras-chave com bom volume de busca e mantenha os títulos claros, escaneáveis e atrativos para o usuário.`,
  },
  {
    id: 'page-copy',
    order: 5,
    title: '5. Prompt para Texto da Página',
    build: ({ url, resumo, mode }) =>
      `Acesse meu ${channelLabel(mode)}: ${url || '[insira o link]'}\nEscreva um texto otimizado para SEO sobre o tema "${resumo || '[tema]'}", com linguagem natural e escaneável,\nfocando em palavras-chave relevantes e no interesse do público-alvo.\nO tom deve ser educativo ou persuasivo. O conteúdo deve ser útil, original e bem dividido por seções.`,
  },
  {
    id: 'url-slug',
    order: 6,
    title: '6. Prompt para Slug da URL',
    build: ({ url, resumo }) =>
      `Acesse meu site: ${url || '[insira o link]'}\nGere um slug de URL otimizado para SEO com base no tema "${resumo || '[tema]'}".\nEle deve ser curto, conter a palavra-chave principal e ser fácil de ler, sem preposições ou palavras desnecessárias.\nExemplo: /sped-fiscal-obrigacoes`,
  },
  {
    id: 'friendly-url',
    order: 7,
    title: '7. Prompt para Estrutura de URL Amigável',
    build: ({ url, resumo }) =>
      `Acesse meu site: ${url || '[insira o link]'}\nCrie uma estrutura de URL amigável e explicativa para o conteúdo sobre "${resumo || '[tema]'}".\nA estrutura deve refletir a hierarquia do site e ser fácil de entender tanto por usuários quanto por mecanismos de busca.\nUse palavras-chave relevantes. Exemplo: https://www.seusite.com.br/guias/sped/sped-fiscal-obrigacoes`,
  },
];

export function buildAllPromptsText(params: {
  url: string;
  resumo: string;
  mode: PromptMode;
}): string {
  return SEO_PROMPT_TEMPLATES.map(
    (tpl) => `=== ${tpl.title} ===\n${tpl.build(params)}`,
  ).join('\n\n');
}
