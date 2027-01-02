export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

class PwaInstallStore {
  private deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
  isStandalone = $state(false);
  installing = $state(false);
  private initialized = false;

  get canInstall(): boolean {
    return this.deferredPrompt !== null && !this.isStandalone;
  }

  init(): () => void {
    if (typeof window === 'undefined' || this.initialized) return () => {};
    this.initialized = true;

    const checkStandalone = () => {
      const mediaStandalone =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches;
      const iosStandalone =
        'standalone' in window.navigator &&
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
      this.isStandalone = mediaStandalone || iosStandalone;
    };

    checkStandalone();

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
    };

    const onAppInstalled = () => {
      this.deferredPrompt = null;
      this.isStandalone = true;
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      this.initialized = false;
    };
  }

  async promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    const promptEvent = this.deferredPrompt;
    if (!promptEvent || this.isStandalone) return 'unavailable';
    this.installing = true;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        this.deferredPrompt = null;
      }
      return choice.outcome;
    } finally {
      this.installing = false;
    }
  }
}

export const pwaInstall = new PwaInstallStore();
