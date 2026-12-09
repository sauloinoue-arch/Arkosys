// Tabela única das páginas públicas: endereço, arquivo gerado, título, descrição e dados
// estruturados (JSON-LD). Lida pelo roteador (AppRotas.jsx) e pela pré-renderização (scripts/prerender.mjs).
import React from 'react';
import { produtos } from './conteudo/produtos';
import { faqHome } from './conteudo/home';
import { URL_SITE, EMAIL_CONTATO, INSTAGRAM, WHATSAPP_PADRAO, MARCA } from './conteudo/site';
import { Inicio, PaginaProduto, Sobre, Contato, Termos, NaoEncontrada } from './paginas/publicas';
import Privacidade from './paginas/Privacidade';

const organizacao = {
  '@type': 'Organization',
  '@id': `${URL_SITE}/#organizacao`,
  name: MARCA,
  url: `${URL_SITE}/`,
  logo: `${URL_SITE}/images/logo-circulo-512.png`,
  email: EMAIL_CONTATO,
  sameAs: [INSTAGRAM],
  areaServed: { '@type': 'Country', name: 'Brasil' },
  contactPoint: {
    '@type': 'ContactPoint', contactType: 'sales', email: EMAIL_CONTATO,
    telephone: `+${WHATSAPP_PADRAO}`, areaServed: 'BR', availableLanguage: 'Portuguese',
  },
};

const faqLd = (itens) => ({
  '@type': 'FAQPage',
  mainEntity: itens.map((q) => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r } })),
});

const trilhaLd = (nome, caminho) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: `${URL_SITE}/` },
    { '@type': 'ListItem', position: 2, name: nome, item: `${URL_SITE}${caminho}` },
  ],
});

export const rotasPublicas = [
  {
    caminho: '/', arquivo: 'index.html',
    titulo: 'Arkosys — Desenvolvimento de Sistemas Sob Medida & Software de Gestão',
    descricao: 'Desenvolvimento de sistemas sob medida e software de gestão empresarial em todo o Brasil. Sistemas ERP, PDV de vendas, automação comercial e apps mobile. Simule seu orçamento em tempo real!',
    elemento: <Inicio />,
    jsonLd: [
      organizacao,
      { '@type': 'WebSite', '@id': `${URL_SITE}/#site`, name: MARCA, url: `${URL_SITE}/`, inLanguage: 'pt-BR', publisher: { '@id': `${URL_SITE}/#organizacao` } },
      faqLd(faqHome.itens),
    ],
  },
  ...produtos.map((p) => ({
    caminho: `/${p.slug}`, arquivo: `${p.slug}.html`,
    titulo: p.tituloSeo, descricao: p.descricaoSeo,
    elemento: <PaginaProduto produto={p} />,
    jsonLd: [
      organizacao,
      {
        '@type': 'Service', name: p.card.titulo, description: p.descricaoSeo, serviceType: p.menu,
        provider: { '@id': `${URL_SITE}/#organizacao` }, areaServed: { '@type': 'Country', name: 'Brasil' },
        url: `${URL_SITE}/${p.slug}`,
        offers: { '@type': 'Offer', priceCurrency: 'BRL', price: '2000.00', description: 'A partir de R$ 2.000,00 (sistema base). Estimativa sem caráter vinculante.' },
      },
      faqLd(p.faq),
      trilhaLd(p.menu, `/${p.slug}`),
    ],
  })),
  {
    caminho: '/about', arquivo: 'about.html',
    titulo: 'Sobre a Arkosys — Engenharia de Software Sob Medida',
    descricao: 'Conheça a Arkosys: desenvolvimento de sistemas sob medida, ERP, PDV e aplicativos mobile com arquitetura em nuvem, conexão segura e atendimento em todo o Brasil.',
    elemento: <Sobre />,
    jsonLd: [organizacao, trilhaLd('Sobre a Arkosys', '/about')],
  },
  {
    caminho: '/contact', arquivo: 'contact.html',
    titulo: 'Contato Oficial — Arkosys Sistemas Sob Medida',
    descricao: `Fale com a equipe comercial e técnica da Arkosys por e-mail (${EMAIL_CONTATO}) ou WhatsApp. Atendimento online para todo o Brasil.`,
    elemento: <Contato />,
    jsonLd: [organizacao, trilhaLd('Contato', '/contact')],
  },
  {
    caminho: '/terms', arquivo: 'terms.html',
    titulo: 'Termos de Uso — Arkosys',
    descricao: 'Termos de uso do site da Arkosys e funcionamento das estimativas do simulador de orçamento.',
    elemento: <Termos />,
    jsonLd: [organizacao, trilhaLd('Termos de Uso', '/terms')],
  },
  {
    caminho: '/privacidade', arquivo: 'privacidade.html',
    titulo: 'Aviso de Privacidade — Arkosys',
    descricao: 'Como a Arkosys trata os dados informados no cadastro e no orçamento: quais dados, para quê, com quem e como exercer seus direitos.',
    elemento: <Privacidade />,
    jsonLd: [organizacao],
  },
];

// Página 404 (pré-renderizada como 404.html, fora do índice dos buscadores).
export const rota404 = {
  caminho: '/404', arquivo: '404.html', semIndice: true,
  titulo: 'Página não encontrada — Arkosys', descricao: 'Página não encontrada.',
  elemento: <NaoEncontrada />, jsonLd: [],
};
