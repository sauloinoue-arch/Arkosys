import React, { useCallback, useEffect, useRef, useState } from 'react';
import { campoFaltando } from '../lib/formulario.js';

/**
 * Carrega um recurso da API e expõe recarregar(). Ao recarregar, os dados atuais continuam na tela
 * (senão o formulário e a mensagem de resultado somem); só a primeira carga mostra "Carregando…".
 */
export function useCarregar(funcao, deps = []) {
  const [estado, setEstado] = useState({ dados: null, erro: '', carregando: true });
  const rodada = useRef(0);
  const carregar = useCallback(async (manter = true) => {
    const minha = ++rodada.current;
    setEstado((s) => (manter && s.dados ? { ...s, erro: '' } : { dados: null, erro: '', carregando: true }));
    try {
      const dados = await funcao();
      if (minha === rodada.current) setEstado({ dados, erro: '', carregando: false });
    } catch (e) {
      if (minha === rodada.current) setEstado((s) => ({ dados: s.dados, erro: e.message, carregando: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { carregar(false); }, [carregar]);
  return { ...estado, recarregar: () => carregar(true) };
}

export const Carregando = () => <p className="pn-mudo">Carregando…</p>;
export const Erro = ({ mensagem }) => (mensagem ? <p className="pn-erro">{mensagem}</p> : null);

export function Etiqueta({ tom = 'neutro', children }) {
  return <span className={`pn-etiqueta pn-${tom}`}>{children}</span>;
}

/** Tom de urgência por dias restantes (só cor; a ordenação vem da API). */
export const tomPorDias = (d) => (d === null || d === undefined ? 'neutro' : d < 0 ? 'vermelho' : d <= 7 ? 'amarelo' : 'verde');

/**
 * Aviso de resultado, fora dos formulários: continua visível mesmo quando a ação troca ou remove o
 * formulário que a disparou. Sucesso some sozinho; erro fica até ser fechado.
 */
let mostrarAviso = null;
export const avisar = (tom, texto) => mostrarAviso?.({ tom, texto, id: Date.now() });

export function Avisos() {
  const [aviso, setAviso] = useState(null);
  useEffect(() => { mostrarAviso = setAviso; return () => { mostrarAviso = null; }; }, []);
  useEffect(() => {
    if (aviso?.tom !== 'ok') return undefined;
    const t = setTimeout(() => setAviso(null), 10_000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <div className="pn-avisos" role={aviso?.tom === 'erro' ? 'alert' : 'status'} aria-live="polite">
      {aviso && (
        <div className={`pn-aviso pn-aviso-${aviso.tom}`}>
          <span>{aviso.texto}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </div>
  );
}

/**
 * Confirmação dentro da página. Não usar window.confirm/alert: celulares, navegadores embutidos e
 * automatizados suprimem essas janelas e devolvem "não" sem avisar, e a ação morre em silêncio
 * (foi a causa do "Mudar estado" que não gravava, 15/12/2026).
 */
export function Confirmacao({ texto, enviando, aoConfirmar, aoCancelar, rotulo = 'Confirmar' }) {
  return (
    <div className="pn-confirmacao" role="group" aria-label="Confirmação">
      <p>{texto}</p>
      <div className="pn-confirmacao-botoes">
        <button type="button" className="btn-primary" disabled={enviando} onClick={aoConfirmar}>{enviando ? 'Enviando…' : rotulo}</button>
        <button type="button" className="btn-outline" disabled={enviando} onClick={aoCancelar}>Cancelar</button>
      </div>
    </div>
  );
}

/** Botão que pede confirmação na página e mostra o resultado. */
export function BotaoConfirmar({ rotulo, className, texto, aoConfirmar, sucesso }) {
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  async function confirmar() {
    setErro(''); setEnviando(true);
    try {
      await aoConfirmar();
      if (sucesso) avisar('ok', sucesso);
      setAberto(false);
    } catch (e) { setErro(e.message); avisar('erro', e.message); } finally { setEnviando(false); }
  }
  if (!aberto) return <button type="button" className={className} onClick={() => { setErro(''); setAberto(true); }}>{rotulo}</button>;
  return <div><Confirmacao texto={texto} enviando={enviando} aoConfirmar={confirmar} aoCancelar={() => setAberto(false)} /><Erro mensagem={erro} /></div>;
}

/**
 * Formulário de ação. Nada falha em silêncio: campo inválido mostra a mensagem junto dele, erro da API
 * aparece no formulário e no aviso, e o sucesso é confirmado.
 * - `validar(valores)` → { campo, mensagem } | null: regra própria, além dos obrigatórios.
 * - `confirmar`: texto, ou função(valores) → texto | null; quando há texto, pede confirmação na página.
 * - `sucesso`: texto, ou função(resposta, valores) → texto.
 */
export function Acao({ titulo, campos = [], rotuloBotao, confirmar, validar, sucesso = 'Salvo.', aoEnviar, depois }) {
  const iniciais = () => Object.fromEntries(campos.map((c) => [c.nome, c.inicial ?? '']));
  const [valores, setValores] = useState(iniciais);
  const [falha, setFalha] = useState(null); // { campo, mensagem }
  const [pergunta, setPergunta] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [inicio] = useState(() => performance.now());
  const mudar = (nome, valor) => { setValores((v) => ({ ...v, [nome]: valor })); setFalha(null); setPergunta(''); };

  function verificar(form) {
    const regra = validar?.(valores) ?? campoFaltando(campos, valores);
    if (regra) return regra;
    const invalido = [...form.elements].find((el) => el.name && !el.checkValidity());
    return invalido ? { campo: invalido.name, mensagem: invalido.validationMessage || 'Valor inválido.' } : null;
  }
  async function gravar() {
    setFalha(null); setEnviando(true);
    try {
      const resposta = await aoEnviar(valores, performance.now() - inicio);
      avisar('ok', typeof sucesso === 'function' ? sucesso(resposta, valores) : sucesso);
      setValores(iniciais()); setPergunta('');
      depois?.();
    } catch (err) {
      const mensagem = err?.message || 'Não foi possível salvar. Tente de novo.';
      setPergunta('');
      setFalha({ campo: campos.some((c) => c.nome === err?.campo) ? err.campo : null, mensagem });
      avisar('erro', mensagem);
    } finally { setEnviando(false); }
  }
  function enviar(e) {
    e.preventDefault();
    const problema = verificar(e.currentTarget);
    setFalha(problema);
    if (problema) { setPergunta(''); e.currentTarget.elements.namedItem(problema.campo)?.focus?.(); return; }
    const texto = typeof confirmar === 'function' ? confirmar(valores) : confirmar;
    if (texto) { setPergunta(texto); return; }
    gravar();
  }
  const comum = (c) => ({
    name: c.nome, value: valores[c.nome], disabled: enviando, onChange: (e) => mudar(c.nome, e.target.value),
    'aria-invalid': falha?.campo === c.nome || undefined,
  });
  return (
    <form className="pn-acao pn-form" onSubmit={enviar} noValidate>
      {titulo && <h3>{titulo}</h3>}
      {campos.map((c) => (
        <div key={c.nome} className="pn-campo">
          <label>{c.rotulo}
            {c.opcoes ? (
              <select {...comum(c)}>
                <option value="">Selecione…</option>
                {c.opcoes.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            ) : c.tipo === 'textarea' ? <textarea {...comum(c)} /> : <input type={c.tipo ?? 'text'} step={c.passo} {...comum(c)} />}
          </label>
          {falha?.campo === c.nome && <p className="pn-erro" role="alert">{falha.mensagem}</p>}
        </div>
      ))}
      {falha && !falha.campo && <p className="pn-erro" role="alert">{falha.mensagem}</p>}
      {pergunta
        ? <Confirmacao texto={pergunta} enviando={enviando} aoConfirmar={gravar} aoCancelar={() => setPergunta('')} />
        : <button type="submit" className="btn-primary" disabled={enviando}>{enviando ? 'Enviando…' : rotuloBotao}</button>}
    </form>
  );
}

export { paraCentavos } from '../lib/dinheiro.js';
