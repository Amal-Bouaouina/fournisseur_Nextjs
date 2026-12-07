"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, GitCompare, AlertCircle, FileText, Settings,
  ShieldAlert, Menu, X, Boxes, ChevronRight,
} from "lucide-react";

const MAIN_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/suppliers", label: "Fournisseurs", icon: Users },
  { href: "/compare", label: "Comparaison", icon: GitCompare },
  { href: "/alerts", label: "Alertes", icon: AlertCircle },
  { href: "/reports", label: "Rapports", icon: FileText },
];

// Titres affichés dans l'en-tête (du plus précis au plus général)
const TITLES: { match: string; title: string }[] = [
  { match: "/admin/users", title: "Gestion des utilisateurs" },
  { match: "/settings/profile", title: "Mon profil" },
  { match: "/suppliers/", title: "Détail du fournisseur" },
  { match: "/suppliers", title: "Fournisseurs" },
  { match: "/dashboard", title: "Dashboard" },
  { match: "/compare", title: "Comparaison" },
  { match: "/alerts", title: "Alertes" },
  { match: "/reports", title: "Rapports" },
];

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

type Tone = "blue" | "amber";

const ACTIVE: Record<Tone, { box: string; icon: string; bar: string }> = {
  blue: { box: "bg-blue-500/10 text-white ring-1 ring-inset ring-blue-400/20", icon: "text-blue-400", bar: "bg-blue-400" },
  amber: { box: "bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/20", icon: "text-amber-300", bar: "bg-amber-300" },
};
const IDLE: Record<Tone, { box: string; icon: string }> = {
  blue: { box: "text-slate-400 hover:bg-white/5 hover:text-white", icon: "text-slate-500 group-hover:text-slate-300" },
  amber: { box: "text-amber-300/70 hover:bg-amber-400/10 hover:text-amber-300", icon: "text-amber-300/60 group-hover:text-amber-300" },
};

function NavLink({
  href, label, icon: Icon, pathname, tone = "blue", onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ElementType;
  pathname: string;
  tone?: Tone;
  onNavigate?: () => void;
}) {
  const active = pathname === href || pathname.startsWith(href + "/");
  const a = ACTIVE[tone];
  const i = IDLE[tone];
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${active ? a.box : i.box}`}
    >
      {active && <span className={`absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full ${a.bar}`} />}
      <Icon size={19} className={`transition-colors ${active ? a.icon : i.icon}`} />
      {label}
    </Link>
  );
}

function SidebarContent({
  isAdmin, userName, roleLabel, onNavigate,
}: {
  isAdmin: boolean;
  userName: string;
  roleLabel: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/5 px-5">
        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-2 shadow-lg shadow-blue-500/30">
          <Boxes size={20} className="text-white" />
        </div>
        <div className="leading-tight">
          <p className="text-lg font-extrabold tracking-tight text-white">SmartSupplier</p>
          <p className="text-[11px] font-medium text-slate-500">Gestion des fournisseurs</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
        {MAIN_LINKS.map((l) => (
          <NavLink key={l.href} {...l} pathname={pathname} onNavigate={onNavigate} />
        ))}

        {/* Lien Admin conditionnel */}
        {isAdmin && (
          <div className="mt-6 border-t border-white/5 pt-5">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Administration</p>
            <NavLink href="/admin/users" label="Admin Utilisateurs" icon={ShieldAlert} pathname={pathname} tone="amber" onNavigate={onNavigate} />
          </div>
        )}
      </nav>

      {/* Bas de la barre : paramètres + utilisateur */}
      <div className="shrink-0 space-y-3 border-t border-white/5 p-3">
        <NavLink href="/settings/profile" label="Paramètres" icon={Settings} pathname={pathname} onNavigate={onNavigate} />
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3 ring-1 ring-inset ring-white/5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
            {initials(userName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{userName}</p>
            <p className="truncate text-[11px] font-medium text-slate-400">{roleLabel}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Barre latérale fixe (écrans larges) */
export function Sidebar(props: { isAdmin: boolean; userName: string; roleLabel: string }) {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
      <SidebarContent {...props} />
    </aside>
  );
}

/* Bouton + tiroir de navigation (mobile et tablette) */
export function MobileMenu(props: { isAdmin: boolean; userName: string; roleLabel: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-blue-600 lg:hidden"
        aria-label="Ouvrir le menu"
      >
        <Menu size={20} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl animate-in slide-in-from-left duration-300">
            <SidebarContent {...props} onNavigate={() => setOpen(false)} />
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Fermer le menu"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* Fil d'Ariane dans l'en-tête */
export function HeaderTitle() {
  const pathname = usePathname();
  const found = TITLES.find((t) =>
    t.match.endsWith("/") ? pathname.startsWith(t.match) : pathname === t.match || pathname.startsWith(t.match + "/")
  );
  const title = found?.title ?? "Espace de travail";

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="hidden font-medium text-slate-400 sm:inline">Espace de travail</span>
      <ChevronRight size={14} className="hidden text-slate-300 sm:inline" />
      <h1 className="text-base font-bold text-slate-800">{title}</h1>
    </div>
  );
}