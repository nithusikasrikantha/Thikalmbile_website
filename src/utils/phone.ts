export function normalizePhone(value: string): string | null {
  let phone = value.trim().replace(/[\s().-]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (/^0\d{9}$/.test(phone)) return `+94${phone.slice(1)}`;
  if (/^94\d{9}$/.test(phone)) phone = `+${phone}`;
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

export function isValidPhone(value: string): boolean {
  return normalizePhone(value) !== null;
}
