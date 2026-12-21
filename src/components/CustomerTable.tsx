import { useMemo } from 'react';
import type { Customer } from '../types';
import { ArrowDown, ArrowUp, ArrowUpDown, MoreHorizontal, Smartphone, UserRound } from 'lucide-react';
import { displayPhone } from '../utils/phone';
const datePart = (value: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
const timePart = (value: string) => new Intl.DateTimeFormat('en-LK', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(value));
export { datePart, timePart };
export function CustomerTable({ customers, start = 0, loading = false, actions, time = false }: { customers: Customer[]; start?: number; loading?: boolean; actions?: (c: Customer) => React.ReactNode; time?: boolean }) {
 const columns = time ? ['No.', 'Customer ID', 'Customer Name', 'Phone Number', 'Address', 'Registered Date', 'Registered Time'] : ['No.', 'Customer ID', 'Customer Name', 'Phone Number', 'Address', 'Registered Date', ...(actions ? ['Actions'] : [])];
 return <div className="table-scroll"><table className="customer-table"><thead><tr>{columns.map((x,i)=><th key={x} className={i===0?'number-col':''}>{x}{i===6&&time&&<ArrowDown size={13}/>}</th>)}</tr></thead><tbody>{loading ? Array.from({length:4}).map((_,i)=><tr className="skeleton-row" key={i}><td colSpan={columns.length}><span/></td></tr>) : customers.map((c,i)=><tr key={c.id}><td className="row-number">{start+i+1}</td><td><span className="customer-code">{c.customer_id}</span></td><td><div className="customer-name"><span className="customer-avatar"><UserRound size={15}/></span><strong>{c.name}</strong></div></td><td><span className="phone-cell"><Smartphone size={14}/>{displayPhone(c.phone)}</span></td><td className="address-cell" title={c.address}>{c.address}</td><td><span className="date-cell">{datePart(c.created_at)}</span></td>{time&&<td className="time-cell">{timePart(c.created_at)}</td>}{actions&&<td>{actions(c)}</td>}</tr>)}</tbody></table></div>;
}
export function EmptyState({search=false}: {search?:boolean}) { return <div className="empty-state"><div className="empty-icon"><UserRound size={22}/></div><strong>{search?'No customers found':'No customers yet'}</strong><p>{search?'Try a different name or phone number.':'New registrations will appear here.'}</p></div>; }
