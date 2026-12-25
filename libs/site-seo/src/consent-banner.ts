import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';

import { isAdminPath } from './analytics.constants';
import { AnalyticsService } from './analytics.service';
import { ConsentService } from './consent.service';

/** Ferris cookie banner, same look as the interchouette.net consent banner. */
@Component({
  selector: 'app-consent-banner',
  template: `
    @if (visible()) {
      <aside class="consent" role="dialog" aria-label="Cookie consent">
        <p class="consent__joke">
          <img
            class="consent__ferris"
            src="/img/ferris.png"
            width="24"
            height="23"
            alt=""
            decoding="async"
            aria-hidden="true"
          />
          We baked non-essential cookies. Want a bite for analytics?
        </p>
        <p class="consent__body">
          We use <strong>non-essential cookies</strong> (analytics) only if you
          accept.
        </p>
        <div class="consent__actions">
          <button
            type="button"
            class="consent__btn consent__btn--ghost"
            title="Decline non-essential cookies"
            (click)="decline()"
          >
            Decline
          </button>
          <button
            type="button"
            class="consent__btn consent__btn--primary"
            title="Accept non-essential cookies"
            (click)="accept()"
          >
            Accept
          </button>
        </div>
      </aside>
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .consent {
      position: fixed;
      left: max(0.85rem, env(safe-area-inset-left));
      bottom: max(0.85rem, env(safe-area-inset-bottom));
      right: auto;
      z-index: 1080;
      box-sizing: border-box;
      width: calc(100% - 1.7rem);
      max-width: 22rem;
      padding: 0.95rem 1rem 0.85rem;
      overflow: hidden;
      border-radius: 0.85rem;
      background: #fff;
      color: #444;
      font-family: 'Montserrat', 'IBM Plex Sans', sans-serif;
      font-size: 0.86rem;
      line-height: 1.45;
      box-shadow: 0 8px 16px 0 rgba(0, 0, 0, 0.35);
    }
    .consent__joke {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      margin: 0 0 0.45rem;
      color: #27084e;
      font-weight: 600;
      font-size: 0.88rem;
    }
    .consent__ferris {
      width: 1.75rem;
      height: auto;
      flex-shrink: 0;
      image-rendering: pixelated;
    }
    .consent__body {
      margin: 0 0 0.75rem;
      color: #555;
    }
    .consent__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      justify-content: flex-end;
      align-items: center;
    }
    .consent__btn {
      border: 0;
      border-radius: 999px;
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      line-height: 1.25;
      padding: 0.45rem 0.9rem;
      height: 2.15rem;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .consent__btn--ghost {
      background: #efeaf7;
      color: #27084e;
    }
    .consent__btn--primary {
      background: #27084e;
      color: #fff;
    }
    .consent__btn:hover {
      filter: brightness(1.05);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { ngSkipHydration: 'true' },
})
export class ConsentBanner {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly consent = inject(ConsentService);
  private readonly analytics = inject(AnalyticsService);
  private readonly doc = inject(DOCUMENT);

  protected readonly visible = signal(false);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.analytics.init();
    this.consent.hydrate();
    const onAdmin = isAdminPath(this.doc.location?.pathname ?? '');
    this.visible.set(
      this.analytics.isEnabled() && !onAdmin && this.consent.choice() === null,
    );
  }

  protected accept(): void {
    this.analytics.grantConsent();
    this.visible.set(false);
  }

  protected decline(): void {
    this.analytics.denyConsent();
    this.visible.set(false);
  }
}
