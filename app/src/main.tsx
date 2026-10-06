import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app/App";
import "@/index.css";

const elementoRaiz = document.getElementById("root");

if (elementoRaiz === null) {
  throw new Error("Elemento #root nao encontrado.");
}

createRoot(elementoRaiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
