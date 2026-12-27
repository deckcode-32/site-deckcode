/**
 * Dados oficiais da marca DeckCode extraídos de https://deckcode.com.br/
 * Paths SVG preservados literalmente de logo-deckcode.svg e favicon.svg.
 */
export const CAREER_START_YEAR = 2021;

export function getYearsOfExperience(now: Date = new Date()): number {
  return Math.max(5, now.getFullYear() - CAREER_START_YEAR);
}

const currentYearsOfExperience = getYearsOfExperience();

export const BRAND = {
  name: 'DeckCode',
  wordmark: 'deckCode',
  founder: 'Caio Moura',
  role: 'Desenvolvedor Web & Fundador da DeckCode',
  companyExperience: 'Alterdata Software',
  careerStartYear: CAREER_START_YEAR,
  yearsExperience: `${currentYearsOfExperience}+`,
  domain: 'https://deckcode.com.br',
  email: 'contato@deckcode.com.br',
  location: 'Teresópolis, RJ — Brasil',
  whatsappPhone: '5521968519893',
  whatsappDisplay: '+55 21 96851-9893',
  tagline: 'Dê vida às suas ideias com um site único.',
  heroDescription:
    'Desenvolvo sites que refletem sua essência e apresentam seu trabalho de forma clara e profissional. Cada detalhe é pensado para que suas ideias ganhem vida online com personalidade e propósito.',
  aboutParagraphs: [
    `Sou programador web com mais de ${currentYearsOfExperience} anos de experiência no desenvolvimento de soluções digitais. Atualmente, atuo na Alterdata Software como desenvolvedor web, contribuindo para projetos que exigem qualidade, inovação e eficiência.`,
    'Além disso, sou fundador da DeckCode, empresa especializada na criação de sites modernos e funcionais, onde ajudo empresas e profissionais a se destacarem no meio digital.',
    'Minha paixão pela programação vai além do código: gosto de transformar ideias em experiências digitais que realmente fazem a diferença.',
  ],
  especialidadesIntro:
    'Sou desenvolvedor web, com experiência na criação de sites e sistemas voltados para a web. Atuo no desenvolvimento de interfaces modernas e funcionais, além de implementar soluções que unem praticidade, desempenho e boas práticas de programação.',
  colors: {
    canvas: '#0C1016',
    surface: '#212529',
    cyan: '#0086BA',
    cyanBright: '#00C2FF',
    silver: '#BAC0DD',
    ice: '#E6EAF6',
  },
} as const;

/**
 * Paths vetoriais exatos do ícone oficial de onda dupla em logo-deckcode.svg
 * ViewBox do emblema isolado: 0 0 104 117 (com pequena margem segura)
 */
export const DECKCODE_MARK_PATHS = {
  viewBox: '-2 -2 106 121',
  cyanWave:
    'M77.0623 78C136.562 53 59.0623 113.5 39.0623 116C19.0623 118.5 1.06226 98.9868 1.06226 78C1.06226 57.0132 18.0754 40 39.0623 40C60.0491 40 17.5623 103 77.0623 78Z',
  silverWave:
    'M22.0623 38.2169C-37.4377 63.2168 40.0623 2.71685 60.0623 0.216855C80.0623 -2.28314 98.0623 17.23 98.0623 38.2169C98.0623 59.2037 81.0491 76.2169 60.0623 76.2169C39.0754 76.2169 81.5623 13.2169 22.0623 38.2169Z',
} as const;
