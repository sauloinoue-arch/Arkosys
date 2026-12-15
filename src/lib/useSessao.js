// Carrega a sessão e o perfil (GET /api/eu) e redireciona conforme o tipo de usuário.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { encerrarSessao, marcarLogado, supabase } from './sessao.js';
import { api } from './api.js';
import { AVISO_SESSAO_EXPIRADA, destinoDaFalha } from './formulario.js';

/**
 * Devolve { eu, erro, tentar }. Só sessão recusada (401) leva a /entrar, com aviso. Falha de banco ou de
 * rede mantém a sessão e mostra o motivo: antes, qualquer falha deslogava a pessoa.
 */
export function useSessao(tipoEsperado) {
  const [estado, setEstado] = useState({ eu: null, erro: '' });
  const [tentativa, setTentativa] = useState(0);
  const navegar = useNavigate();
  const tentar = useCallback(() => setTentativa((n) => n + 1), []);

  useEffect(() => {
    let ativo = true;
    const expirou = async () => {
      if (!ativo) return;
      ativo = false;
      await encerrarSessao();
      navegar('/entrar', { replace: true, state: { aviso: AVISO_SESSAO_EXPIRADA } });
    };
    window.addEventListener('arkosys:sessao-recusada', expirou);
    (async () => {
      setEstado({ eu: null, erro: '' });
      try {
        const { data } = await supabase.auth.getSession();
        if (!ativo) return;
        if (!data.session) {
          // Quem já tinha entrado neste aparelho perdeu a sessão; quem nunca entrou só vê o login.
          if (marcarLogado()) return expirou();
          return navegar('/entrar', { replace: true });
        }
        const perfil = await api.get('/api/eu');
        if (!ativo) return;
        if (perfil.deveTrocarSenha) return navegar('/trocar-senha', { replace: true });
        if (tipoEsperado && perfil.tipo !== tipoEsperado) return navegar(perfil.tipo === 'cliente' ? '/portal' : '/painel', { replace: true });
        setEstado({ eu: perfil, erro: '' });
      } catch (e) {
        if (destinoDaFalha(e?.status) === 'entrar') return expirou();
        if (ativo) setEstado({ eu: null, erro: e?.message || 'Não foi possível carregar seus dados.' });
      }
    })();
    return () => { ativo = false; window.removeEventListener('arkosys:sessao-recusada', expirou); };
  }, [navegar, tipoEsperado, tentativa]);
  return { ...estado, tentar };
}

export async function sair(navegar) {
  await encerrarSessao();
  navegar('/entrar', { replace: true });
}
