import LogoutButton from "./LogoutButton";
import NotificationBell from "@/components/NotificationBell";
import { auth } from "@/auth";
import { Sidebar, MobileMenu, HeaderTitle } from "./NavClient";

export const instant = false; // Pour éviter l'erreur Next.js

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrateur",
  ACHATS: "Responsable Achats",
};

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  const isAdmin = session?.user?.role === "ADMIN";
  const userName = session?.user?.name || "Utilisateur";
  const role = session?.user?.role as string | undefined;
  const roleLabel = role ? ROLE_LABEL[role] ?? role : "Rôle";

  const nav = { isAdmin, userName, roleLabel };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar (écrans larges) */}
      <Sidebar {...nav} />

      {/* Contenu principal */}
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {/* Menu mobile */}
            <MobileMenu {...nav} />
            <HeaderTitle />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* 🔔 Notifications : clic = page des alertes */}
            <NotificationBell />
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            {/* Utilisateur connecté */}
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white shadow-sm">
                {initials(userName)}
              </div>
              <div className="hidden text-left md:block">
                <p className="text-sm font-bold leading-tight text-slate-800">{userName}</p>
                <p className="text-[11px] font-semibold text-slate-500">{roleLabel}</p>
              </div>
            </div>

            <LogoutButton />
          </div>
        </header>

        <div className="mx-auto w-full flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}