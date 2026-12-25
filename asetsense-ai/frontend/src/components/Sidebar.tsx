"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  CalendarClock,
  ShieldCheck,
  LineChart,
  Cpu,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Peta Status 4 Unit BMN", icon: LayoutDashboard },
  { href: "/assets", label: "Registri Aset & BMN", icon: Boxes },
  { href: "/schedule", label: "Portal Pemakaian BMN", icon: CalendarClock },
  { href: "/hitl", label: "Dasbor Pengelola BMN (HITL)", icon: ShieldCheck },
  { href: "/simulation", label: "Evaluasi 14 Minggu", icon: LineChart },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-100 min-h-screen flex flex-col border-r border-slate-800">
      <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center shadow">
          <Cpu className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-base tracking-tight leading-tight">
            AsetSense AI
          </h1>
          <p className="text-[11px] text-slate-400">
            Aset &amp; BMN Multi-Agen
          </p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                active
                  ? "bg-sky-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 m-3 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 space-y-1">
        <p className="font-semibold text-slate-100">Universitas Pamulang</p>
        <p className="text-slate-400">Magister Teknik Informatika</p>
        <p className="text-[10px] text-emerald-400 pt-1">
          ● 5 Modul Agen Aktif (Closed-Loop)
        </p>
      </div>
    </aside>
  );
}
