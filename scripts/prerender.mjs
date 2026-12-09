// Pré-renderização das páginas públicas (roda depois de "vite build" e "vite build --ssr").
// Para cada rota de src/rotas-publicas.jsx grava um HTML com o conteúdo já pronto, título,
// descrição, canonical, Open Graph e JSON-LD próprios. Gera também app.html (área restrita),
// 404.html, sitemap.xml, llms.txt, index.md e o cartão do servidor MCP.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(raiz, 'dist');
const ssr = join(raiz, 'dist-ssr');

const { render, rotasPublicas, rota404 } = await import(pathToFileURL(join(ssr, 'entry-server.js')).href);
const { URL_SITE } = await import(pathToFileURL(join(raiz, 'src/conteudo/site.js')).href);
const { llmsTxt, indexMd, cartaoMcp } = await import(pathToFileURL(join(raiz, 'server/conteudo/ia.js')).href);

const modelo = readFileSync(join(dist, 'index.html'), 'utf8');
if (!modelo.includes('<!--app-head-->') || !modelo.includes('<div id="root"><!--app-html--></div>')) {
  throw new Error('index.html sem os marcadores <!--app-head--> e <!--app-html-->');
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON dentro de <script>: impede que "</script>" no texto feche a tag.
const jsonSeguro = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function cabeca({ caminho, titulo, descricao, jsonLd = [], semIndice = false }) {
  const url = `${URL_SITE}${caminho === '/' ? '/' : caminho}`;
  const imagem = `${URL_SITE}/images/og-image-v2.jpg`;
  const linhas = [
    `<title>${esc(titulo)}</title>`,
    `<meta name="description" content="${esc(descricao)}" />`,
    semIndice ? '<meta name="robots" content="noindex, nofollow" />' : `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:locale" content="pt_BR" />',
    '<meta property="og:site_name" content="Arkosys" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(titulo)}" />`,
    `<meta property="og:description" content="${esc(descricao)}" />`,
    `<meta property="og:image" content="${imagem}" />`,
    '<meta property="og:image:width" content="1376" />',
    '<meta property="og:image:height" content="768" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(titulo)}" />`,
    `<meta name="twitter:description" content="${esc(descricao)}" />`,
    `<meta name="twitter:image" content="${imagem}" />`,
  ];
  if (jsonLd.length) {
    linhas.push(`<script type="application/ld+json">${jsonSeguro({ '@context': 'https://schema.org', '@graph': jsonLd })}</script>`);
  }
  return linhas.join('\n    ');
}

function pagina(rota, { comConteudo = true } = {}) {
  const html = comConteudo ? render(rota.caminho) : '';
  const atributo = comConteudo ? ` data-rota="${rota.caminho}"` : '';
  return modelo
    .replace('<!--app-head-->', cabeca(rota))
    .replace('<div id="root"><!--app-html--></div>', `<div id="root"${atributo}>${html}</div>`);
}

const gravar = (arquivo, conteudo) => {
  const destino = join(dist, arquivo);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, conteudo);
  console.log(`  ${arquivo.padEnd(40)} ${(Buffer.byteLength(conteudo) / 1024).toFixed(1)} kB`);
};

console.log('Pré-renderização:');
for (const rota of rotasPublicas) gravar(rota.arquivo, pagina(rota));
gravar(rota404.arquivo, pagina(rota404));
// Área restrita (painel, portal, entrar): contêiner vazio, fora do índice dos buscadores.
gravar('app.html', pagina({ caminho: '/app', titulo: 'Arkosys — Área restrita', descricao: 'Área restrita da Arkosys.', semIndice: true }, { comConteudo: false }));

const hoje = new Date().toISOString().slice(0, 10);
gravar('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...rotasPublicas.map((r) => `  <url><loc>${URL_SITE}${r.caminho}</loc><lastmod>${hoje}</lastmod></url>`),
  '</urlset>',
  '',
].join('\n'));
gravar('llms.txt', llmsTxt());
gravar('index.md', indexMd());
gravar('.well-known/mcp/server-card.json', `${JSON.stringify(cartaoMcp(), null, 2)}\n`);

rmSync(ssr, { recursive: true, force: true });
