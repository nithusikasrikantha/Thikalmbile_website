export interface CustomerInput { name: string; phone: string; address: string }
import { normalizePhone } from '../../src/utils/phone';
export { normalizePhone } from '../../src/utils/phone';

export function validate(body: unknown): { value?: CustomerInput; errors?: Record<string, string> } {
  if (!body || typeof body !== 'object') return { errors: { form: 'Please provide valid customer details.' } };
  const item = body as Record<string, unknown>;
  const name = typeof item.name === 'string' ? item.name.trim().replace(/\s+/g, ' ') : '';
  const address = typeof item.address === 'string' ? item.address.trim().replace(/\s+/g, ' ') : '';
  const errors: Record<string, string> = {};
  if (!name) errors.name = 'Customer name is required.'; else if (name.length > 150) errors.name = 'Name must be 150 characters or fewer.';
  if (!address) errors.address = 'Address is required.';
  const phone = typeof item.phone === 'string' ? normalizePhone(item.phone) : null;
  if (!phone) errors.phone = 'Enter a valid 10-digit Sri Lankan phone number (for example, 0771234567).';
  return Object.keys(errors).length ? { errors } : { value: { name, phone: phone!, address } };
}
