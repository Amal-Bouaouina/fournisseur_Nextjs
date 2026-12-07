import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  HeadingLevel, AlignmentType, ImageRun, ShadingType, BorderStyle, Header, Footer,
  PageNumber, LevelFormat, VerticalAlign, TableLayoutType, HeightRule, PageBreak,
  Tab, TabStopType,
} from "docx";

/* ================================================================== */
/*  Constantes de design                                              */
/* ================================================================== */

// Seuils : à garder alignés avec l'application (dashboard, fournisseurs, alertes)
export const RISK_HIGH = 5;
export const RISK_CRITICAL = 8;

const C = {
  primary: "1D4ED8",
  primaryDark: "1E3A8A",
  ink: "0F172A",
  slate: "475569",
  muted: "94A3B8",
  line: "E2E8F0",
  soft: "F1F5F9",
  softer: "F8FAFC",
  red: "B91C1C",
  redBg: "FEE2E2",
  orange: "C2410C",
  orangeBg: "FFEDD5",
  green: "15803D",
  greenBg: "DCFCE7",
  white: "FFFFFF",
};

const FONT = "Calibri";
const NBSP = "\u00A0";

// A4, marges 2 cm : largeur utile = 11906 - 2 * 1134 = 9638 DXA
const PAGE_W = 11906;
const MARGIN = 1134;
export const CONTENT_W = PAGE_W - 2 * MARGIN;

/* ================================================================== */
/*  Formatage                                                         */
/* ================================================================== */

type Num = number | null | undefined;
const isNum = (v: Num): v is number => typeof v === "number" && Number.isFinite(v);

export const num = (v: Num, d = 2) =>
  isNum(v) ? v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—";
export const pct = (v: Num, d = 2) => (isNum(v) ? `${num(v, d)}${NBSP}%` : "—");
export const dateFr = (d: Date | string) => new Date(d).toLocaleDateString("fr-FR");

export type Tone = { fg: string; bg: string; label: string };

export function riskTone(p: Num): Tone {
  if (!isNum(p)) return { fg: C.slate, bg: C.soft, label: "Non calculé" };
  if (p >= RISK_CRITICAL) return { fg: C.red, bg: C.redBg, label: "Critique" };
  if (p >= RISK_HIGH) return { fg: C.orange, bg: C.orangeBg, label: "Élevé" };
  return { fg: C.green, bg: C.greenBg, label: "Faible" };
}

function scoreTone(s: Num): Tone {
  if (!isNum(s)) return { fg: C.slate, bg: C.soft, label: "N/A" };
  if (s >= 80) return { fg: C.green, bg: C.greenBg, label: "Bon" };
  if (s >= 60) return { fg: C.orange, bg: C.orangeBg, label: "Moyen" };
  return { fg: C.red, bg: C.redBg, label: "Faible" };
}

function severityTone(sev: string): Tone {
  if (sev === "CRITIQUE") return { fg: C.red, bg: C.redBg, label: "Critique" };
  if (sev === "HAUTE") return { fg: C.orange, bg: C.orangeBg, label: "Haute" };
  return { fg: "A16207", bg: "FEF9C3", label: "Moyenne" };
}

const TYPE_LABEL: Record<string, string> = {
  RISQUE: "Risque de retour",
  QUANTITE: "Quantité manquante",
};

/* ================================================================== */
/*  Briques de base                                                   */
/* ================================================================== */

type RunOpts = { bold?: boolean; color?: string; size?: number; italics?: boolean; allCaps?: boolean; characterSpacing?: number };
const t = (text: string, o: RunOpts = {}) => new TextRun({ text, font: FONT, ...o });

const badge = (text: string, tone: Tone) =>
  new TextRun({
    text: `${NBSP}${text}${NBSP}`,
    font: FONT,
    bold: true,
    size: 18,
    color: tone.fg,
    shading: { type: ShadingType.CLEAR, fill: tone.bg, color: "auto" },
  });

type Block = Paragraph | Table;
type CellContent = string | TextRun[];

const para = (children: TextRun[] | string, o: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; before?: number; after?: number; keepNext?: boolean } = {}) =>
  new Paragraph({
    alignment: o.align,
    keepNext: o.keepNext,
    spacing: { before: o.before ?? 0, after: o.after ?? 120 },
    children: typeof children === "string" ? [t(children)] : children,
  });

const spacer = (after = 160) => new Paragraph({ spacing: { before: 0, after }, children: [] });

const h1 = (text: string) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t(text)] });
const h2 = (text: string) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(text)] });

const bullet = (children: TextRun[]) =>
  new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { before: 0, after: 80 },
    children,
  });

const note = (text: string) =>
  para([t(text, { italics: true, color: C.slate, size: 18 })], { before: 80, after: 160 });

const line = (color = C.line, size = 4) => ({ style: BorderStyle.SINGLE, size, color });
const NONE = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE };

function cell(
  children: Paragraph[],
  width: number,
  o: { fill?: string; borders?: any; top?: boolean; margins?: { top: number; bottom: number; left: number; right: number } } = {}
) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: o.top ? VerticalAlign.TOP : VerticalAlign.CENTER,
    margins: o.margins ?? { top: 90, bottom: 90, left: 120, right: 120 },
    borders: o.borders,
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
    children,
  });
}

/* ------------------------------------------------------------------ */
/*  Tableau de données : en-tête sombre, lignes alternées             */
/* ------------------------------------------------------------------ */
type Col = { header: string; width: number; align?: "left" | "right" | "center" };

const alignOf = (a?: "left" | "right" | "center") =>
  a === "right" ? AlignmentType.RIGHT : a === "center" ? AlignmentType.CENTER : AlignmentType.LEFT;

function dataTable(cols: Col[], rows: CellContent[][]): Table {
  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: cols.map((c) =>
      cell(
        [new Paragraph({ alignment: alignOf(c.align), children: [t(c.header, { bold: true, color: C.white, size: 18 })] })],
        c.width,
        { fill: C.primaryDark }
      )
    ),
  });

  const body = rows.map(
    (r, i) =>
      new TableRow({
        cantSplit: true,
        children: r.map((content, j) =>
          cell(
            [
              new Paragraph({
                alignment: alignOf(cols[j].align),
                children: typeof content === "string" ? [t(content, { size: 20 })] : content,
              }),
            ],
            cols[j].width,
            { fill: i % 2 === 1 ? C.softer : undefined }
          )
        ),
      })
  );

  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: cols.map((c) => c.width),
    layout: TableLayoutType.FIXED,
    borders: { top: NONE, left: NONE, right: NONE, bottom: line(), insideHorizontal: line(C.line, 2), insideVertical: NONE },
    rows: [header, ...body],
  });
}

/* ------------------------------------------------------------------ */
/*  Ligne d'indicateurs (KPI)                                         */
/* ------------------------------------------------------------------ */
type Kpi = { label: string; value: string; hint?: string; tone?: Tone };

function kpiRow(kpis: Kpi[]): Table {
  const base = Math.floor(CONTENT_W / kpis.length);
  const widths = kpis.map((_, i) => (i === kpis.length - 1 ? CONTENT_W - base * (kpis.length - 1) : base));
  const gap = { style: BorderStyle.SINGLE, size: 24, color: C.white };

  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    layout: TableLayoutType.FIXED,
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: kpis.map((k, i) => {
          const accent = k.tone?.fg ?? C.primary;
          const kids: Paragraph[] = [
            new Paragraph({
              spacing: { before: 0, after: 40 },
              children: [t(k.label.toUpperCase(), { size: 15, bold: true, color: C.slate, characterSpacing: 10 })],
            }),
            new Paragraph({
              spacing: { before: 0, after: k.hint ? 30 : 0 },
              children: [t(k.value, { size: 38, bold: true, color: accent })],
            }),
          ];
          if (k.hint) {
            kids.push(new Paragraph({ spacing: { before: 0, after: 0 }, children: [t(k.hint, { size: 16, color: C.muted })] }));
          }
          return cell(kids, widths[i], {
            fill: C.soft,
            top: true,
            margins: { top: 140, bottom: 140, left: 180, right: 140 },
            borders: { top: line(accent, 24), bottom: NONE, left: gap, right: gap },
          });
        }),
      }),
    ],
  });
}

/* ------------------------------------------------------------------ */
/*  Encadré de synthèse / recommandation                              */
/* ------------------------------------------------------------------ */
function callout(title: string, lines: TextRun[][], tone: Tone): Table {
  const kids: Paragraph[] = [
    new Paragraph({ spacing: { before: 0, after: 80 }, children: [t(title, { bold: true, size: 24, color: tone.fg })] }),
    ...lines.map((l, i) => new Paragraph({ spacing: { before: 0, after: i === lines.length - 1 ? 0 : 80 }, children: l })),
  ];
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    layout: TableLayoutType.FIXED,
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          cell(kids, CONTENT_W, {
            fill: tone.bg,
            margins: { top: 180, bottom: 180, left: 260, right: 240 },
            borders: { top: NONE, bottom: NONE, right: NONE, left: { style: BorderStyle.SINGLE, size: 36, color: tone.fg } },
          }),
        ],
      }),
    ],
  });
}

/* ------------------------------------------------------------------ */
/*  Page de garde                                                     */
/* ------------------------------------------------------------------ */
function coverPage(title: string, subtitle: string, meta: [string, string][]): Block[] {
  const band = new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    layout: TableLayoutType.FIXED,
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
    rows: [
      new TableRow({
        height: { value: 4200, rule: HeightRule.ATLEAST },
        children: [
          cell(
            [
              new Paragraph({
                spacing: { before: 0, after: 300 },
                children: [t("SMARTSUPPLIER  ·  ANALYSE FOURNISSEURS", { size: 20, bold: true, color: "BFDBFE", characterSpacing: 30 })],
              }),
              new Paragraph({ spacing: { before: 0, after: 200 }, children: [t(title, { size: 64, bold: true, color: C.white })] }),
              new Paragraph({ spacing: { before: 0, after: 0 }, children: [t(subtitle, { size: 28, color: "DBEAFE" })] }),
            ],
            CONTENT_W,
            { fill: C.primaryDark, margins: { top: 700, bottom: 700, left: 600, right: 600 }, borders: NO_BORDERS }
          ),
        ],
      }),
    ],
  });

  const kw = 2800;
  const metaTable = new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [kw, CONTENT_W - kw],
    layout: TableLayoutType.FIXED,
    borders: { top: NONE, left: NONE, right: NONE, bottom: line(), insideHorizontal: line(), insideVertical: NONE },
    rows: meta.map(
      ([k, v]) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell([new Paragraph({ children: [t(k.toUpperCase(), { size: 17, bold: true, color: C.slate, characterSpacing: 10 })] })], kw, {
              margins: { top: 140, bottom: 140, left: 60, right: 120 },
            }),
            cell([new Paragraph({ children: [t(v, { size: 22, bold: true, color: C.ink })] })], CONTENT_W - kw, {
              margins: { top: 140, bottom: 140, left: 120, right: 60 },
            }),
          ],
        })
    ),
  });

  return [
    band,
    spacer(600),
    metaTable,
    spacer(900),
    para([t("Document confidentiel, destiné à un usage interne. Les risques sont estimés par le modèle d'intelligence artificielle de SmartSupplier à partir de l'historique des réceptions et des retours.", { italics: true, color: C.muted, size: 18 })]),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

/* ================================================================== */
/*  Graphiques (QuickChart, Chart.js v3)                              */
/* ================================================================== */

export async function chartImage(chart: any, width = 700, height = 350): Promise<Buffer | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch("https://quickchart.io/chart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: "3", backgroundColor: "white", width, height, format: "png", devicePixelRatio: 2, chart }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (error) {
    console.error("Erreur génération image QuickChart:", error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function chartBlock(img: Buffer | null, caption: string): Block[] {
  if (!img) {
    return [para([t("Graphique indisponible pour le moment (service de génération injoignable).", { italics: true, color: C.slate })], { align: AlignmentType.CENTER })];
  }
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 80, after: 60 },
      children: [new ImageRun({ type: "png", data: img, transformation: { width: 600, height: 300 } })],
    }),
    para([t(caption, { italics: true, color: C.slate, size: 18 })], { align: AlignmentType.CENTER, after: 200 }),
  ];
}

const chartTitle = (text: string) => ({ display: true, text, font: { size: 16, weight: "bold" }, color: "#0f172a", padding: { bottom: 12 } });

/* ================================================================== */
/*  Rendu du document                                                 */
/* ================================================================== */

export type ReportContent = {
  title: string;
  subtitle: string;
  meta: [string, string][];
  body: Block[];
};

export async function renderDocx(content: ReportContent): Promise<Buffer> {
  const today = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

  const header = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.line, space: 4 } },
        children: [t("SmartSupplier", { bold: true, color: C.primary, size: 18 }), t(`  ·  ${content.title}`, { color: C.muted, size: 18 })],
      }),
    ],
  });

  const footer = new Footer({
    children: [
      new Paragraph({
        tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
        border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.line, space: 4 } },
        children: [
          new TextRun({ font: FONT, size: 17, color: C.muted, children: [`Généré le ${today}`, new Tab(), "Page "] }),
          new TextRun({ font: FONT, size: 17, color: C.muted, children: [PageNumber.CURRENT] }),
          new TextRun({ font: FONT, size: 17, color: C.muted, children: [" sur "] }),
          new TextRun({ font: FONT, size: 17, color: C.muted, children: [PageNumber.TOTAL_PAGES] }),
        ],
      }),
    ],
  });

  const empty = (cls: typeof Header | typeof Footer) => new (cls as any)({ children: [new Paragraph({ children: [] })] });

  const doc = new Document({
    creator: "SmartSupplier",
    title: content.title,
    description: content.subtitle,
    styles: {
      default: {
        document: { run: { font: FONT, size: 22, color: C.ink } },
        heading1: {
          run: { font: FONT, size: 34, bold: true, color: C.primaryDark },
          paragraph: {
            spacing: { before: 360, after: 160 },
            keepNext: true,
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.line, space: 4 } },
          },
        },
        heading2: {
          run: { font: FONT, size: 26, bold: true, color: C.primary },
          paragraph: { spacing: { before: 280, after: 120 }, keepNext: true },
        },
        heading3: {
          run: { font: FONT, size: 23, bold: true, color: C.ink },
          paragraph: { spacing: { before: 200, after: 100 }, keepNext: true },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }],
        },
      ],
    },
    sections: [
      {
        properties: {
          titlePage: true,
          page: {
            size: { width: PAGE_W, height: 16838 },
            margin: { top: 1300, bottom: 1200, left: MARGIN, right: MARGIN, header: 567, footer: 567 },
          },
        },
        headers: { default: header, first: empty(Header) },
        footers: { default: footer, first: empty(Footer) },
        children: [...coverPage(content.title, content.subtitle, content.meta), ...content.body],
      },
    ],
  });

  return Packer.toBuffer(doc);
}

/* ================================================================== */
/*  Données d'entrée (volontairement souples, indépendantes de Prisma) */
/* ================================================================== */

type AlertRow = { severity: string; type: string; message: string; isRead: boolean; createdAt: Date };

export type GeneralData = {
  suppliers: Array<{
    id: string;
    name: string;
    scoreGlobal: number | null;
    iaTauxRetour: number | null;
    iaTauxReception: number | null;
    qteManquante: number | null;
    alerts: AlertRow[];
  }>;
  totalReceptions: number;
  qteCommandee: number;
  qteRecue: number;
  totalRetours: number;
};

export type SupplierData = {
  name: string;
  type: string | null;
  scoreGlobal: number | null;
  iaTauxRetour: number | null;
  iaTauxManquant: number | null;
  iaDelaiMoyen: number | null;
  receptions: Array<{ dateCreation: Date; receptionNum: string | null; codeArticle: string; qteCommandee: number; qteRecue: number; cout: number; devise: string | null; riskIA: number | null }>;
  returns: Array<{ dateRetour: Date; codeArticle: string; ordre: string | null; quantiteRetournee: number; coutRevient: number }>;
  alerts: AlertRow[];
};

export type ArticleData = {
  codeArticle: string;
  receptions: Array<{ qteCommandee: number; qteRecue: number; cout: number; supplier: { id: string; name: string; iaTauxRetour: number | null } | null }>;
};

const sevRank = (s: string) => (s === "CRITIQUE" ? 0 : s === "HAUTE" ? 1 : 2);

/* ================================================================== */
/*  RAPPORT GÉNÉRAL                                                   */
/* ================================================================== */

export async function buildGeneralReport(d: GeneralData): Promise<ReportContent> {
  const { suppliers } = d;
  const n = suppliers.length;

  const scored = suppliers.filter((s) => isNum(s.scoreGlobal));
  const avgScore = scored.length ? scored.reduce((a, s) => a + (s.scoreGlobal as number), 0) / scored.length : null;

  const byRisk = suppliers.filter((s) => isNum(s.iaTauxRetour)).sort((a, b) => (b.iaTauxRetour as number) - (a.iaTauxRetour as number));
  const risky = byRisk.filter((s) => (s.iaTauxRetour as number) >= RISK_HIGH);
  const critical = risky.filter((s) => (s.iaTauxRetour as number) >= RISK_CRITICAL);
  const bestScore = [...scored].sort((a, b) => (b.scoreGlobal as number) - (a.scoreGlobal as number))[0];

  const unread = suppliers
    .flatMap((s) => s.alerts.filter((a) => !a.isRead).map((a) => ({ ...a, supplierName: s.name })))
    .sort((a, b) => sevRank(a.severity) - sevRank(b.severity) || b.createdAt.getTime() - a.createdAt.getTime());

  const tauxRecepGlobal = d.qteCommandee > 0 ? (d.qteRecue / d.qteCommandee) * 100 : null;
  const manquantes = Math.max(d.qteCommandee - d.qteRecue, 0);

  const overallTone: Tone = critical.length > 0 ? riskTone(RISK_CRITICAL) : risky.length > 0 ? riskTone(RISK_HIGH) : riskTone(0);

  /* --- Synthèse --- */
  const synth: TextRun[][] = [
    [
      t(`Sur `), t(`${n} fournisseur${n > 1 ? "s" : ""}`, { bold: true }), t(` analysé${n > 1 ? "s" : ""}, le score de confiance moyen est de `),
      t(`${num(avgScore, 1)} / 100`, { bold: true }), t("."),
    ],
    [
      t(risky.length === 0 ? "Aucun fournisseur ne dépasse le seuil de risque élevé." : `${risky.length} fournisseur${risky.length > 1 ? "s dépassent" : " dépasse"} le seuil de risque élevé (≥ ${RISK_HIGH} %), dont `),
      ...(risky.length === 0 ? [] : [t(`${critical.length} en niveau critique`, { bold: true }), t(` (≥ ${RISK_CRITICAL} %).`)]),
    ],
  ];
  if (bestScore) synth.push([t("Meilleur score : "), t(bestScore.name, { bold: true }), t(` (${num(bestScore.scoreGlobal, 1)} / 100).`)]);
  if (byRisk[0]) synth.push([t("Risque IA le plus élevé : "), t(byRisk[0].name, { bold: true }), t(` (${pct(byRisk[0].iaTauxRetour)}).`)]);

  const body: Block[] = [
    h1("Résumé exécutif"),
    kpiRow([
      { label: "Fournisseurs", value: String(n), hint: "analysés" },
      { label: "Score moyen", value: avgScore == null ? "—" : num(avgScore, 1), hint: "sur 100", tone: scoreTone(avgScore) },
      { label: "Risque élevé", value: String(risky.length), hint: `seuil ≥ ${RISK_HIGH} %`, tone: risky.length ? riskTone(RISK_HIGH) : riskTone(0) },
      { label: "Alertes non lues", value: String(unread.length), tone: unread.length ? riskTone(RISK_HIGH) : riskTone(0) },
    ]),
    spacer(100),
    kpiRow([
      { label: "Réceptions", value: d.totalReceptions.toLocaleString("fr-FR") },
      { label: "Taux de réception", value: pct(tauxRecepGlobal, 1), hint: "global", tone: tauxRecepGlobal != null && tauxRecepGlobal < 100 ? riskTone(RISK_HIGH) : riskTone(0) },
      { label: "Qté manquante", value: manquantes.toLocaleString("fr-FR"), hint: `sur ${d.qteCommandee.toLocaleString("fr-FR")} commandées`, tone: manquantes > 0 ? riskTone(RISK_HIGH) : riskTone(0) },
      { label: "Retours", value: d.totalRetours.toLocaleString("fr-FR"), hint: "enregistrés" },
    ]),
    spacer(200),
    callout("Synthèse", synth, overallTone),
  ];

  /* --- Classement --- */
  const LIMIT = 30;
  const ranked = [...suppliers].sort((a, b) => (b.scoreGlobal ?? -1) - (a.scoreGlobal ?? -1));
  body.push(
    h1("Classement général"),
    dataTable(
      [
        { header: "#", width: 500, align: "center" },
        { header: "Fournisseur", width: 2900 },
        { header: "Score", width: 1100, align: "center" },
        { header: "Réception", width: 1300, align: "right" },
        { header: "Risque IA", width: 1500, align: "center" },
        { header: "Manquant", width: 1200, align: "right" },
        { header: "Alertes", width: 1138, align: "center" },
      ],
      ranked.slice(0, LIMIT).map((s, i) => [
        String(i + 1),
        [t(s.name, { bold: true, size: 20 })],
        [badge(isNum(s.scoreGlobal) ? num(s.scoreGlobal, 1) : "N/A", scoreTone(s.scoreGlobal))],
        pct(s.iaTauxReception, 1),
        [badge(isNum(s.iaTauxRetour) ? pct(s.iaTauxRetour) : "N/A", riskTone(s.iaTauxRetour))],
        isNum(s.qteManquante) ? num(s.qteManquante, 0) : "—",
        String(s.alerts.filter((a) => !a.isRead).length),
      ])
    )
  );
  if (n > LIMIT) body.push(note(`Les ${LIMIT} premiers fournisseurs sur ${n} sont affichés, classés par score de confiance décroissant.`));
  else body.push(spacer(100));

  /* --- Graphique --- */
  const top = byRisk.slice(0, 8);
  if (top.length > 0) {
    const img = await chartImage({
      type: "bar",
      data: {
        labels: top.map((s) => s.name),
        datasets: [
          {
            label: "Risque IA (%)",
            data: top.map((s) => Number((s.iaTauxRetour as number).toFixed(2))),
            backgroundColor: top.map((s) => ((s.iaTauxRetour as number) >= RISK_CRITICAL ? "#dc2626" : (s.iaTauxRetour as number) >= RISK_HIGH ? "#f97316" : "#22c55e")),
            borderRadius: 6,
          },
        ],
      },
      options: {
        indexAxis: "y",
        plugins: { legend: { display: false }, title: chartTitle("Fournisseurs au risque de retour le plus élevé"), datalabels: { anchor: "end", align: "end", color: "#334155", font: { weight: "bold", size: 11 } } },
        scales: { x: { beginAtZero: true, title: { display: true, text: "Risque IA (%)" }, grid: { color: "#e2e8f0" } }, y: { grid: { display: false } } },
      },
    });
    body.push(...chartBlock(img, "Rouge : critique (≥ 8 %) · Orange : élevé (≥ 5 %) · Vert : faible"));
  }

  /* --- Points d'attention --- */
  body.push(h1("Points d'attention"));
  if (risky.length === 0) {
    body.push(para("Aucun fournisseur ne dépasse le seuil de risque élevé. La situation est globalement maîtrisée."));
  } else {
    body.push(para(`Les fournisseurs suivants présentent un risque de retour supérieur ou égal à ${RISK_HIGH} % :`, { keepNext: true }));
    risky.slice(0, 8).forEach((s) => {
      const tone = riskTone(s.iaTauxRetour);
      body.push(
        bullet([t(s.name, { bold: true }), t(" : risque "), badge(pct(s.iaTauxRetour), tone), t(`  ·  score ${num(s.scoreGlobal, 1)} / 100`, { color: C.slate })])
      );
    });
    if (risky.length > 8) body.push(note(`… et ${risky.length - 8} autre(s) fournisseur(s) au-dessus du seuil.`));
  }

  /* --- Alertes --- */
  body.push(h1("Alertes actives"));
  if (unread.length === 0) {
    body.push(para("Aucune alerte non lue. Tout est à jour."));
  } else {
    const AL = 15;
    body.push(
      dataTable(
        [
          { header: "Fournisseur", width: 2000 },
          { header: "Gravité", width: 1200, align: "center" },
          { header: "Type", width: 2000 },
          { header: "Message", width: 4438 },
        ],
        unread.slice(0, AL).map((a) => [
          [t(a.supplierName, { bold: true, size: 20 })],
          [badge(severityTone(a.severity).label, severityTone(a.severity))],
          TYPE_LABEL[a.type] ?? a.type,
          a.message,
        ])
      )
    );
    body.push(unread.length > AL ? note(`Les ${AL} alertes les plus graves sur ${unread.length} sont affichées.`) : spacer(100));
  }

  /* --- Recommandations --- */
  body.push(h1("Recommandations"));
  const reco: TextRun[][] = [];
  critical.slice(0, 3).forEach((s) =>
    reco.push([t("Audit qualité : ", { bold: true }), t(`mettre ${s.name} sous surveillance renforcée (risque critique de ${pct(s.iaTauxRetour)}) et contrôler ses prochaines livraisons à la réception.`)])
  );
  const lowRecep = suppliers.filter((s) => isNum(s.iaTauxReception) && (s.iaTauxReception as number) < 90).sort((a, b) => (a.iaTauxReception as number) - (b.iaTauxReception as number));
  lowRecep.slice(0, 3).forEach((s) =>
    reco.push([t("Livraisons incomplètes : ", { bold: true }), t(`relancer ${s.name} (taux de réception de ${pct(s.iaTauxReception, 1)}) pour combler les quantités manquantes.`)])
  );
  if (bestScore && !critical.find((s) => s.id === bestScore.id)) {
    reco.push([t("Fournisseur de référence : ", { bold: true }), t(`privilégier ${bestScore.name} (score ${num(bestScore.scoreGlobal, 1)} / 100) pour les nouvelles commandes.`)]);
  }
  if (reco.length === 0) reco.push([t("Aucune action urgente identifiée. Poursuivre le suivi régulier des indicateurs.")]);
  body.push(...reco.map((r) => bullet(r)));
  body.push(note(`Recommandations générées automatiquement à partir des indicateurs. Seuils de risque : faible < ${RISK_HIGH} %, élevé de ${RISK_HIGH} à ${RISK_CRITICAL} %, critique ≥ ${RISK_CRITICAL} %.`));

  return {
    title: "Rapport Global des Fournisseurs",
    subtitle: "Performance, risques et recommandations",
    meta: [
      ["Type de rapport", "Rapport global"],
      ["Périmètre", `${n} fournisseur${n > 1 ? "s" : ""}`],
      ["Généré le", new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })],
    ],
    body,
  };
}

/* ================================================================== */
/*  RAPPORT FOURNISSEUR                                               */
/* ================================================================== */

export async function buildSupplierReport(s: SupplierData): Promise<ReportContent> {
  const recs = s.receptions; // supposé trié du plus récent au plus ancien
  const qteCmd = recs.reduce((a, r) => a + r.qteCommandee, 0);
  const qteRecue = recs.reduce((a, r) => a + r.qteRecue, 0);
  const manquante = Math.max(qteCmd - qteRecue, 0);
  const tauxRecep = qteCmd > 0 ? (qteRecue / qteCmd) * 100 : null;
  const qteRetournee = s.returns.reduce((a, r) => a + r.quantiteRetournee, 0);
  const unread = s.alerts.filter((a) => !a.isRead).sort((a, b) => sevRank(a.severity) - sevRank(b.severity) || b.createdAt.getTime() - a.createdAt.getTime());

  const dates = recs.map((r) => new Date(r.dateCreation).getTime());
  const periode = dates.length ? `${dateFr(new Date(Math.min(...dates)))} → ${dateFr(new Date(Math.max(...dates)))}` : "—";

  const rTone = riskTone(s.iaTauxRetour);

  /* --- Lecture de l'analyse --- */
  const analysis: TextRun[][] = [];
  if (!isNum(s.iaTauxRetour)) {
    analysis.push([t("Le risque de retour n'a pas encore été calculé pour ce fournisseur.")]);
  } else if (s.iaTauxRetour >= RISK_CRITICAL) {
    analysis.push([t("Risque de retour critique ", { bold: true }), t(`(${pct(s.iaTauxRetour)}). Un audit qualité et un contrôle renforcé des prochaines livraisons sont recommandés.`)]);
  } else if (s.iaTauxRetour >= RISK_HIGH) {
    analysis.push([t("Risque de retour élevé ", { bold: true }), t(`(${pct(s.iaTauxRetour)}). Surveiller de près les prochaines réceptions et échanger avec le fournisseur.`)]);
  } else {
    analysis.push([t("Risque de retour maîtrisé ", { bold: true }), t(`(${pct(s.iaTauxRetour)}), en dessous du seuil de ${RISK_HIGH} %.`)]);
  }
  if (isNum(tauxRecep) && tauxRecep < 95) {
    analysis.push([t(`Le taux de réception est de ${pct(tauxRecep, 1)} : `), t(`${manquante.toLocaleString("fr-FR")} unité${manquante > 1 ? "s" : ""} non reçue${manquante > 1 ? "s" : ""} sur ${qteCmd.toLocaleString("fr-FR")} commandées.`, { bold: true })]);
  } else if (isNum(tauxRecep)) {
    analysis.push([t(`Les livraisons sont globalement complètes (taux de réception de ${pct(tauxRecep, 1)}).`)]);
  }

  /* --- Corps --- */
  const kw = 3000;
  const fiche = new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [kw, CONTENT_W - kw],
    layout: TableLayoutType.FIXED,
    borders: { top: NONE, left: NONE, right: NONE, bottom: line(), insideHorizontal: line(C.line, 2), insideVertical: NONE },
    rows: ([
      ["Nom", s.name],
      ["Type de fournisseur", s.type || "—"],
      ["Réceptions enregistrées", String(recs.length)],
      ["Période couverte", periode],
      ["Retours enregistrés", String(s.returns.length)],
    ] as [string, string][]).map(
      ([k, v], i) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell([new Paragraph({ children: [t(k, { size: 20, color: C.slate })] })], kw, { fill: C.softer }),
            cell([new Paragraph({ children: [t(v, { size: 20, bold: true })] })], CONTENT_W - kw),
          ],
        })
    ),
  });

  const body: Block[] = [
    h1("Fiche fournisseur"),
    fiche,
    spacer(200),
    h1("Indicateurs clés"),
    kpiRow([
      { label: "Score de confiance", value: isNum(s.scoreGlobal) ? `${num(s.scoreGlobal, 1)}` : "N/A", hint: "sur 100", tone: scoreTone(s.scoreGlobal) },
      { label: "Risque IA", value: pct(s.iaTauxRetour), hint: rTone.label, tone: rTone },
      { label: "Taux de réception", value: pct(tauxRecep, 1), tone: isNum(tauxRecep) && tauxRecep < 95 ? riskTone(RISK_HIGH) : riskTone(0) },
      { label: "Qté manquante", value: manquante.toLocaleString("fr-FR"), hint: "unités non reçues", tone: manquante > 0 ? riskTone(RISK_HIGH) : riskTone(0) },
    ]),
    spacer(100),
    kpiRow([
      { label: "Retours", value: String(s.returns.length), hint: "lignes" },
      { label: "Qté retournée", value: qteRetournee.toLocaleString("fr-FR"), hint: "unités" },
      { label: "Alertes actives", value: String(unread.length), tone: unread.length ? riskTone(RISK_HIGH) : riskTone(0) },
      { label: "Délai moyen", value: isNum(s.iaDelaiMoyen) ? `${num(s.iaDelaiMoyen, 1)} j` : "—" },
    ]),
    spacer(200),
    callout("Lecture de l'analyse", analysis, isNum(s.iaTauxRetour) ? rTone : riskTone(null)),
  ];

  /* --- Graphique des 10 dernières livraisons --- */
  const last = recs.slice(0, 10).reverse();
  body.push(h1("Analyse des livraisons"));
  if (last.length > 0) {
    const img = await chartImage({
      type: "bar",
      data: {
        labels: last.map((r) => new Date(r.dateCreation).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })),
        datasets: [
          { label: "Qté commandée", data: last.map((r) => r.qteCommandee), backgroundColor: "#94a3b8", borderRadius: 4 },
          { label: "Qté reçue", data: last.map((r) => r.qteRecue), backgroundColor: "#22c55e", borderRadius: 4 },
        ],
      },
      options: {
        plugins: { title: chartTitle(`${last.length} dernières livraisons`), legend: { position: "bottom" }, datalabels: { display: false } },
        scales: { y: { beginAtZero: true, grid: { color: "#e2e8f0" } }, x: { grid: { display: false } } },
      },
    });
    body.push(...chartBlock(img, "Quantités commandées et reçues par livraison, de la plus ancienne à la plus récente."));
  } else {
    body.push(para("Aucune réception enregistrée pour ce fournisseur."));
  }

  /* --- Lignes à risque --- */
  const riskLines = recs.filter((r) => isNum(r.riskIA)).sort((a, b) => (b.riskIA as number) - (a.riskIA as number)).slice(0, 5);
  if (riskLines.length > 0) {
    body.push(
      h2("Lignes au risque de retour le plus élevé"),
      dataTable(
        [
          { header: "Date", width: 1600 },
          { header: "N° réception", width: 2400 },
          { header: "Article", width: 3000 },
          { header: "Risque IA", width: 2638, align: "center" },
        ],
        riskLines.map((r) => [dateFr(r.dateCreation), r.receptionNum || "—", r.codeArticle, [badge(pct(r.riskIA), riskTone(r.riskIA))]])
      ),
      spacer(100)
    );
  }

  /* --- Dernières réceptions --- */
  body.push(h2("Détail des dernières réceptions"));
  if (recs.length === 0) {
    body.push(para("Aucune réception à afficher."));
  } else {
    body.push(
      dataTable(
        [
          { header: "Date", width: 1350 },
          { header: "N° réc.", width: 1350 },
          { header: "Article", width: 1600 },
          { header: "Cmd", width: 800, align: "right" },
          { header: "Reçue", width: 900, align: "right" },
          { header: "Manquant", width: 1150, align: "right" },
          { header: "Coût", width: 1388, align: "right" },
          { header: "Risque", width: 1100, align: "center" },
        ],
        recs.slice(0, 10).map((r) => {
          const m = Math.max(r.qteCommandee - r.qteRecue, 0);
          return [
            dateFr(r.dateCreation),
            r.receptionNum || "—",
            r.codeArticle,
            String(r.qteCommandee),
            [t(String(r.qteRecue), { size: 20, bold: true, color: C.green })],
            m > 0 ? [t(String(m), { size: 20, bold: true, color: C.orange })] : "—",
            `${num(r.cout, 2)} ${r.devise ?? "TND"}`,
            [badge(isNum(r.riskIA) ? pct(r.riskIA) : "N/A", riskTone(r.riskIA))],
          ];
        })
      )
    );
    body.push(recs.length > 10 ? note(`Les 10 réceptions les plus récentes sur ${recs.length} sont affichées.`) : spacer(100));
  }

  /* --- Retours --- */
  body.push(h1("Historique des retours"));
  if (s.returns.length === 0) {
    body.push(para("Aucun retour enregistré pour ce fournisseur."));
  } else {
    body.push(
      dataTable(
        [
          { header: "Date retour", width: 1700 },
          { header: "Article", width: 2500 },
          { header: "Ordre", width: 2000 },
          { header: "Qté retournée", width: 1500, align: "right" },
          { header: "Coût de revient", width: 1938, align: "right" },
        ],
        s.returns.slice(0, 10).map((r) => [
          dateFr(r.dateRetour),
          r.codeArticle,
          r.ordre || "—",
          [t(String(r.quantiteRetournee), { size: 20, bold: true, color: C.red })],
          `${num(r.coutRevient, 2)} TND`,
        ])
      )
    );
    body.push(s.returns.length > 10 ? note(`Les 10 retours les plus récents sur ${s.returns.length} sont affichés.`) : spacer(100));
  }

  /* --- Alertes --- */
  body.push(h1("Alertes actives"));
  if (unread.length === 0) {
    body.push(para("Aucune alerte non lue pour ce fournisseur."));
  } else {
    body.push(
      dataTable(
        [
          { header: "Gravité", width: 1400, align: "center" },
          { header: "Type", width: 2100 },
          { header: "Message", width: 6138 },
        ],
        unread.slice(0, 10).map((a) => [[badge(severityTone(a.severity).label, severityTone(a.severity))], TYPE_LABEL[a.type] ?? a.type, a.message])
      ),
      spacer(100)
    );
  }

  return {
    title: `Rapport Fournisseur : ${s.name}`,
    subtitle: s.type ? `Fournisseur de type ${s.type}` : "Fiche de performance et de risque",
    meta: [
      ["Type de rapport", "Rapport fournisseur"],
      ["Fournisseur", s.name],
      ["Période couverte", periode],
      ["Généré le", new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })],
    ],
    body,
  };
}

/* ================================================================== */
/*  RAPPORT ARTICLE                                                   */
/* ================================================================== */

export async function buildArticleReport(d: ArticleData): Promise<ReportContent> {
  type Stat = { id: string; name: string; qteCmd: number; qteRec: number; cout: number; count: number; risque: number | null };
  const map = new Map<string, Stat>();
  for (const r of d.receptions) {
    if (!r.supplier) continue;
    let st = map.get(r.supplier.id);
    if (!st) {
      st = { id: r.supplier.id, name: r.supplier.name, qteCmd: 0, qteRec: 0, cout: 0, count: 0, risque: r.supplier.iaTauxRetour };
      map.set(r.supplier.id, st);
    }
    st.qteCmd += r.qteCommandee;
    st.qteRec += r.qteRecue;
    st.cout += r.cout;
    st.count += 1;
  }

  const stats = Array.from(map.values())
    .map((s) => ({
      ...s,
      prix: s.count > 0 ? s.cout / s.count : 0,
      txRecep: s.qteCmd > 0 ? (s.qteRec / s.qteCmd) * 100 : null,
      manquant: Math.max(s.qteCmd - s.qteRec, 0),
    }))
    .sort((a, b) => (a.risque ?? Infinity) - (b.risque ?? Infinity));

  const meta: [string, string][] = [
    ["Type de rapport", "Rapport article"],
    ["Code article", d.codeArticle],
    ["Généré le", new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })],
  ];

  if (stats.length === 0) {
    return {
      title: `Rapport Article : ${d.codeArticle}`,
      subtitle: "Comparaison des fournisseurs",
      meta,
      body: [h1("Résultat"), para(`Aucune donnée de réception trouvée pour l'article ${d.codeArticle}.`)],
    };
  }

  const prices = stats.map((s) => s.prix).filter((p) => p > 0);
  const minP = prices.length ? Math.min(...prices) : null;
  const maxP = prices.length ? Math.max(...prices) : null;
  const ecart = minP && maxP ? ((maxP - minP) / minP) * 100 : null;
  const bestRecep = [...stats].filter((s) => isNum(s.txRecep)).sort((a, b) => (b.txRecep as number) - (a.txRecep as number))[0];

  const withRisk = stats.filter((s) => isNum(s.risque));
  const best = withRisk.length ? [...withRisk].sort((a, b) => (a.risque as number) - (b.risque as number) || a.prix - b.prix)[0] : null;
  const cheapest = [...stats].filter((s) => s.prix > 0).sort((a, b) => a.prix - b.prix)[0];

  /* --- Recommandation --- */
  const reco: TextRun[][] = [];
  let recoTone = riskTone(null);
  if (best) {
    recoTone = riskTone(best.risque);
    reco.push([
      t("Fournisseur le mieux placé : "), t(best.name, { bold: true }),
      t(` (risque IA ${pct(best.risque)}, prix moyen ${num(best.prix)} TND, taux de réception ${pct(best.txRecep, 1)}).`),
    ]);
    if (cheapest && cheapest.id !== best.id) {
      reco.push([
        t(`${cheapest.name} est moins cher (${num(cheapest.prix)} TND)`), t(` mais présente un risque de ${pct(cheapest.risque)} : `),
        t(isNum(cheapest.risque) && isNum(best.risque) && cheapest.risque > best.risque ? "le gain de prix est à mettre en balance avec le risque de retour." : "à comparer selon vos priorités."),
      ]);
    }
  } else {
    reco.push([t("Le risque IA n'est pas encore calculé pour les fournisseurs de cet article : la comparaison repose uniquement sur le prix et le taux de réception.")]);
  }
  reco.push([t("Pour une analyse multi-critères complète (TOPSIS, front de Pareto), utilisez la page Comparaison de l'application.", { italics: true, color: C.slate })]);

  const body: Block[] = [
    h1("Vue d'ensemble"),
    kpiRow([
      { label: "Fournisseurs", value: String(stats.length), hint: "pour cet article" },
      { label: "Prix le plus bas", value: num(minP), hint: maxP != null ? `TND · le plus haut : ${num(maxP)}` : "TND" },
      { label: "Écart de prix", value: pct(ecart, 1), hint: "entre le moins et le plus cher" },
      { label: "Meilleure réception", value: pct(bestRecep?.txRecep, 1), hint: bestRecep?.name },
    ]),
    spacer(200),
    callout("Recommandation", reco, recoTone),
    h1("Prix et risque par fournisseur"),
  ];

  const img = await chartImage({
    type: "bar",
    data: {
      labels: stats.map((s) => s.name),
      datasets: [
        { label: "Prix moyen (TND)", data: stats.map((s) => Number(s.prix.toFixed(2))), backgroundColor: "#2563eb", borderRadius: 6, yAxisID: "y" },
        { label: "Risque IA (%)", data: stats.map((s) => Number((s.risque ?? 0).toFixed(2))), backgroundColor: "#ef4444", borderRadius: 6, yAxisID: "y1" },
      ],
    },
    options: {
      plugins: { title: chartTitle("Comparaison prix et risque"), legend: { position: "bottom" }, datalabels: { display: false } },
      scales: {
        y: { type: "linear", position: "left", beginAtZero: true, title: { display: true, text: "Prix (TND)" }, grid: { color: "#e2e8f0" } },
        y1: { type: "linear", position: "right", beginAtZero: true, title: { display: true, text: "Risque (%)" }, grid: { drawOnChartArea: false } },
        x: { grid: { display: false } },
      },
    },
  });
  body.push(...chartBlock(img, "Barres bleues : prix moyen (axe gauche). Barres rouges : risque de retour (axe droit)."));

  body.push(
    h1("Détail des fournisseurs"),
    dataTable(
      [
        { header: "Fournisseur", width: 2700 },
        { header: "Lignes", width: 900, align: "right" },
        { header: "Prix moyen", width: 1500, align: "right" },
        { header: "Réception", width: 1500, align: "right" },
        { header: "Manquant", width: 1500, align: "right" },
        { header: "Risque IA", width: 1538, align: "center" },
      ],
      stats.map((s) => [
        [t(s.name, { bold: true, size: 20 })],
        String(s.count),
        `${num(s.prix)} TND`,
        pct(s.txRecep, 1),
        s.manquant > 0 ? [t(s.manquant.toLocaleString("fr-FR"), { size: 20, bold: true, color: C.orange })] : "—",
        [badge(isNum(s.risque) ? pct(s.risque) : "N/A", riskTone(s.risque))],
      ])
    ),
    note(`Classement par risque IA croissant. Seuils : faible < ${RISK_HIGH} %, élevé de ${RISK_HIGH} à ${RISK_CRITICAL} %, critique ≥ ${RISK_CRITICAL} %.`)
  );

  return { title: `Rapport Article : ${d.codeArticle}`, subtitle: "Comparaison des fournisseurs", meta, body };
}