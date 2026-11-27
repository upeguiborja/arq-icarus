import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { type FormEvent, useState } from 'react';
import { SelectorUbicacion } from '../ciudades';

interface Props {
  paisInicial?: string;
  ciudadInicial?: string;
  onBuscar: (criterios: { pais: string; ciudad: string }) => void;
}

interface Errores {
  pais?: string;
  ciudad?: string;
}

/** Búsqueda por país y ciudad, elegidos de los dropdowns del catálogo (ADR003). */
export function FormularioBusqueda({ paisInicial = '', ciudadInicial = '', onBuscar }: Props) {
  const [pais, setPais] = useState(paisInicial);
  const [ciudad, setCiudad] = useState(ciudadInicial);
  const [errores, setErrores] = useState<Errores>({});

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    const nuevos: Errores = {};
    if (!pais) nuevos.pais = 'Elige un país';
    if (!ciudad) nuevos.ciudad = 'Elige una ciudad';
    setErrores(nuevos);
    if (nuevos.pais || nuevos.ciudad) return;
    onBuscar({ pais, ciudad });
  }

  return (
    <form onSubmit={buscar} aria-label="Buscar clima" noValidate>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <SelectorUbicacion
          pais={pais}
          ciudad={ciudad}
          onCambiarPais={(nuevo) => {
            setPais(nuevo ?? '');
            setCiudad('');
            setErrores({});
          }}
          onCambiarCiudad={(nueva) => {
            setCiudad(nueva ?? '');
            setErrores((e) => ({ ...e, ciudad: undefined }));
          }}
          errorPais={errores.pais}
          errorCiudad={errores.ciudad}
          width={260}
        />
        <Button type="submit" variant="primary" label="Buscar" />
      </HStack>
    </form>
  );
}
