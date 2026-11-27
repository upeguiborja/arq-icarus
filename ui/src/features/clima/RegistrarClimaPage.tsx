import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { DateTimeInput, type ISODateTimeString } from '@astryxdesign/core/DateTimeInput';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { VStack } from '@astryxdesign/core/VStack';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { ApiError } from '../../shared/api/client';
import type { EstadoRegistro } from './BuscarClimaPage';
import { aParametros, TAMANO_POR_DEFECTO } from './busqueda';
import { CampoNumero, CampoTexto, estadoDe, OPCIONAL } from './campos';
import { PRESENTACION_CONDICION } from './condiciones';
import { useRegistrarClima } from './consultas';
import { aSolicitud, esquemaRegistro, type RegistroValidado, VALORES_INICIALES, type ValoresRegistro } from './esquema';
import { CONDICIONES } from './tipos';

const OPCIONES_CONDICION = CONDICIONES.map((c) => ({ value: c, label: PRESENTACION_CONDICION[c].etiqueta }));

const CAMPOS = new Set<string>(Object.keys(VALORES_INICIALES));

export function RegistrarClimaPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const registrar = useRegistrarClima();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  const { control, handleSubmit, setError } = useForm<ValoresRegistro, unknown, RegistroValidado>({
    resolver: zodResolver(esquemaRegistro),
    defaultValues: {
      ...VALORES_INICIALES,
      // Viene prellenado cuando se llega desde "Ciudad no encontrada".
      pais: params.get('pais') ?? '',
      ciudad: params.get('ciudad') ?? '',
    },
  });

  async function enviar(valores: RegistroValidado) {
    setErrorGeneral(null);
    try {
      await registrar.mutateAsync(aSolicitud(valores));
      const destino = aParametros({ pais: valores.pais, ciudad: valores.ciudad, page: 0, size: TAMANO_POR_DEFECTO });
      navigate({ pathname: '/', search: `?${destino}` }, { state: { registrado: true } satisfies EstadoRegistro });
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setErrorGeneral('No pudimos conectar con el servidor. Intenta de nuevo.');
        return;
      }
      // Los errores 400 del backend traen `errores` (campo → mensaje): se muestran en cada campo.
      const sinCampo: string[] = [];
      for (const [campo, mensaje] of Object.entries(error.errores)) {
        if (CAMPOS.has(campo)) setError(campo as FieldPath<ValoresRegistro>, { message: mensaje });
        else sinCampo.push(mensaje);
      }
      if (Object.keys(error.errores).length === 0 || sinCampo.length > 0) {
        setErrorGeneral([error.message, ...sinCampo].join('. '));
      }
    }
  }

  return (
    <VStack gap={6} maxWidth={760}>
      <VStack gap={2}>
        <Heading level={1}>Registrar observación</Heading>
        <Text color="secondary">
          Si la ciudad no existe se crea con estos datos. Si ya existe, se ignoran el código de país y las coordenadas.
        </Text>
      </VStack>

      {errorGeneral && (
        <Banner
          status="error"
          title="No se pudo registrar la observación"
          description={errorGeneral}
          collapsible={false}
        />
      )}

      <form onSubmit={handleSubmit(enviar)} aria-label="Registrar observación" noValidate>
        <VStack gap={6}>
          <VStack gap={3}>
            <Heading level={2}>Ciudad</Heading>
            <FormLayout>
              <Grid columns={{ minWidth: 260, max: 2 }} gap={3}>
                <CampoTexto
                  control={control}
                  nombre="pais"
                  etiqueta="País"
                  placeholder="Ej. Colombia"
                  autoComplete="country-name"
                />
                <CampoTexto
                  control={control}
                  nombre="ciudad"
                  etiqueta="Ciudad"
                  placeholder="Ej. Medellín"
                  autoComplete="address-level2"
                />
                <CampoTexto
                  control={control}
                  nombre="codigoPais"
                  etiqueta="Código de país"
                  placeholder="Ej. CO"
                  esOpcional
                  descripcion="ISO 3166-1 alfa-2"
                />
                <CampoNumero
                  control={control}
                  nombre="latitud"
                  etiqueta="Latitud"
                  unidades="°"
                  min={-90}
                  max={90}
                  paso={0.0001}
                  esOpcional
                />
                <CampoNumero
                  control={control}
                  nombre="longitud"
                  etiqueta="Longitud"
                  unidades="°"
                  min={-180}
                  max={180}
                  paso={0.0001}
                  esOpcional
                />
              </Grid>
            </FormLayout>
          </VStack>

          <VStack gap={3}>
            <Heading level={2}>Observación</Heading>
            <FormLayout>
              <Grid columns={{ minWidth: 260, max: 2 }} gap={3}>
                <Controller
                  control={control}
                  name="fechaObservacion"
                  render={({ field, fieldState }) => (
                    <DateTimeInput
                      label={`Fecha y hora${OPCIONAL}`}
                      description="Si la dejas vacía se usa el momento actual."
                      placeholder="Selecciona la fecha"
                      timePlaceholder="Selecciona la hora"
                      timeLabel="Hora de la observación"
                      hourFormat="24h"
                      value={field.value as ISODateTimeString | undefined}
                      onChange={(valor) => field.onChange(valor)}
                      status={estadoDe(fieldState.error?.message)}
                      width="100%"
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="condicion"
                  render={({ field, fieldState }) => (
                    <Selector
                      label="Condición"
                      placeholder="Selecciona…"
                      emptyText="Sin opciones"
                      options={OPCIONES_CONDICION}
                      value={field.value}
                      onChange={(valor) => field.onChange(valor ?? undefined)}
                      htmlName={field.name}
                      status={estadoDe(fieldState.error?.message)}
                      width="100%"
                    />
                  )}
                />
                <CampoNumero
                  control={control}
                  nombre="temperatura"
                  etiqueta="Temperatura"
                  unidades="°C"
                  min={-90}
                  max={60}
                  paso={0.1}
                />
                <CampoNumero
                  control={control}
                  nombre="sensacionTermica"
                  etiqueta="Sensación térmica"
                  unidades="°C"
                  min={-100}
                  max={80}
                  paso={0.1}
                  esOpcional
                />
                <CampoNumero
                  control={control}
                  nombre="humedad"
                  etiqueta="Humedad"
                  unidades="%"
                  min={0}
                  max={100}
                  esEntero
                />
                <CampoNumero
                  control={control}
                  nombre="presion"
                  etiqueta="Presión"
                  unidades="hPa"
                  min={300}
                  max={1100}
                  paso={0.1}
                  esOpcional
                />
                <CampoNumero
                  control={control}
                  nombre="velocidadViento"
                  etiqueta="Velocidad del viento"
                  unidades="km/h"
                  min={0}
                  paso={0.1}
                  esOpcional
                />
                <CampoNumero
                  control={control}
                  nombre="direccionViento"
                  etiqueta="Dirección del viento"
                  unidades="°"
                  min={0}
                  max={360}
                  esEntero
                  esOpcional
                  descripcion="0 = norte, 90 = este"
                />
                <CampoNumero
                  control={control}
                  nombre="precipitacion"
                  etiqueta="Precipitación"
                  unidades="mm"
                  min={0}
                  paso={0.1}
                  esOpcional
                />
              </Grid>
              <Controller
                control={control}
                name="descripcion"
                render={({ field, fieldState }) => (
                  <TextArea
                    label={`Descripción${OPCIONAL}`}
                    value={field.value ?? ''}
                    onChange={(valor) => field.onChange(valor)}
                    maxLength={255}
                    rows={3}
                    status={estadoDe(fieldState.error?.message)}
                  />
                )}
              />
            </FormLayout>
          </VStack>

          <HStack gap={2} hAlign="end">
            <Button label="Cancelar" variant="ghost" href="/" />
            <Button type="submit" variant="primary" label="Registrar" isLoading={registrar.isPending} />
          </HStack>
        </VStack>
      </form>
    </VStack>
  );
}
