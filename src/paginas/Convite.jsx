// Primeiro acesso do cliente: define a senha pelo convite. Não cria sessão: depois de definir, o cliente
// entra em /entrar com e-mail e senha. O token fica no fragmento (#) e só sai daqui no corpo das chamadas.
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { encerrarSessao, supabase } from '../lib/sessao.js';
import logo from '../assets/logo-login.png';
import '../painel/painel.css';

const tokenDoEndereco = () => window.location.hash.slice(1);

export default function Convite() {
  const [token, setToken] = useState(tokenDoEndereco);
  const [estado, setEstado] = useState({ fase: 'carregando' }); // carregando | falha | recusado | outra_conta | formulario
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navegar = useNavigate();

  useEffect(() => {
    const mudou = () => setToken(tokenDoEndereco()); // outro convite colado na mesma aba
    window.addEventListener('hashchange', mudou);
    return () => window.removeEventListener('hashchange', mudou);
  }, []);

  const verificar = useCallback(async () => {
    setErro(''); setS1(''); setS2(''); setEstado({ fase: 'carregando' });
    try {
      const convite = await api.post('/api/publico/convite/consultar', { token }, { publico: true });
      const { data } = await supabase.auth.getSession();
      setEstado(data.session ? { fase: 'outra_conta', convite, conta: data.session.user.email } : { fase: 'formulario', convite });
    } catch (e) {
      setEstado({ fase: [404, 410].includes(e.status) ? 'recusado' : 'falha', mensagem: e.message });
    }
  }, [token]);
  useEffect(() => { verificar(); }, [verificar]);

  async function trocarConta() {
    await encerrarSessao();
    setEstado(({ convite }) => ({ fase: 'formulario', convite }));
  }

  async function definir(e) {
    e.preventDefault();
    setErro('');
    const { convite } = estado;
    if (s1.length < convite.senhaMinima) { setErro(`A senha precisa de pelo menos ${convite.senhaMinima} caracteres.`); return; }
    if (s1 !== s2) { setErro('As duas senhas não são iguais.'); return; }
    setEnviando(true);
    try {
      // Alguém pode ter entrado em outra aba depois que esta página abriu.
      const { data } = await supabase.auth.getSession();
      if (data.session) { setEstado({ fase: 'outra_conta', convite, conta: data.session.user.email }); return; }
      const r = await api.post('/api/publico/convite/definir-senha', { token, novaSenha: s1 }, { publico: true });
      navegar('/entrar', { replace: true, state: { aviso: 'Senha definida. Entre com seu e-mail e a nova senha.', email: r.email } });
    } catch (err) {
      if ([404, 410].includes(err.status)) setEstado({ fase: 'recusado', mensagem: err.message });
      else setErro(err.message);
    } finally { setEnviando(false); }
  }

  const { fase, convite } = estado;
  return (
    <div className="pn-centro">
      <form className="pn-cartao pn-form" onSubmit={definir} noValidate>
        <img src={logo} alt="Arkosys Tech Solutions" className="pn-logo-login" width="132" height="132" />
        {fase === 'carregando' && <p className="pn-mudo">Verificando o convite…</p>}
        {fase === 'falha' && (
          <>
            <h1>Não foi possível verificar o convite</h1>
            <p className="pn-erro" role="alert">{estado.mensagem}</p>
            <button type="button" className="btn-primary" onClick={verificar}>Tentar de novo</button>
          </>
        )}
        {fase === 'recusado' && (
          <>
            <h1>Convite não aceito</h1>
            <p className="pn-erro" role="alert">{estado.mensagem}</p>
            <a href="/contact" className="btn-primary" style={{ textAlign: 'center' }}>Falar com a Arkosys</a>
            <a href="/entrar" className="pn-link">Já tenho senha: entrar</a>
          </>
        )}
        {fase === 'outra_conta' && (
          <>
            <h1>Outra conta está aberta</h1>
            <p>Este navegador está conectado como <strong>{estado.conta}</strong>.</p>
            <p>O convite é para <strong>{convite.email}</strong>. Para continuar, é preciso sair da conta atual neste aparelho.</p>
            <button type="button" className="btn-primary" onClick={trocarConta}>Sair da conta atual e continuar</button>
            <a href="/entrar" className="pn-link">Manter a conta atual</a>
          </>
        )}
        {fase === 'formulario' && (
          <>
            <h1>Defina sua senha</h1>
            <p>Acesso ao portal para <strong>{convite.email}</strong>.</p>
            <p className="pn-mudo">Use pelo menos {convite.senhaMinima} caracteres.</p>
            <input type="email" name="username" autoComplete="username" value={convite.email} readOnly hidden />
            <label>Nova senha<input type="password" value={s1} onChange={(e) => setS1(e.target.value)} autoComplete="new-password" /></label>
            <label>Repita a nova senha<input type="password" value={s2} onChange={(e) => setS2(e.target.value)} autoComplete="new-password" /></label>
            {erro && <p className="pn-erro" role="alert">{erro}</p>}
            <button className="btn-primary" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar senha'}</button>
          </>
        )}
      </form>
    </div>
  );
}
