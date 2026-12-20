import {backoff} from '../src/sync/backoff';

describe('backoff', () => {
  it('uses exponential delays and caps at one minute', () => {
    expect(backoff(0)).toBe(0);
    expect(backoff(1)).toBe(2000);
    expect(backoff(2)).toBe(4000);
    expect(backoff(3)).toBe(8000);
    expect(backoff(5)).toBe(32000);
    expect(backoff(6)).toBe(60000);
    expect(backoff(20)).toBe(60000);
  });
});
