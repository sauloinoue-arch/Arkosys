import React, { useRef, useState } from 'react';

// O convite não vira link clicável aqui de propósito: ele é do cliente, a ação do sócio é copiar e enviar.
export default function CampoConvite({ link }) {
  const campo = useRef(null);
  const [retorno, setRetorno] = useState(null); // { tom, texto }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setRetorno({ tom: 'ok', texto: 'Link copiado.' });
    } catch {
      // Navegador sem permissão ou sem suporte: deixa tudo selecionado para a cópia manual.
      campo.current?.focus();
      campo.current?.setSelectionRange(0, link.length);
      setRetorno({ tom: 'erro', texto: 'O navegador não permitiu copiar. O link está selecionado: copie com Ctrl+C ou toque e segure e escolha Copiar.' });
    }
  }

  return (
    <div>
      <div className="pn-convite">
        <input ref={campo} className="pn-copiar" aria-label="Link de convite" readOnly value={link} onFocus={(e) => e.target.select()} />
        <button type="button" className="btn-primary" onClick={copiar}>Copiar link</button>
      </div>
      <div role="status">{retorno && <p className={`pn-aviso pn-aviso-${retorno.tom}`}>{retorno.texto}</p>}</div>
    </div>
  );
}
