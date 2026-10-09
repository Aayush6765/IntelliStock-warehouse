"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, LayoutDashboard, Package, ArrowLeftRight, History, Warehouse, Bell, Search, ChevronDown } from "lucide-react";

const navigation = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/inventory", label: "Inventory & bins", icon: Boxes },
  { href: "/stock", label: "Stock operations", icon: ArrowLeftRight },
  { href: "/transactions", label: "Transaction history", icon: History },
];

export function WarehouseShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-mark"><Warehouse size={21}/></span><span>Intellistock<small>WAREHOUSE OS</small></span></Link>
      <div className="workspace-label">WORKSPACE</div>
      <div className="warehouse-switch"><span className="warehouse-dot"/><span>Main warehouse<small>All locations</small></span><ChevronDown size={15}/></div>
      <div className="nav-label">OPERATIONS</div>
      <nav>{navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`nav-link ${pathname === href ? "active" : ""}`}><Icon size={18}/><span>{label}</span></Link>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Bell size={16}/></div><strong>Keep stock accurate</strong><p>Record every receipt, issue and transfer to keep inventory reliable.</p><Link href="/stock">Record movement →</Link></div><div className="sidebar-foot"><span className="status-dot"/> Inventory workspace <span className="version">v1.0</span></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><strong>{navigation.find(n => n.href === pathname)?.label ?? "Overview"}</strong></div><div className="topbar-actions"><div className="search-shortcut"><Search size={15}/><span>Search workspace</span><kbd>⌘ K</kbd></div><div className="topbar-divider"/><div className="user-avatar">SP</div><div className="user-meta"><strong>Warehouse team</strong><small>Operations</small></div></div></header><div className="page-content">{children}</div></main>
  </div>;
}
