import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { Proveedores } from './app/Proveedores';
import { crearQueryClient } from './app/queryClient';
import { crearRouter } from './app/router';

const raiz = document.getElementById('root');
if (!raiz) throw new Error('No se encontró el elemento #root');

createRoot(raiz).render(
  <StrictMode>
    <Proveedores queryClient={crearQueryClient()}>
      <RouterProvider router={crearRouter()} />
    </Proveedores>
  </StrictMode>,
);
