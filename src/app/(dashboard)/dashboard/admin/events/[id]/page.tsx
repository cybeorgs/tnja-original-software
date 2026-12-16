"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, IndianRupee, Loader2, MapPin, Search, User, Users, Video } from "lucide-react";
import { MapLink } from "@/components/common/MapLinkField";
import { eventDateRangeLabel, eventGenderLabel } from "@/components/common/EventScheduleFields";
import { eventParticipantTypes, participantTypesLabel } from "@/components/common/ParticipantTypesPicker";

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
}

interface EventDetails {
  event: {
    title: string;
    description: string;
    date: string;
    endDate: string | null;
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

/** One event: its details, how many people joined, what was collected, and who they are. */
export default function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<EventDetails | null>(null);
  const [error, setError] = useState("");
  const [type, setType] = useState<PersonType | "ALL">("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/events/${id}/participants`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Could not load this event");
        setData(body);
      })
      .catch((err: Error) => setError(err.message || "Could not load this event"));
  }, [id]);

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
  const query = search.trim().toLowerCase();
  const shown = participants.filter((p) =>
    (type === "ALL" || p.type === type) &&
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
          <Info icon={<Calendar size={20} />} label="Date">{eventDateRangeLabel(event.date, event.endDate)}</Info>
          <Info icon={<MapPin size={20} />} label="Venue"><p>{event.location}</p><MapLink href={event.mapLink} className="mt-0.5" /></Info>
          <Info icon={<User size={20} />} label="Who can join">
            {participantTypesLabel(eventParticipantTypes(event))} · {eventGenderLabel(event.gender)}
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
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: "Total joined", value: participants.length, main: true },
          ...TYPES.map((t) => ({ label: t.plural, value: count(t.id), main: false })),
          { label: "Fees collected", value: rupees(collected), main: false },
        ].map((tile) => (
          <div key={tile.label} className={`rounded-2xl border p-4 ${tile.main ? "bg-orange-50 border-orange-200" : "bg-white border-slate-200"}`}>
            <p className="text-xs font-semibold text-slate-500">{tile.label}</p>
            <p className={`mt-1 text-2xl font-black tabular-nums ${tile.main ? "text-brand-orange" : "text-slate-900"}`}>{tile.value}</p>
          </div>
        ))}
      </section>

      {/* People */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800 md:mr-auto">
            <Users size={20} className="text-brand-orange" /> People who joined
          </h2>
          {participants.length > 0 && (
            <>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PersonType | "ALL")}
                aria-label="Show"
                className="pl-4 py-2.5 bg-white border border-slate-200 text-sm font-bold text-slate-600 focus:outline-none focus:border-brand-orange"
              >
                <option value="ALL">Everyone</option>
                {TYPES.map((t) => <option key={t.id} value={t.id}>{t.plural}</option>)}
              </select>
              <div className="relative md:w-72">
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
          <p className="py-10 text-center text-slate-500">{participants.length === 0 ? "Nobody has joined this event yet." : "No one matches your search."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  {["Name", "Type", "District", "Mobile", "Joined on", ...(event.isPaid ? ["Fee"] : [])].map((h) => (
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
