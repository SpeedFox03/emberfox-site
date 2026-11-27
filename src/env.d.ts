interface Window {
  enkotechConsent: { analytics: boolean; marketing: boolean; expires: number };
  dataLayer: unknown[];
  gtag: (...args: unknown[]) => void;
  enkotechTrack: (event: string, parameters?: Record<string, string | number>) => void;
}
