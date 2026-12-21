import { describe, expect, it } from 'vitest';
import { validate } from '../worker/utils/customer';
import { displayPhone, normalizePhone } from '../src/utils/phone';

describe('Sri Lankan local phone validation', () => {
  it('accepts and stores the exact ten-digit local number without +94', () => {
    expect(normalizePhone('0771234567')).toBe('0771234567');
  });
  it('rejects short, long, formatted, and international values', () => {
    expect(normalizePhone('077123456')).toBeNull();
    expect(normalizePhone('07712345678')).toBeNull();
    expect(normalizePhone('077 123 4567')).toBeNull();
    expect(normalizePhone('+94771234567')).toBeNull();
  });
  it('displays legacy +94 records as ten local digits', () => {
    expect(displayPhone('+94779224125')).toBe('0779224125');
    expect(displayPhone('0779224125')).toBe('0779224125');
  });
  it('validates required fields and trims registration values', () => {
    expect(validate({ name: '  Kasun   Perera ', phone: '0771234567', address: '  Main   Street ' }).value)
      .toEqual({ name: 'Kasun Perera', phone: '0771234567', address: 'Main Street' });
    expect(validate({ name: '', phone: '123', address: '' }).errors).toEqual({
      name: 'Customer name is required.', address: 'Address is required.',
      phone: 'Enter a valid 10-digit Sri Lankan phone number (for example, 0771234567).',
    });
  });
});
