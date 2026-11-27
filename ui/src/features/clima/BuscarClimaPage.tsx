import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { ApiError } from '../../shared/api/client';
import { elementosDe, hrefDe } from '../../shared/api/hal';
import { TarjetaCiudad } from '../ciudades';
import { aParametros, leerBusqueda, parametrosDesdeEnlace } from './busqueda';
import { usePaginaClima } from './consultas';
import { FormularioBusqueda } from './FormularioBusqueda';
import { NavegacionPaginas } from './NavegacionPaginas';
import { TablaClima } from './TablaClima';

/** Estado de navegación que deja el registro de una observación. */
export interface EstadoRegistro {
  registrado?: boolean;
}

export function BuscarClimaPage() {
  const [params, setParams] = useSearchParams();
  const busqueda = leerBusqueda(params);
  const consulta = usePaginaClima(busqueda);
  const navigate = useNavigate();
  const location = useLocation();
  const registrado = (location.state as EstadoRegistro | null)?.registrado === true;

  const enlaceRegistro = `/registrar?${new URLSearchParams({
    pais: busqueda?.pais ?? '',
    ciudad: busqueda?.ciudad ?? '',
  })}`;

  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>Consultar clima</Heading>
        <Text color="secondary">Busca las observaciones de clima de una ciudad por país y nombre.</Text>
      </VStack>

      <FormularioBusqueda
        // Reinicia el formulario cuando la búsqueda cambia desde la URL (atrás/adelante, enlace compartido).
        key={`${busqueda?.pais}|${busqueda?.ciudad}`}
        paisInicial={busqueda?.pais}
        ciudadInicial={busqueda?.ciudad}
        onBuscar={(criterios) => setParams(aParametros({ ...criterios, page: 0, size: busqueda?.size ?? 10 }))}
      />

      {registrado && (
        <Banner
          status="success"
          title="Observación registrada"
          description="Ya aparece en el historial de la ciudad."
          isDismissable
          dismissLabel="Cerrar aviso"
          onDismiss={() => navigate({ search: location.search }, { replace: true, state: null })}
        />
      )}

      {busqueda === null && (
        <EmptyState
          title="Busca una ciudad"
          description="Escribe un país y una ciudad para ver su historial de clima, por ejemplo Colombia y Medellín."
        />
      )}

      {busqueda !== null && consulta.isPending && (
        <VStack gap={2} aria-busy="true" aria-label="Cargando observaciones">
          <Skeleton height={32} width={260} />
          <Skeleton height={240} index={1} />
        </VStack>
      )}

      {busqueda !== null && consulta.isError && (
        <ErrorConsulta
          error={consulta.error}
          ciudad={busqueda.ciudad}
          pais={busqueda.pais}
          enlaceRegistro={enlaceRegistro}
          onReintentar={() => consulta.refetch()}
        />
      )}

      {busqueda !== null && consulta.isSuccess && (
        <VStack gap={4}>
          <TarjetaCiudad href={hrefDe(consulta.data._links, 'ciudad')} />
          <TablaClima observaciones={elementosDe(consulta.data)} />
          <NavegacionPaginas
            pagina={consulta.data}
            estaCargando={consulta.isPlaceholderData}
            onNavegar={(href) => setParams(parametrosDesdeEnlace(href))}
            onCambiarTamano={(size) => setParams(aParametros({ ...busqueda, page: 0, size }))}
          />
        </VStack>
      )}
    </VStack>
  );
}

interface ErrorConsultaProps {
  error: Error;
  pais: string;
  ciudad: string;
  enlaceRegistro: string;
  onReintentar: () => void;
}

function ErrorConsulta({ error, pais, ciudad, enlaceRegistro, onReintentar }: ErrorConsultaProps) {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <EmptyState
        title="Ciudad no encontrada"
        description={`No hay registros de ${ciudad} (${pais}). Puedes registrar la primera observación.`}
        actions={<Button href={enlaceRegistro} variant="primary" label="Registrar observación" />}
      />
    );
  }

  const esDelCliente = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return (
    <Banner
      status="error"
      title={esDelCliente ? 'La búsqueda no es válida' : 'No pudimos consultar el clima'}
      description={error.message}
      endContent={esDelCliente ? undefined : <Button label="Reintentar" size="sm" onClick={onReintentar} />}
      collapsible={false}
    />
  );
}
