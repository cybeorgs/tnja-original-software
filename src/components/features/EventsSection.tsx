"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, ChevronRight, MapPin } from 'lucide-react';
import { dashboardHref, eventsHref } from '@/lib/dashboardHref';

interface UpcomingEvent {
  id: string;
  title: string;
  date: string;
  endDate: string | null;
  location: string;
  level: string;
  zoneId: string | null;
  isPaid: boolean;
  entryFee: number;
  district: { name: string } | null;
}

// Event dates are whole days saved in UTC, so they are read back in UTC to show the day that was chosen.
const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const eventDates = ({ date, endDate }: UpcomingEvent) => {
  const from = formatDay(date);
  const to = endDate ? formatDay(endDate) : from;
  return from === to ? from : `${from} – ${to}`;
};

const eventLevel = ({ level, district, zoneId }: UpcomingEvent) => {
  if (level === "DISTRICT") return district ? `${district.name} district` : "District level";
  if (level === "ZONE") return zoneId ? `${zoneId}${/zone/i.test(zoneId) ? "" : " zone"}` : "Zone level";
  return level === "NATIONAL" ? "National level" : "State level";
};

/** An event is joined from the dashboard, so it opens the login page first, or the dashboard for someone logged in. */
const EventItem = ({ event }: { event: UpcomingEvent }) => {
  const router = useRouter();
  return (
    <li>
      <Link
        href="/login?to=events"
        onClick={(e) => {
          if (!localStorage.getItem("token")) return;
          e.preventDefault();
          const role = localStorage.getItem("userRole");
          const status = localStorage.getItem("userStatus");
          router.push(status === "REJECTED" ? dashboardHref(role, status) : eventsHref(role));
        }}
        className="flex items-center gap-5 w-full px-4 md:px-6 py-4 hover:bg-gray-50 rounded-2xl text-left transition-colors group"
      >
        <span className="w-[60px] h-[60px] rounded-full bg-orange-50 flex items-center justify-center shrink-0">
          <Calendar className="w-6 h-6 text-brand-orange" />
        </span>
        <span className="flex flex-col flex-1 min-w-0 gap-1">
          <span className="text-gray-500 text-[11px] font-bold uppercase tracking-widest">{eventDates(event)}</span>
          <span className="text-[17px] md:text-[19px] font-bold text-slate-900 break-words">{event.title}</span>
          <span className="flex items-start gap-1.5 text-sm text-slate-600">
            <MapPin size={15} className="mt-0.5 shrink-0 text-brand-orange" />
            <span className="min-w-0 break-words">{event.location}</span>
          </span>
          <span className="text-sm font-semibold text-slate-500">
            {eventLevel(event)} · {event.isPaid && event.entryFee > 0 ? `Entry fee ₹${event.entryFee.toLocaleString("en-IN")}` : "Free entry"}
          </span>
        </span>
        <ChevronRight className="w-5 h-5 shrink-0 text-brand-orange transition-transform group-hover:translate-x-1" />
      </Link>
    </li>
  );
};

/** Approved events created in the dashboard, soonest first. */
const EventsSection = () => {
  // null while loading
  const [events, setEvents] = useState<UpcomingEvent[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api';
    fetch(`${apiUrl}/events/upcoming`)
      .then((res) => {
        if (!res.ok) throw new Error(`Events responded ${res.status}`);
        return res.json();
      })
      .then(setEvents)
      .catch((err) => {
        console.error("Failed to load upcoming events:", err);
        setFailed(true);
      });
  }, []);

  return (
    <section className="w-full bg-slate-50 pt-6 md:pt-16 pb-12 px-4 md:px-8">
      <div className="max-w-[1200px] mx-auto flex flex-col items-center">

        {/* Title row */}
        <div className="flex items-center justify-center gap-4 mb-10 w-full max-w-sm">
          <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent to-brand-orange/50 relative">
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-1 bg-brand-orange rounded-full" />
          </div>
          <h2 className="text-brand-orange text-[12px] font-bold tracking-[0.2em] uppercase whitespace-nowrap">
            Upcoming Events
          </h2>
          <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent to-brand-orange/50 relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-1 bg-brand-orange rounded-full" />
          </div>
        </div>

        {/* Events Card */}
        <div className="w-full max-w-[1050px] bg-white rounded-[32px] p-4 md:p-6 shadow-[0_15px_40px_rgba(0,0,0,0.03)] border border-gray-100/50">
          {events && events.length > 0 ? (
            <ul className={`grid grid-cols-1 gap-2 md:gap-x-8 items-start ${events.length > 1 ? "md:grid-cols-2" : ""}`}>
              {events.map((event) => <EventItem key={event.id} event={event} />)}
            </ul>
          ) : (
            <p className="py-5 text-center text-base text-slate-500">
              {failed
                ? "Events could not be loaded. Please refresh the page."
                : events ? "No upcoming events right now. Please check back soon." : "Loading events..."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default EventsSection;
