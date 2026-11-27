import { LinkProvider } from '@astryxdesign/core/Link';
import { Theme } from '@astryxdesign/core/theme';
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { defaultThemeSlug, themes } from '../astryx-themes';
import { EnlaceRouter } from './EnlaceRouter';

interface Props {
  queryClient: QueryClient;
  children: ReactNode;
}

/** Tema de Astryx, enlaces de React Router y caché de TanStack Query. */
export function Proveedores({ queryClient, children }: Props) {
  return (
    <Theme theme={themes[defaultThemeSlug]}>
      <LinkProvider component={EnlaceRouter}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </LinkProvider>
    </Theme>
  );
}
