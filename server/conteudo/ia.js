// Textos para buscadores e assistentes de IA (llms.txt e index.md), gerados a partir do mesmo
// conteúdo das páginas (src/conteudo). Usados no build (scripts/prerender.mjs) e pelo servidor MCP.
import { produtos } from '../../src/conteudo/produtos.js';
import { faqHome } from '../../src/conteudo/home.js';
import { URL_SITE, EMAIL_CONTATO, INSTAGRAM, WHATSAPP_PADRAO, WHATSAPP_EXIBICAO } from '../../src/conteudo/site.js';

// Tabela de preços versão 1 (server/db/migracoes/0004 e 0006). O teste testes/site-ia.test.js
// confere que estes valores continuam iguais aos do banco; se a tabela mudar, o teste falha.
export const PRECOS_REFERENCIA = [
  { codigo: 'base', nome: 'Sistema Base Completo', descricao: 'painel administrativo, controle de usuários, banco de dados seguro e design responsivo', reais: 2000 },
  { codigo: 'financeiro', nome: 'Módulo Financeiro', descricao: 'fluxo de caixa e contas a pagar e a receber; emissão de nota fiscal não incluída', reais: 800 },
  { codigo: 'whatsapp', nome: 'Integração WhatsApp', descricao: 'notificações, cobranças e avisos; tarifas da Meta pagas diretamente pelo cliente', reais: 500 },
  { codigo: 'app_mobile', nome: 'App Mobile Dedicado', descricao: 'aplicativo Android e iOS com a sua marca', reais: 3000 },
  { codigo: 'agendamentos', nome: 'Módulo de Agendamentos', descricao: 'calendário, gestão de horários e confirmação', reais: 600 },
  { codigo: 'relatorios', nome: 'Relatórios Avançados', descricao: 'dashboards, métricas e exportação em PDF/Excel', reais: 400 },
];

const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function llmsTxt() {
  const linhas = [
    '# Arkosys',
    '',
    '> Desenvolvimento de sistemas sob medida, software de gestão empresarial (ERP), PDV de vendas, agendamento online e aplicativos mobile para empresas em todo o Brasil, com simulador de orçamento em tempo real.',
    '',
    `A Arkosys desenvolve plataformas web e mobile proprietárias, sem mensalidade por usuário, a partir de ${brl(2000)} para a estrutura base, com entrega média de 10 a 25 dias úteis para projetos base. Orçamentos do simulador são estimativas sem caráter vinculante.`,
    '',
    '## Soluções',
    '',
    `- [Página inicial e simulador de orçamento](${URL_SITE}/): visão geral, simulador em tempo real, comparativo de custos e perguntas frequentes.`,
    ...produtos.map((p) => `- [${p.card.titulo}](${URL_SITE}/${p.slug}): ${p.card.resumo}`),
    '',
    '## Institucional e contato',
    '',
    `- [Sobre a Arkosys](${URL_SITE}/about)`,
    `- [Contato](${URL_SITE}/contact): e-mail ${EMAIL_CONTATO}, WhatsApp +55 ${WHATSAPP_EXIBICAO} (https://wa.me/${WHATSAPP_PADRAO}), Instagram ${INSTAGRAM}`,
    `- [Termos de uso](${URL_SITE}/terms) e [aviso de privacidade](${URL_SITE}/privacidade)`,
    `- [Servidor MCP](${URL_SITE}/.well-known/mcp/server-card.json): simulador de orçamento e contatos oficiais em ${URL_SITE}/mcp`,
    '',
    '## Preços de referência (simulador)',
    '',
    ...PRECOS_REFERENCIA.map((p) => `- ${p.nome} (${p.descricao}): ${p.codigo === 'base' ? '' : '+ '}${brl(p.reais)}`),
    '',
    'Parcelamento em até 12x no cartão com acréscimo de 15% sobre o valor à vista; o simulador mostra o total a prazo e a taxa efetiva.',
  ];
  return `${linhas.join('\n')}\n`;
}

export function indexMd() {
  const linhas = [
    '# Arkosys — Desenvolvimento de Sistemas Sob Medida & Software de Gestão',
    '',
    '> Desenvolvimento de software sob medida, sistemas de gestão empresarial (ERP), PDV de vendas, agendamento online e automação comercial para empresas em todo o Brasil.',
    '',
    '## Soluções',
    '',
    ...produtos.map((p) => `- [${p.card.titulo}](${URL_SITE}/${p.slug}) — ${p.card.texto}`),
    '',
    '## Simulador de orçamento em tempo real',
    '',
    '| Item | Descrição | Investimento |',
    '| --- | --- | --- |',
    ...PRECOS_REFERENCIA.map((p) => `| ${p.nome} | ${p.descricao} | ${p.codigo === 'base' ? '' : '+ '}${brl(p.reais)} |`),
    '',
    'Parcelamento em até 12x no cartão (acréscimo de 15%). Estimativa sem caráter vinculante: escopo, valor e prazo finais são fixados em contrato.',
    '',
    '## Perguntas frequentes',
    '',
    ...faqHome.itens.map((q) => `- **${q.p}** ${q.r}`),
    '',
    '## Contato',
    '',
    `- E-mail: ${EMAIL_CONTATO}`,
    `- WhatsApp: +55 ${WHATSAPP_EXIBICAO} (https://wa.me/${WHATSAPP_PADRAO})`,
    `- Instagram: ${INSTAGRAM}`,
    `- [Sobre](${URL_SITE}/about) · [Contato](${URL_SITE}/contact) · [Termos](${URL_SITE}/terms) · [Privacidade](${URL_SITE}/privacidade) · [llms.txt](${URL_SITE}/llms.txt)`,
  ];
  return `${linhas.join('\n')}\n`;
}

export function cartaoMcp() {
  return {
    serverInfo: { name: 'arkosys-mcp', version: '2.0.0' },
    name: 'arkosys-mcp',
    version: '2.0.0',
    description: 'Arkosys MCP server: real-time budget simulator for custom software (prices from the live price table) and official contact channels.',
    protocolVersion: '2025-03-26',
    transport: { type: 'streamable-http', endpoint: `${URL_SITE}/mcp` },
    endpoint: `${URL_SITE}/mcp`,
    capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
    tools: [
      { name: 'simulate_project_budget', description: 'Calculates an estimated, non-binding budget in BRL for a custom Arkosys system from optional modules, with 12x installment terms.' },
      { name: 'get_arkosys_contact_info', description: 'Returns official Arkosys contact channels (email, WhatsApp, Instagram) and solution pages.' },
    ],
    resources: [
      { uri: 'arkosys://llms.txt', name: 'Arkosys llms.txt', mimeType: 'text/plain' },
      { uri: 'arkosys://homepage.md', name: 'Arkosys Homepage Markdown', mimeType: 'text/markdown' },
    ],
  };
}
