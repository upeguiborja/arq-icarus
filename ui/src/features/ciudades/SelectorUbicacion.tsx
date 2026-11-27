import { Selector } from '@astryxdesign/core/Selector';
import type { SizeValue } from '@astryxdesign/core/utils';
import { useCiudadesDe, usePaises } from './consultas';

const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('es-CO') === b.trim().toLocaleLowerCase('es-CO');

interface Opcion {
  value: string;
  label: string;
}

/**
 * Opciones a partir de los nombres del catálogo. Si el valor actual no está en el catálogo
 * (p. ej. viene de un enlace viejo), se agrega para que el dropdown no lo pierda.
 */
function opciones(nombres: string[], actual: string): { lista: Opcion[]; valor: string | undefined } {
  const lista = nombres.map((n) => ({ value: n, label: n }));
  if (!actual) return { lista, valor: undefined };
  const canonico = nombres.find((n) => igual(n, actual));
  if (canonico) return { lista, valor: canonico };
  return { lista: [{ value: actual, label: actual }, ...lista], valor: actual };
}

interface Props {
  pais: string;
  ciudad: string;
  /** Al cambiar el país, el padre debe limpiar la ciudad. */
  onCambiarPais: (pais: string | undefined) => void;
  onCambiarCiudad: (ciudad: string | undefined) => void;
  errorPais?: string;
  errorCiudad?: string;
  width?: SizeValue;
}

/**
 * Dropdowns de país y ciudad alimentados por el catálogo de la API (ADR003): los países salen de
 * `GET /api/v1/paises` y las ciudades del enlace `ciudades` del país elegido.
 * Devuelve los dos campos sin contenedor para que cada formulario los acomode a su manera.
 */
export function SelectorUbicacion({
  pais,
  ciudad,
  onCambiarPais,
  onCambiarCiudad,
  errorPais,
  errorCiudad,
  width = '100%',
}: Props) {
  const paises = usePaises();
  const paisElegido = paises.data?.find((p) => igual(p.nombre, pais));
  const ciudades = useCiudadesDe(paisElegido);

  const deCatalogoPais = opciones(paises.data?.map((p) => p.nombre) ?? [], pais);
  const deCatalogoCiudad = opciones(ciudades.data?.map((c) => c.nombre) ?? [], ciudad);

  const errorCargaPaises = paises.isError ? 'No se pudo cargar la lista de países' : undefined;
  const errorCargaCiudades = ciudades.isError ? 'No se pudo cargar la lista de ciudades' : undefined;
  const mensajePais = errorPais ?? errorCargaPaises;
  const mensajeCiudad = errorCiudad ?? errorCargaCiudades;

  return (
    <>
      <Selector
        label="País"
        placeholder="Selecciona un país"
        options={deCatalogoPais.lista}
        value={deCatalogoPais.valor}
        onChange={(valor) => onCambiarPais(valor ?? undefined)}
        isLoading={paises.isPending}
        hasSearch
        searchPlaceholder="Buscar país…"
        emptyText="No hay países"
        emptySearchText="Ningún país coincide"
        status={mensajePais ? { type: 'error', message: mensajePais } : undefined}
        width={width}
      />
      <Selector
        label="Ciudad"
        placeholder={paisElegido ? 'Selecciona una ciudad' : 'Primero elige un país'}
        options={deCatalogoCiudad.lista}
        value={deCatalogoCiudad.valor}
        onChange={(valor) => onCambiarCiudad(valor ?? undefined)}
        isDisabled={!paisElegido}
        disabledMessage="Primero elige un país"
        isLoading={Boolean(paisElegido) && ciudades.isPending}
        hasSearch
        searchPlaceholder="Buscar ciudad…"
        emptyText="No hay ciudades"
        emptySearchText="Ninguna ciudad coincide"
        status={mensajeCiudad ? { type: 'error', message: mensajeCiudad } : undefined}
        width={width}
      />
    </>
  );
}
