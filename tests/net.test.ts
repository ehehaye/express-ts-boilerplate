import { describe, expect, test } from 'bun:test';
import { getNetworkAddresses } from '../src/utils/net';

describe('getNetworkAddresses', () => {
  test('returns only non-internal IPv4 addresses', () => {
    const addresses = getNetworkAddresses();

    expect(Array.isArray(addresses)).toBe(true);
    for (const address of addresses) {
      expect(address).toMatch(/^(\d{1,3}\.){3}\d{1,3}$/);
      expect(address).not.toBe('127.0.0.1');
      expect(address.startsWith('127.')).toBe(false);
    }
  });
});
