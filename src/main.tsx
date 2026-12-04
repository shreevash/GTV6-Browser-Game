import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";\n\nif (import.meta.env.PROD && "serviceWorker" in navigator) {\n  window.addEventListener("load", () => {\n    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch((error) => {\n      console.warn("GTV6 offline cache registration failed:", error);\n    });\n  });\n}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);