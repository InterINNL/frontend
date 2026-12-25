import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';

import {
  GA_CONSENT_DENIED,
  GA_CONSENT_GRANTED,
  GA_COOKIE_DOMAIN,
  GA_MEASUREMENT_ID,
  GA_SITE_SECTION,
  isAdminPath,
  isGaAllowedHost,
} from './analytics.constants';
import { ConsentService } from './consent.service';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GTAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;

/**
 * Direct gtag.js (no Google Tag Manager) with Consent Mode v2.
 * Loads only on interchouette.net hosts, never on localhost / *.onrender.com / /admin.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly consent = inject(ConsentService);
  private readonly doc = inject(DOCUMENT);
  private booted = false;
  private enabled = false;
  private lastPath: string | null = null;

  /** True when GA may run on this host (banner is only relevant then). */
  isEnabled(): boolean {
    return this.enabled;
  }

  init(): void {
    if (!isPlatformBrowser(this.platformId) || this.booted) {
      return;
    }
    const view = this.doc.defaultView;
    if (!view || !isGaAllowedHost(view.location.hostname)) {
      return;
    }
    this.enabled = true;
    this.consent.hydrate();

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.onNavigation(event.urlAfterRedirects));

    // Initial load (covers the case where the first NavigationEnd already fired).
    this.onNavigation(view.location.pathname + view.location.search);
  }

  grantConsent(): void {
    this.consent.accept();
    if (this.booted) {
      window.gtag?.('consent', 'update', { ...GA_CONSENT_GRANTED });
    }
  }

  denyConsent(): void {
    this.consent.decline();
    if (this.booted) {
      window.gtag?.('consent', 'update', { ...GA_CONSENT_DENIED });
    }
  }

  private onNavigation(url: string): void {
    const view = this.doc.defaultView;
    if (!view) {
      return;
    }
    const path = url.split('?')[0].split('#')[0] || '/';
    if (isAdminPath(view.location.pathname) || isAdminPath(path)) {
      return;
    }
    if (!this.booted) {
      this.boot();
    }
    // Dedupe on the real browser path, not the router URL: under a <base href>
    // such as /aquachain/, the initial-load call sees "/aquachain/" while the
    // first NavigationEnd reports "/", which would send the same page_view twice.
    const pagePath = view.location.pathname + view.location.search;
    if (this.lastPath === pagePath) {
      return;
    }
    this.lastPath = pagePath;
    // Let the SEO service update document.title first.
    view.setTimeout(() => this.sendPageView(), 0);
  }

  private boot(): void {
    this.booted = true;
    const hadTag = typeof window.gtag === 'function';
    this.installStub();
    if (!hadTag) {
      window.gtag?.('consent', 'default', { ...GA_CONSENT_DENIED });
    }
    this.ensureScript();
    if (!hadTag) {
      window.gtag?.('js', new Date());
      window.gtag?.('config', GA_MEASUREMENT_ID, {
        cookie_domain: GA_COOKIE_DOMAIN,
        send_page_view: false,
        site_section: GA_SITE_SECTION,
      });
    }
    const choice = this.consent.choice();
    if (choice === 'granted') {
      window.gtag?.('consent', 'update', { ...GA_CONSENT_GRANTED });
    } else if (choice === 'denied') {
      window.gtag?.('consent', 'update', { ...GA_CONSENT_DENIED });
    }
  }

  private sendPageView(): void {
    const view = this.doc.defaultView;
    if (!this.booted || !view || typeof window.gtag !== 'function') {
      return;
    }
    if (isAdminPath(view.location.pathname)) {
      return;
    }
    window.gtag('event', 'page_view', {
      page_path: view.location.pathname + view.location.search,
      page_location: view.location.href,
      page_title: this.doc.title,
      site_section: GA_SITE_SECTION,
    });
  }

  private installStub(): void {
    window.dataLayer = window.dataLayer ?? [];
    if (typeof window.gtag === 'function') {
      return;
    }
    window.gtag = function gtag() {
      // gtag.js requires the Arguments object, not an array.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  private ensureScript(): void {
    if (this.doc.querySelector(`script[src="${GTAG_SRC}"]`)) {
      return;
    }
    const script = this.doc.createElement('script');
    script.async = true;
    script.src = GTAG_SRC;
    this.doc.head.appendChild(script);
  }
}
