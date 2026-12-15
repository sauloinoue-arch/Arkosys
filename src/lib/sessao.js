// Login no navegador: só a chave PUBLICÁVEL do Supabase (feita para o navegador).
// A chave secreta nunca chega aqui.
import { createClient } from '@supabase/supabase-js';

// No servidor (pré-renderização das páginas públicas) não há sessão: o cliente só existe no navegador.
export const supabase = typeof window === 'undefined' ? null : createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  // O sistema não usa link de login do Supabase. Sem isto, abrir um link com sessão embutida trocaria,
  // em silêncio, a conta de quem está no painel.
  { auth: { detectSessionInUrl: false } },
);

export async function tokenAtual() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

// Lembra, só neste aparelho, que alguém entrou: permite avisar "sessão expirada" em vez de abrir o login sem explicação.
const MARCA = 'arkosys-logado';
export function marcarLogado(valor) {
  try {
    if (valor === true) localStorage.setItem(MARCA, '1');
    if (valor === false) localStorage.removeItem(MARCA);
    return localStorage.getItem(MARCA) === '1';
  } catch { return false; }
}

/** Sai SÓ deste aparelho. O padrão do Supabase (escopo global) derrubava também o celular, o computador e as outras abas. */
export async function encerrarSessao() {
  marcarLogado(false);
  try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* sem rede: a sessão local já não é usada */ }
}
