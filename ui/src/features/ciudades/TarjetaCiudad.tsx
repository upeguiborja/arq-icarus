import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { formatearCoordenada } from '../../shared/formato';
import { useCiudad } from './consultas';

interface Props {
  /** `href` del enlace `ciudad` publicado por la API. */
  href: string | undefined;
}

/** Encabezado con los datos de la ciudad, cargados navegando el enlace HAL `ciudad`. */
export function TarjetaCiudad({ href }: Props) {
  const { data: ciudad, isPending, isError } = useCiudad(href);

  if (!href || isError) return null;

  if (isPending) {
    return (
      <VStack gap={1} aria-busy="true" aria-label="Cargando ciudad">
        <Skeleton width={220} height={28} />
        <Skeleton width={320} height={18} index={1} />
      </VStack>
    );
  }

  const tieneCoordenadas = ciudad.latitud !== null && ciudad.longitud !== null;

  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center">
        <Heading level={2}>{ciudad.nombre}</Heading>
        {ciudad.codigoPais && <Badge label={ciudad.codigoPais} variant="info" />}
      </HStack>
      <MetadataList orientation="horizontal">
        <MetadataListItem label="País">
          <Text>{ciudad.pais}</Text>
        </MetadataListItem>
        {tieneCoordenadas && (
          <MetadataListItem label="Coordenadas">
            <Text hasTabularNumbers>
              {formatearCoordenada(ciudad.latitud as number, 'lat')},{' '}
              {formatearCoordenada(ciudad.longitud as number, 'lon')}
            </Text>
          </MetadataListItem>
        )}
      </MetadataList>
    </VStack>
  );
}
