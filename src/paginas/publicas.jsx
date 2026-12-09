// Páginas públicas do site. Todas são pré-renderizadas no build (scripts/prerender.mjs):
// o HTML já chega com o texto, e o React só "acorda" a página no navegador.
import React from 'react';
import TechBackground from '../components/TechBackground';
import Header from '../components/Header';
import Hero from '../components/Hero';
import Features from '../components/Features';
import Simulator from '../components/Simulator';
import Footer from '../components/Footer';
import Protecao from '../components/Protecao';
import IconeCubo from '../components/IconeCubo';
import { Solucoes, Comparativo, Faq, Trilha, ListaCheck, Cabecalho } from '../components/Secoes';
import { faqHome } from '../conteudo/home';
import { EMAIL_CONTATO, INSTAGRAM, WHATSAPP_EXIBICAO, RAZAO_SOCIAL } from '../conteudo/site';
import { createWhatsAppUrl } from '../utils/contact';
import '../components/Secoes.css';

export function Layout({ children }) {
  return (
    <div className="app-container">
      <Protecao silencioso><TechBackground /></Protecao>
      <Header />
      <main id="conteudo">{children}</main>
      <Footer />
    </div>
  );
}

export function Inicio() {
  return (
    <Layout>
      <Protecao><Hero /></Protecao>
      <Protecao><Solucoes /></Protecao>
      <Protecao><Features /></Protecao>
      <Protecao><Simulator /></Protecao>
      <Protecao><Comparativo /></Protecao>
      <Protecao><Faq {...faqHome} /></Protecao>
    </Layout>
  );
}

const zap = (msg) => createWhatsAppUrl(msg);

export function PaginaProduto({ produto: p }) {
  const urlZap = zap(`Olá! Quero conversar sobre ${p.card.titulo}.`);
  return (
    <Layout>
      <section className="pg-topo">
        <div className="pg-topo-conteudo">
          <Trilha atual={p.menu} />
          <span className="section-badge">{p.selo}</span>
          <h1>{p.h1}</h1>
          <p className="pg-sub">{p.subtitulo}</p>
          <div className="pg-botoes">
            <a href="#simulador" className="btn-primary">{p.cta}</a>
            {urlZap && <a href={urlZap} target="_blank" rel="noopener noreferrer" className="btn-outline">Falar com Especialista</a>}
          </div>
        </div>
      </section>
      <section className="sc-secao">
        <div className="sc-container">
          <Cabecalho titulo={p.secaoTitulo} texto={p.secaoTexto} />
          <div className="sc-grade-2">
            {p.modulos.map((m) => (
              <article key={m.titulo} className="pg-modulo glassmorphism">
                <span className="sc-card-icone"><IconeCubo tipo={m.icone} /></span>
                <h3>{m.titulo}</h3>
                <p>{m.texto}</p>
                <ListaCheck itens={m.itens} />
              </article>
            ))}
          </div>
        </div>
      </section>
      <Protecao><Simulator preSelecionados={p.preSelecionados} /></Protecao>
      <Protecao><Comparativo /></Protecao>
      <Protecao><Faq id="duvidas" selo="Perguntas Frequentes" titulo={p.faqTitulo} itens={p.faq} /></Protecao>
    </Layout>
  );
}

export function Sobre() {
  const urlZap = zap('Olá! Quero conhecer a Arkosys.');
  const blocos = [
    { t: 'Arquitetura Modular', i: 'design', x: 'Projetos base entregues em média de 10 a 25 dias úteis, com módulos financeiro, WhatsApp, agendamentos, relatórios e aplicativo mobile.' },
    { t: 'Segurança em Nuvem', i: 'tempoReal', x: 'Servidores em nuvem, conexão criptografada (HTTPS), controle de acesso por usuário e rotinas automáticas de backup.' },
    { t: 'Atendimento Nacional', i: 'conversao', x: 'Levantamento de requisitos, homologação, treinamento e suporte técnico 100% online para empresas de todos os estados do Brasil.' },
  ];
  return (
    <Layout>
      <section className="pg-topo">
        <div className="pg-topo-conteudo">
          <Trilha atual="Sobre a Arkosys" />
          <span className="section-badge">Institucional</span>
          <h1>Sobre a Arkosys</h1>
          <p className="pg-sub">A Arkosys desenvolve sistemas sob medida, softwares de gestão empresarial (ERP), frentes de caixa PDV, plataformas de agendamento e aplicativos mobile para empresas em todo o Brasil.</p>
          <div className="pg-botoes">
            <a href="/contact" className="btn-primary">Falar com a Equipe</a>
            {urlZap && <a href={urlZap} target="_blank" rel="noopener noreferrer" className="btn-outline">Conversar pelo WhatsApp</a>}
          </div>
        </div>
      </section>
      <section className="sc-secao">
        <div className="sc-container">
          <Cabecalho titulo="Como Trabalhamos" texto="Tecnologia proprietária com transparência, da simulação do orçamento até a operação em produção." />
          <div className="pg-canais">
            {blocos.map((b) => (
              <article key={b.t} className="pg-canal glassmorphism">
                <span className="sc-card-icone"><IconeCubo tipo={b.i} /></span>
                <h3>{b.t}</h3>
                <p>{b.x}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <Protecao><Solucoes /></Protecao>
    </Layout>
  );
}

export function Contato() {
  const urlZap = zap('Olá! Gostaria de falar com a equipe da Arkosys.');
  return (
    <Layout>
      <section className="pg-topo">
        <div className="pg-topo-conteudo">
          <Trilha atual="Contato" />
          <span className="section-badge">Canais Oficiais</span>
          <h1>Fale com a Arkosys</h1>
          <p className="pg-sub">Tire dúvidas sobre desenvolvimento sob medida, solicite uma demonstração ou envie o escopo montado no simulador pelos nossos canais oficiais.</p>
          <div className="pg-botoes">
            {urlZap && <a href={urlZap} target="_blank" rel="noopener noreferrer" className="btn-primary">Atendimento via WhatsApp</a>}
            <a href={`mailto:${EMAIL_CONTATO}`} className="btn-outline">Enviar E-mail</a>
          </div>
        </div>
      </section>
      <section className="sc-secao">
        <div className="sc-container pg-canais">
          <div className="pg-canal glassmorphism">
            <h2>E-mail Comercial</h2>
            <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>
          </div>
          <div className="pg-canal glassmorphism">
            <h2>WhatsApp Oficial</h2>
            {urlZap ? <a href={urlZap} target="_blank" rel="noopener noreferrer">{WHATSAPP_EXIBICAO}</a> : <p>{WHATSAPP_EXIBICAO}</p>}
          </div>
          <div className="pg-canal glassmorphism">
            <h2>Instagram</h2>
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">@arkosys.oficial</a>
            <p>Atendimento comercial, implantação e suporte técnico online para todo o Brasil.</p>
          </div>
        </div>
      </section>
    </Layout>
  );
}

// RASCUNHO — pendente de aprovação do sócio responsável pelo jurídico, como o aviso de privacidade.
// O texto anterior dizia que o simulador "não armazena dados em servidores próprios", o que deixou
// de ser verdade: o cadastro e o orçamento agora são registrados (com aceite do aviso de privacidade).
export function Termos() {
  return (
    <Layout>
      <section className="pg-topo">
        <div className="pg-topo-conteudo">
          <Trilha atual="Termos de Uso" />
          <span className="section-badge">Jurídico & LGPD</span>
          <h1>Termos de Uso do Site</h1>
          <p className="pg-sub">Condições de uso do site da Arkosys e funcionamento das estimativas do simulador de orçamento.</p>
          <p><span className="pg-selo-rascunho">Rascunho para aprovação</span></p>
        </div>
      </section>
      <section className="sc-secao">
        <div className="pg-texto">
          <h2>1. Quem somos</h2>
          <p>{RAZAO_SOCIAL}, marca comercial de microempreendedora individual inscrita no CNPJ 46.329.183/0001-94, com sede em Paço do Lumiar/MA.</p>
          <h2>2. Simulador de orçamento</h2>
          <p>Os valores do simulador são estimativas iniciais, sem caráter vinculante, calculadas a partir da estrutura base e dos módulos escolhidos. Escopo, valores e prazos podem mudar conforme o que for definido na reunião e só se tornam obrigatórios com a assinatura do contrato.</p>
          <p>As condições de parcelamento exibidas (número de parcelas, total a prazo, acréscimo e taxa efetiva) valem até a data de validade informada no próprio orçamento.</p>
          <h2>3. Dados pessoais</h2>
          <p>Para gerar o orçamento pedimos nome, e-mail e, se você quiser, telefone, com o seu aceite do <a href="/privacidade">aviso de privacidade</a>, que explica quais dados tratamos, para quê, com quem compartilhamos e como exercer os seus direitos.</p>
          <h2>4. Propriedade do conteúdo</h2>
          <p>Textos, marca e imagens deste site pertencem à Arkosys. As imagens de painéis e aplicativos são ilustrativas e usam dados fictícios.</p>
          <h2>5. Contato</h2>
          <p>Dúvidas sobre estes termos: <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>.</p>
        </div>
      </section>
    </Layout>
  );
}

export function NaoEncontrada() {
  return (
    <Layout>
      <section className="pg-topo">
        <div className="pg-topo-conteudo">
          <span className="section-badge">Erro 404</span>
          <h1>Página não encontrada</h1>
          <p className="pg-sub">O endereço não existe ou mudou de lugar. Veja as soluções da Arkosys ou simule o seu sistema.</p>
          <div className="pg-botoes">
            <a href="/" className="btn-primary">Ir para o início</a>
            <a href="/#simulador" className="btn-outline">Simular orçamento</a>
          </div>
        </div>
      </section>
    </Layout>
  );
}
