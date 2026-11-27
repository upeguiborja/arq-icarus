import type { ComponentProps, Ref } from 'react';
import { Link } from 'react-router';

type Props = Omit<ComponentProps<typeof Link>, 'to'> & { href: string; ref?: Ref<HTMLAnchorElement> };

/**
 * Adaptador para el `LinkProvider` de Astryx: los componentes de Astryx renderizan `href`,
 * React Router espera `to`. Así `Button href` y `Link` navegan sin recargar la página.
 */
export function EnlaceRouter({ href, ref, ...resto }: Props) {
  return <Link to={href} ref={ref} {...resto} />;
}
