// API pública de la feature `ciudades` (ADR002 §14): otras features importan solo desde aquí.
export { clavesCiudad, useCiudad } from './consultas';
export { TarjetaCiudad } from './TarjetaCiudad';
export type { Ciudad, CiudadDatos } from './tipos';
