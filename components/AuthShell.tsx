"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Boxes, ShieldCheck, BarChart3, BellRing, Loader2, Eye, EyeOff,
  AlertCircle, CheckCircle2, ArrowRight,
} from "lucide-react";

/* ================================================================== */
/*  1. LA COQUE PRINCIPALE (Panneau de gauche + Zone de droite)       */
/* ================================================================== */
const FEATURES = [
  { icon: ShieldCheck, title: "Risques anticipés par l'IA", text: "Repérez les fournisseurs susceptibles de provoquer des retours." },
  { icon: BarChart3, title: "Scores de confiance", text: "Comparez la performance de vos fournisseurs en un coup d'œil." },
  { icon: BellRing, title: "Alertes en temps réel", text: "Soyez prévenu dès qu'une livraison ou un risque dérape." },
];

export default function AuthShell({
  icon: Icon, title, subtitle, children, footer,
}: {
  icon: React.ElementType;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      {/* Panneau de marque (écrans larges) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 shadow-lg shadow-blue-500/30">
            <Boxes size={24} />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">SmartSupplier</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Pilotez la performance de vos fournisseurs.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Une plateforme qui analyse vos réceptions et vos retours pour vous aider à choisir les bons partenaires.
          </p>

          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: FIcon, title: ft, text }) => (
              <li key={ft} className="flex items-start gap-4">
                <div className="rounded-xl bg-white/10 p-2.5 ring-1 ring-white/15 backdrop-blur-sm">
                  <FIcon size={20} className="text-blue-300" />
                </div>
                <div>
                  <p className="font-bold">{ft}</p>
                  <p className="text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs font-medium text-slate-500">© {new Date().getFullYear()} SmartSupplier. Tous droits réservés.</p>
      </aside>

      {/* Zone formulaire */}
      <main className="flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          {/* Logo mobile */}
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 shadow-lg shadow-blue-500/30">
              <Boxes size={22} className="text-white" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">SmartSupplier</span>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

            <div className="mb-7 mt-1">
              <div className="mb-4 inline-flex rounded-xl bg-blue-50 p-3 ring-1 ring-blue-100">
                <Icon size={24} className="text-blue-600" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{title}</h1>
              {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{subtitle}</p>}
            </div>

            {children}
          </div>

          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

/* ================================================================== */
/*  2. CHAMP DE FORMULAIRE (avec bouton œil pour les mots de passe)   */
/* ================================================================== */
export function AuthField({
  id, label, type = "text", value, onChange, placeholder, icon: Icon, minLength, autoComplete, labelRight, hint,
}: {
  id: string;
  label: string;
  type?: "text" | "email" | "password";
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  icon: React.ElementType;
  minLength?: number;
  autoComplete?: string;
  labelRight?: React.ReactNode;
  hint?: React.ReactNode;
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-bold text-slate-700">{label}</label>
        {labelRight}
      </div>
      <div className="relative">
        <Icon size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          className={`w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 text-sm text-slate-800 shadow-sm transition-all placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 ${isPassword ? "pr-12" : "pr-4"}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {hint}
    </div>
  );
}

/* ================================================================== */
/*  3. INDICATEUR DE FORCE DU MOT DE PASSE                            */
/* ================================================================== */
export function PasswordStrength({ value }: { value: string }) {
  if (!value) return null;
  const strength =
    (value.length >= 6 ? 1 : 0) +
    (value.length >= 10 ? 1 : 0) +
    (/[A-Z]/.test(value) && /[a-z]/.test(value) ? 1 : 0) +
    (/\d/.test(value) && /[^A-Za-z0-9]/.test(value) ? 1 : 0);
  const meta = [
    { label: "Très faible", bar: "bg-red-500", text: "text-red-600" },
    { label: "Faible", bar: "bg-red-500", text: "text-red-600" },
    { label: "Moyen", bar: "bg-orange-500", text: "text-orange-600" },
    { label: "Bon", bar: "bg-emerald-400", text: "text-emerald-600" },
    { label: "Excellent", bar: "bg-emerald-500", text: "text-emerald-600" },
  ][strength];
  return (
    <div className="mt-2.5">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= strength ? meta.bar : "bg-slate-200"}`} />
        ))}
      </div>
      <p className={`mt-1.5 text-[11px] font-bold ${meta.text}`}>Robustesse : {meta.label}</p>
    </div>
  );
}

/* ================================================================== */
/*  4. MESSAGES D'ALERTE (Erreur / Succès)                            */
/* ================================================================== */
export function AuthAlert({ type, children }: { type: "error" | "success"; children: React.ReactNode }) {
  const error = type === "error";
  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm font-medium animate-in fade-in slide-in-from-top-1 duration-300 ${
        error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {error ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

/* ================================================================== */
/*  5. BOUTON DE SOUMISSION (avec animation de chargement)            */
/* ================================================================== */
export function AuthSubmit({ loading, loadingText, children }: { loading: boolean; loadingText: string; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/30 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {loading ? <><Loader2 size={18} className="animate-spin" /> {loadingText}</> : <>{children} <ArrowRight size={16} /></>}
    </button>
  );
}

/* ================================================================== */
/*  6. ÉCRAN DE RÉSULTAT (Succès ou Erreur fatale)                    */
/* ================================================================== */
export function AuthResult({
  tone, title, text, href, actionLabel,
}: {
  tone: "success" | "error";
  title: string;
  text: string;
  href: string;
  actionLabel: string;
}) {
  const ok = tone === "success";
  return (
    <div className="py-2 text-center">
      <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ring-8 ${ok ? "bg-emerald-50 text-emerald-500 ring-emerald-50/60" : "bg-red-50 text-red-500 ring-red-50/60"}`}>
        {ok ? <CheckCircle2 size={34} /> : <AlertCircle size={34} />}
      </div>
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{text}</p>
      <Link
        href={href}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg"
      >
        {actionLabel} <ArrowRight size={16} />
      </Link>
    </div>
  );
}

/* ================================================================== */
/*  7. ÉCRAN DE CHARGEMENT (Fallback de Suspense)                     */
/* ================================================================== */
export function AuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
      <Loader2 size={20} className="mr-2 animate-spin text-blue-500" /> Chargement...
    </div>
  );
}