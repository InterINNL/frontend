import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AnalyticsService } from './analytics.service';

vi.mock('./analytics.constants', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./analytics.constants')>();
  return { ...actual, isGaAllowedHost: () => true };
});

function pageViews(): unknown[][] {
  return (window.dataLayer ?? [])
    .map((entry) => Array.from(entry as ArrayLike<unknown>))
    .filter((args) => args[0] === 'event' && args[1] === 'page_view');
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('AnalyticsService page_view dedupe', () => {
  beforeEach(() => {
    delete window.dataLayer;
    delete window.gtag;
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', children: [] },
          { path: 'contact', children: [] },
        ]),
      ],
    });
  });

  afterEach(() => {
    history.replaceState(null, '', '/');
  });

  it('sends one page_view on initial load under base href /aquachain/', async () => {
    history.replaceState(null, '', '/aquachain/');
    const router = TestBed.inject(Router);
    const analytics = TestBed.inject(AnalyticsService);
    analytics.init();
    await router.navigateByUrl('/');
    await tick();
    const views = pageViews();
    expect(views).toHaveLength(1);
    expect((views[0][2] as { page_path: string }).page_path).toBe('/aquachain/');
  });

  it('sends one page_view on initial load at the hub /', async () => {
    history.replaceState(null, '', '/');
    const router = TestBed.inject(Router);
    const analytics = TestBed.inject(AnalyticsService);
    analytics.init();
    await router.navigateByUrl('/');
    await tick();
    expect(pageViews()).toHaveLength(1);
  });

  it('sends one more page_view for each real navigation', async () => {
    history.replaceState(null, '', '/aquachain/');
    const router = TestBed.inject(Router);
    const analytics = TestBed.inject(AnalyticsService);
    analytics.init();
    await router.navigateByUrl('/');
    await tick();
    // jsdom does not apply <base href>, so mirror what the browser does.
    history.pushState(null, '', '/aquachain/contact');
    await router.navigateByUrl('/contact');
    await tick();
    const views = pageViews();
    expect(views).toHaveLength(2);
    expect((views[1][2] as { page_path: string }).page_path).toBe(
      '/aquachain/contact',
    );
  });
});
