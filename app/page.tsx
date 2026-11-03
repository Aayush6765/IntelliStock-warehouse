
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  BrainCircuit,
  ChartNoAxesCombined,
  ClipboardCheck,
  Layers3,
  Package,
  ShieldCheck,
  Truck,
  Warehouse,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Boxes,
    title: "Smart Inventory",
    description: "Track stock levels, products and precise bin locations in real time.",
    color: "from-blue-500/20 to-cyan-500/10",
  },
  {
    icon: BrainCircuit,
    title: "AI Demand Forecasting",
    description: "Use predictive analytics to anticipate demand and identify stock risks.",
    color: "from-violet-500/20 to-purple-500/10",
  },
  {
    icon: Truck,
    title: "Warehouse Operations",
    description: "Manage receiving, dispatch, suppliers and purchase orders.",
    color: "from-cyan-500/20 to-blue-500/10",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Actionable Insights",
    description: "Understand warehouse performance through clear operational insights.",
    color: "from-indigo-500/20 to-blue-500/10",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#080d1b] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[130px]" />
        <div className="absolute right-0 top-40 h-[450px] w-[450px] rounded-full bg-violet-600/15 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-[300px] w-[500px] rounded-full bg-cyan-500/10 blur-[130px]" />
      </div>

      <div className="relative z-10">
        <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/15 text-blue-300">
              <Warehouse size={24} />
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight">
                Intelli<span className="text-blue-400">Stock</span>
              </p>
              <p className="text-[10px] tracking-[0.25em] text-slate-500">
                INTELLIGENT WAREHOUSE MANAGEMENT
              </p>
            </div>
          </Link>

          <Link
            href="/overview"
            className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-blue-400/50 hover:bg-blue-500/15 sm:flex"
          >
            Open Workspace <ArrowRight size={16} />
          </Link>
        </header>

        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-12 lg:grid-cols-2 lg:px-10 lg:pb-28 lg:pt-20">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-4 py-2 text-xs font-semibold tracking-wide text-blue-300">
              <Zap size={14} />
              SMARTER WAREHOUSING STARTS HERE
            </div>

            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Your warehouse.
              <span className="block bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
                Intelligently managed.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              Bring inventory, warehouse operations and AI-powered demand
              insights together in one intelligent workspace. Make better
              decisions and stay in control of every movement.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
                PostgreSQL-powered storage
              </span>

              <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-xs font-semibold text-violet-300">
                Machine learning forecasts
              </span>

              <span className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300">
                Bin-level inventory tracking
              </span>
            </div>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/overview"
                className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-7 py-4 text-sm font-bold shadow-lg shadow-blue-950/50 transition hover:-translate-y-1 hover:shadow-blue-500/20"
              >
                Enter IntelliStock <ArrowRight size={18} />
              </Link>
              <Link
                href="/forecasting"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-7 py-4 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <BrainCircuit size={18} /> Explore AI Forecasting
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-7">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <ShieldCheck size={18} className="text-emerald-400" />
                Inventory visibility
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <ClipboardCheck size={18} className="text-blue-400" />
                Operational control
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <BrainCircuit size={18} className="text-violet-400" />
                Predictive insights
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute inset-8 rounded-full bg-blue-500/20 blur-[90px]" />

            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#17243d] via-[#101a30] to-[#111027] p-5 shadow-2xl shadow-black/50 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
                    Intelligent logistics
                  </p>
                  <h2 className="mt-2 text-xl font-bold">Warehouse overview</h2>
                </div>
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">
                  ● Connected
                </div>
              </div>

              <svg
                viewBox="0 0 600 390"
                className="mt-5 w-full"
                role="img"
                aria-label="Illustration of a modern warehouse with storage racks, boxes and an automated forklift"
              >
                <defs>
                  <linearGradient id="floor" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#263d65" />
                    <stop offset="100%" stopColor="#111c36" />
                  </linearGradient>
                  <linearGradient id="box" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#48a8ff" />
                    <stop offset="100%" stopColor="#5147c9" />
                  </linearGradient>
                </defs>

                <path d="M35 105 L300 25 L565 105 L565 310 L300 385 L35 310Z" fill="#101a30" stroke="#38527a" strokeWidth="2" />
                <path d="M35 105 L300 185 L565 105" fill="none" stroke="#344e76" strokeWidth="2" />
                <path d="M35 310 L300 230 L565 310 L300 385Z" fill="url(#floor)" />

                {[0, 1, 2].map((row) => (
                  <g key={row}>
                    <path d={`M${95 + row * 5} ${115 + row * 4} L${95 + row * 5} ${285 + row * 3}`} stroke="#5b83b7" strokeWidth="7" />
                    <path d={`M${220 + row * 5} ${153 + row * 3} L${220 + row * 5} ${322 + row * 2}`} stroke="#5b83b7" strokeWidth="7" />
                    <path d={`M${95 + row * 5} ${155 + row * 4} L${220 + row * 5} ${193 + row * 3}`} stroke="#7fa7d5" strokeWidth="5" />
                    <path d={`M${95 + row * 5} ${215 + row * 4} L${220 + row * 5} ${253 + row * 3}`} stroke="#7fa7d5" strokeWidth="5" />
                  </g>
                ))}

                <g>
                  <path d="M112 128 L145 118 L175 128 L142 140Z" fill="#76b9ff" />
                  <path d="M112 128 V154 L142 166 V140Z" fill="#2875c8" />
                  <path d="M142 140 V166 L175 154 V128Z" fill="#4c91df" />
                  <path d="M112 188 L145 178 L175 188 L142 200Z" fill="#a88aff" />
                  <path d="M112 188 V214 L142 226 V200Z" fill="#6548b6" />
                  <path d="M142 200 V226 L175 214 V188Z" fill="#8466d1" />
                  <path d="M230 170 L263 160 L293 170 L260 182Z" fill="#67d6d0" />
                  <path d="M230 170 V196 L260 208 V182Z" fill="#249d9c" />
                  <path d="M260 182 V208 L293 196 V170Z" fill="#39b8b0" />
                </g>

                <g>
                  <path d="M325 255 L430 224 L525 253 L420 285Z" fill="#263e64" stroke="#5378a9" />
                  <path d="M350 247 L350 172 L370 166 L370 241Z" fill="#4777b5" />
                  <path d="M370 241 L370 166 L390 172 L390 235Z" fill="#315b92" />
                  <path d="M350 172 L380 163 L410 173 L380 183Z" fill="url(#box)" />
                  <path d="M380 183 L410 173 L410 235 L380 246Z" fill="#344da5" />
                  <path d="M350 172 L380 183 L380 246 L350 235Z" fill="#367ec4" />
                  <path d="M410 185 L440 176 L470 186 L440 196Z" fill="#69c6ef" />
                  <path d="M410 185 V212 L440 223 V196Z" fill="#267bb2" />
                  <path d="M440 196 V223 L470 212 V186Z" fill="#3b9bc7" />
                </g>

                <g>
                  <path d="M270 288 L345 265 L420 290 L345 315Z" fill="#101827" stroke="#54749e" />
                  <rect x="294" y="255" width="67" height="35" rx="7" fill="#2563a9" transform="skewY(-15)" />
                  <path d="M294 255 L328 244 L361 255 L328 267Z" fill="#66b9ff" />
                  <circle cx="307" cy="306" r="14" fill="#09101e" stroke="#7188ac" strokeWidth="5" />
                  <circle cx="376" cy="286" r="14" fill="#09101e" stroke="#7188ac" strokeWidth="5" />
                  <path d="M354 244 L354 208 L365 208 L365 248" stroke="#9bbce4" strokeWidth="5" fill="none" />
                  <path d="M365 208 L400 208" stroke="#9bbce4" strokeWidth="5" />
                </g>

                <path d="M65 333 L300 263 L535 333" fill="none" stroke="#42638f" strokeWidth="2" strokeDasharray="7 9" />
                <circle cx="300" cy="263" r="5" fill="#5ad7e8" />
              </svg>

              <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
                <div className="rounded-xl bg-white/[0.05] p-3">
                  <Package size={17} className="text-blue-300" />
                  <p className="mt-2 text-lg font-bold">Stock</p>
                  <p className="text-[10px] text-slate-500">Visibility</p>
                </div>
                <div className="rounded-xl bg-white/[0.05] p-3">
                  <Layers3 size={17} className="text-violet-300" />
                  <p className="mt-2 text-lg font-bold">Bins</p>
                  <p className="text-[10px] text-slate-500">Organisation</p>
                </div>
                <div className="rounded-xl bg-white/[0.05] p-3">
                  <BrainCircuit size={17} className="text-cyan-300" />
                  <p className="mt-2 text-lg font-bold">AI</p>
                  <p className="text-[10px] text-slate-500">Forecasting</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
                One intelligent platform
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Everything your warehouse needs.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-400">
              Connect everyday warehouse operations with smarter inventory
              visibility and predictive intelligence.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className={`rounded-2xl border border-white/10 bg-gradient-to-br ${feature.color} p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-400/30`}
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#0b1427]/70">
                    <Icon size={23} className="text-blue-300" />
                  </div>
                  <h3 className="text-lg font-bold">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="border-t border-white/10 px-6 py-7 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} IntelliStock. Intelligent warehouse management.
        </footer>
      </div>
    </main>
  );
}
