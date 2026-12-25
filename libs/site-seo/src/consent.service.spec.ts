import { TestBed } from '@angular/core/testing';

import { ConsentService } from './consent.service';

function clearCookies(): void {
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0].trim();
    if (name) {
      document.cookie = `${name}=; Path=/; Max-Age=0`;
    }
  }
}

describe('ConsentService', () => {
  beforeEach(() => {
    clearCookies();
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('is pending with no stored choice', () => {
    const svc = TestBed.inject(ConsentService);
    svc.hydrate();
    expect(svc.choice()).toBeNull();
  });

  it('reads the localStorage mirror written by interchouette.net', () => {
    localStorage.setItem('ic.consent.v1', 'accepted');
    const svc = TestBed.inject(ConsentService);
    svc.hydrate();
    expect(svc.choice()).toBe('granted');
  });

  it('lets the cookie win over localStorage', () => {
    localStorage.setItem('ic.consent.v1', 'accepted');
    document.cookie = 'itc_consent=denied; Path=/';
    const svc = TestBed.inject(ConsentService);
    svc.hydrate();
    expect(svc.choice()).toBe('denied');
    expect(localStorage.getItem('ic.consent.v1')).toBe('rejected');
  });

  it('mirrors accept / decline to localStorage', () => {
    const svc = TestBed.inject(ConsentService);
    svc.accept();
    expect(svc.choice()).toBe('granted');
    expect(localStorage.getItem('ic.consent.v1')).toBe('accepted');
    svc.decline();
    expect(localStorage.getItem('ic.consent.v1')).toBe('rejected');
  });
});
