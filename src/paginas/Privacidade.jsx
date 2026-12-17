import React from 'react';
import { EMAIL_CONTATO } from '../conteudo/site.js';
import '../painel/painel.css';

// Versão 2026-12-17, aprovada pelo sócio responsável pelo jurídico. Ao mudar o texto, mude também
// VERSAO_AVISO_PRIVACIDADE (server/rotas/publico.js) e, se for prazo, server/regras/retencao.js.
export default function Privacidade() {
  return (
    <div className="pn-centro pn-texto">
      <article className="pn-cartao">
        <h1>Aviso de privacidade</h1>
        <p className="pn-mudo">Versão de 17/12/2026</p>

        <h2>Quem trata os seus dados</h2>
        <p>ARKOSYS TECH SOLUTIONS, marca de 46.329.183 KARLA SAYARA DOS SANTOS DE SOUSA, microempreendedora individual,
          CNPJ 46.329.183/0001-94, Paço do Lumiar/MA. Canal para assuntos de privacidade:
          {' '}<a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>.</p>

        <h2>Quais dados</h2>
        <p>No simulador: nome, e-mail, telefone (opcional), módulos escolhidos, valor do orçamento e data em que você leu este aviso.
          Também registramos o endereço IP, para impedir envios abusivos.</p>
        <p>De clientes: dados do contrato, pagamentos, documentos e registros de acesso ao portal.</p>

        <h2>Para que e com que fundamento</h2>
        <p>Responder ao seu pedido de orçamento, preparar e executar o contrato (LGPD, art. 7º, V); cumprir obrigações legais
          (art. 7º, II); exercer direitos em processos (art. 7º, VI); proteger o site contra abuso (art. 7º, IX).
          Não vendemos seus dados nem os usamos para publicidade de terceiros.</p>

        <h2>Com quem compartilhamos</h2>
        <p>Supabase (banco de dados e arquivos, em São Paulo) e Vercel (hospedagem do site). Se você nos escrever, também WhatsApp
          e Gmail. Esses fornecedores podem tratar dados fora do Brasil.</p>

        <h2>Por quanto tempo</h2>
        <p>Orçamento sem contratação: 6 meses após o último contato. IP: 30 dias. Contratos e documentos: durante o contrato e,
          depois, pelo prazo necessário para cumprir a lei e exercer direitos.</p>

        <h2>Seus direitos</h2>
        <p>Você pode pedir confirmação do tratamento, acesso, correção, eliminação, portabilidade e informação sobre
          compartilhamento (LGPD, art. 18), pelo canal acima. Também pode reclamar à Agência Nacional de Proteção de Dados (ANPD).</p>

        <a href="/" className="pn-link">Voltar ao site</a>
      </article>
    </div>
  );
}
