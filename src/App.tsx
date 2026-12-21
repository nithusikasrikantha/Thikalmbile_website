import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { Shell } from './components/Shell';
import { Dashboard } from './pages/Dashboard';
import { AddCustomer } from './pages/AddCustomer';
import { ManageCustomers } from './pages/ManageCustomers';
function AppContent(){const [toast,setToast]=useState<{message:string;type:'success'|'error'}|null>(null);const notify=(message:string,type:'success'|'error'='success')=>{setToast({message,type});setTimeout(()=>setToast(null),3600)};return <><Routes><Route element={<Shell/>}><Route path="/" element={<Dashboard/>}/><Route path="/add-customer" element={<AddCustomer notify={notify}/>}/><Route path="/manage-customers" element={<ManageCustomers notify={notify}/>}/><Route path="*" element={<Dashboard/>}/></Route></Routes>{toast&&<div className={`toast ${toast.type}`} role="status"><span>{toast.type==='success'?<Check size={17}/>:<X size={17}/>}</span>{toast.message}<button aria-label="Dismiss notification" onClick={()=>setToast(null)}><X size={16}/></button></div>}</>}
export default function App(){return <BrowserRouter><AppContent/></BrowserRouter>}
