// Textos da página inicial aproveitados do site anterior (lido em 08/12/2026), com correções:
// - "Em 2 anos você já pagou R$ 10.000+" estava errado no piso (24 x R$ 350 = R$ 8.400);
// - "criptografia ponta a ponta" e "plantão" retirados (não descrevem o que o sistema faz);
// - o valor parcelado vem acompanhado do total a prazo (CDC, art. 52), como no simulador.

export const hero = {
  selo: 'Tecnologia & Conversão',
  titulo: 'O Sistema Sob Medida Definitivo para Escalar suas Vendas',
  subtitulo: 'Desenvolvimento de software sob medida, sistemas de gestão empresarial (ERP) e automação comercial para empresas em todo o Brasil. Monte seu projeto no simulador e descubra o valor em tempo real.',
};

export const solucoesIntro = {
  selo: 'Soluções em Sistemas',
  titulo: 'Sistemas Sob Medida para Qualquer Segmento',
  texto: 'Desenvolvemos softwares e plataformas completas para impulsionar a gestão, a automação de vendas e a produtividade da sua empresa em todo o Brasil.',
  chamadaTitulo: 'Precisa de um sistema com recursos exclusivos para o seu negócio?',
  chamadaTexto: 'Use o simulador de orçamento em tempo real ou fale com a equipe para montar um pacote sob medida para a sua operação.',
};

// Base de cálculo do comparativo: sistema base R$ 2.000,00 em 12x com acréscimo de 15%
// (PARCELAMENTO em server/rotas/publico.js): 12 x R$ 192,00 = R$ 2.304,00; R$ 192,00 / 30 = R$ 6,40/dia.
export const comparativo = {
  selo: 'Custo Real vs Mercado',
  titulo: 'Por que ter um sistema sob medida é a decisão mais inteligente?',
  texto: 'Compare o investimento único da Arkosys com o custo acumulado de mensalidades de softwares prontos ou de contratar mais gente para processos manuais:',
  colunas: [
    {
      destaque: true,
      titulo: 'Sistema Sob Medida Arkosys',
      sub: 'Plataforma própria e definitiva para seu negócio',
      valor: 'R$ 6,40', unidade: '/dia',
      nota: 'Sistema base em 12x de R$ 192,00 no cartão (total a prazo R$ 2.304,00; à vista R$ 2.000,00)',
      itens: ['Sem mensalidade obrigatória para usar o sistema', 'Usuários ilimitados, sem cobrança por funcionário', 'Sistema moldado às regras da sua empresa', 'Rotinas automatizadas, disponíveis 24 horas', 'Banco de dados e código de propriedade da sua empresa'],
    },
    {
      titulo: 'Assinatura de Software Pronto',
      sub: 'Aluguel permanente com funções genéricas',
      valor: 'R$ 350 a R$ 1.500', unidade: '/mês',
      nota: 'Cobrança recorrente, normalmente reajustada todo ano',
      itens: ['Mensalidade que nunca termina', 'Cobrança adicional por usuário cadastrado', 'Se atrasar ou cancelar, perde o acesso aos dados', 'Sua empresa se adapta às limitações do sistema', 'Em 2 anos: de R$ 8.400 a R$ 36.000 em mensalidades, sem nada seu'],
    },
    {
      titulo: 'Contratar Funcionário Extra',
      sub: 'Processos manuais em papéis e planilhas',
      valor: 'R$ 2.800+', unidade: '/mês',
      nota: 'Salário + encargos trabalhistas (CLT)',
      itens: ['Salário fixo, 13º, férias, FGTS e rescisão', 'Erros manuais em estoque, pedidos e caixa', 'Limitado a 8 horas por dia em dias úteis', 'Risco trabalhista e custo de substituição', 'Treinamento constante e supervisão'],
    },
  ],
};

export const faqHome = {
  selo: 'Perguntas Frequentes',
  titulo: 'Dúvidas Frequentes sobre Sistemas & Software',
  texto: 'Respostas claras sobre desenvolvimento de sistemas, tecnologias, prazos de entrega e valores.',
  itens: [
    { p: 'Quanto custa desenvolver um sistema sob medida?', r: 'O investimento começa em R$ 2.000,00 para a estrutura base completa (painel administrativo, controle de usuários, banco de dados seguro e design responsivo). Você pode adicionar módulos como gestão financeira, integração com WhatsApp e aplicativo mobile. No simulador desta página você monta o pacote e vê o orçamento estimado na hora.' },
    { p: 'Qual a diferença entre um sistema sob medida e um software pronto (de prateleira)?', r: 'Softwares prontos costumam cobrar mensalidade por usuário e obrigam a empresa a adaptar seus processos ao sistema. Um sistema sob medida da Arkosys é moldado ao fluxo da sua equipe, sem funções desnecessárias, com custo menor no longo prazo e um diferencial exclusivo para o seu negócio.' },
    { p: 'O sistema funciona em celular, tablet e computador?', r: 'Sim. Os sistemas são web e responsivos: funcionam no Chrome, Safari e demais navegadores, em computadores, tablets e celulares. Se a operação precisar, também desenvolvemos aplicativo dedicado para Android e iOS.' },
    { p: 'Em quanto tempo meu sistema fica pronto?', r: 'Projetos base com os módulos essenciais são entregues em média de 10 a 25 dias úteis. Projetos com regras de negócio muito específicas têm o prazo fixado em cronograma, com entregas parciais para validação e testes.' },
    { p: 'Como funciona o suporte técnico e a manutenção do sistema?', r: 'O suporte é feito pelo WhatsApp e por e-mail. Os sistemas rodam em servidores em nuvem, com rotinas automáticas de backup e conexão criptografada (HTTPS).' },
    { p: 'A Arkosys atende empresas em todo o Brasil?', r: 'Sim. Atendemos empresas, indústrias, comércios e prestadores de serviços de todos os estados. Levantamento de requisitos, homologação, treinamento e suporte são feitos 100% online.' },
    { p: 'Como funciona o simulador de orçamento em tempo real?', r: 'Você escolhe os módulos que a empresa precisa (financeiro, agendamentos, relatórios, aplicativo mobile e WhatsApp) e vê o total e o parcelamento na hora. Ao informar nome e e-mail, o orçamento é registrado e você pode enviá-lo à equipe pelo WhatsApp. O valor é uma estimativa inicial, sem caráter vinculante: escopo, valor e prazo finais são fixados em contrato.' },
  ],
};
