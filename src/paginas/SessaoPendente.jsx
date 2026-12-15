import React from 'react';
import { Carregando } from '../painel/comum.jsx';

// Enquanto o perfil não chega: "Carregando…" ou, se falhou sem ser sessão expirada, o motivo e nova tentativa.
export default function SessaoPendente({ erro, tentar }) {
  return (
    <div className="pn-centro">
      {erro ? (
        <div className="pn-cartao pn-form" role="alert">
          <p className="pn-erro">{erro}</p>
          <button type="button" className="btn-primary" onClick={tentar}>Tentar de novo</button>
        </div>
      ) : <Carregando />}
    </div>
  );
}
