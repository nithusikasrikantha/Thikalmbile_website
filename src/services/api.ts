import type { Customer, CustomerPage, Stats } from '../types';
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { fields: data.errors, status: response.status });
  return data as T;
}
export const customersApi = {
  stats: () => api<Stats>('/api/customers/stats'),
  today: () => api<{ customers: Customer[] }>('/api/customers/today'),
  list: (q: string, page: number, limit = 10) => api<CustomerPage>(`/api/customers?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`),
  create: (value: { name: string; phone: string; address: string }) => api<{ customer: Customer }>('/api/customers', { method: 'POST', body: JSON.stringify(value) }),
  update: (id: number, value: { name: string; phone: string; address: string }) => api<{ customer: Customer }>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(value) }),
  remove: (id: number) => api<{ success: true }>(`/api/customers/${id}`, { method: 'DELETE' }),
};
