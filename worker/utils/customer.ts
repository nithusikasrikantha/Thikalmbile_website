export interface CustomerInput { name: string; phone: string; address: string }

export function normalizePhone(value: string): string | null {
  let phone = value.trim().replace(/[\s().-]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (phone.startsWith('0') && /^0\d{9}$/.test(phone)) phone = `+94${phone.slice(1)}`;
  if (/^94\d{9}$/.test(phone)) phone = `+${phone}`;
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

export function validate(body: unknown): { value?: CustomerInput; errors?: Record<string, string> } {
  if (!body || typeof body !== 'object') return { errors: { form: 'Please provide valid customer details.' } };
  const item = body as Record<string, unknown>;
  const name = typeof item.name === 'string' ? item.name.trim().replace(/\s+/g, ' ') : '';
  const address = typeof item.address === 'string' ? item.address.trim().replace(/\s+/g, ' ') : '';
  const errors: Record<string, string> = {};
  if (!name) errors.name = 'Customer name is required.'; else if (name.length > 150) errors.name = 'Name must be 150 characters or fewer.';
  if (!address) errors.address = 'Address is required.';
  const phone = typeof item.phone === 'string' ? normalizePhone(item.phone) : null;
  if (!phone) errors.phone = 'Enter a valid Sri Lankan or international phone number.';
  return Object.keys(errors).length ? { errors } : { value: { name, phone: phone!, address } };
}
