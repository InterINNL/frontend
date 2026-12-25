import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

import {
  CONSENT_COOKIE_DOMAIN,
  CONSENT_COOKIE_NAME,
  CONSENT_STORAGE_KEY,
} from './analytics.constants';

export type ConsentChoice = 'granted' | 'denied';

/**
 * Shared non-essential cookie consent for *.interchouette.net.
 * The cookie `itc_consent` (Domain=.interchouette.net) is shared with
 * interchouette.net and wins over the localStorage mirror `ic.consent.v1`.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);

  /** `null` = not decided yet (show banner). */
  readonly choice = signal<ConsentChoice | null>(null);
  private hydrated = false;

  hydrate(): void {
    if (this.hydrated || !isPlatformBrowser(this.platformId)) {
      return;
    }
    this.hydrated = true;

    const cookie = this.readCookie();
    if (cookie) {
      this.choice.set(cookie);
      this.storeLocal(cookie);
      return;
    }
    const local = this.readLocal();
    if (local) {
      this.choice.set(local);
    }
  }

  accept(): void {
    this.persist('granted');
  }

  decline(): void {
    this.persist('denied');
  }

  private persist(value: ConsentChoice): void {
    this.choice.set(value);
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.storeLocal(value);
    this.writeCookie(value);
  }

  private readCookie(): ConsentChoice | null {
    const parts = (this.doc.cookie ?? '').split(';');
    let value: ConsentChoice | null = null;
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed.startsWith(`${CONSENT_COOKIE_NAME}=`)) {
        continue;
      }
      const candidate = trimmed.slice(CONSENT_COOKIE_NAME.length + 1);
      if (candidate === 'granted' || candidate === 'denied') {
        value = candidate;
      }
    }
    return value;
  }

  private writeCookie(value: ConsentChoice): void {
    // Drop a stale host-only cookie so the shared one is unambiguous.
    this.doc.cookie = `${CONSENT_COOKIE_NAME}=; Path=/; Max-Age=0`;
    this.doc.cookie = `${CONSENT_COOKIE_NAME}=${value}; Domain=${CONSENT_COOKIE_DOMAIN}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
  }

  private readLocal(): ConsentChoice | null {
    try {
      const raw = this.doc.defaultView?.localStorage.getItem(CONSENT_STORAGE_KEY);
      // interchouette.net stores 'accepted' / 'rejected'.
      if (raw === 'accepted' || raw === 'granted') {
        return 'granted';
      }
      if (raw === 'rejected' || raw === 'denied') {
        return 'denied';
      }
    } catch {
      /* storage unavailable */
    }
    return null;
  }

  private storeLocal(value: ConsentChoice): void {
    try {
      this.doc.defaultView?.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        value === 'granted' ? 'accepted' : 'rejected',
      );
    } catch {
      /* storage unavailable */
    }
  }
}
