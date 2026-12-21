import { describe, expect, it } from 'vitest';
import { validate } from '../worker/utils/customer';
import { normalizePhone } from '../src/utils/phone';

describe('phone normalization', () => {
  it('normalizes Sri Lankan local numbers to E.164', () => {
    expect(normalizePhone('077 123 4567')).toBe('+94771234567');
    expect(normalizePhone('94771234567')).toBe('+94771234567');
  });
  it('accepts international numbers and rejects malformed values', () => {
    expect(normalizePhone('+1 (202) 555-0123')).toBe('+12025550123');
    expect(normalizePhone('12345')).toBeNull();
  });
  it('requires exactly ten digits for a local Sri Lankan number', () => {
    expect(normalizePhone('077 123 4567')).toBe('+94771234567');
    expect(normalizePhone('077123456')).toBeNull();
    expect(normalizePhone('07712345678')).toBeNull();
  });
  it('validates required fields and trims registration values', () => {
    expect(validate({ name: '  Kasun   Perera ', phone: '0771234567', address: '  Main   Street ' }).value)
      .toEqual({ name: 'Kasun Perera', phone: '+94771234567', address: 'Main Street' });
    expect(validate({ name: '', phone: '123', address: '' }).errors).toEqual({
      name: 'Customer name is required.', address: 'Address is required.',
      phone: 'Enter a valid Sri Lankan or international phone number.',
    });
  });
});
