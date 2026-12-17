# Roteiro de testes e publicação — Fase 1

## 1. Testes automáticos (antes de cada envio ao GitHub)
`npm install` e depois `npm test`. Devem passar todos (68 em 17/12/2026). Rodam contra um Postgres
em memória com as mesmas migrações de produção. Cobrem: R1 a R5, funil, prazos do contrato,
ciclo completo do contrato, documentos, portal (isolamento entre clientes), rotas públicas e limites.

## 2. Verificações em produção (depois de cada publicação)
| # | Verificação | Resultado esperado |
|---|---|---|
| 1 | Abrir `/api/saude` | `{"status":"ok","banco":"ok"}` |
| 2 | Entrar com cada sócio | pede troca de senha na primeira vez |
| 3 | Acessar `/api/contatos` sem login | 401 |
| 4 | No Supabase, conferir que `anon` e `authenticated` não têm permissão nas tabelas | nenhuma permissão |
| 5 | Gerar orçamento no simulador | contato aparece no funil em "Orçamento gerado" |
| 6 | Enviar um PDF na pasta de um cliente e baixar de volta | mesmo arquivo; situação "confirmado" |
| 7 | Tela Eventos | cada ação acima registrada com autor e via |

## 2.1 Site público (desde 08/12/2026)
- Páginas públicas pré-renderizadas no build (`npm run build` = vite build + build SSR + `scripts/prerender.mjs`):
  `/`, `/sistema-erp-gestao`, `/sistema-vendas-pdv`, `/sistema-servicos-agendamento`, `/desenvolvimento-sob-medida`,
  `/about`, `/contact`, `/terms`, `/privacidade` e `404.html`. Mesmos endereços do site anterior da Hostinger.
- Textos ficam em `src/conteudo/` (uma fonte só); rotas e SEO em `src/rotas-publicas.jsx`.
- `sitemap.xml`, `llms.txt`, `index.md` e `.well-known/mcp/server-card.json` são gerados no build.
- Servidor MCP em `/mcp` (substitui o `mcp.php`), com preços lidos do banco.
- Conferir depois de publicar: cada página acima responde 200 com o texto no HTML; `/mcp` responde ao GET.

## 3. Publicação
- Todo envio ao ramo `main` do repositório `sauloinoue-arch/Arkosys` publica automaticamente o projeto Vercel `arkosys`.
- Variáveis (Vercel → Settings → Environment Variables): `DATABASE_URL` e `SUPABASE_SECRET_KEY` (Secret),
  `SUPABASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `URL_PUBLICA`, `VITE_WHATSAPP_ARKOSYS`.
- Mudança de banco: alterar `server/db/schema.js`, rodar `npm run db:gerar` e aplicar a migração gerada.
- `URL_PUBLICA`: endereço HTTPS usado no link de convite. Ausente, sem HTTPS ou local em implantação na Vercel = o sistema recusa gerar o convite.
- Convite do portal é do próprio sistema (`server/core/convite.js`): 72 h, uso único, consumido só ao definir a senha. Não usar links do Supabase Auth.
- Credenciais nunca entram no repositório nem nos logs (Restrição 11).

## 4. Antes de ir para arkosys.com.br (implantação)
- [ ] Supabase Pro (backup diário) antes de lançar o contrato real.
- [ ] Vercel Pro: o plano Hobby é só para uso pessoal ou não comercial.
- [x] Aviso de privacidade aprovado (17/12/2026). Prazos cumpridos por `server/regras/retencao.js`, rotina diária em `/api/rotinas/retencao`.
- [x] Número único de WhatsApp em `VITE_WHATSAPP_ARKOSYS` (5598987071948, 07/12/2026).
- [ ] E-mail de contato provisório: atendimentoarkosys@gmail.com até existir e-mail no domínio (sem registros MX em 07/12/2026).
- [x] Termos de uso (`/terms`) aprovados (17/12/2026).
- [ ] Decidir sobre o Google Analytics do site anterior (G-43FKDXF4XF): não foi migrado; se voltar, precisa constar no aviso de privacidade.
- [ ] Domínio: adicionar `www.arkosys.com.br` (principal) e `arkosys.com.br` na Vercel e trocar só os registros `@` e `www` na zona da Hostinger.
- [ ] No Supabase Auth, Site URL e Redirect URLs apontando para o domínio final (o sistema não depende deles, mas o padrão do Supabase é localhost).
- [ ] Trocar `URL_PUBLICA` na Vercel para o domínio final.
- [ ] Apagar a variável `SENHA_INICIAL` depois da configuração inicial.
