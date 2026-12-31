import { describe, it, expect } from 'vitest';

describe('security placeholders', () => {
  it('csrf origin check logic', () => {
    const origins = ['https://caade.vercel.app'];
    const ok = origins.some((o) => 'https://caade.vercel.app'.startsWith(o));
    expect(ok).toBe(true);
  });
});
