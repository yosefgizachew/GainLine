declare module 'virtual:pwa-info' {
  export interface PwaInfo {
    pwaInDevEnvironment: boolean;
    webManifest: {
      href: string;
      useCredentials: boolean;
      linkTag: string;
    };
    registerSW?: {
      module: boolean;
      mode: 'inline' | 'script' | 'script-defer';
      inlinePath: string;
      registerPath: string;
      scope: string;
      type: 'classic' | 'module';
      scriptTag?: string;
    };
  }
  export const pwaInfo: PwaInfo | undefined;
}
