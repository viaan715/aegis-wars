import { describe, expect, it } from 'vitest';
import { networkOf } from './network.js';

describe('networkOf', () => {
  it('keeps IPv4 addresses apart', () => expect(networkOf('203.0.113.7')).toBe('203.0.113.7'));

  it('counts all addresses of one IPv6 connection together, and others apart', () => {
    expect(networkOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe('2001:db8:1:2');
    expect(networkOf('2001:db8:1:2::9')).toBe('2001:db8:1:2');
    expect(networkOf('2001:db8:1:3::9')).not.toBe(networkOf('2001:db8:1:2::9'));
    expect(networkOf('2001:db8::9')).toBe('2001:db8:0:0');
  });
});
