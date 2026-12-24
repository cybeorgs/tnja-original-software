// ─── Tentative schedule ──────────────────────────────────────────────────────
// Plans a tournament day before registration is complete: the organiser picks the categories and
// how many players they expect in each, and this works out how many matches each category needs,
// which mat it goes to and roughly when it starts and ends. Pure: no React, no fetches.

import { AGE_GROUPS, type Gender } from "@/utils/tournamentCategories";
import { bracketSizeFor } from "./bracketEngine";

/** "auto" follows the draw page's default: round robin up to 5 players, straight elimination above. */
export type PlanFormat = "auto" | "single-repechage" | "double-repechage";

export interface PlanCategory {
  key: string;
  ageGroup: string;
  gender: Gender;
  weight: string;
  players: number;
}

export interface PlanSettings {
  mats: number;
  /** "HH:MM" */
  startTime: string;
  lunchAt: string;
  lunchMinutes: number;
  /** Optional "HH:MM" the day should finish by; "" = no limit. */
  finishBy: string;
  /** Minutes added to every match for bowing, stoppages and changing players. */
  bufferMinutes: number;
  format: PlanFormat;
  /** Regular match time in seconds, per age group. */
  durations: Record<string, number>;
}

export interface PlannedMatch {
  no: number;
  round: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
}

export interface PlannedCategory extends PlanCategory {
  format: string;
  matchCount: number;
  /** Mat number (1-based); 0 when there is nothing to fight. */
  mat: number;
  start: number;
  end: number;
  matches: PlannedMatch[];
  /** True when the category's matches go across lunch. */
  spansLunch: boolean;
}

export interface PlanCheck {
  level: "ok" | "warn" | "error";
  text: string;
}

export interface PlanResult {
  categories: PlannedCategory[];
  matEnds: number[];
  totalMatches: number;
  start: number;
  end: number;
  lunch: { start: number; end: number } | null;
  checks: PlanCheck[];
}

export const toMinutes = (hhmm: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || "");
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  return h > 23 || mi > 59 ? null : h * 60 + mi;
};

/** 545.5 → "9:05 AM" (seconds are rounded). */
export function fmtTime(min: number): string {
  const total = Math.round(min);
  const day = Math.floor(total / 1440);
  const t = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60), m = t % 60;
  const label = `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  return day > 0 ? `${label} (+${day} day)` : label;
}

/** 95 → "1 h 35 min" */
export function fmtSpan(min: number): string {
  const total = Math.max(0, Math.round(min));
  const h = Math.floor(total / 60), m = total % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

const elimRoundName = (fromEnd: number, size: number) =>
  fromEnd === 0 ? "Final" : fromEnd === 1 ? "Semi-final" : fromEnd === 2 ? "Quarter-final" : `Round of ${size}`;

/**
 * The fights a category needs, in the order they are usually fought: the early rounds, then the
 * repechage and bronze matches, and the final last. Byes are not fights and are left out.
 */
export function categoryFights(players: number, format: PlanFormat): { format: string; rounds: string[] } {
  const n = Math.max(0, Math.floor(players));
  if (n < 2) return { format: n === 1 ? "Walkover" : "No players", rounds: [] };

  if (n <= 5 && format === "auto") {
    const fights = (n * (n - 1)) / 2;
    return { format: "Round robin", rounds: Array.from({ length: fights }, () => "Pool") };
  }

  const size = bracketSizeFor(n);
  const roundCount = Math.log2(size);
  const main: string[] = [];
  for (let r = 0; r < roundCount; r++) {
    // Round 1 has only the fights the byes leave (players − size/2); later rounds are full.
    const fights = r === 0 ? n - size / 2 : size / 2 ** (r + 1);
    const name = elimRoundName(roundCount - 1 - r, size / 2 ** r);
    for (let i = 0; i < fights; i++) main.push(name);
  }
  const final = main.pop()!;

  const extra: string[] = [];
  const hasQuarter = n >= 5;
  if (format === "double-repechage") {
    if (hasQuarter) extra.push("Repechage", "Repechage", "Bronze", "Bronze");
  } else if (format === "single-repechage") {
    if (hasQuarter) extra.push("Repechage", "Bronze");
    else if (n === 4) extra.push("Bronze");
  } else if (n >= 4) {
    extra.push("Bronze");
  }

  const label = format === "double-repechage" ? "Double repechage"
    : format === "single-repechage" ? "Single repechage" : "Knockout";
  return { format: label, rounds: [...main, ...extra, final] };
}

const ageOrder = (name: string) => {
  const i = AGE_GROUPS.findIndex((g) => g.name === name);
  return i < 0 ? AGE_GROUPS.length : i;
};
const weightOrder = (w: string) => (w.startsWith("+") ? 1000 : 0) + (parseFloat(w.replace(/[^\d.]/g, "")) || 0);

/** Age groups that can share a player: a 14-year-old may be in Sub-Junior, Cadet and Junior. */
function canShareAPlayer(a: string, b: string): boolean {
  if (a === b) return false;
  const ga = AGE_GROUPS.find((g) => g.name === a), gb = AGE_GROUPS.find((g) => g.name === b);
  if (!ga || !gb) return false;
  const lo = (g: typeof ga) => g.playUpFrom ?? g.minAge;
  return lo(ga) <= gb.maxAge && lo(gb) <= ga.maxAge;
}

export function buildSchedule(input: PlanCategory[], s: PlanSettings): PlanResult {
  const checks: PlanCheck[] = [];
  const start = toMinutes(s.startTime) ?? 9 * 60;
  const mats = Math.max(1, Math.floor(s.mats) || 1);
  const buffer = Math.max(0, Number(s.bufferMinutes) || 0);

  const lunchStart = toMinutes(s.lunchAt);
  const lunchLen = Math.max(0, Number(s.lunchMinutes) || 0);
  const lunch = lunchStart !== null && lunchLen > 0 ? { start: lunchStart, end: lunchStart + lunchLen } : null;
  if (lunch && lunch.start < start) {
    checks.push({ level: "warn", text: `Lunch (${fmtTime(lunch.start)}) is before the start time (${fmtTime(start)}), so it is left out.` });
  }
  const activeLunch = lunch && lunch.start >= start ? lunch : null;

  const ordered = [...input].sort((a, b) =>
    ageOrder(a.ageGroup) - ageOrder(b.ageGroup)
    || b.gender.localeCompare(a.gender)
    || weightOrder(a.weight) - weightOrder(b.weight));

  const matFree = Array.from({ length: mats }, () => start);
  const categories: PlannedCategory[] = ordered.map((c) => {
    const { format, rounds } = categoryFights(c.players, s.format);
    const base = { ...c, format, matchCount: rounds.length, matches: [] as PlannedMatch[], spansLunch: false };
    if (!rounds.length) return { ...base, mat: 0, start: 0, end: 0 };

    // The mat that is free first takes the next category, so the day stays in age-group order.
    let mat = 0;
    for (let i = 1; i < mats; i++) if (matFree[i] < matFree[mat]) mat = i;

    const slot = (s.durations[c.ageGroup] ?? 240) / 60 + buffer;
    let t = matFree[mat];
    const matches: PlannedMatch[] = rounds.map((round, i) => {
      if (activeLunch && t < activeLunch.end && t + slot > activeLunch.start) t = activeLunch.end;
      const m = { no: i + 1, round, start: t, end: t + slot };
      t += slot;
      return m;
    });
    matFree[mat] = t;
    const first = matches[0].start, last = matches[matches.length - 1].end;
    return {
      ...base, mat: mat + 1, start: first, end: last, matches,
      spansLunch: !!activeLunch && first < activeLunch.start && last > activeLunch.end,
    };
  });

  const timed = categories.filter((c) => c.mat > 0);
  const totalMatches = timed.reduce((n, c) => n + c.matchCount, 0);
  const end = timed.length ? Math.max(...timed.map((c) => c.end)) : start;

  // ── Checks ──
  // 1. No two matches on one mat at the same time, and none during lunch.
  let clashes = 0, inLunch = 0;
  for (let m = 1; m <= mats; m++) {
    const list = timed.filter((c) => c.mat === m).flatMap((c) => c.matches).sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) if (list[i].start < list[i - 1].end - 1e-6) clashes++;
    if (activeLunch) inLunch += list.filter((x) => x.start < activeLunch.end && x.end > activeLunch.start).length;
  }
  if (clashes) checks.push({ level: "error", text: `${clashes} match${clashes === 1 ? "" : "es"} overlap on the same mat.` });
  if (inLunch) checks.push({ level: "error", text: `${inLunch} match${inLunch === 1 ? "" : "es"} fall in the lunch break.` });
  if (!clashes && !inLunch && timed.length) {
    checks.push({ level: "ok", text: activeLunch
      ? "No overlaps: each mat runs one match at a time and the lunch break is kept free."
      : "No overlaps: each mat runs one match at a time." });
  }

  // 2. Age groups that can share a player, fought at the same time on different mats.
  const pairs = new Map<string, { a: string; b: string; gender: string; from: number; to: number }>();
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    const x = timed[i], y = timed[j];
    if (x.gender !== y.gender || x.mat === y.mat || !canShareAPlayer(x.ageGroup, y.ageGroup)) continue;
    const from = Math.max(x.start, y.start), to = Math.min(x.end, y.end);
    if (from >= to) continue;
    const [a, b] = ageOrder(x.ageGroup) < ageOrder(y.ageGroup) ? [x.ageGroup, y.ageGroup] : [y.ageGroup, x.ageGroup];
    const k = `${a}|${b}|${x.gender}`;
    const p = pairs.get(k);
    pairs.set(k, p ? { ...p, from: Math.min(p.from, from), to: Math.max(p.to, to) } : { a, b, gender: x.gender, from, to });
  }
  pairs.forEach((p) => checks.push({
    level: "warn",
    text: `${p.a} and ${p.b} (${p.gender === "FEMALE" ? "girls" : "boys"}) run at the same time, ${fmtTime(p.from)} to ${fmtTime(p.to)}. A player entered in both may have two matches at once.`,
  }));

  // 3. Finishing time.
  const finish = toMinutes(s.finishBy);
  if (finish !== null && end > finish) {
    checks.push({ level: "warn", text: `The day runs ${fmtSpan(end - finish)} past ${fmtTime(finish)}. Add a mat or shorten the match times.` });
  } else if (finish !== null && timed.length) {
    checks.push({ level: "ok", text: `Finishes ${fmtSpan(finish - end)} before ${fmtTime(finish)}.` });
  }
  if (end >= 1440) checks.push({ level: "error", text: "The schedule goes past midnight. It needs more mats or a second day." });

  const walkovers = categories.filter((c) => c.players === 1).length;
  if (walkovers) checks.push({ level: "warn", text: `${walkovers} categor${walkovers === 1 ? "y has" : "ies have"} only 1 player (no matches).` });

  return { categories, matEnds: matFree, totalMatches, start, end, lunch: activeLunch, checks };
}
