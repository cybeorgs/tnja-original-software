"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, CheckCircle2, Clock, Download, Grid3x3, Network, Printer, RotateCcw, Users, Utensils, XCircle,
} from "lucide-react";
import type { RegisteredPlayer, Tournament } from "../types";
import { AGE_GROUPS, AGE_GROUP_NAMES, tournamentAgeGroups, weightClasses, type Gender } from "@/utils/tournamentCategories";
import { defaultMatchSeconds, fmtClock } from "../lib/matchTiming";
import {
  buildSchedule, fmtDate, fmtSpan, fmtTime, FORMAT_LABELS, type PlanCategory, type PlanFormat, type PlanResult, type PlanSettings, type PlannedCategory,
} from "../lib/tentativeSchedule";
import { DRAW_SHEET_CSS, categorySheetHtml, esc, printDrawSheets } from "../lib/drawSheetHtml";

interface Props {
  tournament: Tournament;
  tournamentId: string;
  /** Registrations so far; used only when the organiser asks to fill in the numbers from them. */
  players: RegisteredPlayer[];
}

interface Saved {
  settings: PlanSettings;
  groupsOn: Record<string, boolean>;
  defaults: Record<string, number>;
  picked: Record<string, boolean>;
  counts: Record<string, number>;
  /** A category's own draw format, when it differs from the day's. */
  formats: Record<string, PlanFormat>;
  /** Per age group: the date it is fought on and a fixed start time ("" = as soon as a mat is free). */
  groupDay: Record<string, string>;
  groupStart: Record<string, string>;
}

const DEFAULT_PLAYERS = 8;
const DURATION_CHOICES = [60, 90, 120, 150, 180, 210, 240, 270, 300];
const catKey = (ageGroup: string, gender: Gender, weight: string) => `${ageGroup}|${gender}|${weight}`;
const genderLabel = (g: Gender) => (g === "FEMALE" ? "Girls" : "Boys");

function initialPlan(t: Tournament): Saved {
  const listed = tournamentAgeGroups(t.category);
  return {
    settings: {
      mats: Math.max(1, t.numberOfMats || 2),
      startTime: "09:00",
      lunchAt: "13:00",
      lunchMinutes: 45,
      finishBy: "18:00",
      bufferMinutes: 2,
      format: "auto",
      durations: Object.fromEntries(AGE_GROUP_NAMES.map((n) => [n, defaultMatchSeconds(n)])),
    },
    groupsOn: Object.fromEntries(AGE_GROUP_NAMES.map((n) => [n, listed.includes(n)])),
    defaults: {},
    picked: {},
    counts: {},
    formats: {},
    groupDay: {},
    groupStart: {},
  };
}

function loadPlan(storageKey: string, t: Tournament): Saved {
  const base = initialPlan(t);
  try {
    const raw = typeof window === "undefined" ? null : localStorage.getItem(storageKey);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<Saved>;
    return {
      ...base, ...saved,
      settings: { ...base.settings, ...saved.settings, durations: { ...base.settings.durations, ...saved.settings?.durations } },
    };
  } catch {
    return base; // a broken saved plan just starts fresh
  }
}

/** A stored date or date-time as "YYYY-MM-DD" in India. */
const indiaDay = (v: string | undefined | null) => {
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
};

const field = "h-10 w-full px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange";
const label = "block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1.5";

export function TentativeScheduleTab({ tournament, tournamentId, players }: Props) {
  const storageKey = `tnja-tentative-schedule-${tournamentId}`;
  // Kept in this browser only: it is a planning aid, not tournament data. The tab is shown only
  // after the tournament has loaded in the browser, so localStorage is always there.
  const [plan, setPlan] = useState<Saved>(() => loadPlan(storageKey, tournament));
  const [note, setNote] = useState("");

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(plan));
  }, [plan, storageKey]);

  const genders: Gender[] = tournament.gender === "MALE" ? ["MALE"] : tournament.gender === "FEMALE" ? ["FEMALE"] : ["MALE", "FEMALE"];
  const listed = tournamentAgeGroups(tournament.category);
  const shownGroups = listed.length ? AGE_GROUPS.filter((g) => listed.includes(g.name)) : AGE_GROUPS;

  const firstDay = indiaDay(tournament.date);
  const lastDay = indiaDay(tournament.dateTo) || firstDay;
  const dayOfGroup = (g: string) => plan.groupDay?.[g] || firstDay;
  const setGroup = (which: "groupDay" | "groupStart", g: string, v: string) =>
    setPlan((p) => ({ ...p, [which]: { ...(p[which] ?? {}), [g]: v } }));

  const setSettings = (patch: Partial<PlanSettings>) => setPlan((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  const isPicked = (k: string) => plan.picked[k] !== false;
  const countOf = (k: string, ageGroup: string) => plan.counts[k] ?? plan.defaults[ageGroup] ?? DEFAULT_PLAYERS;

  // Players registered so far, per category, in a fixed order (by registration time) so their draw
  // numbers stay the same between visits. The real draw is made later on the Draw Generation tab.
  const registered = useMemo(() => {
    const byCat: Record<string, { name: string; club: string; at: string }[]> = {};
    players.forEach((pl) => {
      const g = AGE_GROUPS.find((x) => x.name.toLowerCase() === String(pl.ageGroup).toLowerCase());
      if (!g) return;
      const gender: Gender = pl.gender === "FEMALE" ? "FEMALE" : "MALE";
      const w = String(pl.weightLabel || pl.weight || "").replace(/\s+/g, "").toLowerCase();
      const weight = weightClasses(g.name, gender).find((c) => c.toLowerCase() === w);
      if (!weight) return;
      (byCat[catKey(g.name, gender, weight)] ??= []).push({ name: pl.name, club: pl.club || pl.district || "", at: pl.registeredAt || "" });
    });
    Object.values(byCat).forEach((list) => list.sort((a, b) => a.at.localeCompare(b.at) || a.name.localeCompare(b.name)));
    return byCat;
  }, [players]);

  const selected: PlanCategory[] = useMemo(() => shownGroups.flatMap((g) =>
    !plan.groupsOn[g.name] ? [] : genders.flatMap((gender) => weightClasses(g.name, gender)
      .map((weight) => ({ key: catKey(g.name, gender, weight), ageGroup: g.name, gender, weight }))
      .filter((c) => plan.picked[c.key] !== false)
      .map((c) => ({ ...c, players: Math.max(plan.counts[c.key] ?? plan.defaults[g.name] ?? DEFAULT_PLAYERS, registered[c.key]?.length ?? 0), format: plan.formats?.[c.key], day: plan.groupDay?.[g.name] || firstDay, notBefore: plan.groupStart?.[g.name] || "", names: registered[c.key] })))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [plan, tournament.gender, tournament.category, firstDay, registered]);

  const result = useMemo(() => buildSchedule(selected, plan.settings), [selected, plan.settings]);

  const applyDefault = (ageGroup: string, n: number) => setPlan((p) => {
    const counts = { ...p.counts };
    Object.keys(counts).forEach((k) => { if (k.startsWith(`${ageGroup}|`)) delete counts[k]; });
    return { ...p, defaults: { ...p.defaults, [ageGroup]: n }, counts };
  });

  const fillFromRegistrations = () => {
    const tally: Record<string, number> = {};
    players.forEach((pl) => {
      const g = AGE_GROUPS.find((x) => x.name.toLowerCase() === String(pl.ageGroup).toLowerCase());
      const gender = pl.gender === "FEMALE" ? "FEMALE" : "MALE";
      const w = String(pl.weightLabel || pl.weight || "").replace(/\s+/g, "").toLowerCase();
      if (!g) return;
      const weight = weightClasses(g.name, gender).find((c) => c.toLowerCase() === w);
      if (weight) { const k = catKey(g.name, gender, weight); tally[k] = (tally[k] || 0) + 1; }
    });
    const matched = Object.values(tally).reduce((a, b) => a + b, 0);
    if (!matched) { setNote("No registrations matched a category yet, so nothing was filled in."); return; }
    setPlan((p) => {
      const counts = { ...p.counts }, picked = { ...p.picked }, groupsOn = { ...p.groupsOn };
      shownGroups.forEach((g) => genders.forEach((gender) => weightClasses(g.name, gender).forEach((w) => {
        const k = catKey(g.name, gender, w);
        counts[k] = tally[k] || 0;
        picked[k] = !!tally[k];
        if (tally[k]) groupsOn[g.name] = true;
      })));
      return { ...p, counts, picked, groupsOn };
    });
    setNote(`Filled in from ${matched} registration${matched === 1 ? "" : "s"}. Categories with no one yet were unticked.`);
  };

  const reset = () => { setPlan(initialPlan(tournament)); setNote(""); };
  const s = plan.settings;

  return (
    <div className="space-y-6">
      {/* Intro */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div>
          <h3 className="font-black text-slate-800 text-base flex items-center gap-2">
            <Clock size={18} className="text-brand-orange" /> Tentative Schedule &amp; Draw Sheet
          </h3>
          <p className="text-sm text-slate-500 font-medium mt-1 max-w-2xl">
            Plan the day before registration is complete. Pick the categories and how many players you expect,
            and the match timings are worked out for you. This plan is kept in this browser only.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {players.length > 0 && (
            <button onClick={fillFromRegistrations} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold">
              <Users size={15} /> Use registrations so far ({players.length})
            </button>
          )}
          <button onClick={reset} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-bold">
            <RotateCcw size={15} /> Start again
          </button>
        </div>
      </div>
      {note && <p className="text-sm font-semibold text-slate-600 bg-orange-50 border border-orange-100 rounded-xl px-4 py-2.5">{note}</p>}

      {/* Day settings */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        <h4 className="font-black text-slate-800 text-sm mb-4">Day settings</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4 [&>div]:min-w-0">
          <div>
            <label className={label}>Number of mats</label>
            <input type="number" min={1} max={20} className={field} value={s.mats}
              onChange={(e) => setSettings({ mats: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })} />
          </div>
          <div>
            <label className={label}>Start time</label>
            <input type="time" className={field} value={s.startTime} onChange={(e) => setSettings({ startTime: e.target.value })} />
          </div>
          <div>
            <label className={label}>Lunch at</label>
            <input type="time" className={field} value={s.lunchAt} onChange={(e) => setSettings({ lunchAt: e.target.value })} />
          </div>
          <div>
            <label className={label}>Lunch (minutes)</label>
            <input type="number" min={0} max={180} step={5} className={field} value={s.lunchMinutes}
              onChange={(e) => setSettings({ lunchMinutes: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div>
            <label className={label}>Finish by (optional)</label>
            <input type="time" className={field} value={s.finishBy} onChange={(e) => setSettings({ finishBy: e.target.value })} />
          </div>
          <div>
            <label className={label} title="Bowing, stoppages and changing players">Extra per match (min)</label>
            <input type="number" min={0} max={10} step={0.5} className={field} value={s.bufferMinutes}
              onChange={(e) => setSettings({ bufferMinutes: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div>
            <label className={label}>Draw format</label>
            <select className={field} value={s.format} onChange={(e) => setSettings({ format: e.target.value as PlanFormat })}>
              {(Object.keys(FORMAT_LABELS) as PlanFormat[]).map((f) => (
                <option key={f} value={f}>{f === "auto" ? "Normal" : FORMAT_LABELS[f]}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-slate-400 font-semibold mt-3">
          A match takes its match time plus the extra minutes. Matches never start during lunch.
          Normal: round robin for 5 players or fewer, straight elimination for more. Any category can have its own format in the table below.
        </p>
      </div>

      {/* Categories */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        <h4 className="font-black text-slate-800 text-sm mb-1">Categories</h4>
        <p className="text-xs text-slate-400 font-semibold mb-4">Tick the age groups and weight categories you will run, set each age group&apos;s match time, and type the players you expect in each.</p>
        <div className="space-y-4">
          {shownGroups.map((g) => {
            const on = !!plan.groupsOn[g.name];
            const total = genders.reduce((n, gd) => n + weightClasses(g.name, gd).length, 0);
            const chosen = genders.reduce((n, gd) => n + weightClasses(g.name, gd).filter((w) => isPicked(catKey(g.name, gd, w))).length, 0);
            return (
              <div key={g.name} className={`rounded-2xl border ${on ? "border-orange-200 bg-orange-50/30" : "border-slate-100 bg-slate-50/50"} p-4`}>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer min-w-[14rem]">
                    <input type="checkbox" className="w-4 h-4 accent-brand-orange" checked={on}
                      onChange={(e) => setPlan((p) => ({ ...p, groupsOn: { ...p.groupsOn, [g.name]: e.target.checked } }))} />
                    <span className="font-black text-slate-800 text-sm">{g.name}</span>
                    {on && <span className="text-[11px] font-bold text-brand-orange">{chosen} of {total} categories</span>}
                  </label>
                  {on && (
                    <>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-500">
                        Match time
                        <select className="h-9 px-2 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-800"
                          value={s.durations[g.name] ?? defaultMatchSeconds(g.name)}
                          onChange={(e) => setSettings({ durations: { ...s.durations, [g.name]: Number(e.target.value) } })}>
                          {DURATION_CHOICES.map((sec) => <option key={sec} value={sec}>{fmtClock(sec)} min</option>)}
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-500">
                        Date
                        <input type="date" className="h-9 px-2 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-800"
                          value={dayOfGroup(g.name)} min={firstDay || undefined} max={lastDay && lastDay >= firstDay ? lastDay : undefined}
                          onChange={(e) => setGroup("groupDay", g.name, e.target.value)} />
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-500" title="Leave empty to start as soon as a mat is free">
                        Start at
                        <input type="time" className="h-9 px-2 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-800"
                          value={plan.groupStart?.[g.name] ?? ""} onChange={(e) => setGroup("groupStart", g.name, e.target.value)} />
                        {plan.groupStart?.[g.name] && (
                          <button type="button" onClick={() => setGroup("groupStart", g.name, "")} className="text-[11px] font-bold text-slate-400 hover:text-brand-orange">Clear</button>
                        )}
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-500">
                        Players in each
                        <input type="number" min={0} max={128} className="h-9 w-20 px-2 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-800"
                          value={plan.defaults[g.name] ?? DEFAULT_PLAYERS}
                          onChange={(e) => applyDefault(g.name, Math.max(0, Math.min(128, Number(e.target.value) || 0)))} />
                      </label>
                    </>
                  )}
                </div>
                {on && <GroupTiming cats={result.categories.filter((c) => c.ageGroup === g.name)}
                  fixedStart={plan.groupStart?.[g.name] || ""} tournament={tournament} />}
                {on && genders.map((gender) => (
                  <div key={gender} className="mt-3">
                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2">{genderLabel(gender)}</p>
                    <div className="flex flex-wrap gap-2">
                      {weightClasses(g.name, gender).map((w) => {
                        const k = catKey(g.name, gender, w);
                        const picked = isPicked(k);
                        return (
                          <div key={k} className={`inline-flex items-center rounded-xl border overflow-hidden ${picked ? "border-brand-orange bg-white" : "border-slate-200 bg-slate-100"}`}>
                            <button type="button" onClick={() => setPlan((p) => ({ ...p, picked: { ...p.picked, [k]: !picked } }))}
                              className={`h-9 px-3 text-xs font-black ${picked ? "text-brand-orange" : "text-slate-400 line-through"}`}
                              title={picked ? "Click to leave out" : "Click to include"}>
                              {w}
                            </button>
                            {picked && (
                              <input type="number" min={0} max={128} aria-label={`Players in ${g.name} ${genderLabel(gender)} ${w}`}
                                className="h-9 w-14 px-1.5 border-l border-orange-100 text-sm font-bold text-slate-800 text-center focus:outline-none"
                                value={countOf(k, g.name)}
                                onChange={(e) => setPlan((p) => ({ ...p, counts: { ...p.counts, [k]: Math.max(0, Math.min(128, Number(e.target.value) || 0)) } }))} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <ScheduleResult result={result} settings={s} tournament={tournament} formats={plan.formats ?? {}}
        setFormat={(key, f) => setPlan((p) => {
          const formats = { ...(p.formats ?? {}) };
          if (f) formats[key] = f; else delete formats[key];
          return { ...p, formats };
        })} />
    </div>
  );
}

interface ResultProps {
  result: PlanResult;
  settings: PlanSettings;
  tournament: Tournament;
  formats: Record<string, PlanFormat>;
  /** null = use the day's format */
  setFormat: (key: string, format: PlanFormat | null) => void;
}

function ScheduleResult({ result, settings, tournament, formats, setFormat }: ResultProps) {
  const timed = result.categories.filter((c) => c.mat > 0);
  if (!result.categories.length) {
    return (
      <div className="bg-white rounded-2xl p-10 border border-slate-100 shadow-sm text-center text-slate-500 font-semibold text-sm">
        Tick at least one age group above to see the schedule.
      </div>
    );
  }
  const mats = Array.from({ length: Math.max(1, settings.mats) }, (_, i) => i + 1);
  const finish = settings.finishBy;
  const multiDay = result.days.length > 1;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { l: "Categories", v: String(result.categories.length) },
          { l: "Matches", v: String(result.totalMatches) },
          { l: "Starts", v: fmtTime(result.start) },
          { l: "Estimated end", v: multiDay ? `${fmtTime(result.end)}, ${fmtDate(result.endDay)}` : fmtTime(result.end), hi: true },
          multiDay ? { l: "Days", v: String(result.days.length) } : { l: "Length of day", v: fmtSpan(result.end - result.start) },
        ].map(({ l, v, hi }) => (
          <div key={l} className={`rounded-2xl p-4 border shadow-sm ${hi ? "bg-brand-orange border-brand-orange text-white" : "bg-white border-slate-100"}`}>
            <p className={`text-[10px] font-black uppercase tracking-widest ${hi ? "text-white/80" : "text-slate-400"}`}>{l}</p>
            <p className={`text-xl font-black mt-1 ${hi ? "text-white" : "text-slate-800"}`}>{v}</p>
          </div>
        ))}
      </div>

      {/* Checks */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        <h4 className="font-black text-slate-800 text-sm mb-3">Timing checks</h4>
        <ul className="space-y-2">
          {result.checks.map((c, i) => (
            <li key={i} className={`flex items-start gap-2.5 text-sm font-semibold rounded-xl px-3 py-2 ${
              c.level === "ok" ? "bg-emerald-50 text-emerald-800" : c.level === "warn" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}>
              {c.level === "ok" ? <CheckCircle2 size={17} className="shrink-0 mt-px" /> : c.level === "warn" ? <AlertTriangle size={17} className="shrink-0 mt-px" /> : <XCircle size={17} className="shrink-0 mt-px" />}
              {c.text}
            </li>
          ))}
          {result.lunch && (
            <li className="flex items-start gap-2.5 text-sm font-semibold rounded-xl px-3 py-2 bg-slate-50 text-slate-600">
              <Utensils size={17} className="shrink-0 mt-px" /> Lunch {fmtTime(result.lunch.start)} to {fmtTime(result.lunch.end)} on every mat.
            </li>
          )}
        </ul>
      </div>

      {/* Mat by mat */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h4 className="font-black text-slate-800 text-sm flex items-center gap-2"><Grid3x3 size={16} className="text-slate-400" /> Mat by mat</h4>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => printPlan(tournament, result, settings, "schedule")}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-brand-orange hover:bg-orange-600 text-white text-sm font-bold">
              <Printer size={15} /> Print schedule
            </button>
            <button onClick={() => printDrawSheets(timed, tournament.title, tournamentLine(tournament))}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold">
              <Download size={15} /> Download all draw sheets
            </button>
          </div>
        </div>
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(240px, 1fr))` }}>
          {mats.map((m) => {
            const list = timed.filter((c) => c.mat === m);
            const last = list[list.length - 1];
            return (
              <div key={m} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="font-black text-slate-800 text-sm">Mat {m}</span>
                  <span className="text-xs font-bold text-slate-500">{last ? `ends ${fmtTime(last.end)}${multiDay ? `, ${fmtDate(last.day)}` : ""}` : "free"}</span>
                </div>
                <div className="space-y-1.5">
                  {list.map((c) => {
                    const lunchHere = result.lunch && c.start < result.lunch.end && c.end > result.lunch.start;
                    return (
                      <div key={c.key} className="bg-white rounded-xl border border-slate-100 px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-800 truncate">{c.ageGroup} · {genderLabel(c.gender)} · {c.weight}</span>
                          <span className="text-[11px] font-bold text-slate-400 shrink-0">{c.matchCount} matches</span>
                        </div>
                        <p className="text-[11px] font-bold text-brand-orange mt-0.5">
                          {multiDay ? `${fmtDate(c.day)} · ` : ""}{fmtTime(c.start)} – {fmtTime(c.end)}{lunchHere ? " · lunch in between" : ""}
                        </p>
                      </div>
                    );
                  })}
                  {!list.length && <p className="text-xs text-slate-400 font-semibold px-1 py-2">No categories on this mat.</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <h4 className="font-black text-slate-800 text-sm p-5 pb-3">Category timings</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-5 py-2.5">Category</th><th className="px-3 py-2.5">Players</th><th className="px-3 py-2.5">Format</th>
                <th className="px-3 py-2.5">Matches</th><th className="px-3 py-2.5">Mat</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Start</th><th className="px-3 py-2.5">End</th>
              </tr>
            </thead>
            <tbody>
              {result.categories.map((c) => (
                <tr key={c.key} className="border-b border-slate-50 last:border-0">
                  <td className="px-5 py-2.5 font-bold text-slate-800 whitespace-nowrap">{c.ageGroup} · {genderLabel(c.gender)} · {c.weight}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-600">{c.players}</td>
                  <td className="px-3 py-2">
                    <select aria-label={`Draw format for ${c.ageGroup} ${genderLabel(c.gender)} ${c.weight}`}
                      className={`h-8 px-2 rounded-lg border text-xs font-bold ${formats[c.key] ? "border-brand-orange text-brand-orange bg-orange-50" : "border-slate-200 text-slate-700 bg-white"}`}
                      value={formats[c.key] ?? ""}
                      onChange={(e) => setFormat(c.key, (e.target.value || null) as PlanFormat | null)}>
                      <option value="">Day format{formats[c.key] ? "" : ` (${c.formatLabel})`}</option>
                      {(["round-robin", "straight", "single-repechage", "double-repechage"] as PlanFormat[]).map((f) => (
                        <option key={f} value={f}>{FORMAT_LABELS[f]}</option>
                      ))}
                    </select>
                    {formats[c.key] && c.formatKey !== formats[c.key] && (
                      <p className="text-[10px] font-bold text-amber-600 mt-1">Drawn as {c.formatLabel} ({c.players} players)</p>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-600">{c.matchCount}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-600">{c.mat || "—"}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-600 whitespace-nowrap">{fmtDate(c.day) || "—"}</td>
                  <td className="px-3 py-2.5 font-bold text-slate-800 whitespace-nowrap">{c.mat ? fmtTime(c.start) : "—"}</td>
                  <td className="px-3 py-2.5 font-bold text-slate-800 whitespace-nowrap">{c.mat ? fmtTime(c.end) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {finish && <p className="text-xs text-slate-400 font-semibold px-5 py-3 border-t border-slate-50">All times are estimates. Real matches can run shorter or longer.</p>}
      </div>

      <DrawSheets result={result} tournament={tournament} />
    </div>
  );
}

/** The tentative timing of one age group, shown in its card, with its draw sheets to download. */
function GroupTiming({ cats, fixedStart, tournament }: { cats: PlannedCategory[]; fixedStart: string; tournament: Tournament }) {
  const timed = cats.filter((c) => c.mat > 0);
  if (!cats.length) return null;
  if (!timed.length) {
    return <p className="mt-3 text-xs font-bold text-slate-500">No matches yet: each ticked category needs at least 2 players.</p>;
  }
  const start = Math.min(...timed.map((c) => c.start)), end = Math.max(...timed.map((c) => c.end));
  const matches = timed.reduce((n, c) => n + c.matchCount, 0);
  const matsUsed = [...new Set(timed.map((c) => c.mat))].sort((a, b) => a - b);
  const late = fixedStart && start > (Number(fixedStart.slice(0, 2)) * 60 + Number(fixedStart.slice(3, 5))) + 0.5;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white border border-orange-100 px-3 py-2">
      <span className="inline-flex items-center gap-1.5 text-sm font-black text-slate-800">
        <Clock size={15} className="text-brand-orange" /> Tentative: {fmtDate(timed[0].day) ? `${fmtDate(timed[0].day)} · ` : ""}{fmtTime(start)} – {fmtTime(end)}
      </span>
      <span className="text-xs font-bold text-slate-500">{matches} matches · {fmtSpan(end - start)} · Mat {matsUsed.join(", ")}</span>
      {late && <span className="text-xs font-bold text-amber-600">Mats are busy until {fmtTime(start)}</span>}
      <button type="button" onClick={() => printDrawSheets(cats.filter((c) => c.players > 0), tournament.title, tournamentLine(tournament))}
        className="ml-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-brand-orange hover:bg-orange-600 text-white text-xs font-bold">
        <Download size={14} /> Download draw sheets
      </button>
    </div>
  );
}

const tournamentLine = (t: Tournament) => {
  const date = t.date ? new Date(t.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
  return [t.title, date, t.location].filter(Boolean).join(" · ");
};

/** Who fights whom in each category, with match times; downloadable as PDF. */
function DrawSheets({ result, tournament }: { result: PlanResult; tournament: Tournament }) {
  const list = result.categories.filter((c) => c.players > 0);
  const [pick, setPick] = useState("");
  const current = list.find((c) => c.key === pick) ?? list[0];
  if (!current) return null;
  const line = tournamentLine(tournament);

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h4 className="font-black text-slate-800 text-sm flex items-center gap-2"><Network size={16} className="text-slate-400" /> Draw sheets</h4>
          <p className="text-xs text-slate-400 font-semibold mt-1">Who fights whom and when. Registered players are shown by name; places not filled yet stay as numbers (No. 1, No. 2 …).</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Category" className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 max-w-full"
            value={current.key} onChange={(e) => setPick(e.target.value)}>
            {list.map((c) => (
              <option key={c.key} value={c.key}>{c.ageGroup} · {genderLabel(c.gender)} · {c.weight} ({c.formatLabel})</option>
            ))}
          </select>
          <button onClick={() => printDrawSheets([current], tournament.title, line)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-brand-orange hover:bg-orange-600 text-white text-sm font-bold">
            <Download size={15} /> Download this sheet
          </button>
          <button onClick={() => printDrawSheets(list, tournament.title, line)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold">
            <Download size={15} /> Download all
          </button>
        </div>
      </div>
      <style>{DRAW_SHEET_CSS}</style>
      <div className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: categorySheetHtml(current, line) }} />
      <p className="text-xs text-slate-400 font-semibold mt-3">Download opens the print window: choose &quot;Save as PDF&quot; to keep a copy, or print it.</p>
    </div>
  );
}

// ─── Printing ────────────────────────────────────────────────────────────────

function printPlan(t: Tournament, r: PlanResult, s: PlanSettings, kind: "schedule") {
  const timed = r.categories.filter((c) => c.mat > 0);
  const date = t.date ? new Date(t.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
  const head = `
    <div class="head">
      <div class="title">${esc(t.title)}</div>
      <div class="sub">${esc([date, t.location].filter(Boolean).join(" · "))}</div>
      <div class="tag">TENTATIVE SCHEDULE · subject to change after registration</div>
    </div>`;

  let body = "";
  if (kind === "schedule") {
    const summary = `
      <table class="sum"><tr>
        <td><b>Mats</b><br>${s.mats}</td><td><b>Start</b><br>${fmtTime(r.start)}</td>
        <td><b>Lunch</b><br>${r.lunch ? `${fmtTime(r.lunch.start)} – ${fmtTime(r.lunch.end)}` : "None"}</td>
        <td><b>Categories</b><br>${r.categories.length}</td><td><b>Matches</b><br>${r.totalMatches}</td>
        <td><b>Estimated end</b><br>${fmtTime(r.end)}</td>
      </tr></table>`;
    const mats = Array.from({ length: Math.max(1, s.mats) }, (_, i) => i + 1).map((m) => {
      const rows = timed.filter((c) => c.mat === m).map((c) => `
        <tr><td>${r.days.length > 1 && fmtDate(c.day) ? `${fmtDate(c.day)}, ` : ""}${fmtTime(c.start)} – ${fmtTime(c.end)}</td><td>${esc(c.ageGroup)}</td><td>${genderLabel(c.gender)}</td>
        <td>${esc(c.weight)}</td><td class="n">${c.players}</td><td class="n">${c.matchCount}</td></tr>`).join("");
      return `<h3>Mat ${m}</h3>${rows ? `<table class="list"><tr><th>Time</th><th>Age group</th><th>Gender</th><th>Weight</th><th>Players</th><th>Matches</th></tr>${rows}</table>` : `<p class="muted">No categories.</p>`}`;
    }).join("");
    const checks = r.checks.filter((c) => c.level !== "ok").map((c) => `<li>${esc(c.text)}</li>`).join("");
    body = summary + mats + (checks ? `<h3>Points to note</h3><ul>${checks}</ul>` : "");
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Tentative Schedule</title>
    <style>
      *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:24px;font-size:12px}
      .head{text-align:center;border-bottom:3px solid #EA6315;padding-bottom:10px;margin-bottom:14px}
      .title{font-size:20px;font-weight:800}.sub{color:#64748b;margin-top:2px}
      .tag{display:inline-block;margin-top:8px;padding:3px 10px;border:1px solid #EA6315;color:#CC5210;border-radius:999px;font-weight:700;font-size:10px;letter-spacing:.5px}
      h3{margin:16px 0 6px;font-size:14px}
      table{width:100%;border-collapse:collapse}
      .sum td{border:1px solid #e2e8f0;padding:6px 8px;text-align:center}
      .list th,.list td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}
      .list th{background:#f1f5f9;font-size:10px;text-transform:uppercase}
      .n{text-align:center!important;width:48px}.blank{width:22%}.muted{color:#64748b}
      .cat{page-break-inside:avoid;margin-bottom:18px}
      .cathead{display:flex;justify-content:space-between;font-weight:800;font-size:13px;margin-bottom:2px}
      ul{margin:4px 0;padding-left:18px}
      @media print{body{margin:10mm}}
    </style></head><body>${head}${body}</body></html>`;

  const w = window.open("", "_blank");
  if (!w) { alert("Please allow pop-ups to print."); return; }
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 300);
}
