import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, AlertTriangle, CheckCircle, Bell } from "lucide-react";
import Link from "next/link";
import { MarkAllReadButton, MarkReadButton } from "@/components/AlertButtons";

export const instant = false;

// Gravité lue dans le champ `severity` (écrit par l'API), plus dans le type
const SEVERITY: Record<string, { border: string; badge: string; label: string; icon: string; rank: number }> = {
  CRITIQUE: { border: "border-l-red-600", badge: "bg-red-100 text-red-800", label: "Critique", icon: "text-red-600", rank: 0 },
  HAUTE: { border: "border-l-orange-500", badge: "bg-orange-100 text-orange-800", label: "Haute", icon: "text-orange-500", rank: 1 },
  MOYENNE: { border: "border-l-yellow-400", badge: "bg-yellow-100 text-yellow-800", label: "Moyenne", icon: "text-yellow-500", rank: 2 },
};

const TYPE_LABEL: Record<string, string> = {
  RISQUE: "Risque de retour",
  QUANTITE: "Quantité manquante",
};

// Chaque alerte renvoie vers LES LIGNES concernées, pas vers tout l'historique du fournisseur
function targetFor(type: string, supplierId: string) {
  if (type === "QUANTITE") return { href: `/suppliers/${supplierId}?focus=manquant`, label: "Voir les lignes en manque" };
  if (type === "RISQUE") return { href: `/suppliers/${supplierId}?focus=risque`, label: "Voir les lignes à risque" };
  return { href: `/suppliers/${supplierId}`, label: "Voir le fournisseur" };
}

export default async function AlertsPage() {
  const rows = await prisma.alert.findMany({
    include: { supplier: true },
    orderBy: { createdAt: "desc" },
  });

  // Non lues d'abord, puis par gravité, puis les plus récentes
  const alerts = [...rows].sort((a, b) => {
    if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
    const ra = (SEVERITY[a.severity] ?? SEVERITY.MOYENNE).rank;
    const rb = (SEVERITY[b.severity] ?? SEVERITY.MOYENNE).rank;
    if (ra !== rb) return ra - rb;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Bell className="text-blue-600" /> Centre de Notifications
          </h2>
          <p className="text-slate-500 mt-1">
            {unreadCount === 0 ? "Aucune alerte non lue." : `Vous avez ${unreadCount} alerte(s) non lue(s).`}
          </p>
        </div>
        {unreadCount > 0 && <MarkAllReadButton />}
      </div>

      <div className="space-y-4">
        {alerts.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center text-slate-500">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <p className="text-lg font-medium">Aucune alerte</p>
              <p>Importez des données pour que l'IA analyse vos fournisseurs.</p>
            </CardContent>
          </Card>
        )}

        {alerts.map((alert) => {
          const sev = SEVERITY[alert.severity] ?? SEVERITY.MOYENNE;
          const target = alert.supplierId ? targetFor(alert.type, alert.supplierId) : null;

          return (
            <Card
              key={alert.id}
              className={alert.isRead ? "opacity-60 bg-slate-50 border-l-4 border-l-transparent" : `border-l-4 ${sev.border}`}
            >
              <CardContent className="p-4 flex items-start gap-4">
                <div className="mt-1">
                  {alert.type === "RISQUE" ? (
                    <AlertTriangle className={`${sev.icon} h-6 w-6`} />
                  ) : (
                    <AlertCircle className={`${sev.icon} h-6 w-6`} />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-bold text-slate-900 text-lg">{alert.supplier?.name || "Fournisseur inconnu"}</h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${sev.badge}`}>
                          {sev.label}
                        </span>
                        <span className="text-xs text-slate-500">{TYPE_LABEL[alert.type] ?? alert.type}</span>
                      </div>
                      <p className="text-slate-700">{alert.message}</p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                      {alert.createdAt.toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-4">
                    {target && (
                      <Link href={target.href} className="text-sm text-blue-600 hover:underline">
                        {target.label}
                      </Link>
                    )}
                    {!alert.isRead && (
                      <div className="border-l border-slate-300 pl-4">
                        <MarkReadButton id={alert.id} />
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}