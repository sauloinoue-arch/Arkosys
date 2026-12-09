// Entrada da pré-renderização (só no build, nunca no navegador).
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import AppRotas from './AppRotas.jsx';

export { rotasPublicas, rota404 } from './rotas-publicas';

export function render(url) {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AppRotas />
      </StaticRouter>
    </React.StrictMode>,
  );
}
