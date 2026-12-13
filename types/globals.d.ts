// Browser globals set at runtime: the event bus singleton and Google's H5 Games Ads API.
interface Window {
  DavisBus?: EventTarget & { emit(name: string, detail?: unknown): void; on(name: string, handler: (detail: any) => void): () => void };
  adsbygoogle?: unknown[];
  adBreak?: (o: Record<string, unknown>) => void;
  adConfig?: (o: Record<string, unknown>) => void;
}
