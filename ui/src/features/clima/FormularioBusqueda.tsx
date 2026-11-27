import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { TextInput } from '@astryxdesign/core/TextInput';
import { type FormEvent, useState } from 'react';

interface Props {
  paisInicial?: string;
  ciudadInicial?: string;
  onBuscar: (criterios: { pais: string; ciudad: string }) => void;
}

interface Errores {
  pais?: string;
  ciudad?: string;
}

/** Formulario de búsqueda por país y ciudad. No guarda estado propio más allá de lo que se escribe. */
export function FormularioBusqueda({ paisInicial = '', ciudadInicial = '', onBuscar }: Props) {
  const [pais, setPais] = useState(paisInicial);
  const [ciudad, setCiudad] = useState(ciudadInicial);
  const [errores, setErrores] = useState<Errores>({});

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    const nuevos: Errores = {};
    if (!pais.trim()) nuevos.pais = 'Escribe el país';
    if (!ciudad.trim()) nuevos.ciudad = 'Escribe la ciudad';
    setErrores(nuevos);
    if (nuevos.pais || nuevos.ciudad) return;
    onBuscar({ pais: pais.trim(), ciudad: ciudad.trim() });
  }

  return (
    <form onSubmit={buscar} aria-label="Buscar clima" noValidate>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <TextInput
          label="País"
          placeholder="Ej. Colombia"
          value={pais}
          onChange={setPais}
          autoComplete="country-name"
          width={240}
          status={errores.pais ? { type: 'error', message: errores.pais } : undefined}
        />
        <TextInput
          label="Ciudad"
          placeholder="Ej. Medellín"
          value={ciudad}
          onChange={setCiudad}
          autoComplete="address-level2"
          width={240}
          status={errores.ciudad ? { type: 'error', message: errores.ciudad } : undefined}
        />
        <Button type="submit" variant="primary" label="Buscar" />
      </HStack>
    </form>
  );
}
