import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { BuscarClimaPage } from '../features/clima';
import { Plantilla } from './Plantilla';

function NoEncontrada() {
  return (
    <EmptyState
      title="Página no encontrada"
      description="La dirección que abriste no existe."
      actions={<Button href="/" variant="primary" label="Ir a la consulta" />}
      headingLevel={1}
    />
  );
}

/** Rutas de la SPA (ADR002 §6). El estado de la búsqueda va en los search params de `/`. */
export const rutas: RouteObject[] = [
  {
    element: <Plantilla />,
    children: [
      { index: true, element: <BuscarClimaPage /> },
      {
        path: 'registrar',
        // El formulario (fecha/hora, selector, validación) se descarga solo al abrir la ruta.
        lazy: async () => {
          const { RegistrarClimaPage } = await import('../features/clima/RegistrarClimaPage');
          return { Component: RegistrarClimaPage };
        },
      },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
];

export const crearRouter = () => createBrowserRouter(rutas);
