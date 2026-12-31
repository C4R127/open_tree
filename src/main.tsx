import '@fontsource/reddit-sans/latin-400.css';
import '@fontsource/reddit-sans/latin-600.css';
import '@fontsource/schibsted-grotesk/latin-600.css';
import '@fontsource/schibsted-grotesk/latin-700.css';
import '@fontsource/source-code-pro/latin-500.css';
import '@fontsource/source-code-pro/latin-600.css';
import './estilos.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './interfaz/App';
import { ProveedorEstado } from './interfaz/estado';

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ProveedorEstado>
      <App />
    </ProveedorEstado>
  </StrictMode>,
);
