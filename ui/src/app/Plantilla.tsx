import { AppShell } from '@astryxdesign/core/AppShell';
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav';
import { VStack } from '@astryxdesign/core/VStack';
import { Outlet, useLocation } from 'react-router';

const SECCIONES = [
  { ruta: '/', etiqueta: 'Consultar' },
  { ruta: '/registrar', etiqueta: 'Registrar' },
] as const;

/** Estructura común: barra superior con navegación y el contenido de la ruta activa. */
export function Plantilla() {
  const { pathname } = useLocation();

  return (
    <AppShell
      height="auto"
      contentPadding={4}
      topNav={
        <TopNav
          label="Navegación principal"
          heading={<TopNavHeading heading="Icarus" subheading="Clima por ciudad" headingHref="/" />}
          startContent={SECCIONES.map(({ ruta, etiqueta }) => (
            <TopNavItem key={ruta} label={etiqueta} href={ruta} isSelected={pathname === ruta} />
          ))}
        />
      }
    >
      <VStack width="100%" maxWidth={1120} style={{ marginInline: 'auto' }}>
        <Outlet />
      </VStack>
    </AppShell>
  );
}
