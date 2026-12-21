export function normalizePhone(value: string): string | null {
  const phone = value.trim();
  return /^0\d{9}$/.test(phone) ? phone : null;
}

export function isValidPhone(value: string): boolean {
  return normalizePhone(value) !== null;
}
