import type { Condicion } from './tipos';

type VarianteBadge = 'neutral' | 'info' | 'warning' | 'error' | 'cyan' | 'yellow';

interface Presentacion {
  etiqueta: string;
  variante: VarianteBadge;
}

export const PRESENTACION_CONDICION: Record<Condicion, Presentacion> = {
  DESPEJADO: { etiqueta: 'Despejado', variante: 'yellow' },
  NUBLADO: { etiqueta: 'Nublado', variante: 'neutral' },
  LLUVIA: { etiqueta: 'Lluvia', variante: 'info' },
  TORMENTA: { etiqueta: 'Tormenta', variante: 'error' },
  NIEVE: { etiqueta: 'Nieve', variante: 'cyan' },
  NIEBLA: { etiqueta: 'Niebla', variante: 'warning' },
};
