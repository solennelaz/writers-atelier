import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { AtelierProvider } from './state/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AtelierProvider>
      <App />
    </AtelierProvider>
  </StrictMode>,
);
