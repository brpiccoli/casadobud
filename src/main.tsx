import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { installStaleChunkReloadListener } from '@/lib/staleChunkReload';

import App from './App';
import './index.css';

installStaleChunkReloadListener();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
