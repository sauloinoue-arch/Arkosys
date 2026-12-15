// Operações administrativas de login (Supabase Auth Admin), só no servidor, com a chave secreta.
// Métodos conferidos nas definições do pacote @supabase/auth-js instalado:
// admin.createUser, admin.updateUserById, admin.deleteUser.
// Não usar admin.generateLink nem envio de e-mail do Supabase: o destino desses links depende do painel
// do Supabase (Site URL), e qualquer visita consome o convite. Convite: server/core/convite.js.
import { createClient } from '@supabase/supabase-js';
import { erros } from './erros.js';

export function autenticacaoAdminSupabase(env = process.env) {
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = supabase.auth.admin;
  return {
    async criarUsuario(email, senha) {
      const { data, error } = await admin.createUser({ email, password: senha, email_confirm: true });
      if (error) throw new Error(`auth: ${error.message}`);
      return { id: data.user.id };
    },
    async trocarSenha(id, senha) {
      const { error } = await admin.updateUserById(id, { password: senha });
      if (error?.code === 'weak_password') throw erros.validacao('Senha fraca demais. Use uma combinação menos comum.', 'novaSenha');
      if (error) throw new Error(`auth: ${error.message}`);
    },
    /** Desfaz criarUsuario quando o restante da operação falha. */
    async excluirUsuario(id) {
      const { error } = await admin.deleteUser(id);
      if (error) throw new Error(`auth: ${error.message}`);
    },
  };
}
