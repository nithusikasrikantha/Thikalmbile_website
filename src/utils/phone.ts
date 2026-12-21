export function normalizePhone(value: string): string | null {
  const phone = value.trim();
  return /^0\d{9}$/.test(phone) ? phone : null;
}

export function isValidPhone(value: string): boolean {
  return normalizePhone(value) !== null;
}

export function displayPhone(value: string): string {
  const phone = value.trim();
  if (/^\+94\d{9}$/.test(phone)) return `0${phone.slice(3)}`;
  if (/^94\d{9}$/.test(phone)) return `0${phone.slice(2)}`;
  return phone;
}
