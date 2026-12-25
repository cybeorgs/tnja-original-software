// ─── Tentative schedule ──────────────────────────────────────────────────────
// Plans a tournament day before registration is complete: the organiser picks the categories and
// how many players they expect in each, and this works out each category's draw (who meets whom,
// by draw number), which mat it goes to and roughly when every match starts. Pure: no React.

import { AGE_GROUPS, type Gender } from "@/utils/tournamentCategories";
import { bracketSizeFor, drawNumberOrder } from "./bracketEngine";

/** "auto" follows the draw page's default: round robin up to 5 players, straight elimination above. */
export type PlanFormat = "auto" | "round-robin" | "straight" | "single-repechage" | "double-repechage";

export const FORMAT_LABELS: Record<PlanFormat, string> = {
  auto: "Normal (round robin up to 5, else straight elimination)",
  "round-robin": "Round Robin",
  straight: "Straight Elimination",
  "single-repechage": "Single Repechage",
  "double-repechage": "Double Repechage",
};

export interface PlanCategory {
  key: string;
  ageGroup: string;
  gender: Gender;
  weight: string;
  players: number;
  /** This category's own format; the day's format when left out. */
  format?: PlanFormat;
  /** The date it is fought on ("YYYY-MM-DD"); "" = the tournament's first day. */
  day?: string;
  /** "HH:MM" it should not start before (its age group's fixed start); "" = as soon as a mat is free. */
  notBefore?: string;
  /** Players registered so far, in draw-number order: names[0] is No. 1. */
  names?: { name: string; club: string }[];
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

/** One fight: its number in the category (M1, M2 …), round and the two sides. */
export interface PlannedMatch {
  no: number;
  round: string;
  a: string;
  b: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
}

/** A place on the draw sheet. `no` is null when nobody fights there (a bye). */
export interface DrawCell {
  round: string;
  a: string;
  b: string;
  no: number | null;
  /** Shown instead of a fight when there is none, e.g. "No. 3 goes through". */
  note?: string;
}

export interface CategoryDraw {
  kind: "round-robin" | "elimination";
  /** Bracket places (elimination only). */
  size: number;
  /** Main bracket, one column per round, top to bottom; the final is the last column. */
  bracket: DrawCell[][];
  /** Repechage and bronze places (elimination only). */
  extras: DrawCell[];
}

export interface PlannedCategory extends PlanCategory {
  formatKey: PlanFormat;
  formatLabel: string;
  matchCount: number;
  /** Mat number (1-based); 0 when there is nothing to fight. */
  mat: number;
  start: number;
  end: number;
  matches: PlannedMatch[];
  draw: CategoryDraw;
}

export interface PlanCheck {
  level: "ok" | "warn" | "error";
  text: string;
}

export interface PlanResult {
  categories: PlannedCategory[];
  /** The dates used, in order ("" = the tournament's first day). */
  days: string[];
  /** The day the last match is on. */
  endDay: string;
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
/** "2027-01-20" → "20 Jan 2027"; "" → "". */
export function fmtDate(day: string | undefined): string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
}

export function fmtSpan(min: number): string {
  const total = Math.max(0, Math.round(min));
  const h = Math.floor(total / 60), m = total % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

const elimRoundName = (fromEnd: number, places: number) =>
  fromEnd === 0 ? "Final" : fromEnd === 1 ? "Semi-final" : fromEnd === 2 ? "Quarter-final" : `Round of ${places}`;

/** The format a category is really drawn with: "auto" resolved, and repechage only from 3 players. */
export function resolveFormat(players: number, format: PlanFormat): PlanFormat {
  if (format === "auto") return players <= 5 ? "round-robin" : "straight";
  if ((format === "single-repechage" || format === "double-repechage") && players < 3) return "straight";
  return format;
}

type Fight = { round: string; a: string; b: string };

/** Round robin pairings by the circle method, so nobody fights twice in a row where it can be helped. */
function roundRobinDraw(n: number): { fights: Fight[]; draw: CategoryDraw } {
  const ids = Array.from({ length: n % 2 ? n + 1 : n }, (_, i) => (i < n ? i + 1 : 0));
  const fights: Fight[] = [];
  const cells: DrawCell[] = [];
  for (let r = 0; r < ids.length - 1; r++) {
    for (let i = 0; i < ids.length / 2; i++) {
      const x = ids[i], y = ids[ids.length - 1 - i];
      if (!x || !y) continue;
      const [lo, hi] = x < y ? [x, y] : [y, x];
      fights.push({ round: `Round ${r + 1}`, a: `No. ${lo}`, b: `No. ${hi}` });
      cells.push({ round: `Round ${r + 1}`, a: `No. ${lo}`, b: `No. ${hi}`, no: fights.length });
    }
    ids.splice(1, 0, ids.pop()!);
  }
  return { fights, draw: { kind: "round-robin", size: n, bracket: [cells], extras: [] } };
}

/**
 * An elimination draw laid out like the draw page: draw number k meets k + size/2 in round 1, and
 * the numbers above the player count are byes. Fights are numbered in the order they are usually
 * fought: the bracket round by round, then the repechage and bronze places, with the final last
 * (single repechage plays its repechage after the final, as it needs the finalists).
 */
function eliminationDraw(n: number, format: PlanFormat): { fights: Fight[]; draw: CategoryDraw } {
  const size = bracketSizeFor(n);
  const roundCount = Math.log2(size);
  const fights: Fight[] = [];
  const add = (cell: DrawCell): DrawCell => {
    if (cell.a && cell.b) { fights.push({ round: cell.round, a: cell.a, b: cell.b }); cell.no = fights.length; }
    return cell;
  };

  const bracket: DrawCell[][] = [];
  const losers: string[][] = [];
  let entrants = drawNumberOrder(size).map((k) => (k <= n ? `No. ${k}` : ""));
  let finalCell: DrawCell | null = null;

  for (let r = 0; r < roundCount; r++) {
    const round = elimRoundName(roundCount - 1 - r, size / 2 ** r);
    const cells: DrawCell[] = [], next: string[] = [], lost: string[] = [];
    for (let i = 0; i < entrants.length / 2; i++) {
      const a = entrants[2 * i], b = entrants[2 * i + 1];
      if (a && b) {
        const cell: DrawCell = { round, a, b, no: null };
        if (r === roundCount - 1) finalCell = cell; else add(cell);
        cells.push(cell);
        next.push(cell === finalCell ? "" : `Winner of M${cell.no}`);
        lost.push(cell === finalCell ? "" : `Loser of M${cell.no}`);
      } else {
        const through = a || b;
        cells.push({ round, a: a || "BYE", b: b || "BYE", no: null, note: through ? `${through} goes through` : "" });
        next.push(through);
        lost.push("");
      }
    }
    bracket.push(cells);
    losers.push(lost);
    entrants = next;
  }

  const sfLost = roundCount >= 2 ? losers[roundCount - 2] : [];
  const qfLost = roundCount >= 3 ? losers[roundCount - 3] : [];
  const extras: DrawCell[] = [];
  const bye = (round: string, a: string, b: string): DrawCell => {
    const only = a || b;
    return { round, a: a || "—", b: b || "—", no: null, note: only ? `${only} goes to bronze` : "Not needed" };
  };
  const place = (round: string, a: string, b: string) => extras.push(a && b ? add({ round, a, b, no: null }) : bye(round, a, b));
  const playFinal = () => { if (finalCell) add(finalCell); };

  if (format === "double-repechage" && roundCount >= 3) {
    // Rep k: losers of quarter-finals 2k-1 and 2k. Bronze k: Rep k winner v the other semi-final's loser.
    const repWinner = [0, 1].map((k) => {
      const a = qfLost[2 * k] ?? "", b = qfLost[2 * k + 1] ?? "";
      if (a && b) { const c = add({ round: `Repechage ${k + 1}`, a, b, no: null }); extras.push(c); return `Winner of M${c.no}`; }
      extras.push({ round: `Repechage ${k + 1}`, a: a || "—", b: b || "—", no: null, note: a || b ? `${a || b} goes through` : "Not needed" });
      return a || b;
    });
    place("Bronze 1", repWinner[0], sfLost[1] ?? "");
    place("Bronze 2", repWinner[1], sfLost[0] ?? "");
    playFinal();
  } else if (format === "single-repechage" && roundCount >= 3) {
    playFinal();
    const rep = add({ round: "Repechage", a: "QF loser to a finalist", b: "SF loser to a finalist", no: null });
    extras.push(rep);
    place("Bronze", `Winner of M${rep.no}`, "Runner-up of the final");
  } else if (format !== "double-repechage" && roundCount >= 2) {
    // Straight elimination, or single repechage with no quarter-final: the semi-final losers.
    place("Bronze", sfLost[0] ?? "", sfLost[1] ?? "");
    playFinal();
  } else {
    playFinal();
  }

  return { fights, draw: { kind: "elimination", size, bracket, extras } };
}

/** The fights a category needs and its draw sheet. Byes are not fights and are left out. */
export function categoryDraw(players: number, format: PlanFormat): { format: PlanFormat; label: string; fights: Fight[]; draw: CategoryDraw } {
  const n = Math.max(0, Math.floor(players));
  const empty: CategoryDraw = { kind: "elimination", size: 0, bracket: [], extras: [] };
  if (n < 2) return { format: resolveFormat(n, format), label: n === 1 ? "Walkover" : "No players", fights: [], draw: empty };
  const f = resolveFormat(n, format);
  const built = f === "round-robin" ? roundRobinDraw(n) : eliminationDraw(n, f);
  return { format: f, label: FORMAT_LABELS[f], ...built };
}

/** Number of fights only (kept for callers that just need the count). */
export function categoryFights(players: number, format: PlanFormat): { format: string; rounds: string[] } {
  const d = categoryDraw(players, format);
  return { format: d.label, rounds: d.fights.map((x) => x.round) };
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

  // By day; on each day the groups with no fixed start first (from the start time), then the fixed
  // ones by their time; within that by age group, gender and weight.
  const dayOf = (c: PlanCategory) => c.day || "";
  const fixedAt = (c: PlanCategory) => toMinutes(c.notBefore || "");
  const ordered = [...input].sort((a, b) =>
    dayOf(a).localeCompare(dayOf(b))
    || (fixedAt(a) ?? start) - (fixedAt(b) ?? start)
    || ageOrder(a.ageGroup) - ageOrder(b.ageGroup)
    || b.gender.localeCompare(a.gender)
    || weightOrder(a.weight) - weightOrder(b.weight));

  const days = [...new Set(ordered.map(dayOf))];
  // Each day starts at the start time, or earlier when an age group is fixed before it.
  const dayStart = new Map(days.map((d) => [d, Math.min(start, ...ordered.filter((c) => dayOf(c) === d).map((c) => fixedAt(c) ?? start))]));
  let matFree: number[] = [];
  let currentDay: string | null = null;
  const lateGroups = new Map<string, { asked: number; starts: number; day: string }>();
  const categories: PlannedCategory[] = ordered.map((c) => {
    if (dayOf(c) !== currentDay) {
      currentDay = dayOf(c);
      matFree = Array.from({ length: mats }, () => dayStart.get(currentDay!)!);
    }
    const d = categoryDraw(c.players, c.format ?? s.format);
    const base = { ...c, day: dayOf(c), formatKey: d.format, formatLabel: d.label, matchCount: d.fights.length, draw: d.draw };
    if (!d.fights.length) return { ...base, mat: 0, start: 0, end: 0, matches: [] };

    // The mat that is free first takes the next category, so the day stays in age-group order.
    let mat = 0;
    for (let i = 1; i < mats; i++) if (matFree[i] < matFree[mat]) mat = i;

    const slot = (s.durations[c.ageGroup] ?? 240) / 60 + buffer;
    const asked = fixedAt(c);
    let t = asked !== null ? Math.max(matFree[mat], asked) : matFree[mat];
    if (asked !== null && t > asked + 0.5) {
      const k = `${dayOf(c)}|${c.ageGroup}`;
      const prev = lateGroups.get(k);
      if (!prev || t < prev.starts) lateGroups.set(k, { asked, starts: t, day: dayOf(c) });
    }
    const matches: PlannedMatch[] = d.fights.map((f, i) => {
      if (activeLunch && t < activeLunch.end && t + slot > activeLunch.start) t = activeLunch.end;
      const m = { no: i + 1, ...f, start: t, end: t + slot };
      t += slot;
      return m;
    });
    matFree[mat] = t;
    return { ...base, mat: mat + 1, start: matches[0].start, end: matches[matches.length - 1].end, matches };
  });

  const timed = categories.filter((c) => c.mat > 0);
  const totalMatches = timed.reduce((n, c) => n + c.matchCount, 0);
  const lastDay = timed.length ? timed[timed.length - 1].day ?? "" : "";
  const onLastDay = timed.filter((c) => (c.day ?? "") === lastDay);
  const end = onLastDay.length ? Math.max(...onLastDay.map((c) => c.end)) : start;
  const multiDay = days.length > 1;
  const on = (day: string) => (multiDay && day ? ` on ${fmtDate(day)}` : "");

  // ── Checks ──
  // 1. No two matches on one mat at the same time, and none during lunch.
  let clashes = 0, inLunch = 0;
  for (const day of days) for (let m = 1; m <= mats; m++) {
    const list = timed.filter((c) => c.mat === m && (c.day ?? "") === day).flatMap((c) => c.matches).sort((a, b) => a.start - b.start);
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
  const pairs = new Map<string, { a: string; b: string; gender: string; from: number; to: number; day: string }>();
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    const x = timed[i], y = timed[j];
    if (x.gender !== y.gender || x.mat === y.mat || x.day !== y.day || !canShareAPlayer(x.ageGroup, y.ageGroup)) continue;
    const from = Math.max(x.start, y.start), to = Math.min(x.end, y.end);
    if (from >= to) continue;
    const [a, b] = ageOrder(x.ageGroup) < ageOrder(y.ageGroup) ? [x.ageGroup, y.ageGroup] : [y.ageGroup, x.ageGroup];
    const k = `${a}|${b}|${x.gender}|${x.day}`;
    const p = pairs.get(k);
    pairs.set(k, p ? { ...p, from: Math.min(p.from, from), to: Math.max(p.to, to) } : { a, b, gender: x.gender, from, to, day: x.day ?? "" });
  }
  pairs.forEach((p) => checks.push({
    level: "warn",
    text: `${p.a} and ${p.b} (${p.gender === "FEMALE" ? "girls" : "boys"}) run at the same time${on(p.day)}, ${fmtTime(p.from)} to ${fmtTime(p.to)}. A player entered in both may have two matches at once.`,
  }));

  // 3. Finishing time.
  const finish = toMinutes(s.finishBy);
  for (const day of days) {
    const list = timed.filter((c) => (c.day ?? "") === day);
    if (!list.length) continue;
    const dayEnd = Math.max(...list.map((c) => c.end));
    if (finish !== null && dayEnd > finish) {
      checks.push({ level: "warn", text: `The day${on(day)} runs ${fmtSpan(dayEnd - finish)} past ${fmtTime(finish)}. Add a mat, shorten the match times or move an age group to another date.` });
    } else if (finish !== null) {
      checks.push({ level: "ok", text: `Finishes${on(day)} ${fmtSpan(finish - dayEnd)} before ${fmtTime(finish)}.` });
    }
    if (dayEnd >= 1440) checks.push({ level: "error", text: `The schedule${on(day)} goes past midnight. It needs more mats or another date.` });
  }
  lateGroups.forEach((g, k) => checks.push({
    level: "warn",
    text: `${k.split("|")[1]} was set to start at ${fmtTime(g.asked)}${on(g.day)}, but the mats are busy until ${fmtTime(g.starts)}, so it starts then.`,
  }));

  const walkovers = categories.filter((c) => c.players === 1).length;
  if (walkovers) checks.push({ level: "warn", text: `${walkovers} categor${walkovers === 1 ? "y has" : "ies have"} only 1 player (no matches).` });

  const firstStart = timed.length ? Math.min(...timed.filter((c) => (c.day ?? "") === (timed[0].day ?? "")).map((c) => c.start)) : start;
  return { categories, days, endDay: lastDay, matEnds: matFree, totalMatches, start: firstStart, end, lunch: activeLunch, checks };
}
