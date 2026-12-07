import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App.tsx';
import { crearClienteConsultas } from './data/consultas';

// Oculta el badge "Powered by Netlify" si Netlify lo inyecta en el DOM.
const hideNetlifyBadge = () => {
  const selectors = ['#netlify-badge', '.netlify-badge', 'a[href*="netlify.com"]'];
  document.querySelectorAll(selectors.join(',')).forEach(el => {
    (el as HTMLElement).style.display = 'none';
  });
  document.querySelectorAll('body *').forEach(el => {
    if (el.textContent?.trim() === 'Powered by Netlify') {
      (el as HTMLElement).style.display = 'none';
    }
  });
};
hideNetlifyBadge();
const observer = new MutationObserver(hideNetlifyBadge);
observer.observe(document.documentElement, { childList: true, subtree: true });

const cliente = crearClienteConsultas();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
