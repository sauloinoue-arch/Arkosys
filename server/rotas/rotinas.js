// Rotina diária chamada pelo agendador da Vercel (vercel.json, "crons").
import { limiteEnvio } from '../db/schema.js';
import { erros } from '../core/erros.js';
import { executarRetencao } from '../regras/retencao.js';

export const rotasRotinas = [
  {
    // Pública porque o agendador não tem login. Não recebe parâmetro, só apaga o que já venceu, roda no
    // máximo uma vez por dia e não devolve dado. Se CRON_SECRET existir na Vercel, passa a ser exigido.
    metodo: 'GET', caminho: '/api/rotinas/retencao', publica: true,
    async executar({ db, armazenamento, agora, request, env }) {
      if (env.CRON_SECRET && request.headers.get('authorization') !== `Bearer ${env.CRON_SECRET}`) throw erros.naoAutenticado();
      const dia = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate()));
      const [vez] = await db.insert(limiteEnvio).values({ chave: 'rotina:retencao', janela: dia, total: 1 }).onConflictDoNothing().returning();
      if (vez) await executarRetencao({ db, armazenamento, agora });
      return { ok: true };
    },
  },
];
