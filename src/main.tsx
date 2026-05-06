import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import Servix from './Servix.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Servix />
  </StrictMode>,
);
