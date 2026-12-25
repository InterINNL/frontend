/** Public GA4 measurement ID of the interchouette.net property (shared by ITC sites). */
export const GA_MEASUREMENT_ID = 'G-TGZKWJK2D3';

/** Section label sent with every hit so InterINNL traffic can be split in GA4. */
export const GA_SITE_SECTION = 'interinnl';

/** Cookie domain shared across *.interchouette.net. */
export const GA_COOKIE_DOMAIN = 'interchouette.net';

export const CONSENT_STORAGE_KEY = 'ic.consent.v1';
export const CONSENT_COOKIE_NAME = 'itc_consent';
export const CONSENT_COOKIE_DOMAIN = '.interchouette.net';

export const GA_CONSENT_DENIED = {
  ad_storage: 'denied',
  analytics_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

export const GA_CONSENT_GRANTED = {
  ad_storage: 'granted',
  analytics_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted',
} as const;

/**
 * True only on *.interchouette.net hosts (e.g. interinnl.interchouette.net). Localhost, 127.0.0.1 and *.onrender.com never match.
 */
export function isGaAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.onrender.com')
  ) {
    return false;
  }
  return host.endsWith('.interchouette.net');
}

/** True for /admin paths (hub or nested under /aquachain). */
export function isAdminPath(pathname: string): boolean {
  return /(^|\/)admin(\/|$)/i.test(pathname);
}
