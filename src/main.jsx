import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import AppRotas from './AppRotas.jsx';
// Fonte servida pelo próprio site: a do Google entregava o IP de cada visitante a terceiro sem aviso.
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './index.css';
// Camada de vidro importada por último para prevalecer sobre os estilos de componente.
import './vidro.css';

// Link de autenticação do próprio Supabase (ex.: convite antigo): descarta o que veio no endereço e
// mostra a tela que explica como pedir um convite novo.
if (/[#&](error_code|error_description|access_token|refresh_token)=/.test(window.location.hash)) {
  window.history.replaceState(null, '', '/convite');
}

const app = (
  <React.StrictMode>
    <BrowserRouter>
      <AppRotas />
    </BrowserRouter>
  </React.StrictMode>
);

// Páginas públicas chegam pré-renderizadas (data-rota = endereço gerado no build): o React só
// "acorda" o HTML existente. Área restrita e 404 chegam com o contêiner vazio e são montadas do zero.
const raiz = document.getElementById('root');
const caminho = window.location.pathname.replace(/\/+$/, '') || '/';
if (raiz.hasChildNodes() && raiz.dataset.rota === caminho) {
  hydrateRoot(raiz, app);
} else {
  raiz.textContent = '';
  createRoot(raiz).render(app);
}
