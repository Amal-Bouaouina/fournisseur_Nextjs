import Link from "next/link";
import { LayoutDashboard, Users, AlertCircle, FileText, Settings, ShieldAlert } from "lucide-react";
import LogoutButton from "./LogoutButton";
import NotificationBell from "@/components/NotificationBell";
import { auth } from "@/auth";

export const instant = false; // Pour éviter l'erreur Next.js

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 text-2xl font-bold border-b border-slate-800 text-blue-400">
          SmartSupplier
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/dashboard" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          <Link href="/suppliers" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
            <Users size={20} /> Fournisseurs
          </Link>
          <Link href="/compare" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
            <FileText size={20} /> Comparaison
          </Link>
          <Link href="/alerts" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
            <AlertCircle size={20} /> Alertes
          </Link>
          <Link href="/reports" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
            <FileText size={20} /> Rapports
          </Link>

          {/* 👇 Lien Admin conditionnel 👇 */}
          {session?.user?.role === "ADMIN" && (
            <Link href="/admin/users" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition text-yellow-400 mt-4 border-t border-slate-800 pt-4">
              <ShieldAlert size={20} /> Admin Utilisateurs
            </Link>
          )}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <Link href="/settings/profile" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition">
            <Settings size={20} /> Paramètres
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-10 bg-white shadow-sm p-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold text-slate-800">Espace de travail</h1>
          <div className="flex items-center gap-4">
            {/* 🔔 Notifications : clic = page des alertes */}
            <NotificationBell />
            <div className="h-8 w-px bg-slate-200" />
            <div className="text-right">
              <p className="text-sm font-medium text-slate-700">{session?.user?.name || "Utilisateur"}</p>
              <p className="text-xs text-slate-500">{session?.user?.role || "Rôle"}</p>
            </div>
            <LogoutButton />
          </div>
        </header>
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}