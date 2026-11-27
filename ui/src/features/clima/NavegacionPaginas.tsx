import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { hrefDe } from '../../shared/api/hal';
import type { RelPaginacion } from '../../shared/api/types';
import { TAMANOS_PAGINA } from './busqueda';
import type { PaginaClima } from './tipos';

interface Props {
  pagina: PaginaClima;
  /** Navega a un enlace HAL de paginación. */
  onNavegar: (href: string) => void;
  onCambiarTamano: (size: number) => void;
  estaCargando?: boolean;
}

const CONTROLES: { rel: Exclude<RelPaginacion, 'self'>; etiqueta: string }[] = [
  { rel: 'first', etiqueta: 'Primera' },
  { rel: 'prev', etiqueta: 'Anterior' },
  { rel: 'next', etiqueta: 'Siguiente' },
  { rel: 'last', etiqueta: 'Última' },
];

const OPCIONES_TAMANO = TAMANOS_PAGINA.map((n) => ({ value: String(n), label: `${n} por página` }));

/**
 * Paginación guiada por HATEOAS (ADR002 §8): cada botón sigue el enlace `first/prev/next/last`
 * que publicó la API y se deshabilita si el enlace no viene. La UI no calcula números de página.
 */
export function NavegacionPaginas({ pagina, onNavegar, onCambiarTamano, estaCargando = false }: Props) {
  const { number, totalPages, totalElements, size } = pagina.page;
  const actual = pagina._links.self?.href;

  return (
    <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
      <Text color="secondary" hasTabularNumbers>
        {totalElements === 1 ? '1 observación' : `${totalElements} observaciones`}
        {totalPages > 0 && ` · página ${number + 1} de ${totalPages}`}
      </Text>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <nav aria-label="Paginación">
          <HStack gap={1}>
            {CONTROLES.map(({ rel, etiqueta }) => {
              const href = hrefDe(pagina._links, rel);
              const esLaActual = href !== undefined && href === actual;
              return (
                <Button
                  key={rel}
                  label={etiqueta}
                  size="sm"
                  variant="ghost"
                  isDisabled={!href || esLaActual || estaCargando}
                  onClick={() => href && onNavegar(href)}
                />
              );
            })}
          </HStack>
        </nav>
        <Selector
          label="Resultados por página"
          isLabelHidden
          size="sm"
          options={OPCIONES_TAMANO}
          value={String(size)}
          onChange={(valor) => valor && onCambiarTamano(Number(valor))}
          width={150}
        />
      </HStack>
    </HStack>
  );
}
