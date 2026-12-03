import { describe, expect, it } from 'vitest';
import { filledCells } from '../src/ui/components';

describe('filledCells', () => {
  it('converts a value to filled cells', () => {
    expect(filledCells(70, 100, 10)).toBe(7);
    expect(filledCells(70, 100, 14)).toBe(10);
  });

  it('returns 0 and total at the ends', () => {
    expect(filledCells(0, 100, 10)).toBe(0);
    expect(filledCells(100, 100, 10)).toBe(10);
  });

  it('clamps values outside the range', () => {
    expect(filledCells(-5, 100, 10)).toBe(0);
    expect(filledCells(150, 100, 10)).toBe(10);
  });

  it('returns 0 for an empty bar or an invalid max', () => {
    expect(filledCells(50, 0, 10)).toBe(0);
    expect(filledCells(50, 100, 0)).toBe(0);
  });
});