// Servidor MCP público (JSON-RPC 2.0 por HTTP), substituto do mcp.php do site anterior.
// Diferença principal: os preços vêm da tabela vigente no banco (R1), não de constantes no código,
// e o orçamento devolve as condições de parcelamento exigidas pelo CDC, como o simulador do site.
// Somente leitura: não grava nada e não dispara nenhuma ação externa.
import { tabelaVigente, condicoesParcelamento, AVISO_ORCAMENTO } from './rotas/publico.js';
import { llmsTxt, indexMd } from './conteudo/ia.js';
import { produtos } from '../src/conteudo/produtos.js';
import { URL_SITE, EMAIL_CONTATO, INSTAGRAM, WHATSAPP_PADRAO, WHATSAPP_EXIBICAO } from '../src/conteudo/site.js';

const VERSAO_PROTOCOLO = '2025-03-26';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
};
const resposta = (status, corpo) => new Response(corpo === null ? null : JSON.stringify(corpo), {
  status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const resultado = (id, result) => resposta(200, { jsonrpc: '2.0', id, result });
const erro = (id, code, message, status = 200) => resposta(status, { jsonrpc: '2.0', id, error: { code, message } });

const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

async function simular(db, adicionais, agora) {
  const { versao, itens } = await tabelaVigente(db);
  const base = itens.find((i) => i.base);
  if (!base) throw new Error('tabela de preços vazia');
  const pedidos = Array.isArray(adicionais) ? [...new Set(adicionais.filter((a) => typeof a === 'string'))] : [];
  const escolhidos = itens.filter((i) => !i.base && pedidos.includes(i.codigo));
  const desconhecidos = pedidos.filter((c) => !escolhidos.some((e) => e.codigo === c));
  const total = base.precoCentavos + escolhidos.reduce((t, i) => t + i.precoCentavos, 0);
  const parc = condicoesParcelamento(total, agora);
  const linhas = escolhidos.map((i) => `- ${i.nome}: ${reais(i.precoCentavos)}`).join('\n') || 'Nenhum adicional selecionado';
  const mensagem = `Olá! Montei um sistema pelo simulador da Arkosys:\n\n• ${base.nome}: ${reais(base.precoCentavos)}\n${linhas}\n\nTotal estimado: ${reais(total)}`;
  return {
    currency: 'BRL',
    priceTableVersion: versao,
    basePrice: base.precoCentavos / 100,
    selectedModules: escolhidos.map((i) => ({ id: i.codigo, name: i.nome, price: i.precoCentavos / 100, description: i.descricao })),
    unknownModules: desconhecidos,
    totalPrice: total / 100,
    installments: {
      count: parc.vezes, installment: parc.parcelaCentavos / 100, totalOnCredit: parc.totalAPrazoCentavos / 100,
      surchargePercent: parc.acrescimoPercentual, effectiveMonthlyRatePercent: parc.taxaEfetivaMensalPercentual,
      effectiveYearlyRatePercent: parc.taxaEfetivaAnualPercentual, validUntil: parc.validadeOferta, method: parc.meio,
    },
    disclaimer: AVISO_ORCAMENTO,
    availableModules: itens.filter((i) => !i.base).map((i) => i.codigo),
    whatsappQuoteUrl: `https://wa.me/${WHATSAPP_PADRAO}?text=${encodeURIComponent(mensagem)}`,
    simulatorUrl: `${URL_SITE}/#simulador`,
  };
}

const contatos = () => ({
  organization: 'Arkosys',
  email: EMAIL_CONTATO,
  instagram: INSTAGRAM,
  whatsapp: [{ formatted: WHATSAPP_EXIBICAO, url: `https://wa.me/${WHATSAPP_PADRAO}` }],
  pages: Object.fromEntries([['home', `${URL_SITE}/`], ...produtos.map((p) => [p.slug, `${URL_SITE}/${p.slug}`]),
    ['about', `${URL_SITE}/about`], ['contact', `${URL_SITE}/contact`], ['terms', `${URL_SITE}/terms`], ['privacy', `${URL_SITE}/privacidade`]]),
});

const conteudoFerramenta = (payload) => ({
  content: [{ type: 'text', text: JSON.stringify(payload) }], structuredContent: payload, isError: false,
});

export async function tratarMcp(request, { db, agora }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method === 'GET') {
    return resposta(200, {
      name: 'arkosys-mcp', version: '2.0.0', protocolVersion: VERSAO_PROTOCOLO, transport: 'streamable-http',
      serverCard: `${URL_SITE}/.well-known/mcp/server-card.json`, message: 'Send JSON-RPC 2.0 POST requests to this endpoint.',
    });
  }
  if (request.method !== 'POST') return resposta(405, { error: 'Method Not Allowed' });

  let req;
  try { req = await request.json(); } catch { req = null; }
  if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return erro(req?.id ?? null, -32600, 'Invalid JSON-RPC 2.0 Request', 400);
  }
  const { id = null, method } = req;
  const params = req.params && typeof req.params === 'object' ? req.params : {};
  if (!('id' in req) && method.startsWith('notifications/')) return new Response(null, { status: 202, headers: CORS });

  switch (method) {
    case 'initialize':
      return resultado(id, {
        protocolVersion: VERSAO_PROTOCOLO,
        capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
        serverInfo: { name: 'arkosys-mcp', version: '2.0.0' },
      });
    case 'ping':
      return resultado(id, {});
    case 'tools/list': {
      const { itens } = await tabelaVigente(db);
      return resultado(id, {
        tools: [
          {
            name: 'simulate_project_budget',
            description: 'Calculates an estimated, non-binding budget in BRL for a custom Arkosys software system from optional modules, using the live price table. Returns total, 12x installment terms (total on credit, effective rate, validity) and a WhatsApp quote URL.',
            inputSchema: {
              type: 'object',
              properties: { addons: { type: 'array', description: 'Optional module IDs added to the base system.', items: { type: 'string', enum: itens.filter((i) => !i.base).map((i) => i.codigo) } } },
              required: [],
            },
          },
          {
            name: 'get_arkosys_contact_info',
            description: 'Returns official Arkosys contact channels (email, WhatsApp, Instagram) and solution pages.',
            inputSchema: { type: 'object', properties: {}, required: [] },
          },
        ],
      });
    }
    case 'tools/call': {
      const nome = String(params.name ?? '');
      const args = params.arguments && typeof params.arguments === 'object' ? params.arguments : {};
      if (nome === 'simulate_project_budget') return resultado(id, conteudoFerramenta(await simular(db, args.addons, agora)));
      if (nome === 'get_arkosys_contact_info') return resultado(id, conteudoFerramenta(contatos()));
      return erro(id, -32602, `Unknown tool: ${nome}`);
    }
    case 'resources/list':
      return resultado(id, {
        resources: [
          { uri: 'arkosys://llms.txt', name: 'Arkosys llms.txt', description: 'Overview, links and reference prices.', mimeType: 'text/plain' },
          { uri: 'arkosys://homepage.md', name: 'Arkosys Homepage Markdown', description: 'Markdown version of the home page.', mimeType: 'text/markdown' },
        ],
      });
    case 'resources/read': {
      const uri = String(params.uri ?? '');
      const mapa = { 'arkosys://llms.txt': ['text/plain', llmsTxt], 'arkosys://homepage.md': ['text/markdown', indexMd] };
      if (!mapa[uri]) return erro(id, -32602, `Resource not found: ${uri}`);
      const [mimeType, gerar] = mapa[uri];
      return resultado(id, { contents: [{ uri, mimeType, text: gerar() }] });
    }
    default:
      return erro(id, -32601, `Method not found: ${method}`);
  }
}
