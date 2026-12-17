import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@printkarr/ui/fonts.css';
import '@printkarr/ui/tokens.css';
import '@printkarr/ui/animations.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
