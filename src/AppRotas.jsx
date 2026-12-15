import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { rotasPublicas, rota404 } from './rotas-publicas';

// Área restrita em pedaços separados: o visitante do site não baixa o código do painel
// nem o cliente de login do Supabase.
const Entrar = lazy(() => import('./paginas/Entrar.jsx'));
const TrocarSenha = lazy(() => import('./paginas/TrocarSenha.jsx'));
const Convite = lazy(() => import('./paginas/Convite.jsx'));
const Painel = lazy(() => import('./painel/Painel.jsx'));
const Portal = lazy(() => import('./portal/Portal.jsx'));

const Aguarde = () => <p className="pn-mudo" style={{ padding: 32, textAlign: 'center' }}>Carregando…</p>;

export default function AppRotas() {
  return (
    <Suspense fallback={<Aguarde />}>
      <Routes>
        {rotasPublicas.map((r) => <Route key={r.caminho} path={r.caminho} element={r.elemento} />)}
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/trocar-senha" element={<TrocarSenha />} />
        <Route path="/convite" element={<Convite />} />
        <Route path="/painel/*" element={<Painel />} />
        <Route path="/portal" element={<Portal />} />
        <Route path="*" element={rota404.elemento} />
      </Routes>
    </Suspense>
  );
}
