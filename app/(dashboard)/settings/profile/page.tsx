"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import {
  User, KeyRound, Mail, ShieldCheck, Loader2,
  CheckCircle2, AlertCircle, UserCircle, Lock, Eye, EyeOff, Shield, ShoppingCart, X
} from "lucide-react";

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrateur",
  ACHATS: "Responsable Achats",
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-24 text-sm font-medium text-slate-900 shadow-sm transition-all placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/10";

/* ✅ Champ mot de passe corrigé avec bouton Effacer (X) et Voir (Eye) */
function PasswordField({
  id, label, value, onChange, placeholder, hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  hint?: React.ReactNode;
}) {
  const [show, setShow] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-slate-700">{label}</label>
      <div className="relative">
        <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        
        {/* L'input avec autoComplete="off" pour empêcher Chrome de bloquer l'affichage */}
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          placeholder={placeholder}
          className={inputCls}
          autoComplete="new-password"
        />

        {/* Boutons à droite : Effacer (X) + Voir/Masquer (Eye) */}
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 z-10">
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
              title="Effacer le champ"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            title={show ? "Masquer" : "Afficher"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      {hint}
    </div>
  );
}

export default function ProfilePage() {
  const { data: session } = useSession();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isLoading, setIsLoading] = useState(false);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "?";
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "Les nouveaux mots de passe ne correspondent pas." });
      return;
    }

    if (newPassword.length < 6) {
      setMessage({ type: "error", text: "Le nouveau mot de passe doit faire au moins 6 caractères." });
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ type: "success", text: "Mot de passe modifié avec succès !" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setMessage({ type: "error", text: data.error || "Erreur lors de la modification." });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Erreur réseau." });
    } finally {
      setIsLoading(false);
    }
  };

  const role = session?.user?.role as string | undefined;
  const roleLabel = role ? ROLE_LABEL[role] ?? role : "Utilisateur";
  const isAdmin = role === "ADMIN";

  const strength =
    (newPassword.length >= 6 ? 1 : 0) +
    (newPassword.length >= 10 ? 1 : 0) +
    (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) ? 1 : 0) +
    (/\d/.test(newPassword) && /[^A-Za-z0-9]/.test(newPassword) ? 1 : 0);
  const strengthMeta = [
    { label: "Très faible", bar: "bg-red-500", text: "text-red-600" },
    { label: "Faible", bar: "bg-red-500", text: "text-red-600" },
    { label: "Moyen", bar: "bg-orange-500", text: "text-orange-600" },
    { label: "Bon", bar: "bg-emerald-400", text: "text-emerald-600" },
    { label: "Excellent", bar: "bg-emerald-500", text: "text-emerald-600" },
  ][strength];

  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const matches = confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-600 ring-1 ring-blue-200">
          <UserCircle size={28} />
        </div>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Mon Profil</h2>
          <p className="mt-1 text-sm font-medium text-slate-500">Gérez vos informations personnelles et votre sécurité.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
              {/* Carte 1 : Informations utilisateur */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {/* Bannière */}
          <div className="relative h-28 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500">
            <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute right-5 top-5 flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-sm">
              <User size={13} /> Informations personnelles
            </div>
          </div>

          <div className="px-6 pb-6">
            {/* ✅ CORRECTION ICI : Ajout de "relative z-10" et ajustement de la marge "-mt-12" */}
            <div className="relative z-10 -mt-12 flex items-end gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-3xl font-extrabold text-white shadow-xl ring-4 ring-white">
                {getInitials(session?.user?.name)}
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xl font-extrabold tracking-tight text-slate-900">
                {session?.user?.name || "Non défini"}
              </p>
              <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                isAdmin
                  ? "border-purple-200 bg-purple-50 text-purple-700"
                  : "border-blue-200 bg-blue-50 text-blue-700"
              }`}>
                {isAdmin ? <Shield size={12} /> : role ? <ShoppingCart size={12} /> : <ShieldCheck size={12} />}
                {roleLabel}
              </span>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="rounded-lg bg-white p-2 shadow-sm ring-1 ring-slate-100">
                  <Mail size={16} className="text-blue-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Adresse email</p>
                  <p className="truncate text-sm font-semibold text-slate-700">{session?.user?.email || "Non défini"}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="rounded-lg bg-white p-2 shadow-sm ring-1 ring-slate-100">
                  <ShieldCheck size={16} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Rôle</p>
                  <p className="text-sm font-semibold text-slate-700">{roleLabel}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Carte 2 : Sécurité */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-orange-400 to-rose-500" />

          <div className="flex items-center gap-3 border-b border-slate-100 px-6 pb-4 pt-7">
            <div className="rounded-xl bg-orange-50 p-2.5 ring-1 ring-orange-100">
              <KeyRound size={18} className="text-orange-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold leading-tight text-slate-800">Sécurité</h3>
              <p className="text-sm text-slate-500">Modifiez votre mot de passe.</p>
            </div>
          </div>

          <div className="p-6">
            <form onSubmit={handlePasswordChange} className="space-y-5">
              {message.text && (
                <div
                  role="status"
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-medium animate-in fade-in slide-in-from-top-1 duration-300 ${
                    message.type === "error"
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {message.type === "error"
                    ? <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
                  {message.text}
                </div>
              )}

              <PasswordField
                id="current-password"
                label="Mot de passe actuel"
                value={currentPassword}
                onChange={setCurrentPassword}
                placeholder="••••••••"
              />

              <PasswordField
                id="new-password"
                label="Nouveau mot de passe"
                value={newPassword}
                onChange={setNewPassword}
                placeholder="Min. 6 caractères"
                hint={
                  newPassword.length > 0 && (
                    <div className="mt-2.5">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= strength ? strengthMeta.bar : "bg-slate-200"}`}
                          />
                        ))}
                      </div>
                      <p className={`mt-1.5 text-[11px] font-bold ${strengthMeta.text}`}>
                        Robustesse : {strengthMeta.label}
                      </p>
                    </div>
                  )
                }
              />

              <PasswordField
                id="confirm-password"
                label="Confirmer le mot de passe"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="••••••••"
                hint={
                  (mismatch || matches) && (
                    <p className={`mt-2 flex items-center gap-1.5 text-[11px] font-bold ${mismatch ? "text-red-600" : "text-emerald-600"}`}>
                      {mismatch ? <AlertCircle size={13} /> : <CheckCircle2 size={13} />}
                      {mismatch ? "Les mots de passe ne correspondent pas" : "Les mots de passe correspondent"}
                    </p>
                  )
                }
              />

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-orange-500/30 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {isLoading ? (
                  <><Loader2 size={18} className="animate-spin" /> Mise à jour...</>
                ) : (
                  <><KeyRound size={16} /> Mettre à jour le mot de passe</>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}