import React from 'react';
import './Hero.css';
import { hero } from '../conteudo/home';

const Hero = () => {
  return (
    <section id="inicio" className="hero-section">
      <div className="hero-bg-glow"></div>
      <div className="hero-content">
        <span className="hero-badge">{hero.selo}</span>
        <h1 className="hero-title">{hero.titulo}</h1>
        <p className="hero-subtitle">{hero.subtitulo}</p>
        <div className="hero-buttons">
          <a href="#simulador" className="btn-primary">Simular Orçamento</a>
          <a href="#solucoes" className="btn-outline">Ver Soluções</a>
        </div>

        {/* Product Showcase Mockup */}
        <div className="hero-showcase glassmorphism">
          <div className="showcase-topbar">
            <span className="topbar-dot"></span>
            <span className="topbar-dot"></span>
            <span className="topbar-dot"></span>
            <span className="showcase-title-tag">Painel de exemplo — dados fictícios</span>
          </div>
          <div className="showcase-media">
            <img
              src="/images/dashboard-preview.png"
              alt="Exemplo de painel administrativo com dados fictícios"
              className="showcase-img"
              width="1020"
              height="534"
              loading="eager"
              decoding="async"
              fetchpriority="high"
            />
          </div>
          <div className="floating-stat-badge glassmorphism">
            <span className="stat-pulse"></span>
            <span>Imagem ilustrativa</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
