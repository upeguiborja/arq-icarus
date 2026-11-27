/** Formato de fechas y números en español de Colombia con `Intl` (ADR002 §15). */
const LOCALE = 'es-CO';

const fechaHora = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });

const decimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

const coordenada = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 4, maximumFractionDigits: 4 });

export function formatearFechaHora(iso: string): string {
  return fechaHora.format(new Date(iso));
}

/** Número con unidad (`24,5 °C`); `—` si el valor no viene. */
export function formatearMedida(valor: number | null | undefined, unidad: string): string {
  if (valor === null || valor === undefined) return '—';
  return `${decimal.format(valor)} ${unidad}`;
}

export function formatearCoordenada(valor: number, eje: 'lat' | 'lon'): string {
  const hemisferio = eje === 'lat' ? (valor >= 0 ? 'N' : 'S') : valor >= 0 ? 'E' : 'O';
  return `${coordenada.format(Math.abs(valor))}° ${hemisferio}`;
}

const PUNTOS_CARDINALES = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const;

/** Grados → punto cardinal en español (`135` → `SE`). */
export function puntoCardinal(grados: number): string {
  const indice = Math.round((((grados % 360) + 360) % 360) / 45) % PUNTOS_CARDINALES.length;
  return PUNTOS_CARDINALES[indice] ?? 'N';
}
