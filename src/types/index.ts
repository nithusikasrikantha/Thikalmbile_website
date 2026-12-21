export interface Customer { id: number; customer_id: string; name: string; phone: string; address: string; created_at: string; updated_at: string }
export interface CustomerPage { customers: Customer[]; total: number; page: number; limit: number }
export interface Stats { total: number; today: number }
