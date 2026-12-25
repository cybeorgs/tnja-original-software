// ─── Tentative draw sheet (HTML) ─────────────────────────────────────────────
// One HTML layout for a planned category's draw sheet, used both for the on-screen preview and
// for the printed / PDF copy, so the two always match. Players are draw numbers ("No. 1") until
// the real draw is made. Everything put in the HTML is escaped.

import { fmtDate, fmtTime, type DrawCell, type PlannedCategory } from "./tentativeSchedule";

export const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!));

const genderLabel = (g: string) => (g === "FEMALE" ? "Girls" : "Boys");

/** "No. 3" → the registered player's name with their number and club; anything else as it is. */
function side(c: PlannedCategory, label: string): string {
  const k = /^No\. (\d+)$/.exec(label)?.[1];
  const p = k ? c.names?.[Number(k) - 1] : undefined;
  if (!p) return esc(label);
  return `<span class="ds-name">${esc(p.name)}</span> <span class="ds-club">${esc(label)}${p.club ? ` · ${esc(p.club)}` : ""}</span>`;
}

/** Styles for the sheet; every class starts with "ds-" so it never touches the page around it. */
export const DRAW_SHEET_CSS = `
.ds-sheet{font-family:Arial,Helvetica,sans-serif;color:#1e293b;font-size:12px}
.ds-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;border-bottom:3px solid #EA6315;padding-bottom:8px;margin-bottom:10px;flex-wrap:wrap}
.ds-cat{font-size:17px;font-weight:800}
.ds-meta{color:#475569;font-weight:600;margin-top:2px}
.ds-format{display:inline-block;background:#EA6315;color:#fff;font-weight:800;border-radius:999px;padding:3px 12px;font-size:11px;letter-spacing:.3px}
.ds-tag{display:inline-block;border:1px solid #EA6315;color:#CC5210;border-radius:999px;padding:2px 10px;font-size:10px;font-weight:700;margin-left:6px}
.ds-h{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#64748b;margin:14px 0 6px}
.ds-bracket{display:flex;gap:18px;overflow-x:auto;padding-bottom:4px}
.ds-col{display:flex;flex-direction:column;min-width:170px;flex:1}
.ds-colhead{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:#CC5210;text-align:center;margin-bottom:6px}
.ds-colbody{display:flex;flex-direction:column;justify-content:space-around;flex:1;gap:8px}
.ds-cell{border:1.5px solid #cbd5e1;border-radius:10px;background:#fff;overflow:hidden;break-inside:avoid}
.ds-cell.ds-fight{border-color:#94a3b8}
.ds-cell.ds-final{border-color:#EA6315;box-shadow:0 0 0 2px rgba(234,99,21,.15)}
.ds-cell.ds-bye{border-style:dashed;background:#f8fafc;color:#94a3b8}
.ds-cellhead{display:flex;justify-content:space-between;gap:6px;background:#f1f5f9;padding:3px 8px;font-size:10px;font-weight:800;color:#334155}
.ds-final .ds-cellhead{background:#fff1e8;color:#CC5210}
.ds-side{display:flex;align-items:center;gap:6px;padding:4px 8px;font-weight:700;min-height:22px}
.ds-side+.ds-side{border-top:1px solid #e2e8f0}
.ds-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0;border:1px solid #94a3b8}
.ds-white{background:#fff}.ds-blue{background:#2563eb;border-color:#2563eb}
.ds-note{padding:6px 8px;font-size:11px;font-weight:700;color:#64748b}
.ds-extras{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.ds-table{width:100%;border-collapse:collapse;margin-top:2px}
.ds-table th,.ds-table td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}
.ds-table th{background:#f1f5f9;font-size:10px;text-transform:uppercase;letter-spacing:.4px}
.ds-table td.ds-n{text-align:center;width:44px;font-weight:800}
.ds-table td.ds-blank{width:16%}
.ds-empty{color:#64748b;font-weight:600;padding:12px 0}
.ds-name{font-weight:800;color:#0f172a}
.ds-club{font-size:10px;font-weight:600;color:#64748b}
.ds-side{flex-wrap:wrap}
`;

function cellHtml(c: PlannedCategory, cell: DrawCell, isFinal = false): string {
  const match = cell.no ? c.matches[cell.no - 1] : null;
  if (!match) {
    return `<div class="ds-cell ds-bye"><div class="ds-cellhead"><span>${esc(cell.round)}</span><span>No fight</span></div>
      <div class="ds-note">${esc(cell.note || `${cell.a} / ${cell.b}`)}</div></div>`;
  }
  return `<div class="ds-cell ds-fight${isFinal ? " ds-final" : ""}">
    <div class="ds-cellhead"><span>M${match.no} · ${esc(cell.round)}</span><span>${fmtTime(match.start)}</span></div>
    <div class="ds-side"><span class="ds-dot ds-white"></span>${side(c, cell.a)}</div>
    <div class="ds-side"><span class="ds-dot ds-blue"></span>${side(c, cell.b)}</div>
  </div>`;
}

function matchTable(c: PlannedCategory): string {
  const rows = c.matches.map((m) => `<tr><td class="ds-n">M${m.no}</td><td>${esc(m.round)}</td><td>${fmtTime(m.start)}</td>
    <td>${side(c, m.a)}</td><td>${side(c, m.b)}</td><td class="ds-blank"></td><td class="ds-blank"></td></tr>`).join("");
  return `<table class="ds-table"><tr><th>Match</th><th>Round</th><th>Time</th><th>White</th><th>Blue</th><th>Winner</th><th>Score</th></tr>${rows}</table>`;
}

/** The draw sheet for one category. `tournamentLine` is printed under the category name. */
export function categorySheetHtml(c: PlannedCategory, tournamentLine: string): string {
  const head = `<div class="ds-top">
    <div>
      <div class="ds-cat">${esc(c.ageGroup)} · ${genderLabel(c.gender)} · ${esc(c.weight)}</div>
      <div class="ds-meta">${esc(tournamentLine)}${tournamentLine ? " · " : ""}${c.players} ${c.names?.length ? `players (${c.names.length} registered)` : "expected players"}${c.mat ? ` · ${fmtDate(c.day) ? `${fmtDate(c.day)} · ` : ""}Mat ${c.mat} · ${fmtTime(c.start)} – ${fmtTime(c.end)}` : ""}</div>
    </div>
    <div><span class="ds-format">${esc(c.formatLabel)}</span><span class="ds-tag">TENTATIVE</span></div>
  </div>`;

  if (!c.matches.length) {
    return `<div class="ds-sheet">${head}<p class="ds-empty">${c.players === 1 ? "Only one player: they win by walkover." : "No players."}</p></div>`;
  }

  let body: string;
  if (c.draw.kind === "round-robin") {
    const numbers = Array.from({ length: c.players }, (_, i) => side(c, `No. ${i + 1}`)).join(", &nbsp;");
    body = `<div class="ds-h">Players</div><div class="ds-meta">${numbers} · everyone fights everyone once · ${c.matchCount} matches</div>
      <div class="ds-h">Who fights whom</div>${matchTable(c)}`;
  } else {
    const last = c.draw.bracket.length - 1;
    const cols = c.draw.bracket.map((round, ri) => `<div class="ds-col">
      <div class="ds-colhead">${esc(round[0]?.round ?? "")}</div>
      <div class="ds-colbody">${round.map((cell) => cellHtml(c, cell, ri === last)).join("")}</div>
    </div>`).join("");
    const extras = c.draw.extras.length
      ? `<div class="ds-h">Repechage &amp; bronze</div><div class="ds-extras">${c.draw.extras.map((x) => cellHtml(c, x)).join("")}</div>`
      : "";
    body = `<div class="ds-h">Draw (${c.draw.size} places · ${c.matchCount} matches)</div><div class="ds-bracket">${cols}</div>${extras}
      <div class="ds-h">Match order</div>${matchTable(c)}`;
  }
  return `<div class="ds-sheet">${head}${body}</div>`;
}

/** Opens the print dialog with the given sheets, one per page; "Save as PDF" downloads them. */
export function printDrawSheets(sheets: PlannedCategory[], tournamentTitle: string, tournamentLine: string) {
  const pages = sheets.map((c) => `<section class="ds-page">${categorySheetHtml(c, tournamentLine)}</section>`).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(tournamentTitle)} - Tentative Draw Sheets</title>
    <style>
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:18px;background:#fff}
      .ds-page{page-break-after:always;margin-bottom:24px}
      .ds-page:last-child{page-break-after:auto}
      .ds-bracket{overflow:visible}
      @page{size:A4 landscape;margin:10mm}
      @media print{body{margin:0}}
      ${DRAW_SHEET_CSS}
    </style></head><body>${pages || "<p>No categories with matches.</p>"}</body></html>`;
  const w = window.open("", "_blank");
  if (!w) { alert("Please allow pop-ups to download the draw sheets."); return; }
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 300);
}
