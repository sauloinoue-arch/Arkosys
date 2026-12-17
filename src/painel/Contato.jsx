import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, baixarArquivo, dataBr, dataHoraBr, enviarArquivo, reais, ROTULOS } from '../lib/api.js';
import { dataHoraFortaleza, faltaParaContrato, validarMudancaDeEstado } from '../lib/formulario.js';
import CampoConvite from './CampoConvite.jsx';
import { Acao, avisar, BotaoConfirmar, Carregando, Erro, Etiqueta, useCarregar } from './comum.jsx';

const TIPOS_DOC = Object.entries(ROTULOS.documento);

export function PastaDocumentos({ contatoId, contratoId, aoMudar }) {
  const docs = useCarregar(() => api.get(`/api/contatos/${contatoId}/documentos`), [contatoId]);
  const [tipo, setTipo] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setErro(''); setEnviando(true);
    try { await enviarArquivo({ contatoId, contratoId, tipo, arquivo }); setArquivo(null); setTipo(''); form.reset(); avisar('ok', 'Documento enviado e confirmado.'); docs.recarregar(); aoMudar?.(); }
    catch (err) { setErro(err.message); } finally { setEnviando(false); }
  }
  async function baixar(id) {
    setErro('');
    try { await baixarArquivo(`/api/documentos/${id}/download`); } catch (err) { setErro(err.message); }
  }
  async function excluir(d) {
    await api.post(`/api/documentos/${d.id}/excluir`, { confirmar: true });
    docs.recarregar();
  }

  return (
    <div className="pn-cartao">
      <h2>Pasta do cliente</h2>
      {docs.carregando && <Carregando />}<Erro mensagem={docs.erro || erro} />
      <table className="pn-tabela">
        <thead><tr><th>Tipo</th><th>Arquivo</th><th>Enviado em</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          {(docs.dados?.itens ?? []).map((d) => (
            <tr key={d.id}>
              <td>{ROTULOS.documento[d.tipo]}</td><td>{d.nomeArquivo}</td><td>{dataHoraBr(d.criadoEm)}</td>
              <td>{d.confirmado ? <Etiqueta tom="verde">confirmado</Etiqueta> : <Etiqueta tom="amarelo">não confirmado</Etiqueta>}</td>
              <td className="pn-direita">
                {d.confirmado && <button className="pn-botao-link" onClick={() => baixar(d.id)}>baixar</button>}
                <BotaoConfirmar rotulo="excluir" className="pn-botao-link" texto={`Excluir "${d.nomeArquivo}"? O registro fica no histórico.`} aoConfirmar={() => excluir(d)} sucesso="Documento excluído." />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="pn-form pn-linha-form" onSubmit={enviar}>
        <select required value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Tipo de documento…</option>
          {TIPOS_DOC.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
        <input type="file" required onChange={(e) => setArquivo(e.target.files[0])} />
        <button className="btn-primary" disabled={enviando || !arquivo}>{enviando ? 'Enviando…' : 'Enviar'}</button>
      </form>
    </div>
  );
}

export default function Contato() {
  const { id } = useParams();
  const { dados, erro, carregando, recarregar } = useCarregar(() => api.get(`/api/contatos/${id}`), [id]);
  const [convite, setConvite] = useState(null);

  async function liberar() {
    setConvite(await api.post(`/api/contatos/${id}/liberar-acesso`, {}));
  }

  if (carregando) return <Carregando />;
  if (!dados) return <Erro mensagem={erro} />;
  const { contato: c, oportunidades, contratos, orcamentos, podeLiberarAcesso, acessoPortal } = dados;
  return (
    <section>
      <Link to="/painel/funil">← Funil</Link>
      <h1>{c.nome}</h1>
      <Erro mensagem={erro} />
      <div className="pn-cartao pn-grade">
        <div><span className="pn-mudo">E-mail</span><br />{c.email ?? '—'}</div>
        <div><span className="pn-mudo">Telefone</span><br />{c.telefone ?? '—'}</div>
        <div><span className="pn-mudo">Origem</span><br />{ROTULOS.origem[c.origem]}{c.origemDetalhe ? ` — ${c.origemDetalhe}` : ''}</div>
        <div><span className="pn-mudo">Conversa externa</span><br />{c.idConversaExterna ?? '—'}</div>
        <div><span className="pn-mudo">Local</span><br />{[c.cidade, c.pais].filter(Boolean).join(', ') || '—'}</div>
        <div><span className="pn-mudo">Leitura do aviso de privacidade</span><br />{c.consentimentoPrivacidadeEm ? `${dataHoraBr(c.consentimentoPrivacidadeEm)} (${c.versaoAvisoPrivacidade})` : '—'}</div>
      </div>

      {oportunidades.map((o) => (
        <div key={o.id} className="pn-cartao">
          <h2>Oportunidade <Etiqueta>{ROTULOS.estado[o.estado]}</Etiqueta></h2>
          <p className="pn-mudo">Aberta em {dataHoraBr(o.criadoEm)}{o.dataReuniao ? ` · reunião ${dataHoraBr(o.dataReuniao)}` : ''}{o.motivoDesistencia ? ` · motivo: ${o.motivoDesistencia}` : ''}</p>
          {o.textoExterno && <blockquote className="pn-externo"><span className="pn-mudo">Mensagem recebida (conteúdo externo, apenas texto):</span><br />{o.textoExterno}</blockquote>}
          {o.proximosEstados.length > 0 && (
            <Acao rotuloBotao="Mudar estado" validar={validarMudancaDeEstado}
              confirmar={(v) => (v.para === 'desistiu' ? 'Marcar como "Desistiu"? Esse estado encerra a oportunidade e não pode ser desfeito.' : null)}
              sucesso={({ oportunidade: n }) => `Estado salvo: ${ROTULOS.estado[n.estado]}${n.estado === 'reuniao_agendada' ? ` — ${dataHoraBr(n.dataReuniao)}` : ''}.`}
              campos={[
                { nome: 'para', rotulo: 'Novo estado', opcoes: o.proximosEstados.map((e) => [e, ROTULOS.estado[e]]) },
                { nome: 'dataReuniao', rotulo: 'Data da reunião (se agendando)', tipo: 'datetime-local', opcional: true },
                { nome: 'motivoDesistencia', rotulo: 'Motivo (se desistiu, opcional)', opcional: true },
              ]}
              aoEnviar={(v, ms) => api.post(`/api/oportunidades/${o.id}/estado`, {
                para: v.para,
                dataReuniao: v.para === 'reuniao_agendada' ? dataHoraFortaleza(v.dataReuniao) : undefined,
                motivoDesistencia: v.motivoDesistencia || undefined,
              }, { duracaoMs: ms })}
              depois={recarregar}
            />
          )}
          {o.podeRegistrarContrato && <Link className="btn-primary" to={`/painel/oportunidades/${o.id}/contrato`}>Registrar contrato assinado</Link>}
          {faltaParaContrato(o) && <p className="pn-mudo" data-testid="falta-para-contrato">{faltaParaContrato(o)}</p>}
          {contratos.filter((k) => k.oportunidadeId === o.id).map((k) => (
            <p key={k.id}><Link to={`/painel/contratos/${k.id}`}>Ver contrato — {ROTULOS.projeto[k.estadoProjeto]}</Link></p>
          ))}
        </div>
      ))}

      {orcamentos.length > 0 && (
        <div className="pn-cartao">
          <h2>Orçamentos do simulador</h2>
          {orcamentos.map((q) => (
            <p key={q.id}>{dataHoraBr(q.criadoEm)} — {reais(q.totalCentavos)} — {q.itens.map((i) => i.nome).join(', ')}</p>
          ))}
        </div>
      )}

      <PastaDocumentos contatoId={c.id} />

      <div className="pn-cartao">
        <h2>Acesso do cliente ao portal</h2>
        {!podeLiberarAcesso && <p className="pn-mudo">Disponível depois do contrato assinado e com e-mail cadastrado.</p>}
        {podeLiberarAcesso && !convite && acessoPortal === 'ativo' && <p>O cliente já definiu a senha e tem acesso ao portal.</p>}
        {podeLiberarAcesso && !convite && acessoPortal === 'desativado' && <p>O acesso deste cliente está desativado. Para liberar de novo, reative em Usuários.</p>}
        {podeLiberarAcesso && !convite && acessoPortal === 'convite_pendente' && (
          <>
            <p className="pn-mudo">Acesso liberado, mas o cliente ainda não definiu a senha.</p>
            <BotaoConfirmar rotulo="Gerar novo convite" className="btn-primary" texto="Gerar novo convite para este cliente? O link anterior deixa de funcionar." aoConfirmar={liberar} sucesso="Acesso liberado. Copie o link de convite." />
          </>
        )}
        {podeLiberarAcesso && !convite && !acessoPortal && <BotaoConfirmar rotulo="Liberar acesso" className="btn-primary" texto="Liberar acesso ao portal para este cliente? Será gerado um link de convite para você enviar." aoConfirmar={liberar} sucesso="Acesso liberado. Copie o link de convite." />}
        {convite && (
          <div>
            <p>{convite.instrucao}</p>
            <CampoConvite link={convite.linkConvite} />
            <p className="pn-mudo">Válido até {dataHoraBr(convite.expiraEm)}.</p>
            <p className="pn-mudo">Este link aparece só agora. Ele não fica guardado no sistema.</p>
          </div>
        )}
      </div>
      <p className="pn-mudo">Primeiro lançamento em {dataBr(c.criadoEm)}.</p>
    </section>
  );
}
