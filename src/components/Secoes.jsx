import React, { useState } from 'react';
import './Secoes.css';
import IconeCubo from './IconeCubo';
import { produtos } from '../conteudo/produtos';
import { solucoesIntro, comparativo } from '../conteudo/home';
import { createWhatsAppUrl } from '../utils/contact';

const Check = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 8.5 L6.5 11.5 L12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Xis = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.5 4.5 L11.5 11.5 M11.5 4.5 L4.5 11.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
);

export const ListaCheck = ({ itens, negativa = false }) => (
  <ul className={`sc-lista ${negativa ? 'sc-lista-neg' : ''}`}>
    {itens.map((t) => <li key={t}><span className="sc-marca">{negativa ? <Xis /> : <Check />}</span>{t}</li>)}
  </ul>
);

export const Cabecalho = ({ selo, titulo, texto, nivel = 'h2' }) => {
  const H = nivel;
  return (
    <div className="sc-cabecalho">
      {selo && <span className="section-badge">{selo}</span>}
      <H className="section-title">{titulo}</H>
      {texto && <p className="sc-intro">{texto}</p>}
    </div>
  );
};

const ICONES = ['tempoReal', 'conversao', 'design', 'responsivo'];

/** Grade das 4 soluções, cada uma com link para a sua página. */
export function Solucoes() {
  return (
    <section id="solucoes" className="sc-secao">
      <div className="sc-container">
        <Cabecalho selo={solucoesIntro.selo} titulo={solucoesIntro.titulo} texto={solucoesIntro.texto} />
        <div className="sc-grade-2">
          {produtos.map((p, i) => (
            <article key={p.slug} className="sc-card glassmorphism">
              <div className="sc-card-topo">
                <span className="sc-card-icone"><IconeCubo tipo={ICONES[i]} /></span>
                <div>
                  <span className="sc-etiqueta">{p.card.etiqueta}</span>
                  <span className="sc-ideal">Ideal para: {p.card.ideal}</span>
                </div>
              </div>
              <h3 className="sc-card-titulo"><a href={`/${p.slug}`}>{p.card.titulo}</a></h3>
              <p className="sc-card-resumo">{p.card.resumo}</p>
              <p className="sc-card-texto">{p.card.texto}</p>
              <ListaCheck itens={p.card.itens} />
              <a href={`/${p.slug}`} className="sc-link-seta">Conhecer {p.menu} <span aria-hidden="true">→</span></a>
            </article>
          ))}
        </div>
        <div className="sc-chamada glassmorphism">
          <div>
            <h3>{solucoesIntro.chamadaTitulo}</h3>
            <p>{solucoesIntro.chamadaTexto}</p>
          </div>
          <a href="#simulador" className="btn-primary">Calcular Investimento</a>
        </div>
      </div>
    </section>
  );
}

/** Comparativo: sistema próprio x assinatura x funcionário extra. */
export function Comparativo() {
  return (
    <section id="comparativo" className="sc-secao">
      <div className="sc-container">
        <Cabecalho selo={comparativo.selo} titulo={comparativo.titulo} texto={comparativo.texto} />
        <div className="sc-grade-3">
          {comparativo.colunas.map((c) => (
            <div key={c.titulo} className={`sc-coluna glassmorphism ${c.destaque ? 'sc-coluna-destaque' : ''}`}>
              {c.destaque && <span className="sc-recomendado">Recomendado</span>}
              <h3>{c.titulo}</h3>
              <p className="sc-coluna-sub">{c.sub}</p>
              <p className="sc-preco"><strong>{c.valor}</strong><span>{c.unidade}</span></p>
              <p className="sc-coluna-nota">{c.nota}</p>
              <ListaCheck itens={c.itens} negativa={!c.destaque} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Perguntas frequentes em sanfona. O texto fica no HTML (bom para buscadores), só a exibição alterna. */
export function Faq({ id = 'duvidas', selo, titulo, texto, itens, nivelPergunta = 'h3' }) {
  const [aberta, setAberta] = useState(0);
  const H = nivelPergunta;
  const url = createWhatsAppUrl('Olá! Tenho uma dúvida sobre o desenvolvimento de um sistema.');
  return (
    <section id={id} className="sc-secao">
      <div className="sc-container sc-estreito">
        <Cabecalho selo={selo} titulo={titulo} texto={texto} />
        <div className="sc-faq">
          {itens.map((q, i) => {
            const aberto = aberta === i;
            return (
              <div key={q.p} className={`sc-faq-item glassmorphism ${aberto ? 'aberto' : ''}`}>
                <H className="sc-faq-pergunta">
                  <button type="button" aria-expanded={aberto} aria-controls={`${id}-r${i}`} onClick={() => setAberta(aberto ? -1 : i)}>
                    <span>{q.p}</span><span className="sc-faq-sinal" aria-hidden="true">{aberto ? '−' : '+'}</span>
                  </button>
                </H>
                <div id={`${id}-r${i}`} className="sc-faq-resposta" hidden={!aberto}><p>{q.r}</p></div>
              </div>
            );
          })}
        </div>
        <div className="sc-chamada glassmorphism">
          <div>
            <h3>Ainda tem alguma dúvida sobre seu projeto?</h3>
            <p>Converse com a equipe pelo WhatsApp e receba uma orientação sem compromisso.</p>
          </div>
          {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary">Falar pelo WhatsApp</a>
            : <a href="/contact" className="btn-primary">Falar com a equipe</a>}
        </div>
      </div>
    </section>
  );
}

/** Trilha de navegação (o JSON-LD correspondente é gerado na pré-renderização). */
export const Trilha = ({ atual }) => (
  <nav className="sc-trilha" aria-label="Você está em">
    <a href="/">Início</a><span aria-hidden="true">/</span><span aria-current="page">{atual}</span>
  </nav>
);
