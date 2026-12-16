"use client";

import React, { useId, useState } from "react";
import { Asterisk, FileText, X } from "lucide-react";
import FileUpload from "@/components/common/FileUpload";
import FormSectionHeader from "./FormSectionHeader";
import type { ExtraDocument, ExtraField, ExtraTable, Extras, ExtraValue } from "./registrationExtras";

const BOX = "w-full px-4 py-3 bg-white border border-slate-300 rounded text-[20px] text-gray-900 focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all placeholder:text-gray-400";
const LABEL = "text-sm font-semibold text-slate-800 flex items-center gap-1";

interface ExtrasProps {
  values: Extras;
  onChange: (key: string, value: ExtraValue) => void;
}

/** A registration form card with its numbered heading. */
export function FormSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-orange-200 rounded-2xl overflow-hidden shadow-sm">
      <FormSectionHeader title={title} />
      <div className="px-5 pb-6 sm:px-8 sm:pb-8 space-y-8">
        {hint && <p className="text-base text-slate-600">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

interface FieldProps {
  field: ExtraField;
  value: ExtraValue | undefined;
  onChange: (value: ExtraValue) => void;
  required?: boolean;
}

function Field({ field, value, onChange, required }: FieldProps) {
  const id = useId();
  const text = typeof value === "string" ? value : "";

  if (field.type === "multi") {
    const chosen = Array.isArray(value) ? (value as string[]) : [];
    return (
      <fieldset className="md:col-span-2">
        <legend className="text-[19px] font-semibold text-slate-800 mb-3">{field.label}</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {field.options?.map((option) => (
            <label key={option} className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input
                type="checkbox"
                checked={chosen.includes(option)}
                onChange={(e) => onChange(e.target.checked ? [...chosen, option] : chosen.filter((c) => c !== option))}
                className="h-5 w-5 accent-brand-orange"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className={`flex flex-col gap-2 w-full ${field.wide ? "md:col-span-2" : ""}`}>
      <label htmlFor={id} className={LABEL}>
        {field.label} {required && <Asterisk size={10} className="text-red-500 stroke-[4px]" />}
      </label>
      {field.type === "select" ? (
        <select id={id} value={text} onChange={(e) => onChange(e.target.value)} className={BOX}>
          <option value="">Select</option>
          {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : field.type === "textarea" ? (
        <textarea id={id} rows={3} maxLength={500} value={text} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={BOX} />
      ) : (
        <input
          id={id}
          type={field.type ?? "text"}
          value={text}
          placeholder={field.placeholder}
          maxLength={field.type === "tel" ? 10 : 100}
          onChange={(e) => onChange(field.type === "tel" ? e.target.value.replace(/\D/g, "") : e.target.value)}
          className={BOX}
        />
      )}
    </div>
  );
}

export function ExtraFieldGrid({ fields, values, onChange, required }: ExtrasProps & { fields: ExtraField[]; required?: boolean }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
      {fields.map((field) => (
        <Field key={field.key} field={field} value={values[field.key]} onChange={(value) => onChange(field.key, value)} required={required} />
      ))}
    </div>
  );
}

/** A fixed set of rows (e.g. District / State / National), each with the same short text boxes. */
export function ExtraTableFields({ table, values, onChange }: ExtrasProps & { table: ExtraTable }) {
  const data = (values[table.key] ?? {}) as Record<string, Record<string, string>>;
  return (
    <div className="space-y-6">
      {table.rows.map((row) => (
        <fieldset key={row.key}>
          <legend className="text-[19px] font-semibold text-slate-800 mb-3">{row.label}</legend>
          <div className={`grid grid-cols-1 gap-4 ${table.columns.length === 4 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {table.columns.map((column) => (
              <input
                key={column.key}
                aria-label={`${row.label}: ${column.label}`}
                placeholder={column.label}
                maxLength={100}
                value={data[row.key]?.[column.key] ?? ""}
                onChange={(e) => onChange(table.key, { ...data, [row.key]: { ...data[row.key], [column.key]: e.target.value } })}
                className={BOX}
              />
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** Pick what the document is, then upload it. Several can be added. */
export function ExtraDocuments({ types, values, onChange }: ExtrasProps & { types: string[] }) {
  const id = useId();
  const documents = (values.documents ?? []) as ExtraDocument[];
  const [type, setType] = useState("");
  // The list follows the institution type, so a type picked earlier may no longer be offered
  const chosen = types.includes(type) ? type : "";

  return (
    <div className="space-y-6">
      {documents.length > 0 && (
        <ul className="space-y-3">
          {documents.map((doc) => (
            <li key={doc.url} className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl">
              <FileText size={20} className="text-brand-orange shrink-0" />
              <a href={doc.url} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate font-medium text-slate-800 underline">{doc.type}</a>
              <button
                type="button"
                aria-label={`Remove ${doc.type}`}
                onClick={() => onChange("documents", documents.filter((d) => d !== doc))}
                className="p-2 text-slate-500 hover:text-red-600"
              >
                <X size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {documents.length < 20 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="flex flex-col gap-2">
            <label htmlFor={id} className={LABEL}>Document Type</label>
            <select id={id} value={chosen} onChange={(e) => setType(e.target.value)} className={BOX}>
              <option value="">Select</option>
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          {chosen && (
            <FileUpload
              key={documents.length}
              label="Upload Document"
              value=""
              accept="image/*,application/pdf"
              helperText="JPG, PNG, WEBP or PDF (Max 5MB)"
              onChange={(url) => {
                if (!url) return;
                onChange("documents", [...documents, { type: chosen, url }]);
                setType("");
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** A tick box with a longer statement beside it. */
export function ConsentCheckbox({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-brand-orange cursor-pointer" />
      <label htmlFor={id} className="leading-relaxed text-slate-700 cursor-pointer">{children}</label>
    </div>
  );
}
