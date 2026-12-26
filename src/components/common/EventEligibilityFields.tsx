"use client";

import BeltEligibilityField from "@/components/features/BeltEligibilityField";
import AgeGroupPicker from "@/components/features/AgeGroupPicker";
import { tournamentAgeGroups } from "@/utils/tournamentCategories";

interface Props {
  participantTypes: string[];
  /** Allowed belts' labels, comma-separated; "" = open to all belts. */
  beltEligibility: string;
  /** Player age groups, comma-separated; "" = all age groups. */
  category: string;
  /** Event start date (YYYY-MM-DD), to show birth years. */
  date: string;
  gender: string;
  onChange: (change: { beltEligibility?: string; category?: string }) => void;
}

/** Events open to players include "Everyone". */
export const eventIsForPlayers = (types: string[]) => types.includes("ALL") || types.includes("STUDENT");

/**
 * Belt eligibility for an event, and the player age groups when players can take part.
 * Both are checked when a player joins; empty means open to all.
 */
export default function EventEligibilityFields({ participantTypes, beltEligibility, category, date, gender, onChange }: Props) {
  const forPlayers = eventIsForPlayers(participantTypes);
  return (
    <>
      <div>
        <label className="block text-sm font-bold text-slate-600 uppercase tracking-widest mb-2">
          Belt Eligibility <span className="normal-case tracking-normal font-semibold text-slate-400">(optional)</span>
        </label>
        <BeltEligibilityField
          value={beltEligibility}
          onChange={(v) => onChange({ beltEligibility: v })}
          className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-orange/50"
        />
        <p className="mt-1.5 text-xs text-slate-400">Leave it open for all belts. Players&apos; belts are checked when they join.</p>
      </div>

      {forPlayers && (
        <div>
          <label className="block text-sm font-bold text-slate-600 uppercase tracking-widest mb-2">
            Player Categories <span className="normal-case tracking-normal font-semibold text-slate-400">(age groups, optional)</span>
          </label>
          <AgeGroupPicker
            value={tournamentAgeGroups(category)}
            onChange={(groups) => onChange({ category: groups.join(", ") })}
            tournamentDate={date}
            gender={gender}
          />
          <p className="mt-1.5 text-xs text-slate-400">Choose none to allow players of every age group.</p>
        </div>
      )}
    </>
  );
}
