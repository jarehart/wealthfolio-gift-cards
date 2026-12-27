declare module '@wealthfolio/ui' {
  import type { ComponentType } from 'react';

  // Provided by the Wealthfolio 3.14.1 add-on host.
  export const TickerAvatar: ComponentType<{ symbol: string; className?: string }>;
}
