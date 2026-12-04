const withRh = (types: string[]) => types.flatMap((t) => [`${t}+`, `${t}-`]);

/** Every blood group people can choose, in the order the dropdowns show them. */
export const BLOOD_GROUP_SECTIONS: { label: string; groups: string[] }[] = [
  { label: "Standard blood groups", groups: withRh(["A", "B", "AB", "O"]) },
  { label: "A and AB subgroups", groups: withRh(["A1", "A2", "A1B", "A2B"]) },
  { label: "Rare: weak A", groups: withRh(["A3", "Aint", "Ax", "Am", "Aend", "Ay", "Ael"]) },
  { label: "Rare: weak B", groups: withRh(["B3", "Bx", "Bm", "Bel"]) },
  { label: "Rare: variant AB", groups: withRh(["Cis-AB"]) },
  { label: "Rare: Bombay (H-deficient)", groups: withRh(["Oh", "Para-Bombay"]) },
];

const ALL = BLOOD_GROUP_SECTIONS.flatMap((s) => s.groups);

const label = (group: string) => (group.startsWith("Oh") ? `Bombay (${group})` : group);

/** Options for a blood group <select>. A saved value outside the list (e.g. an older "O+ve") stays selectable. */
export function BloodGroupOptions({ current }: { current?: string | null }) {
  return (
    <>
      {current && !ALL.includes(current) && <option value={current}>{current === "UNKNOWN" ? "Not known" : current}</option>}
      {BLOOD_GROUP_SECTIONS.map((s) => (
        <optgroup key={s.label} label={s.label}>
          {s.groups.map((g) => <option key={g} value={g}>{label(g)}</option>)}
        </optgroup>
      ))}
    </>
  );
}
