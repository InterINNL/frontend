import { isAdminPath, isGaAllowedHost } from './analytics.constants';

describe('isGaAllowedHost', () => {
  it('allows interchouette.net subdomains', () => {
    expect(isGaAllowedHost('interinnl.interchouette.net')).toBe(true);
    expect(isGaAllowedHost('InterINNL.interchouette.net')).toBe(true);
  });

  it('skips localhost, loopback, onrender and foreign hosts', () => {
    for (const host of [
      'localhost',
      '127.0.0.1',
      'interinnl.onrender.com',
      'example.com',
      'interchouette.net.evil.com',
    ]) {
      expect(isGaAllowedHost(host)).toBe(false);
    }
  });
});

describe('isAdminPath', () => {
  it('detects admin paths', () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/admin/users')).toBe(true);
    expect(isAdminPath('/aquachain/admin')).toBe(true);
  });

  it('ignores other paths', () => {
    expect(isAdminPath('/')).toBe(false);
    expect(isAdminPath('/administration')).toBe(false);
  });
});
