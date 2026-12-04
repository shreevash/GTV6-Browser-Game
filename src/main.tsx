import React, { Suspense, useState } from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

const Game = React.lazy(() => import("./App"));

function BootScreen({ onStart }: { onStart: () => void }) {
  return (
    <main className="start-screen">
      <div className="start-glow start-glow-one" />
      <div className="start-glow start-glow-two" />
      <div className="start-content">
        <div className="start-brand"><span>G</span><div><strong>GTV6</strong><small>AURELIA BAY</small></div></div>
        <p className="start-eyebrow">A COASTAL CITY. A ROAD OF YOUR OWN.</p>
        <h1>Find your<br /><em>own horizon.</em></h1>
        <p className="start-description">Drive the boulevard, explore the coast and discover the neighbourhoods of Aurelia Bay.</p>
        <button className="start-button" onClick={onStart}>ENTER AURELIA BAY <span>→</span></button>
        <div className="start-footer"><span>ORIGINAL OPEN-WORLD DRIVING & EXPLORATION</span><span>DESKTOP · ANDROID</span></div>
      </div>
      <div className="start-landscape" aria-hidden="true">
        <div className="start-sun" />
        <div className="start-hill start-hill-back" />
        <div className="start-hill start-hill-front" />
        <div className="start-water" />
        <div className="start-road" />
      </div>
    </main>
  );
}

function GameBootstrap() {
  const [started, setStarted] = useState(false);
  return started ? (
    <Suspense fallback={<main className="game-loading"><span className="brand-mark">G</span><strong>LOADING AURELIA BAY</strong><span className="loading-track"><i /></span></main>}>
      <Game />
    </Suspense>
  ) : <BootScreen onStart={() => setStarted(true)} />;
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch((error) => {
      console.warn("GTV6 offline cache registration failed:", error);
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <GameBootstrap />
  </React.StrictMode>
);
