import { describe, expect, it } from 'vitest';
import { fieldErrors, formatPrice, formatTime, nextWeekday } from '../format.js';

describe('format helpers', () => {
  it('formats times in UTC', () => {
    expect(formatTime('2030-01-07T09:05:00Z')).toBe('09:05');
  });

  it('skips weekends when choosing the next booking day', () => {
    expect(nextWeekday(new Date('2030-01-04T12:00:00Z'))).toBe('2030-01-07'); // Friday -> Monday
    expect(nextWeekday(new Date('2030-01-07T12:00:00Z'))).toBe('2030-01-08'); // Monday -> Tuesday
  });

  it('maps API error details to fields', () => {
    const err = { details: [{ field: 'start', message: 'Bad time' }, { field: 'a, b', message: 'Unknown' }] };
    expect(fieldErrors(err)).toEqual({ start: 'Bad time', a: 'Unknown', b: 'Unknown' });
  });

  it('shows free services as Free', () => {
    expect(formatPrice(0)).toBe('Free');
    expect(formatPrice(120)).toBe('$120');
  });
});
