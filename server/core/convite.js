// Convite do portal, próprio do sistema (não usa link do Supabase).
// - O token só existe no link: o banco guarda o hash. Vai no fragmento (#), que o navegador não envia ao
//   servidor; não aparece em logs, no Referer nem na prévia de link do WhatsApp.
// - Abrir o link não consome o convite; só definir a senha consome. O link do Supabase era consumido por
//   qualquer visita, inclusive a da prévia do WhatsApp (caso real de 15/12/2026).
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { convite, usuario } from '../db/schema.js';
import { ErroApi } from './erros.js';

export const VALIDADE_CONVITE_HORAS = 72;
const ORIENTACAO = 'Peça um novo convite à equipe da Arkosys.';
const recusa = (status, codigo, motivo) => new ErroApi(status, codigo, `${motivo} ${ORIENTACAO}`);
const hash = (token) => createHash('sha256').update(token).digest('hex');
const pendentes = (usuarioId) => and(eq(convite.usuarioId, usuarioId), isNull(convite.usadoEm), isNull(convite.revogadoEm));

export async function revogarPendentes(db, usuarioId, agora) {
  const r = await db.update(convite).set({ revogadoEm: agora }).where(pendentes(usuarioId)).returning({ id: convite.id });
  return r.length;
}

/** Cria o convite e invalida os anteriores ainda não usados do mesmo usuário. */
export async function emitirConvite(db, { usuarioId, criadoPor, agora, origem }) {
  const revogados = await revogarPendentes(db, usuarioId, agora);
  const token = randomBytes(32).toString('base64url');
  const expiraEm = new Date(agora.getTime() + VALIDADE_CONVITE_HORAS * 3_600_000);
  const [c] = await db.insert(convite).values({ usuarioId, tokenHash: hash(token), expiraEm, criadoPor }).returning({ id: convite.id });
  return { id: c.id, link: `${origem}/convite#${token}`, expiraEm, revogados };
}

/** Devolve { convite, usuario } se o convite vale; senão, erro claro com orientação. `travar` serializa usos simultâneos. */
export async function abrirConvite(db, token, agora, { travar = false } = {}) {
  const invalido = () => recusa(404, 'convite_invalido', 'Este link de convite não é válido.');
  if (typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) throw invalido();
  const consulta = db.select().from(convite).where(eq(convite.tokenHash, hash(token)));
  const [c] = travar ? await consulta.for('update') : await consulta;
  if (!c) throw invalido();
  if (c.usadoEm) throw recusa(410, 'convite_usado', 'Este convite já foi usado. Se você já definiu sua senha, entre com seu e-mail e senha. Se não foi você, avise a Arkosys.');
  if (c.revogadoEm) throw recusa(410, 'convite_revogado', 'Este convite foi cancelado ou substituído por outro mais novo.');
  if (c.expiraEm <= agora) throw recusa(410, 'convite_expirado', 'Este convite venceu.');
  const [u] = await db.select().from(usuario).where(eq(usuario.id, c.usuarioId));
  if (!u || u.tipo !== 'cliente' || !u.ativo) throw recusa(410, 'convite_revogado', 'Este acesso está desativado.');
  return { convite: c, usuario: u };
}
