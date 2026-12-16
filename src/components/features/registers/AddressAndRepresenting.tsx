"use client";

import React, { useId, useState } from "react";
import { Asterisk } from "lucide-react";
import { FormSection } from "./ExtraFields";

const BOX = "w-full px-4 py-3 bg-white border border-slate-300 rounded text-[20px] text-gray-900 focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15 transition-all placeholder:text-gray-400";
const LABEL = "text-sm font-semibold text-slate-800 flex items-center gap-1";

const RequiredMark = () => <Asterisk size={10} className="text-red-500 stroke-[4px]" />;

interface TextFieldProps {
  label: string;
  name: string;
  placeholder: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
}

function TextField({ label, name, placeholder, value, maxLength, onChange }: TextFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2 w-full">
      <label htmlFor={id} className={LABEL}>{label} <RequiredMark /></label>
      <input id={id} type="text" name={name} placeholder={placeholder} value={value} maxLength={maxLength} autoComplete="off"
        onChange={(e) => onChange(e.target.value)} className={BOX} />
    </div>
  );
}

/** Where the person lives, asked separately from the permanent (Aadhaar) address. */
export function useResidence() {
  const [same, setSame] = useState(true);
  const [values, setValues] = useState({ address: "", city: "", state: "Tamil Nadu", pincode: "" });
  return {
    same,
    setSame,
    values,
    set: (key: keyof typeof values, value: string) =>
      setValues((prev) => ({ ...prev, [key]: key === "pincode" ? value.replace(/\D/g, "").slice(0, 6) : value })),
    /** What is wrong with the answers, or null */
    problem: () => {
      if (same) return null;
      if (!values.address.trim() || !values.city.trim() || !values.state.trim()) return "Please enter your full residential address, city and state.";
      if (!/^[1-9][0-9]{5}$/.test(values.pincode)) return "Please enter a valid 6-digit residential pincode.";
      return null;
    },
    /** One line for the server; empty when they live at the permanent address */
    line: () => (same ? "" : `${[values.address, values.city, values.state].map((part) => part.trim()).join(", ")} - ${values.pincode}`),
  };
}

export function ResidentialAddressSection({ residence }: { residence: ReturnType<typeof useResidence> }) {
  const { same, setSame, values, set } = residence;
  return (
    <FormSection title="Residential Address">
      <fieldset>
        <legend className="text-[19px] font-semibold text-slate-800 mb-3">Do you live at your permanent address?</legend>
        <div className="flex gap-6">
          {[true, false].map((option) => (
            <label key={String(option)} className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input type="radio" name="livesAtPermanentAddress" checked={same === option} onChange={() => setSame(option)} className="accent-brand-orange" />
              {option ? "Yes" : "No"}
            </label>
          ))}
        </div>
      </fieldset>
      {!same && (
        <>
          <TextField label="Address" name="residentialAddress" placeholder="Door No, Street Name" maxLength={180} value={values.address} onChange={(v) => set("address", v)} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <TextField label="City" name="residentialCity" placeholder="Enter City" maxLength={50} value={values.city} onChange={(v) => set("city", v)} />
            <TextField label="State" name="residentialState" placeholder="Enter State" maxLength={40} value={values.state} onChange={(v) => set("state", v)} />
            <TextField label="Pincode" name="residentialPincode" placeholder="6 Digit Pincode" maxLength={6} value={values.pincode} onChange={(v) => set("pincode", v)} />
          </div>
        </>
      )}
    </FormSection>
  );
}

export interface Representing {
  representing: "DISTRICT" | "UNIT";
  representingDistrictId: string;
  representingUnit: string;
}

/** What is wrong with the answer, or null */
export function representingProblem(value: Representing): string | null {
  if (value.representing === "DISTRICT" && !value.representingDistrictId) return "Please select the district you represent.";
  if (value.representing === "UNIT" && value.representingUnit.trim().length < 2) return "Please enter the unit you represent.";
  return null;
}

/** The district to show as represented after the home district changes: it follows the home district until another is picked. */
export const followHomeDistrict = (prev: { districtId: string; representingDistrictId: string }, districtId: string) =>
  !prev.representingDistrictId || prev.representingDistrictId === prev.districtId ? districtId : prev.representingDistrictId;

interface RepresentingFieldProps {
  value: Representing;
  onChange: (change: Partial<Representing>) => void;
  districts: { id: string; name: string }[];
  hint: string;
}

/** Who the person represents: a district or a unit. */
export function RepresentingField({ value, onChange, districts, hint }: RepresentingFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-4">
      <span className={LABEL}>Representing <RequiredMark /></span>
      <div className="flex gap-6">
        {([["DISTRICT", "District"], ["UNIT", "Unit"]] as const).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
            <input type="radio" name="representing" value={key} checked={value.representing === key} onChange={() => onChange({ representing: key })} className="accent-brand-orange" />
            {label}
          </label>
        ))}
      </div>
      <div className="md:w-1/2">
        {value.representing === "DISTRICT" ? (
          <div className="flex flex-col gap-2 w-full">
            <label htmlFor={id} className={LABEL}>Representing District <RequiredMark /></label>
            <select id={id} name="representingDistrictId" value={value.representingDistrictId} onChange={(e) => onChange({ representingDistrictId: e.target.value })} className={BOX}>
              <option value="">Select</option>
              {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        ) : (
          <TextField label="Representing Unit" name="representingUnit" placeholder="e.g. Police, Railways, a college or department team" maxLength={100}
            value={value.representingUnit} onChange={(representingUnit) => onChange({ representingUnit })} />
        )}
      </div>
      <p className="text-xs text-gray-500">{hint}</p>
    </div>
  );
}
