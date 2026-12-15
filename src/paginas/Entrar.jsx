import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { encerrarSessao, marcarLogado, supabase } from '../lib/sessao.js';
import { api } from '../lib/api.js';
// Embutido no código (vite.config.js, assetsInlineLimit): aparece mesmo se a imagem separada não carregar.
import logo from '../assets/logo-login.png';
import '../painel/painel.css';

export default function Entrar() {
  const estado = useLocation().state;
  const aviso = estado?.aviso; // ex.: sessão expirada, senha alterada
  const [email, setEmail] = useState(estado?.email ?? '');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navegar = useNavigate();

  async function seguir() {
    const eu = await api.get('/api/eu');
    marcarLogado(true);
    if (eu.deveTrocarSenha) return navegar('/trocar-senha');
    navegar(eu.tipo === 'cliente' ? '/portal' : '/painel');
  }

  // Quem já está com a sessão aberta vai direto para a própria área.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) seguir().catch((err) => { if (err.status === 401) encerrarSessao(); else setErro(err.message); }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function entrar(e) {
    e.preventDefault();
    setErro(''); setEnviando(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) {
        const recusado = error.code === 'invalid_credentials' || error.status === 400;
        setErro(recusado ? 'E-mail ou senha incorretos.' : 'O serviço de login não respondeu. Tente de novo em alguns segundos.');
        return;
      }
      await seguir();
    } catch (err) {
      // Login aceito, mas sem cadastro ativo no sistema. Outras falhas mantêm a sessão: basta tentar de novo.
      if (err.status === 401) { await encerrarSessao(); setErro('Este usuário está sem acesso ao sistema. Fale com um sócio da Arkosys.'); }
      else setErro(err.message || 'Não foi possível entrar. Tente de novo.');
    } finally { setEnviando(false); }
  }

  return (
    <div className="pn-centro">
      <form className="pn-cartao pn-form" onSubmit={entrar}>
        <img src={logo} alt="Arkosys Tech Solutions" className="pn-logo-login" width="132" height="132" />
        <h1>Área restrita</h1>
        {aviso && !erro && <p className="pn-aviso pn-aviso-info" role="status">{aviso}</p>}
        <label>E-mail<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
        <label>Senha<input type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" /></label>
        {erro && <p className="pn-erro" role="alert">{erro}</p>}
        <button className="btn-primary" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <a href="/" className="pn-link">Voltar ao site</a>
      </form>
    </div>
  );
}
