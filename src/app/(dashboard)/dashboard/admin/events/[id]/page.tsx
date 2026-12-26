"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Check, IndianRupee, Loader2, MapPin, ScanLine, Search, User, Users, Video } from "lucide-react";
import { MapLink } from "@/components/common/MapLinkField";
import { eventDateRangeLabel, eventGenderLabel, registrationCloseLabel } from "@/components/common/EventScheduleFields";
import { eventParticipantTypes, participantTypesLabel } from "@/components/common/ParticipantTypesPicker";
import { compactId } from "@/lib/tnjaId";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000/api";

type PersonType = "PLAYER" | "COACH" | "MEMBER" | "CLUB";

interface Participant {
  id: string;
  name: string;
  type: PersonType | null;
  tnjaId: string | null;
  district: string | null;
  mobileNumber: string | null;
  amountPaid: number;
  joinedAt: string;
  /** When they were marked in at the event; null = not in */
  checkedInAt: string | null;
}

interface EventDetails {
  event: {
    title: string;
    description: string;
    date: string;
    endDate: string | null;
    registrationCloseDate?: string | null;
    location: string;
    mapLink: string | null;
    level: string;
    zoneId: string | null;
    district: { name: string } | null;
    status: string;
    rejectionRemark: string | null;
    isPaid: boolean;
    entryFee: number;
    gender: string;
    participantType: string;
    participantTypes: string[];
    eventSection: string | null;
    meetingLink: string | null;
    bannerImage: string | null;
    beltEligibility?: string | null;
    category?: string | null;
  };
  collected: number;
  participants: Participant[];
}

const TYPES: { id: PersonType; plural: string; single: string }[] = [
  { id: "PLAYER", plural: "Players", single: "Player" },
  { id: "COACH", plural: "Coaches", single: "Coach" },
  { id: "MEMBER", plural: "Administrative Members", single: "Administrative Member" },
  { id: "CLUB", plural: "Clubs", single: "Club" },
];

const STATUS: Record<string, { label: string; className: string }> = {
  APPROVED: { label: "Approved", className: "bg-emerald-50 text-emerald-700" },
  PENDING: { label: "Awaiting approval", className: "bg-amber-50 text-amber-700" },
  REJECTED: { label: "Rejected", className: "bg-red-50 text-red-600" },
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const joinedOn = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const timeIn = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function Info({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 min-w-0">
      <span className="w-10 h-10 shrink-0 rounded-xl bg-orange-50 text-brand-orange flex items-center justify-center">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <div className="text-sm font-bold text-slate-800 break-words">{children}</div>
      </div>
    </div>
  );
}

async function loadEvent(id: string): Promise<EventDetails> {
  const res = await fetch(`${API_BASE}/events/${id}/participants`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Could not load this event");
  return body;
}

const NOTICE_STYLE = {
  ok: "bg-emerald-50 text-emerald-800",
  warn: "bg-amber-50 text-amber-800",
  error: "bg-red-50 text-red-700",
};

/** One event: its details, how many people joined, what was collected, and who they are. */
export default function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<EventDetails | null>(null);
  const [error, setError] = useState("");
  const [type, setType] = useState<PersonType | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [attendance, setAttendance] = useState<"ALL" | "IN" | "NOT_IN">("ALL");
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ tone: "ok" | "warn" | "error"; text: string } | null>(null);
  const [scan, setScan] = useState("");
  const scanRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadEvent(id)
      .then(setData)
      .catch((err: Error) => setError(err.message || "Could not load this event"));
  }, [id]);

  const markAttendance = async (person: Participant, present: boolean) => {
    setSavingIds((ids) => [...ids, person.id]);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE}/events/${id}/participants/${person.id}/attendance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ present }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setData((prev) => prev && {
        ...prev,
        participants: prev.participants.map((p) => (p.id === person.id ? { ...p, checkedInAt: body.checkedInAt } : p)),
      });
      setNotice({ tone: present ? "ok" : "warn", text: present ? `${person.name} is in` : `${person.name} is marked as not in` });
    } catch (err) {
      setNotice({ tone: "error", text: `${person.name} was not saved. ${(err instanceof Error && err.message) || "Please try again."}` });
    } finally {
      setSavingIds((ids) => ids.filter((saving) => saving !== person.id));
    }
  };

  /** A barcode scanner types the ID and presses Enter. Scanning only ever marks someone in. */
  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = compactId(scan);
    setScan("");
    scanRef.current?.focus();
    if (!code || !data) return;
    const find = (people: Participant[]) => people.find((p) => p.tnjaId && compactId(p.tnjaId) === code);
    let person = find(data.participants);
    if (!person) {
      // They may have joined after this page was opened
      const latest = await loadEvent(id).catch(() => null);
      if (!latest) return setNotice({ tone: "error", text: `${code} could not be checked. Please scan again.` });
      setData(latest);
      person = find(latest.participants);
    }
    if (!person) return setNotice({ tone: "error", text: `${code} has not joined this event` });
    if (person.checkedInAt) return setNotice({ tone: "warn", text: `${person.name} is already in (${timeIn(person.checkedInAt)})` });
    await markAttendance(person, true);
  };

  const back = (
    <Link href="/dashboard/admin/events" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-orange">
      <ArrowLeft size={16} /> All events
    </Link>
  );

  if (error) {
    return <div className="space-y-6">{back}<p className="text-sm font-semibold text-red-600">{error}</p></div>;
  }
  if (!data) {
    return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-brand-orange" /></div>;
  }

  const { event, participants, collected } = data;
  const status = STATUS[event.status] ?? STATUS.PENDING;
  const where = event.district?.name ?? event.zoneId;
  const count = (t: PersonType) => participants.filter((p) => p.type === t).length;
  const inCount = participants.filter((p) => p.checkedInAt).length;
  const query = search.trim().toLowerCase();
  const shown = participants.filter((p) =>
    (type === "ALL" || p.type === type) &&
    (attendance === "ALL" || (attendance === "IN") === !!p.checkedInAt) &&
    (!query || [p.name, p.tnjaId, p.district, p.mobileNumber].some((v) => v?.toLowerCase().includes(query)))
  );

  return (
    <div className="space-y-6 pb-12">
      {back}

      {/* Event */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {event.bannerImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.bannerImage} alt="" className="w-full lg:w-80 shrink-0 self-start aspect-[2/1] object-cover rounded-xl border border-slate-200" />
          )}
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className={`px-3 py-1 rounded-full ${status.className}`}>{status.label}</span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600">{titleCase(event.level)}{where ? ` · ${where}` : ""}</span>
              {event.eventSection && <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600">{event.eventSection}</span>}
            </div>
            <h1 className="text-2xl font-black text-slate-900 break-words">{event.title}</h1>
            <p className="text-slate-600 whitespace-pre-line break-words">{event.description}</p>
            {event.status === "REJECTED" && event.rejectionRemark && (
              <p className="text-sm font-semibold text-red-600">Reason: {event.rejectionRemark}</p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 pt-5 border-t border-slate-100">
          <Info icon={<Calendar size={20} />} label="Date">
            {eventDateRangeLabel(event.date, event.endDate)}
            {event.registrationCloseDate && <p className="text-sm text-slate-500">{registrationCloseLabel(event.registrationCloseDate)}</p>}
          </Info>
          <Info icon={<MapPin size={20} />} label="Venue"><p>{event.location}</p><MapLink href={event.mapLink} className="mt-0.5" /></Info>
          <Info icon={<User size={20} />} label="Who can join">
            {participantTypesLabel(eventParticipantTypes(event))} · {eventGenderLabel(event.gender)}
            {event.beltEligibility && <p className="text-sm text-slate-500">Belts: {event.beltEligibility}</p>}
            {event.category && <p className="text-sm text-slate-500">Player age groups: {event.category}</p>}
          </Info>
          <Info icon={<IndianRupee size={20} />} label="Entry fee">{event.isPaid ? rupees(event.entryFee) : "Free"}</Info>
          {event.meetingLink && (
            <Info icon={<Video size={20} />} label="Online meeting">
              <a href={event.meetingLink} target="_blank" rel="noopener noreferrer" className="text-brand-orange underline break-all">{event.meetingLink}</a>
            </Info>
          )}
        </div>
      </section>

      {/* Numbers */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total joined", value: participants.length, main: true },
          { label: "In (present)", value: inCount, main: true },
          { label: "Not in", value: participants.length - inCount, main: true },
          ...TYPES.map((t) => ({ label: t.plural, value: count(t.id), main: false })),
          { label: "Fees collected", value: rupees(collected), main: false },
        ].map((tile) => (
          <div key={tile.label} className={`rounded-2xl border p-4 ${tile.main ? "bg-orange-50 border-orange-200" : "bg-white border-slate-200"}`}>
            <p className="text-xs font-semibold text-slate-500">{tile.label}</p>
            <p className={`mt-1 text-2xl font-black tabular-nums ${tile.main ? "text-brand-orange" : "text-slate-900"}`}>{tile.value}</p>
          </div>
        ))}
      </section>

      {/* Attendance */}
      {event.status === "APPROVED" && participants.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
            <ScanLine size={20} className="text-brand-orange" /> Attendance
          </h2>
          <form onSubmit={handleScan} className="space-y-2">
            <label htmlFor="scan" className="block text-sm text-slate-600">Click the box, then scan the barcode on the ID card. You can also type the ID.</label>
            <div className="flex gap-3 max-w-xl">
              <input
                id="scan"
                ref={scanRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                placeholder="CBE26A001"
                className="w-full px-5 py-3 bg-white border border-slate-300 text-lg font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/15"
              />
              <button type="submit" className="shrink-0 px-6 py-3 rounded-full bg-brand-orange hover:bg-brand-orange-dark text-white font-bold transition-colors">Mark in</button>
            </div>
          </form>
          {/* Always present, so a screen reader announces each scan */}
          <div role="status">
            {notice && <p className={`rounded-xl px-4 py-3 text-base font-bold ${NOTICE_STYLE[notice.tone]}`}>{notice.text}</p>}
          </div>
        </section>
      )}

      {/* People */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800 lg:mr-auto">
            <Users size={20} className="text-brand-orange" /> People who joined
          </h2>
          {participants.length > 0 && (
            <>
              <select
                value={attendance}
                onChange={(e) => setAttendance(e.target.value as typeof attendance)}
                aria-label="Attendance"
                className="pl-4 py-2.5 bg-white border border-slate-200 text-sm font-bold text-slate-600 focus:outline-none focus:border-brand-orange"
              >
                <option value="ALL">In and not in</option>
                <option value="IN">In</option>
                <option value="NOT_IN">Not in</option>
              </select>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PersonType | "ALL")}
                aria-label="Show"
                className="pl-4 py-2.5 bg-white border border-slate-200 text-sm font-bold text-slate-600 focus:outline-none focus:border-brand-orange"
              >
                <option value="ALL">Everyone</option>
                {TYPES.map((t) => <option key={t.id} value={t.id}>{t.plural}</option>)}
              </select>
              <div className="relative lg:w-72">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, ID or district"
                  aria-label="Search people"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-brand-orange"
                />
              </div>
            </>
          )}
        </div>

        {shown.length === 0 ? (
          <p className="py-10 text-center text-slate-500">{participants.length === 0 ? "Nobody has joined this event yet." : "No one matches these filters."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  {["Name", "Attendance", "Type", "District", "Mobile", "Joined on", ...(event.isPaid ? ["Fee"] : [])].map((h) => (
                    <th key={h} scope="col" className="py-3 pr-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {shown.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-slate-900">{p.name}</p>
                      {p.tnjaId && <p className="text-xs text-slate-500">{p.tnjaId}</p>}
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        aria-pressed={!!p.checkedInAt}
                        aria-label={p.checkedInAt ? `${p.name} is in. Click to undo` : `Mark ${p.name} in`}
                        onClick={() => markAttendance(p, !p.checkedInAt)}
                        disabled={event.status !== "APPROVED" || savingIds.includes(p.id)}
                        className={`inline-flex items-center justify-center gap-1.5 min-w-24 px-4 py-2 rounded-full border text-sm font-bold whitespace-nowrap transition-colors disabled:opacity-60 ${
                          p.checkedInAt ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700" : "bg-white border-slate-300 text-slate-600 hover:border-emerald-600 hover:text-emerald-700"
                        }`}
                      >
                        {savingIds.includes(p.id) ? <Loader2 size={15} className="animate-spin" /> : p.checkedInAt && <Check size={15} />}
                        {p.checkedInAt ? "In" : "Mark in"}
                      </button>
                      {p.checkedInAt && <p className="mt-1 text-xs text-slate-500 whitespace-nowrap">{timeIn(p.checkedInAt)}</p>}
                    </td>
                    <td className="py-3 pr-4">{TYPES.find((t) => t.id === p.type)?.single ?? "—"}</td>
                    <td className="py-3 pr-4">{p.district ?? "—"}</td>
                    <td className="py-3 pr-4 tabular-nums">{p.mobileNumber ?? "—"}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{joinedOn(p.joinedAt)}</td>
                    {event.isPaid && (
                      <td className={`py-3 pr-4 font-bold whitespace-nowrap ${p.amountPaid > 0 ? "text-emerald-700" : "text-red-600"}`}>
                        {p.amountPaid > 0 ? `Paid ${rupees(p.amountPaid)}` : "No payment found"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
