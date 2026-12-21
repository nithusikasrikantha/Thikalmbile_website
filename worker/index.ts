import { neon } from '@neondatabase/serverless';
import { validate } from './utils/customer';

interface Env { DATABASE_URL: string; ASSETS: { fetch(request: Request): Promise<Response> } }
type Customer = { id: number; display_number?: number | string; name: string; phone: string; address: string; created_at: string; updated_at: string };

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: securityHeaders() });
function securityHeaders(): HeadersInit { return { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' }; }
const idValue = (raw: string) => /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
function publicCustomer(row: Customer) {
  const phone = /^\+94\d{9}$/.test(row.phone) ? `0${row.phone.slice(3)}` : row.phone;
  return { ...row, phone, customer_id: `TM${String(row.display_number ?? row.id).padStart(6, '0')}` };
}
function databaseError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === '23505') return json({ error: 'A customer with this phone number already exists.', code: 'DUPLICATE_PHONE' }, 409);
  return json({ error: 'The database is temporarily unavailable. Please try again.' }, 503);
}
export default { async fetch(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/')) {
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(securityHeaders())) headers.set(key, value);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...securityHeaders(), 'Access-Control-Allow-Origin': url.origin, 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
  if (!env.DATABASE_URL) return json({ error: 'Database configuration is missing.' }, 503);
  const sql = neon(env.DATABASE_URL);
  try {
    if (url.pathname === '/api/health' && request.method === 'GET') { await sql`SELECT 1`; return json({ status: 'ok' }); }
    if (url.pathname === '/api/customers/stats' && request.method === 'GET') {
      const rows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE created_at >= (NOW() AT TIME ZONE 'Asia/Colombo')::date AT TIME ZONE 'Asia/Colombo' AND created_at < ((NOW() AT TIME ZONE 'Asia/Colombo')::date + 1) AT TIME ZONE 'Asia/Colombo')::int AS today FROM customers`;
      return json(rows[0]);
    }
    if (url.pathname === '/api/customers/today' && request.method === 'GET') {
      const rows = await sql`WITH ranked AS (SELECT customers.*, ROW_NUMBER() OVER (ORDER BY id ASC) AS display_number FROM customers) SELECT * FROM ranked WHERE created_at >= (NOW() AT TIME ZONE 'Asia/Colombo')::date AT TIME ZONE 'Asia/Colombo' AND created_at < ((NOW() AT TIME ZONE 'Asia/Colombo')::date + 1) AT TIME ZONE 'Asia/Colombo' ORDER BY created_at DESC`;
      return json({ customers: rows.map(row => publicCustomer(row as Customer)) });
    }
    if (url.pathname === '/api/customers' && request.method === 'GET') {
      const q = (url.searchParams.get('q') ?? '').trim();
      // Match partial local numbers against both local values (077...) and older +94 values (+9477...), even if they contain separators.
      const phoneDigits = q.replace(/\D/g, '');
      const intlPhoneDigits = /^0\d{0,9}$/.test(q) ? `94${q.slice(1)}` : phoneDigits;
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1); const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 10));
      const matches = q ? await sql`WITH ranked AS (SELECT customers.*, ROW_NUMBER() OVER (ORDER BY id ASC) AS display_number FROM customers) SELECT * FROM ranked WHERE name ILIKE ${`%${q}%`} OR phone ILIKE ${`%${q}%`} OR (${phoneDigits.length > 0} AND regexp_replace(phone, '[^0-9]', '', 'g') ILIKE ${`%${phoneDigits}%`}) OR (${intlPhoneDigits.length > 0} AND regexp_replace(phone, '[^0-9]', '', 'g') ILIKE ${`%${intlPhoneDigits}%`}) ORDER BY created_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}` : await sql`WITH ranked AS (SELECT customers.*, ROW_NUMBER() OVER (ORDER BY id ASC) AS display_number FROM customers) SELECT * FROM ranked ORDER BY created_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`;
      const counts = q ? await sql`SELECT COUNT(*)::int AS total FROM customers WHERE name ILIKE ${`%${q}%`} OR phone ILIKE ${`%${q}%`} OR (${phoneDigits.length > 0} AND regexp_replace(phone, '[^0-9]', '', 'g') ILIKE ${`%${phoneDigits}%`}) OR (${intlPhoneDigits.length > 0} AND regexp_replace(phone, '[^0-9]', '', 'g') ILIKE ${`%${intlPhoneDigits}%`})` : await sql`SELECT COUNT(*)::int AS total FROM customers`;
      return json({ customers: matches.map(row => publicCustomer(row as Customer)), total: counts[0]?.total ?? 0, page, limit });
    }
    const route = url.pathname.match(/^\/api\/customers\/(\d+)$/);
    if (route) {
      const id = idValue(route[1]); if (!id) return json({ error: 'Invalid customer ID.' }, 400);
      if (request.method === 'GET') { const rows = await sql`SELECT customer.*, (SELECT COUNT(*) FROM customers earlier WHERE earlier.id <= customer.id) AS display_number FROM customers customer WHERE customer.id = ${id}`; return rows[0] ? json({ customer: publicCustomer(rows[0] as Customer) }) : json({ error: 'Customer not found.' }, 404); }
      if (request.method === 'PUT') {
        let body: unknown; try { body = await request.json(); } catch { return json({ error: 'Request body must be valid JSON.' }, 400); }
        const checked = validate(body); if (!checked.value) return json({ error: 'Please correct the highlighted fields.', errors: checked.errors }, 422);
        const legacyPhone = `+94${checked.value.phone.slice(1)}`;
        const duplicate = await sql`SELECT id FROM customers WHERE id <> ${id} AND (phone = ${checked.value.phone} OR phone = ${legacyPhone}) LIMIT 1`;
        if (duplicate.length) return json({ error: 'A customer with this phone number already exists.', code: 'DUPLICATE_PHONE' }, 409);
        const rows = await sql`WITH changed AS (UPDATE customers SET name = ${checked.value.name}, phone = ${checked.value.phone}, address = ${checked.value.address}, updated_at = NOW() WHERE id = ${id} RETURNING *) SELECT changed.*, (SELECT COUNT(*) FROM customers earlier WHERE earlier.id <= changed.id) AS display_number FROM changed`;
        return rows[0] ? json({ customer: publicCustomer(rows[0] as Customer) }) : json({ error: 'Customer not found.' }, 404);
      }
      if (request.method === 'DELETE') { const rows = await sql`DELETE FROM customers WHERE id = ${id} RETURNING id`; return rows[0] ? json({ success: true }) : json({ error: 'Customer not found.' }, 404); }
    }
    if (url.pathname === '/api/customers' && request.method === 'POST') {
      let body: unknown; try { body = await request.json(); } catch { return json({ error: 'Request body must be valid JSON.' }, 400); }
      const checked = validate(body); if (!checked.value) return json({ error: 'Please correct the highlighted fields.', errors: checked.errors }, 422);
      const legacyPhone = `+94${checked.value.phone.slice(1)}`;
      const duplicate = await sql`SELECT id FROM customers WHERE phone = ${checked.value.phone} OR phone = ${legacyPhone} LIMIT 1`;
      if (duplicate.length) return json({ error: 'A customer with this phone number already exists.', code: 'DUPLICATE_PHONE' }, 409);
      const rows = await sql`WITH inserted AS (INSERT INTO customers (name, phone, address) VALUES (${checked.value.name}, ${checked.value.phone}, ${checked.value.address}) RETURNING *) SELECT inserted.*, (SELECT COUNT(*) + 1 FROM customers earlier WHERE earlier.id <= inserted.id) AS display_number FROM inserted`;
      return json({ customer: publicCustomer(rows[0] as Customer) }, 201);
    }
    return json({ error: 'API endpoint not found.' }, 404);
  } catch (error) { return databaseError(error); }
}, };
