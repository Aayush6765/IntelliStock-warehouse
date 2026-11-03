"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  History,
  Warehouse,
  Bell,
  Search,
  ChevronDown,
  X,
  Truck,
  ClipboardList,
  ClipboardCheck,
  BrainCircuit,
} from "lucide-react";

const navigation = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/forecasting", label: "Demand Forecasting", icon: BrainCircuit },
  { href: "/products", label: "Products", icon: Package },
  { href: "/inventory", label: "Inventory & bins", icon: Boxes },
  { href: "/stock", label: "Stock operations", icon: ArrowLeftRight },
  { href: "/transactions", label: "Transaction history", icon: History },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/goods-receipts", label: "Goods Receiving", icon: ClipboardList },
  { href: "/dispatches", label: "Dispatch Management", icon: Truck },
  { href: "/purchase-orders", label: "Purchase Orders", icon: ClipboardList },
  { href: "/stock-counts", label: "Stock Counting & Reconciliation", icon: ClipboardCheck },

];

export function WarehouseShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const results = navigation.filter((item) =>
    item.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  function openResult(href: string) {
    router.push(href);
    setSearch("");
    setSearchOpen(false);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark"><Warehouse size={21} /></span>
          <span>
            Intellistock
            <small>WAREHOUSE OS</small>
          </span>
        </Link>

        <div className="workspace-label">WORKSPACE</div>

        <div className="warehouse-switch">
          <span className="warehouse-dot" />
          <span>
            Main warehouse
            <small>All locations</small>
          </span>
          <ChevronDown size={15} />
        </div>

        <div className="nav-label">OPERATIONS</div>

        <nav>
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${pathname === href ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Bell size={16} /></div>
            <strong>Keep stock accurate</strong>
            <p>
              Record every receipt, issue and transfer to keep inventory reliable.
            </p>
            <Link href="/stock">Record movement →</Link>
          </div>

          <div className="sidebar-foot">
            <span className="status-dot" />
            Inventory workspace
            <span className="version">v1.0</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="crumb-sep">/</span>
            <strong>
              {navigation.find((n) => n.href === pathname)?.label ?? "Overview"}
            </strong>
          </div>

          <div className="topbar-actions">
            <div className="workspace-search">
              <Search size={15} />
              <input
                aria-label="Search workspace pages"
                placeholder="Search workspace"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setSearch("");
                    setSearchOpen(false);
                    setSelectedIndex(0);
                  }

                  if (event.key === "ArrowDown" && results.length > 0) {
                    event.preventDefault();
                    setSearchOpen(true);
                    setSelectedIndex((index) => (index + 1) % results.length);
                  }

                  if (event.key === "ArrowUp" && results.length > 0) {
                    event.preventDefault();
                    setSearchOpen(true);
                    setSelectedIndex(
                      (index) => (index - 1 + results.length) % results.length
                    );
                  }

                  if (event.key === "Enter" && results.length > 0) {
                    event.preventDefault();
                    openResult(results[selectedIndex].href);
                  }
                }}



              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    setSearchOpen(false);
                  }}
                >
                  <X size={14} />
                </button>
              ) : (
                <kbd>Ctrl K</kbd>
              )}

              {searchOpen && search.trim() && (
                <div className="workspace-search-results">
                  {results.length > 0 ? (
                    results.map(({ href, label, icon: Icon }, index) => (
                      <button
                        type="button"
                        className={selectedIndex === index ? "selected" : ""}
                        key={href}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => openResult(href)}
                      >
                        <Icon size={16} />
                        <span>{label}</span>
                      </button>
                    ))
                  ) : (
                    <p>No matching workspace pages.</p>
                  )}
                </div>
              )}
            </div>

            <div className="topbar-divider" />
            <div className="user-avatar">IS</div>
            <div className="user-meta">
              <strong>Warehouse team</strong>
              <small>Operations</small>
            </div>
          </div>
        </header>

        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}