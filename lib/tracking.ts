export type TrackingEvent = 'page_view' | 'view_item' | 'plate_submitted' | 'sign_up' | 'begin_checkout' | 'add_payment_info' | 'purchase' | 'search' | 'consultation_started' | 'consultation_completed' | 'lead' | 'cart_abandoned';
export type TrackingConfig = {
  ga4: string; googleAds: string; googleAdsConversion?: string; googleAdsBeginCheckout?: string; metaPixel: string;
  customHead: string; customBody: string; enabled: boolean; consentRequired: boolean;
};
type TrackingWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void; __gleegoGtagReady?: boolean };

let configPromise: Promise<TrackingConfig | null> | null = null;
/** Configuração pública das tags, buscada uma vez por carregamento de página. */
export function loadTrackingConfig() {
  configPromise ??= fetch('/api/site/tracking').then(response => response.json()).then((data: TrackingConfig) => (data?.enabled ? data : null)).catch(() => { configPromise = null; return null; });
  return configPromise;
}
export function hasTrackingConsent() {
  try { return localStorage.getItem('consultagleego_tracking_consent') === 'yes'; } catch { return false; }
}
const adsAccount = (config: TrackingConfig) => config.googleAds || (config.googleAdsConversion || '').split('/')[0].match(/^AW-\d+$/)?.[0] || '';
export const gtagScriptId = (config: TrackingConfig) => config.ga4 || adsAccount(config);

/**
 * Prepara a fila do gtag uma única vez. Os eventos enviados antes de o script do
 * Google terminar de carregar ficam na fila, então nenhuma conversão se perde.
 */
export function initGtag(config: TrackingConfig) {
  const win = window as TrackingWindow;
  if (win.__gleegoGtagReady || !gtagScriptId(config)) return;
  win.__gleegoGtagReady = true;
  win.dataLayer = win.dataLayer || [];
  // O gtag.js exige o objeto `arguments`, não um array.
  // eslint-disable-next-line prefer-rest-params
  win.gtag = win.gtag || function gtag() { win.dataLayer!.push(arguments); };
  win.gtag('js', new Date());
  if (config.ga4) win.gtag('config', config.ga4);
  if (adsAccount(config)) win.gtag('config', adsAccount(config));
}

/**
 * Envia uma conversão do Google Ads. Resolve `false` quando não há tag
 * configurada ou consentimento; `waitMs` segura a navegação só até o envio sair.
 */
export async function sendAdsConversion(kind: 'purchase' | 'begin_checkout', params: Record<string, string | number> = {}, waitMs = 0) {
  const config = await loadTrackingConfig();
  if (!config || (config.consentRequired && !hasTrackingConsent())) return false;
  const label = (kind === 'purchase' ? config.googleAdsConversion : config.googleAdsBeginCheckout)?.trim();
  if (!label) return false;
  const account = adsAccount(config);
  const sendTo = label.includes('/') ? label : account ? `${account}/${label}` : '';
  if (!sendTo) return false;
  initGtag(config);
  const gtag = (window as TrackingWindow).gtag;
  if (!gtag) return false;
  await new Promise<void>(resolve => {
    gtag('event', 'conversion', { send_to: sendTo, ...params, ...(waitMs ? { event_callback: () => resolve(), event_timeout: waitMs } : {}) });
    setTimeout(resolve, waitMs);
  });
  return true;
}

export function trackEvent(event: TrackingEvent, params: Record<string, string | number | boolean | undefined> = {}) {
  if (typeof window === 'undefined') return;
  const detail = { event, ...params };
  window.dispatchEvent(new CustomEvent('consultagleego-track', { detail }));
  const win = window as TrackingWindow;
  win.gtag?.('event', event, params);
  win.fbq?.('track', event, params);
}
export function captureAttribution() {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search); const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid']; const data: Record<string, string> = {};
  keys.forEach((key) => { const value = params.get(key); if (value) data[key] = value; });
  if (Object.keys(data).length) { try { localStorage.setItem('consultagleego_attribution', JSON.stringify(data)); } catch { /* storage unavailable */ } }
  try { return { ...JSON.parse(localStorage.getItem('consultagleego_attribution') || '{}'), ...data }; } catch { return data; }
}
