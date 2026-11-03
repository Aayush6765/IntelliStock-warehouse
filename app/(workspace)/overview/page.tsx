"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Boxes, CircleAlert, Package, Plus, RefreshCw, Warehouse, ArrowRight, ClipboardCheck, Scale } from "lucide-react";

type DashboardData = { productCount: number; unitsOnHand: number; lowStockCount: number; warehouseCount: number; recentTransactions: Array<{ id: string; sku: string; productName: string; type: string; quantity: number; binCode: string; createdAt: string }>; databaseConfigured: boolean };
const emptyData: DashboardData = { productCount: 0, unitsOnHand: 0, lowStockCount: 0, warehouseCount: 0, recentTransactions: [], databaseConfigured: false };
export default function DashboardPage() {
  const [data, setData] = useState<DashboardData>(emptyData); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  async function load() { setLoading(true); try { const res = await fetch("/api/dashboard", { cache: "no-store" }); const json = await res.json(); if (!res.ok) throw new Error(json.error || "Could not load dashboard"); setData(json); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Unable to connect to the database"); } finally { setLoading(false); } }
  useEffect(() => { void load() }, []);
  const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);
  return <>
    <div className="page-heading"><div><div className="eyebrow">OPERATIONS SNAPSHOT</div><h1>Warehouse overview</h1><p className="page-subtitle">A live view of your stock, storage locations and recent activity.</p></div><div className="heading-actions"><button className="btn btn-secondary" onClick={() => void load()}><RefreshCw size={16} /> Refresh</button><Link className="btn btn-primary" href="/stock"><Plus size={17} /> Record stock movement</Link><Link className="btn btn-secondary" href="/stock-counts?view=counting">
      <ClipboardCheck size={17} /> Start Stock Count
    </Link></div></div>
    {error && <div className="notice notice-warning"><CircleAlert size={18} /><div><strong>Database connection needed</strong><p>{error}. Configure <code>DATABASE_URL</code> and run the SQL setup script to enable live data.</p></div></div>}
    <div className="metric-grid">
      <Metric title="Active products" value={loading ? "—" : fmt(data.productCount)} icon={<Package size={19} />} tone="blue" note="Unique SKUs in catalogue" />
      <Metric title="Units on hand" value={loading ? "—" : fmt(data.unitsOnHand)} icon={<Boxes size={19} />} tone="violet" note="Across all bins" />
      <Metric title="Low-stock items" value={loading ? "—" : fmt(data.lowStockCount)} icon={<CircleAlert size={19} />} tone="amber" note="At or below reorder level" />
      <Metric title="Warehouses" value={loading ? "—" : fmt(data.warehouseCount)} icon={<Warehouse size={19} />} tone="green" note="Configured facilities" />
    </div>
    <div className="dashboard-grid"><section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent stock activity</h2><p>Latest receipts, issues and adjustments</p></div><Link href="/transactions" className="text-link">View history <ArrowRight size={15} /></Link></div>
      {data.recentTransactions.length ? <div className="table-wrap"><table><thead><tr><th>PRODUCT</th><th>TYPE</th><th>QUANTITY</th><th>BIN</th><th>DATE</th></tr></thead><tbody>{data.recentTransactions.map(t => <tr key={t.id}><td><div className="product-cell"><span className="table-product-icon"><Package size={16} /></span><span><strong>{t.productName}</strong><small>{t.sku}</small></span></div></td><td><span className={`type-pill ${t.type.toLowerCase()}`}>{t.type.replaceAll("_", " ")}</span></td><td className={t.quantity < 0 ? "negative" : "positive"}>{t.quantity > 0 ? "+" : ""}{fmt(t.quantity)}</td><td>{t.binCode || "—"}</td><td>{new Date(t.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <div className="empty-state"><div className="empty-illustration"><ArrowDownToLine size={24} /></div><h3>{loading ? "Loading stock activity…" : "No stock movements yet"}</h3><p>When you receive, issue or transfer inventory, the latest activity will appear here.</p><Link href="/stock" className="btn btn-primary"><Plus size={16} /> Record first movement</Link></div>}
    </section><section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common warehouse tasks</p></div></div><div className="quick-actions"><QuickAction href="/products" icon={<Package size={19} />} title="Add a product" text="Create a SKU in your catalogue" color="blue" /><QuickAction href="/inventory" icon={<Boxes size={19} />} title="Check bin inventory" text="Find stock by warehouse and bin" color="violet" /><QuickAction href="/stock" icon={<ArrowDownToLine size={19} />} title="Receive or issue stock" text="Record a stock movement" color="green" /><QuickAction href="/transactions" icon={<ArrowUpRight size={19} />} title="Audit transaction history" text="Review recorded stock changes" color="amber" /><QuickAction
      href="/stock-counts?view=counting"
      icon={<ClipboardCheck size={19} />}
      title="Start Stock Count"
      text="Record physical quantities by bin"
      color="blue"
    />

      <QuickAction
        href="/stock-counts?view=reconciliation"
        icon={<Scale size={19} />}
        title="Reconciliation"
        text="Review and reconcile stock differences"
        color="amber"
      /></div><div className="data-note"><span className="status-dot" /><span><strong>Inventory integrity</strong><small>Stock changes are designed to be recorded as auditable transactions.</small></span></div></section></div>
    <div className="bottom-note"><span>Intellistock Warehouse Management</span><span>One business · Multiple warehouses · Bin-level tracking</span></div>
  </>;
}
function Metric({ title, value, icon, tone, note }: { title: string; value: string; icon: React.ReactNode; tone: string; note: string }) { return <div className="metric-card"><div className="metric-top"><span>{title}</span><span className={`metric-icon ${tone}`}>{icon}</span></div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></div> }
function QuickAction({ href, icon, title, text, color }: { href: string; icon: React.ReactNode; title: string; text: string; color: string }) { return <Link href={href} className="quick-action"><span className={`quick-icon ${color}`}>{icon}</span><span className="quick-copy"><strong>{title}</strong><small>{text}</small></span><ArrowRight size={16} className="quick-arrow" /></Link> }
