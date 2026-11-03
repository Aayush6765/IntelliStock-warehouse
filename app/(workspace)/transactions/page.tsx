"use client";
import { useEffect, useState } from 'react'; import { CircleAlert, History, Search } from 'lucide-react';
type T = { id: string; referenceCode: string; type: string; quantity: number; sku: string; productName: string; fromWarehouse: string | null; fromBin: string | null; toWarehouse: string | null; toBin: string | null; reason: string | null; notes: string | null; createdAt: string };
export default function TransactionsPage() {
    const [rows, setRows] = useState<T[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [search, setSearch] = useState(''); useEffect(() => { (async () => { try { const r = await fetch('/api/transactions', { cache: 'no-store' }); const j = await r.json(); if (!r.ok) throw Error(j.error); setRows(j) } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load transactions') } finally { setLoading(false) } })() }, []); const filtered = rows.filter(t => `${t.referenceCode} ${t.sku} ${t.productName} ${t.type} ${t.reason ?? ''}`.toLowerCase().includes(search.toLowerCase())); return <><div className="page-heading"><div><div className="eyebrow">AUDIT TRAIL</div><h1>Transaction history</h1><p className="page-subtitle">A record of stock changes submitted through warehouse operations.</p></div></div>{error && <div className="notice notice-warning"><CircleAlert size={18} /><div><strong>History unavailable</strong><p>{error}</p></div></div>}<section className="panel data-panel"><div className="list-toolbar"><div><h2>Stock movements <span className="count-chip">{rows.length}</span></h2><p>Showing the latest 300 transactions.</p></div><label className="table-search"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reference or product" /></label></div>{loading ? <div className="loading-row">Loading transactions…</div> : filtered.length === 0 ? <div className="empty-state compact"><div className="empty-illustration"><History size={24} /></div><h3>{rows.length ? 'No matching transactions' : 'No transactions recorded'}</h3><p>Recorded receipts, issues and transfers will appear here.</p></div> : <div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>PRODUCT</th><th>TYPE</th><th>QUANTITY</th><th>FROM / TO</th><th>DATE</th></tr></thead><tbody>{filtered.map(t => <tr key={t.id}><td><span className="reference-code">{t.referenceCode}</span></td><td><div className="product-cell"><span><strong>{t.productName}</strong><small>{t.sku}</small></span></div></td><td><span className={`type-pill ${t.type.toLowerCase()}`}>{t.type.replaceAll('_', ' ')}</span></td><td>
        <span
            className={
                t.type === "ADJUSTMENT"
                    ? t.toBin
                        ? "font-semibold text-green-600"
                        : "font-semibold text-red-600"
                    : t.type === "RECEIPT" || t.type === "TRANSFER_IN"
                        ? "font-semibold text-green-600"
                        : t.type === "ISSUE" || t.type === "TRANSFER_OUT"
                            ? "font-semibold text-red-600"
                            : "font-medium"
            }
        >
            {t.type === "ADJUSTMENT"
                ? t.toBin
                    ? `+${Number(t.quantity).toFixed(3)}`
                    : `-${Number(t.quantity).toFixed(3)}`
                : t.type === "RECEIPT" || t.type === "TRANSFER_IN"
                    ? `+${Number(t.quantity).toFixed(3)}`
                    : t.type === "ISSUE" || t.type === "TRANSFER_OUT"
                        ? `-${Number(t.quantity).toFixed(3)}`
                        : Number(t.quantity).toFixed(3)}
        </span>
    </td><td>{t.quantity}</td><td><div className="route-cell"><span>{t.fromWarehouse ? `${t.fromWarehouse} · ${t.fromBin}` : '—'}</span><span className="route-arrow">→</span><span>{t.toWarehouse ? `${t.toWarehouse} · ${t.toBin}` : '—'}</span></div></td><td>{new Date(t.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}</section></>
}
