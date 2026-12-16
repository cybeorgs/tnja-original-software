import { FileText } from "lucide-react";
import { ALL_EXTRA_FIELDS, ALL_EXTRA_TABLES, type ExtraDocument, type ExtraRow, type Extras } from "./registrationExtras";

interface ExtraDetailsViewProps {
  details: Extras;
}

/** Shows a player's or coach's extra registration details to an admin. Only what was filled in is listed. */
export default function ExtraDetailsView({ details }: ExtraDetailsViewProps) {
  const documents = (details.documents ?? []) as ExtraDocument[];
  const fields = ALL_EXTRA_FIELDS.filter((f) => details[f.key] !== undefined && details[f.key] !== "");
  const tables = ALL_EXTRA_TABLES.filter((t) => details[t.key]);

  return (
    <div className="space-y-6 text-sm">
      {fields.length > 0 && (
        <dl className="divide-y divide-slate-100">
          {fields.map((f) => {
            const value = details[f.key];
            return (
              <div key={f.key} className="py-3 grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-x-4 gap-y-1">
                <dt className="text-xs font-semibold text-slate-500">{f.label}</dt>
                <dd className="text-slate-800 break-words whitespace-pre-line">
                  {typeof value === "boolean" ? (value ? "Yes" : "No") : Array.isArray(value) ? value.join(", ") : String(value)}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {tables.map((t) => {
        const data = details[t.key] as Record<string, ExtraRow | ExtraRow[]>;
        return (
          <div key={t.key}>
            <h4 className="font-bold text-slate-800 mb-2">{t.label}</h4>
            <ul className="space-y-1.5">
              {t.rows.filter((r) => data[r.key]).flatMap((r) => [data[r.key]].flat().map((entry, i) => (
                <li key={`${r.key}-${i}`} className="text-slate-800 break-words">
                  <span className="font-semibold text-slate-500">{r.label}: </span>
                  {t.columns.map((c) => entry[c.key]).filter(Boolean).join(" · ")}
                </li>
              )))}
            </ul>
          </div>
        );
      })}
      {documents.length > 0 && (
        <div>
          <h4 className="font-bold text-slate-800 mb-2">Documents</h4>
          <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.url}>
                <a href={doc.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-brand-orange font-semibold underline">
                  <FileText size={16} /> {doc.type}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
