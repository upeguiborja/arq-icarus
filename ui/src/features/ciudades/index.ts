// API pública de la feature `ciudades` (ADR002 §14): otras features importan solo desde aquí.
export { clavesCiudad, useCiudad, useCiudadesDe, usePaises } from './consultas';
export { SelectorUbicacion } from './SelectorUbicacion';
export { TarjetaCiudad } from './TarjetaCiudad';
export type { Ciudad, CiudadDatos, Pais, PaisDatos } from './tipos';
