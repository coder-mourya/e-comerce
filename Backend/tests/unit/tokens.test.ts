import { describe, expect, it } from 'vitest';
import { hashToken, parseDurationToMs } from '../../src/utils/tokens.js';

describe('tokens utils', () => {
  it('hashes tokens consistently', () => {
    const hash1 = hashToken('test-token');
    const hash2 = hashToken('test-token');
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe('test-token');
  });

  it('parses duration strings', () => {
    expect(parseDurationToMs('15m')).toBe(15 * 60 * 1000);
    expect(parseDurationToMs('7d')).toBe(7 * 24 * 60 * 60 * 1000);
  });
});
