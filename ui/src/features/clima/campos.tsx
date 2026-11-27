import { NumberInput } from '@astryxdesign/core/NumberInput';
import { type Control, Controller, type FieldPathByValue } from 'react-hook-form';
import type { ValoresRegistro } from './esquema';

/** Estado de error de Astryx a partir del mensaje de React Hook Form. */
export function estadoDe(mensaje: string | undefined) {
  return mensaje ? { type: 'error' as const, message: mensaje } : undefined;
}

/** Texto que se agrega a la etiqueta de los campos opcionales (sin depender del i18n de Astryx). */
export const OPCIONAL = ' (opcional)';

interface CampoBase<V> {
  control: Control<ValoresRegistro>;
  nombre: FieldPathByValue<ValoresRegistro, V>;
  etiqueta: string;
  descripcion?: string;
  esOpcional?: boolean;
}

interface CampoNumeroProps extends CampoBase<number | undefined> {
  unidades?: string;
  min?: number;
  max?: number;
  paso?: number;
  esEntero?: boolean;
}

export function CampoNumero({
  control,
  nombre,
  etiqueta,
  descripcion,
  esOpcional,
  unidades,
  min,
  max,
  paso,
  esEntero,
}: CampoNumeroProps) {
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field, fieldState }) => (
        <NumberInput
          label={esOpcional ? etiqueta + OPCIONAL : etiqueta}
          description={descripcion}
          htmlName={field.name}
          value={field.value ?? null}
          // Un campo vaciado llega como NaN: para el formulario es "sin valor".
          onChange={(valor) => field.onChange(Number.isFinite(valor) ? valor : undefined)}
          onBlur={field.onBlur}
          units={unidades}
          min={min}
          max={max}
          step={paso}
          isIntegerOnly={esEntero}
          isWheelEnabled={false}
          status={estadoDe(fieldState.error?.message)}
          width="100%"
        />
      )}
    />
  );
}
