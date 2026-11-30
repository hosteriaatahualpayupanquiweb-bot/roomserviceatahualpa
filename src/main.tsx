import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Oculta el badge "Powered by Netlify" si Netlify lo inyecta en el DOM.
const hideNetlifyBadge = () => {
  const nodes = document.querySelectorAll('#netlify-badge, .netlify-badge, a[href*="netlify.com"], iframe[src*="netlify"]');
  nodes.forEach(el => { (el as HTMLElement).style.display = 'none'; });
  document.querySelectorAll('body *').forEach(el => {
    if (el.textContent?.trim() === 'Powered by Netlify') {
      (el as HTMLElement).style.display = 'none';
    }
  });
};
hideNetlifyBadge();
const observer = new MutationObserver(() => hideNetlifyBadge());
observer.observe(document.documentElement, { childList: true, subtree: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)