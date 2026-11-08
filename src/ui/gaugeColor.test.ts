import { describe, it, expect } from 'vitest';
import { gaugeLevel } from './gaugeColor';

describe('gaugeLevel', () => {
  it('경계값', () => {
    expect(gaugeLevel(70)).toBe('good');
    expect(gaugeLevel(69.9)).toBe('warn');
    expect(gaugeLevel(40)).toBe('warn');
    expect(gaugeLevel(39.9)).toBe('bad');
  });
  it('이끼는 100 - 값을 좋음으로 본다', () => {
    expect(gaugeLevel(100 - 20)).toBe('good');
    expect(gaugeLevel(100 - 75)).toBe('bad');
  });
});
