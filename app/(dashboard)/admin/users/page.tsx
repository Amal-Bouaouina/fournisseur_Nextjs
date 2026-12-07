"use client";

import { useState, useEffect } from "react";
import {
  Users, UserPlus, Shield, ShoppingCart, X, Loader2, Mail,
  ShieldCheck, Clock, UserCheck, CheckCircle2, AlertCircle,
} from "lucide-react";

const ROLES = [
  { value: "ACHATS", label: "Responsable Achats", desc: "Consulte les fournisseurs, alertes et rapports.", icon: ShoppingCart },
  { value: "ADMIN", label: "Administrateur", desc: "Accès complet, dont la gestion des utilisateurs.", icon: Shield },
];

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 shadow-sm transition-all placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10";

export default function AdminUsersPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [formData, setFormData] = useState({ name: "", email: "", role: "ACHATS" });
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/get-users");
      if (res.ok) setUsers(await res.json());
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  // Fermer la modale avec la touche Échap
  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsModalOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModalOpen]);

  // Masquer automatiquement le message de confirmation
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const res = await fetch("/api/admin/add-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      setToast({ type: "success", message: "Invitation envoyée avec succès !" });
      setIsModalOpen(false);
      setFormData({ name: "", email: "", role: "ACHATS" });
      fetchUsers();
    } else {
      setToast({ type: "error", message: "Erreur lors de l'ajout." });
    }
    setIsLoading(false);
  };

  // Fonction pour générer les initiales (comme sur la page Fournisseurs)
  const getInitials = (name: string) => {
    if (!name) return "?";
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  };

  const nbAdmins = users.filter((u) => u.role === "ADMIN").length;
  const nbActifs = users.filter((u) => u.isVerified).length;
  const nbAttente = users.length - nbActifs;

  const stats = [
    { label: "Utilisateurs", value: users.length, icon: Users, chip: "bg-indigo-50 ring-indigo-100 text-indigo-600", bar: "from-indigo-500 to-purple-400" },
    { label: "Administrateurs", value: nbAdmins, icon: ShieldCheck, chip: "bg-purple-50 ring-purple-100 text-purple-600", bar: "from-purple-500 to-fuchsia-400" },
    { label: "Comptes actifs", value: nbActifs, icon: UserCheck, chip: "bg-emerald-50 ring-emerald-100 text-emerald-600", bar: "from-emerald-500 to-teal-400" },
    { label: "En attente", value: nbAttente, icon: Clock, chip: "bg-orange-50 ring-orange-100 text-orange-600", bar: "from-orange-500 to-amber-400" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">

      {/* Message de retour (remplace les alert()) */}
      {toast && (
        <div
          role="status"
          className={`fixed right-6 top-6 z-[60] flex items-center gap-3 rounded-xl border px-5 py-3.5 text-sm font-bold shadow-xl animate-in slide-in-from-top-2 fade-in duration-300 ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 size={18} className="text-emerald-600" /> : <AlertCircle size={18} className="text-red-600" />}
          {toast.message}
          <button onClick={() => setToast(null)} className="ml-2 rounded-full p-0.5 opacity-60 transition-opacity hover:opacity-100" aria-label="Fermer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* En-tête de la page */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600 ring-1 ring-indigo-200">
            <Users size={28} />
          </div>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Gestion des Utilisateurs</h2>
            <p className="mt-1 text-sm text-slate-500">Gérez les accès, les rôles et les invitations de votre équipe.</p>
          </div>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/30 active:translate-y-0 active:scale-95"
        >
          <UserPlus size={18} />
          Ajouter un utilisateur
        </button>
      </div>

      {/* Résumé */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, chip, bar }) => (
          <div key={label} className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${bar}`} />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight text-slate-800">{value}</p>
              </div>
              <div className={`rounded-xl p-2.5 ring-1 ${chip}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tableau des utilisateurs */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-fuchsia-500" />

        <div className="flex items-center justify-between border-b border-slate-100 px-6 pb-4 pt-7">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Liste des comptes</h3>
            <p className="text-sm text-slate-500">Tous les utilisateurs ayant accès à l&apos;application.</p>
          </div>
          {users.length > 0 && (
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100">
              {users.length} compte{users.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Utilisateur</th>
                <th className="px-6 py-4 font-semibold">Rôle</th>
                <th className="px-6 py-4 font-semibold">Statut</th>
                <th className="px-6 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <div className="rounded-full bg-slate-50 p-4 ring-1 ring-slate-100">
                        <Users className="h-8 w-8 text-slate-300" />
                      </div>
                      <p className="text-sm font-medium">Aucun utilisateur trouvé.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="group transition-colors duration-200 hover:bg-indigo-50/30">

                    {/* Avatar + Nom/Email */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-sm font-bold text-white shadow-sm">
                            {getInitials(user.name)}
                          </div>
                          <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${user.isVerified ? "bg-emerald-500" : "bg-orange-400"}`} />
                        </div>
                        <div>
                          <p className={`font-bold ${user.name ? "text-slate-800" : "italic text-slate-400"}`}>
                            {user.name || "En attente d'activation"}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                            <Mail size={12} /> {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Rôle */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${
                        user.role === "ADMIN"
                          ? "bg-purple-50 text-purple-700 ring-purple-200"
                          : "bg-blue-50 text-blue-700 ring-blue-200"
                      }`}>
                        {user.role === "ADMIN" ? <Shield size={13} /> : <ShoppingCart size={13} />}
                        {ROLES.find((r) => r.value === user.role)?.label ?? user.role}
                      </span>
                    </td>

                    {/* Statut */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                        user.isVerified
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-orange-50 text-orange-700 ring-orange-200"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${user.isVerified ? "bg-emerald-500" : "animate-pulse bg-orange-500"}`} />
                        {user.isVerified ? "Actif" : "En attente"}
                      </span>
                    </td>

                    {/* Actions (vide pour l'instant) */}
                    <td className="px-6 py-4 text-right">
                      <span className="rounded-full bg-slate-50 px-3 py-1 text-[11px] font-semibold italic text-slate-400 ring-1 ring-slate-100">
                        Bientôt disponible
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modale */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-in zoom-in-95 duration-200"
          >
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

            <div className="flex items-start justify-between px-6 pb-4 pt-7">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 ring-1 ring-blue-100">
                  <UserPlus className="text-blue-600" size={20} />
                </div>
                <div>
                  <h3 id="invite-title" className="text-lg font-bold leading-tight text-slate-800">Inviter un utilisateur</h3>
                  <p className="text-sm text-slate-500">Un e-mail d&apos;invitation lui sera envoyé.</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="space-y-5 border-t border-slate-100 p-6">
              <div>
                <label htmlFor="user-name" className="mb-1.5 block text-sm font-bold text-slate-700">Nom complet</label>
                <input
                  id="user-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Jean Dupont"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="user-email" className="mb-1.5 block text-sm font-bold text-slate-700">Adresse Email</label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="user-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="jean.dupont@entreprise.com"
                    className={`${inputCls} pl-11`}
                  />
                </div>
              </div>

              {/* Rôle : cartes sélectionnables (même état formData.role) */}
              <div>
                <span className="mb-1.5 block text-sm font-bold text-slate-700">Rôle attribué</span>
                <div className="grid grid-cols-1 gap-2.5">
                  {ROLES.map(({ value, label, desc, icon: Icon }) => {
                    const active = formData.role === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setFormData({ ...formData, role: value })}
                        aria-pressed={active}
                        className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-blue-500 bg-blue-50/60 ring-4 ring-blue-500/10"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className={`rounded-lg p-2 ${active ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-500"}`}>
                          <Icon size={18} />
                        </span>
                        <span className="flex-1">
                          <span className={`block text-sm font-bold ${active ? "text-blue-800" : "text-slate-700"}`}>{label}</span>
                          <span className="block text-xs text-slate-500">{desc}</span>
                        </span>
                        {active && <CheckCircle2 size={18} className="shrink-0 text-blue-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-100"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {isLoading ? (
                    <><Loader2 size={16} className="animate-spin" /> Envoi...</>
                  ) : (
                    <><UserPlus size={16} /> Envoyer l&apos;invitation</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}