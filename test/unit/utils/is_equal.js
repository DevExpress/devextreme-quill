import isEqual from '../../../utils/is_equal';

describe('isEqual', () => {
  it('should return true for same primitive values', () => {
    expect(isEqual(1, 1)).toBe(true);
    expect(isEqual('test', 'test')).toBe(true);
    expect(isEqual(true, true)).toBe(true);
  });

  it('should return false for different primitive values', () => {
    expect(isEqual(1, 2)).toBe(false);
    expect(isEqual('a', 'b')).toBe(false);
    expect(isEqual(true, false)).toBe(false);
  });

  it('should return true for null compared to null', () => {
    expect(isEqual(null, null)).toBe(true);
  });

  it('should return false if one is null and the other is not', () => {
    expect(isEqual(null, {})).toBe(false);
    expect(isEqual([], null)).toBe(false);
  });

  it('should return true for equal arrays', () => {
    expect(isEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(isEqual([], [])).toBe(true);
  });

  it('should return false for different arrays', () => {
    expect(isEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(isEqual([1, 2, 3], [3, 2, 1])).toBe(false);
  });

  it('should return true for equal flat objects', () => {
    expect(isEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
  });

  it('should return false for objects with different keys or values', () => {
    expect(isEqual({ a: 1 }, { a: 2 })).toBe(false);
    expect(isEqual({ a: 1 }, { b: 1 })).toBe(false);
  });

  it('should return true for deeply equal nested objects', () => {
    const a = { x: { y: [1, 2, 3] } };
    const b = { x: { y: [1, 2, 3] } };
    expect(isEqual(a, b)).toBe(true);
  });

  it('should return false for nested objects with different values', () => {
    const a = { x: { y: [1, 2, 3] } };
    const b = { x: { y: [1, 2, 4] } };
    expect(isEqual(a, b)).toBe(false);
  });

  it('should return false if types mismatch', () => {
    expect(isEqual({ a: 1 }, [1])).toBe(false);
    expect(isEqual({}, 'a')).toBe(false);
  });
});
