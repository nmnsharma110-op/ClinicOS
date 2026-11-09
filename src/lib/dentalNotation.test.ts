// @ts-ignore Bun provides this test-only module at runtime.
import { describe, expect, test } from 'bun:test';
import { fdiToUniversal, isValidFdiTooth } from './dentalNotation';

describe('FDI odontogram notation', () => {
  test('accepts all 32 permanent teeth', () => {
    const teeth = [11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28,31,32,33,34,35,36,37,38,41,42,43,44,45,46,47,48];
    expect(teeth.every(isValidFdiTooth)).toBe(true);
  });

  test('accepts all 20 primary teeth', () => {
    const teeth = [51,52,53,54,55,61,62,63,64,65,71,72,73,74,75,81,82,83,84,85];
    expect(teeth.every(isValidFdiTooth)).toBe(true);
  });

  test('rejects invalid gaps and out-of-range values', () => {
    for (const tooth of [0, 10, 19, 20, 29, 30, 39, 40, 49, 50, 56, 60, 66, 70, 76, 80, 86, 99, 11.5]) {
      expect(isValidFdiTooth(tooth)).toBe(false);
    }
  });

  test('maps permanent and primary FDI numbers to Universal notation', () => {
    expect(fdiToUniversal(16)).toBe('3');
    expect(fdiToUniversal(28)).toBe('16');
    expect(fdiToUniversal(55)).toBe('A');
    expect(fdiToUniversal(51)).toBe('E');
    expect(fdiToUniversal(85)).toBe('T');
  });
});
