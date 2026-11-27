import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Proveedores } from '../app/Proveedores';
import { crearQueryClient } from '../app/queryClient';
import { rutas } from '../app/router';

/** Renderiza la app completa (rutas reales, providers reales) en una URL inicial. */
export function renderizarApp(url = '/') {
  const router = createMemoryRouter(rutas, { initialEntries: [url] });
  const queryClient = crearQueryClient();
  const usuario = userEvent.setup();
  const resultado = render(
    <Proveedores queryClient={queryClient}>
      <RouterProvider router={router} />
    </Proveedores>,
  );
  return { ...resultado, router, queryClient, usuario };
}

/** Search params actuales del router de prueba. */
export function parametrosActuales(router: ReturnType<typeof createMemoryRouter>) {
  return new URLSearchParams(router.state.location.search);
}
