"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from "recharts";

const AXIS_TICK = { fontSize: 12, fill: "#94a3b8", fontWeight: 500 };
const GRID_STROKE = "#e2e8f0";

const truncate = (s: string, n = 12) => typeof s === "string" && s.length > n ? `${s.slice(0, n)}…` : s;

function ChartTooltip({ active, payload, label, name, unit = "", dot = "#64748b", decimals = 0 }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const title = label ?? item.name;
  const value = typeof item.value === "number" ? item.value.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : item.value;
  const color = item.payload?.fill && !String(item.payload.fill).startsWith("url") ? item.payload.fill : dot;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-sm">
      {title && <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</p>}
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-sm text-slate-500">{name ?? item.name}</span>
        <span className="ml-2 text-sm font-bold tabular-nums text-slate-900">{value}{unit}</span>
      </div>
    </div>
  );
}

export function MissingQuantityChart({ data }: { data: any[] }) {
  return (
    <div className="mt-2 h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="gradMissing" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#f97316" stopOpacity={0.85} />
            </linearGradient>
            {/* ✅ EFFET 3D : Ombre portée pour les barres */}
            <filter id="shadowMissing" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#f97316" floodOpacity="0.3" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={GRID_STROKE} />
          <XAxis dataKey="name" tick={AXIS_TICK} tickFormatter={(v) => truncate(v, 10)} axisLine={false} tickLine={false} dy={8} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={48} />
          <Tooltip content={<ChartTooltip name="Manquant" unit=" unités" dot="#f97316" />} cursor={{ fill: "#fff7ed", radius: 8 }} />
          <Bar dataKey="manquante" fill="url(#gradMissing)" radius={[8, 8, 0, 0]} maxBarSize={44} animationDuration={900} filter="url(#shadowMissing)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RiskChart({ data }: { data: any[] }) {
  return (
    <div className="mt-2 h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="gradRisk" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f87171" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
             {/* ✅ EFFET 3D : Ombre portée pour les barres rouges */}
            <filter id="shadowRisk" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="4" dy="0" stdDeviation="4" floodColor="#dc2626" floodOpacity="0.3" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke={GRID_STROKE} />
          <XAxis type="number" unit="%" tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis dataKey="name" type="category" width={110} tick={{ ...AXIS_TICK, fill: "#334155", fontWeight: 600 }} tickFormatter={(v) => truncate(v, 14)} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip name="Risque IA" unit=" %" dot="#dc2626" decimals={2} />} cursor={{ fill: "#fef2f2", radius: 8 }} />
          <Bar dataKey="risque" fill="url(#gradRisk)" radius={[0, 8, 8, 0]} maxBarSize={22} animationDuration={900} filter="url(#shadowRisk)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AlertsPieChart({ data }: { data: any[] }) {
  const COLORS = ["#ef4444", "#f97316", "#eab308"];
  const total = data.reduce((sum, d) => sum + (d.value || 0), 0);

  return (
    <div className="relative mt-2 h-[300px] w-full">
      <div className="pointer-events-none absolute inset-x-0 top-[calc(50%-28px)] flex -translate-y-1/2 flex-col items-center">
        <span className="text-4xl font-extrabold tabular-nums tracking-tight text-slate-800 drop-shadow-sm">{total}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Alertes actives</span>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
           <defs>
             {/* ✅ EFFET 3D : Ombre sur le camembert */}
            <filter id="shadowPie" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity="0.15" />
            </filter>
          </defs>
          <Pie data={data} cx="50%" cy="46%" innerRadius={78} outerRadius={108} paddingAngle={4} cornerRadius={8} dataKey="value" stroke="none" animationDuration={900} filter="url(#shadowPie)">
            {data.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
          </Pie>
          <Tooltip content={<ChartTooltip name="Alertes" />} />
          <Legend verticalAlign="bottom" height={40} iconType="circle" iconSize={9} formatter={(value: string, entry: any) => (
              <span className="ml-1 mr-3 text-sm font-medium text-slate-600">
                {value} <span className="font-bold tabular-nums text-slate-900">{entry?.payload?.value}</span>
              </span>
          )} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TimelineChart({ data }: { data: any[] }) {
  return (
    <div className="mt-2 h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="gradTimeline" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
             {/* ✅ EFFET 3D : Ombre sur la courbe */}
             <filter id="shadowLine" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#3b82f6" floodOpacity="0.3" />
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={GRID_STROKE} />
          <XAxis dataKey="mois" tick={AXIS_TICK} axisLine={false} tickLine={false} dy={8} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={48} allowDecimals={false} />
          <Tooltip content={<ChartTooltip name="Réceptions" dot="#3b82f6" />} cursor={{ stroke: "#93c5fd", strokeWidth: 1.5, strokeDasharray: "4 4" }} />
          <Area type="monotone" dataKey="receptions" stroke="#3b82f6" strokeWidth={3} fill="url(#gradTimeline)" dot={{ r: 4, fill: "#fff", stroke: "#3b82f6", strokeWidth: 2.5 }} activeDot={{ r: 7, fill: "#3b82f6", stroke: "#fff", strokeWidth: 3 }} animationDuration={1000} filter="url(#shadowLine)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}