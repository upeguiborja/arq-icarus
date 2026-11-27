import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Table, type TableColumn } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { formatearFechaHora, formatearMedida, puntoCardinal } from '../../shared/formato';
import { PRESENTACION_CONDICION } from './condiciones';
import type { Clima } from './tipos';

const COLUMNAS: TableColumn<Clima>[] = [
  {
    key: 'fechaObservacion',
    header: 'Observación',
    renderCell: (c) => <Text hasTabularNumbers>{formatearFechaHora(c.fechaObservacion)}</Text>,
  },
  {
    key: 'condicion',
    header: 'Condición',
    renderCell: (c) => {
      const { etiqueta, variante } = PRESENTACION_CONDICION[c.condicion];
      return <Badge label={etiqueta} variant={variante} />;
    },
  },
  {
    key: 'temperatura',
    header: 'Temperatura',
    align: 'end',
    renderCell: (c) => (
      <VStack gap={0.5} hAlign="end">
        <Text hasTabularNumbers>{formatearMedida(c.temperatura, '°C')}</Text>
        {c.sensacionTermica !== null && (
          <Text color="secondary" type="supporting" hasTabularNumbers textWrap="nowrap">
            Sensación {formatearMedida(c.sensacionTermica, '°C')}
          </Text>
        )}
      </VStack>
    ),
  },
  {
    key: 'humedad',
    header: 'Humedad',
    align: 'end',
    renderCell: (c) => <Text hasTabularNumbers>{formatearMedida(c.humedad, '%')}</Text>,
  },
  {
    key: 'presion',
    header: 'Presión',
    align: 'end',
    renderCell: (c) => <Text hasTabularNumbers>{formatearMedida(c.presion, 'hPa')}</Text>,
  },
  {
    key: 'velocidadViento',
    header: 'Viento',
    align: 'end',
    renderCell: (c) => (
      <Text hasTabularNumbers>
        {formatearMedida(c.velocidadViento, 'km/h')}
        {c.direccionViento !== null && ` ${puntoCardinal(c.direccionViento)}`}
      </Text>
    ),
  },
  {
    key: 'precipitacion',
    header: 'Precipitación',
    align: 'end',
    renderCell: (c) => <Text hasTabularNumbers>{formatearMedida(c.precipitacion, 'mm')}</Text>,
  },
  {
    key: 'descripcion',
    header: 'Descripción',
    renderCell: (c) => <Text color={c.descripcion ? 'primary' : 'secondary'}>{c.descripcion ?? '—'}</Text>,
  },
];

interface Props {
  observaciones: Clima[];
  /** Ruta al formulario de registro prellenado con la ciudad, para el estado vacío. */
  enlaceRegistro?: string;
}

export function TablaClima({ observaciones, enlaceRegistro }: Props) {
  return (
    <Table
      data={observaciones}
      columns={COLUMNAS}
      idKey="id"
      hasHover
      density="balanced"
      emptyState={
        <EmptyState
          title="Sin observaciones"
          description="Esta ciudad todavía no tiene registros de clima."
          actions={enlaceRegistro && <Button href={enlaceRegistro} variant="primary" label="Registrar observación" />}
          isCompact
        />
      }
    />
  );
}
