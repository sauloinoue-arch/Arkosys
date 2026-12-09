// Login no navegador: só a chave PUBLICÁVEL do Supabase (feita para o navegador).
// A chave secreta nunca chega aqui.
import { createClient } from '@supabase/supabase-js';

// No servidor (pré-renderização das páginas públicas) não há sessão: o cliente só existe no navegador.
export const supabase = typeof window === 'undefined' ? null : createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

export async function tokenAtual() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
