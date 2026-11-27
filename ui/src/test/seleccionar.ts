import { screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/**
 * Disparador de un dropdown de Astryx por su etiqueta. Sin búsqueda es un `combobox`; con
 * `hasSearch` es un `button` con `aria-haspopup="listbox"` cuyo nombre incluye el valor elegido.
 */
export function campoSelector(etiqueta: string): HTMLElement {
  const nombre = new RegExp(`^${etiqueta}`);
  return screen.queryByRole('combobox', { name: nombre }) ?? screen.getByRole('button', { name: nombre });
}

/** Abre un dropdown de Astryx por su etiqueta y elige una opción. */
export async function seleccionar(usuario: UserEvent, etiqueta: string, opcion: string) {
  const campo = await waitFor(() => {
    const el = campoSelector(etiqueta);
    if (el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('disabled')) throw new Error('deshabilitado');
    return el;
  });
  await usuario.click(campo);
  await usuario.click(await screen.findByRole('option', { name: opcion }));
}
