import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import AppRotas from './AppRotas.jsx';
import './index.css';
// Camada de vidro importada por último para prevalecer sobre os estilos de componente.
import './vidro.css';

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
