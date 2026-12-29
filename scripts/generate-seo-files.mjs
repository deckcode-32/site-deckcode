import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PROJECTS_FILE = path.join(ROOT, 'src', 'data', 'projects.ts');

const SITE_URL = (process.env.SITE_URL || 'https://deckcode.com.br').replace(/\/+$/, '');

/**
 * Returns the last git commit date (YYYY-MM-DD) for a given file path,
 * falling back to the file's mtime if git is unavailable or the file is untracked.
 */
function getLastModDate(filePath) {
  try {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
    const out = execSync(`git log -1 --format=%cs -- "${rel}"`, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // Fallback below
  }
  try {
    const stat = fs.statSync(filePath);
    return stat.mtime.toISOString().slice(0, 10);
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Extracts project entries (slug, title, tagline, categoryLabel, liveUrl)
 * directly from src/data/projects.ts so sitemap.xml and llms.txt stay in sync automatically.
 */
function parseProjects() {
  const source = fs.readFileSync(PROJECTS_FILE, 'utf8');
  const marker = 'export const PROJECTS: ProjectCaseDetail[] = [';
  const start = source.indexOf(marker);
  if (start === -1) {
    throw new Error('Could not locate PROJECTS array in src/data/projects.ts');
  }
  const endMarker = 'export const CLIENT_MARKS:';
  const end = source.indexOf(endMarker, start);
  const block = end === -1 ? source.slice(start) : source.slice(start, end);

  const projects = [];
  const slugRegex = /slug:\s*'([^']+)'/g;
  const matches = [...block.matchAll(slugRegex)];

  for (let i = 0; i < matches.length; i++) {
    const slug = matches[i][1];
    const sliceStart = matches[i].index;
    const sliceEnd = i + 1 < matches.length ? matches[i + 1].index : block.length;
    const chunk = block.slice(sliceStart, sliceEnd);

    const pick = (field) => {
      const m = chunk.match(new RegExp(`${field}:\\s*'([^']*)'`));
      return m ? m[1] : '';
    };

    projects.push({
      slug,
      title: pick('title'),
      categoryLabel: pick('categoryLabel'),
      tagline: pick('tagline'),
      liveUrl: pick('liveUrl'),
    });
  }

  return projects;
}

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSitemapXml(routes) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const route of routes) {
    const loc = `${SITE_URL}${route.path}`;
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(loc)}</loc>`);
    if (route.lastmod) {
      lines.push(`    <lastmod>${route.lastmod}</lastmod>`);
    }
    lines.push('  </url>');
  }

  lines.push('</urlset>');
  lines.push('');
  return lines.join('\n');
}

function buildLlmsTxt(projects, staticRoutes) {
  const lines = [
    '# DeckCode',
    '',
    '> DeckCode é um estúdio independente de engenharia digital e desenvolvimento web fundado por Caio Moura em Teresópolis, RJ, Brasil. Especializado em sites modernos, experiências WebGL 3D, shaders GLSL, animações GSAP, landing pages de alta conversão e sistemas web sob medida.',
    '',
    '## Informações principais',
    `- Site oficial: ${SITE_URL}/`,
    '- Fundador: Caio Moura (Desenvolvedor Web com mais de 5 anos de experiência; atuação na Alterdata Software)',
    '- Localização: Teresópolis, Rio de Janeiro, Brasil',
    '- Área de atuação: Brasil (atendimento remoto e presencial na Região Serrana/RJ)',
    '- E-mail: contato@deckcode.com.br',
    '- WhatsApp: +55 21 96851-9893',
    '',
    '## Serviços',
    '- Desenvolvimento de sites institucionais modernos, responsivos e otimizados para SEO',
    '- Landing pages de alta conversão',
    '- Experiências imersivas em WebGL, Three.js e shaders GLSL interativos',
    '- Animações de alta fluidez com GSAP e scroll coreografado',
    '- Sistemas web sob medida em React, Next.js e TypeScript',
    '- Otimização de performance, Core Web Vitals, SEO técnico e GEO (AI Search)',
    '',
    '## Páginas principais',
  ];

  for (const route of staticRoutes) {
    lines.push(`- [${route.label}](${SITE_URL}${route.path}): ${route.description}`);
  }

  lines.push('');
  lines.push('## Portfólio selecionado');
  for (const project of projects) {
    const label = project.title || project.slug;
    const cat = project.categoryLabel ? ` (${project.categoryLabel})` : '';
    const desc = project.tagline || 'Case de desenvolvimento web da DeckCode.';
    lines.push(`- [${label}${cat}](${SITE_URL}/portfolio/${project.slug}): ${desc}`);
  }

  lines.push('');
  lines.push('## Sitemap');
  lines.push(`- [Sitemap XML](${SITE_URL}/sitemap.xml)`);
  lines.push('');
  return lines.join('\n');
}

function main() {
  const projects = parseProjects();
  const projectsLastMod = getLastModDate(PROJECTS_FILE);

  const staticRoutes = [
    {
      path: '/',
      label: 'Início',
      description: 'Apresentação da DeckCode, manifesto, serviços, cases em destaque e FAQ.',
      file: path.join(ROOT, 'src', 'pages', 'HomePage.tsx'),
    },
    {
      path: '/portfolio',
      label: 'Portfólio',
      description: `Galeria completa com ${projects.length} sites desenvolvidos pela DeckCode.`,
      file: PROJECTS_FILE,
    },
    {
      path: '/ferramentas',
      label: 'Ferramentas Gratuitas',
      description: 'Hub de ferramentas web gratuitas criadas pela DeckCode.',
      file: path.join(ROOT, 'src', 'pages', 'ToolsHubPage.tsx'),
    },
    {
      path: '/ferramentas/marcador-de-ponto',
      label: 'Marcador de Ponto Online',
      description: 'Ferramenta gratuita para controle de horas trabalhadas com anotações e exportação CSV.',
      file: path.join(ROOT, 'src', 'pages', 'tools', 'TimeTrackerPage.tsx'),
    },
    {
      path: '/ferramentas/chat-gpt',
      label: 'Gerador de Prompts SEO para ChatGPT',
      description: 'Gere 7 prompts otimizados para SEO adaptados para Site, YouTube ou Instagram.',
      file: path.join(ROOT, 'src', 'pages', 'tools', 'SeoPromptsPage.tsx'),
    },
    {
      path: '/ferramentas/gerador-qr-code',
      label: 'Gerador de QR Code com Logo',
      description: 'Crie QR Codes personalizados com cores, fundo transparente e logo central em PNG ou SVG.',
      file: path.join(ROOT, 'src', 'pages', 'tools', 'QrGeneratorPage.tsx'),
    },
  ];

  const sitemapRoutes = [
    ...staticRoutes.map((r) => ({
      path: r.path,
      lastmod: getLastModDate(r.file),
    })),
    ...projects.map((p) => ({
      path: `/portfolio/${p.slug}`,
      lastmod: projectsLastMod,
    })),
  ];

  if (!fs.existsSync(PUBLIC_DIR)) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  }

  const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
  const llmsPath = path.join(PUBLIC_DIR, 'llms.txt');

  fs.writeFileSync(sitemapPath, buildSitemapXml(sitemapRoutes), 'utf8');
  fs.writeFileSync(llmsPath, buildLlmsTxt(projects, staticRoutes), 'utf8');

  console.log(
    `[seo] Generated sitemap.xml (${sitemapRoutes.length} URLs) and llms.txt (${projects.length} projects) for ${SITE_URL}`,
  );
}

main();
